import { parse } from 'acorn'
import type { AstNode, CheckContext, CssRule, DraftFiles } from './types'

/**
 * The toolbox a quest check is written with.
 *
 * Checks are static: they read the three ledgers, never the running page. The
 * preview lives behind a postMessage wall with an opaque origin, so reaching in
 * to ask "did the heading really change?" would mean trusting the player's own
 * code to answer. What can be promised honestly is promised here instead, in
 * the quest's own words — a check that cannot be kept is worse than no check.
 *
 * Both parsers are real parsers, not regexes over the source: text inside a
 * string or a comment must never satisfy a check.
 */

// ---------- parsing the JavaScript tab ----------

/** Keys on an acorn node that never hold child nodes. */
const LEAF_KEYS = new Set(['type', 'start', 'end', 'loc', 'range', 'raw', 'regex', 'bigint'])

function walk(value: unknown, visit: (node: AstNode) => void): void {
  if (value === null || typeof value !== 'object') return
  if (Array.isArray(value)) {
    for (const child of value) walk(child, visit)
    return
  }
  const record = value as Record<string, unknown>
  if (typeof record.type === 'string' && typeof record.start === 'number') {
    visit(record as unknown as AstNode)
  }
  for (const key in record) {
    if (LEAF_KEYS.has(key)) continue
    walk(record[key], visit)
  }
}

function child(node: AstNode | undefined, key: string): AstNode | undefined {
  if (!node) return undefined
  const value = node[key]
  if (value === null || typeof value !== 'object') return undefined
  if (Array.isArray(value)) return undefined
  const record = value as Record<string, unknown>
  return typeof record.type === 'string' ? (record as unknown as AstNode) : undefined
}

function list(node: AstNode | undefined, key: string): AstNode[] {
  if (!node) return []
  const value = node[key]
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is AstNode =>
      item !== null && typeof item === 'object' && typeof (item as AstNode).type === 'string',
  )
}

function identifierName(node: AstNode | undefined): string | null {
  if (!node || node.type !== 'Identifier') return null
  return typeof node.name === 'string' ? node.name : null
}

/** The property a `a.b` or `a["b"]` member expression names. */
function propertyName(node: AstNode | undefined): string | null {
  if (!node || node.type !== 'MemberExpression') return null
  const property = child(node, 'property')
  if (!property) return null
  if (property.type === 'Identifier') return identifierName(property)
  if (property.type === 'Literal' && typeof property.value === 'string') return property.value
  return null
}

/** `foo()` and `thing.foo()` both name `foo`. */
function callName(node: AstNode): string | null {
  const callee = child(node, 'callee')
  if (!callee) return null
  if (callee.type === 'Identifier') return identifierName(callee)
  return propertyName(callee)
}

const FUNCTION_NODES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
])

const LOOP_NODES = new Set([
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
])

// ---------- the shared context ----------

export function buildContext(files: DraftFiles): CheckContext {
  const html = new DOMParser().parseFromString(files.html, 'text/html')
  const css = cssRules(files.css)

  let js: AstNode[] = []
  let jsOk = true
  if (files.js.trim()) {
    try {
      const ast = parse(files.js, {
        ecmaVersion: 'latest',
        sourceType: 'script',
        allowHashBang: true,
      })
      walk(ast, (node) => js.push(node))
    } catch {
      jsOk = false
    }
  }

  return { files, html, css, js, jsOk }
}

// ---------- HTML ----------

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
])

const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g

/**
 * Tags that were opened and never closed, or closed in the wrong order.
 *
 * DOMParser silently repairs broken markup, so a page with a missing `</h1>`
 * still parses; this reads the raw text instead, which is the only place the
 * mistake is still visible.
 */
export function unclosedTags(html: string): string[] {
  const open: string[] = []
  const mismatched: string[] = []

  for (const match of html.matchAll(TAG)) {
    const closing = match[1] === '/'
    const name = (match[2] ?? '').toLowerCase()
    const attributes = match[3] ?? ''
    if (!name || VOID_TAGS.has(name)) continue
    if (!closing && attributes.trimEnd().endsWith('/')) continue

    if (closing) {
      const top = open.pop()
      if (top !== name) mismatched.push(name)
    } else {
      open.push(name)
    }
  }

  return [...open, ...mismatched]
}

export function countTag(html: Document, tag: string): number {
  return html.querySelectorAll(tag).length
}

export function hasClass(html: Document, className: string): boolean {
  return html.querySelector(`.${className}`) !== null
}

export function textOfTag(html: Document, tag: string): string {
  const element = html.querySelector(tag)
  return element ? (element.textContent ?? '') : ''
}

export function textsOf(html: Document, tag: string): string[] {
  return Array.from(html.querySelectorAll(tag), (element) => element.textContent ?? '')
}

export function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

// ---------- CSS ----------

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** Every rule in the sheet, with @media (and friends) unwrapped. */
export function cssRules(source: string): CssRule[] {
  const text = stripComments(source)
  const rules: CssRule[] = []
  let cursor = 0

  while (cursor < text.length) {
    const open = text.indexOf('{', cursor)
    if (open === -1) break

    let depth = 0
    let close = open
    for (let index = open; index < text.length; index += 1) {
      if (text[index] === '{') depth += 1
      else if (text[index] === '}') {
        depth -= 1
        if (depth === 0) {
          close = index
          break
        }
      }
    }

    const selector = text.slice(cursor, open).trim()
    const body = text.slice(open + 1, close)

    if (selector.startsWith('@')) {
      rules.push(...cssRules(body))
    } else if (selector) {
      rules.push({ selector, declarations: body })
    }

    cursor = close + 1
  }

  return rules
}

function declarationValue(declarations: string, property: string): string | null {
  const match = new RegExp(`(?:^|;)\\s*${property}\\s*:([^;]*)`, 'i').exec(declarations)
  return match && match[1] ? match[1].trim() : null
}

function selectorParts(selector: string): string[] {
  return selector.split(',').map((part) => part.trim().toLowerCase())
}

/** The value of `property` in the rule whose selector is exactly `selector`. */
export function styleValue(rules: readonly CssRule[], selector: string, property: string): string | null {
  const wanted = selector.trim().toLowerCase()
  for (const rule of rules) {
    if (!selectorParts(rule.selector).includes(wanted)) continue
    const value = declarationValue(rule.declarations, property)
    if (value !== null) return value
  }
  return null
}

/** The same, for the rule that targets `.className` on its own. */
export function classStyleValue(
  rules: readonly CssRule[],
  className: string,
  property: string,
): string | null {
  return styleValue(rules, `.${className}`, property)
}

/** Every class name that appears as a selector. */
export function selectorClasses(rules: readonly CssRule[]): string[] {
  const classes = new Set<string>()
  for (const rule of rules) {
    for (const part of selectorParts(rule.selector)) {
      for (const match of part.matchAll(/\.([a-zA-Z][\w-]*)/g)) {
        if (match[1]) classes.add(match[1])
      }
    }
  }
  return [...classes]
}

// ---------- JavaScript ----------

export function callsFunction(nodes: readonly AstNode[], name: string): boolean {
  return nodes.some((node) => node.type === 'CallExpression' && callName(node) === name)
}

/** How many times the tab calls a function, which is how a count is checked. */
export function callCount(nodes: readonly AstNode[], name: string): number {
  return nodes.filter((node) => node.type === 'CallExpression' && callName(node) === name).length
}

export function hasMemberProperty(nodes: readonly AstNode[], property: string): boolean {
  return nodes.some((node) => propertyName(node) === property)
}

/** `x.textContent = …`, not a mere read of it. */
export function assignsProperty(nodes: readonly AstNode[], property: string): boolean {
  return nodes.some((node) => {
    if (node.type !== 'AssignmentExpression') return false
    return propertyName(child(node, 'left')) === property
  })
}

export function declaresWith(nodes: readonly AstNode[], kind: 'let' | 'const' | 'var'): boolean {
  return nodes.some((node) => node.type === 'VariableDeclaration' && node.kind === kind)
}

export function declaredFunctionNames(nodes: readonly AstNode[]): string[] {
  const names: string[] = []
  for (const node of nodes) {
    if (node.type !== 'FunctionDeclaration') continue
    const name = identifierName(child(node, 'id'))
    if (name) names.push(name)
  }
  return names
}

export function hasFunctionWithReturn(nodes: readonly AstNode[]): boolean {
  const returns = nodes.filter((node) => node.type === 'ReturnStatement' && child(node, 'argument'))
  return nodes.some((node) => {
    if (!FUNCTION_NODES.has(node.type)) return false
    const body = child(node, 'body')
    if (!body || body.type !== 'BlockStatement') return false
    return returns.some((statement) => statement.start > body.start && statement.end < body.end)
  })
}

/** The largest number of parameters any function in the tab declares. */
export function parametersUsed(nodes: readonly AstNode[]): number {
  let most = 0
  for (const node of nodes) {
    if (!FUNCTION_NODES.has(node.type)) continue
    most = Math.max(most, list(node, 'params').length)
  }
  return most
}

/** `===` or `!==` — the comparison a beginner is being asked to reach for. */
export function hasStrictComparison(nodes: readonly AstNode[]): boolean {
  return nodes.some((node) => {
    if (node.type !== 'BinaryExpression') return false
    return node.operator === '===' || node.operator === '!=='
  })
}

/** An `if` that has an `else` (an `else if` also counts: it is a nested `if`). */
export function hasIfWithElse(nodes: readonly AstNode[]): boolean {
  return nodes.some((node) => node.type === 'IfStatement' && child(node, 'alternate'))
}

export function hasLoop(nodes: readonly AstNode[]): boolean {
  return (
    nodes.some((node) => LOOP_NODES.has(node.type)) ||
    callsFunction(nodes, 'forEach') ||
    callsFunction(nodes, 'map')
  )
}

export function hasArrayOf(nodes: readonly AstNode[], minimum: number): boolean {
  return nodes.some((node) => node.type === 'ArrayExpression' && list(node, 'elements').length >= minimum)
}

/** `count + 1`, `count++`, `count += 1` — a tally that moves. */
export function addsOne(nodes: readonly AstNode[]): boolean {
  return nodes.some((node) => {
    if (node.type === 'UpdateExpression') return node.operator === '++' || node.operator === '--'
    if (node.type !== 'AssignmentExpression') return false
    if (node.operator === '+=' || node.operator === '-=') return true
    if (node.operator !== '=') return false
    const right = child(node, 'right')
    if (!right || right.type !== 'BinaryExpression') return false
    if (right.operator !== '+' && right.operator !== '-') return false
    return [child(right, 'left'), child(right, 'right')].some((side) => side?.type === 'Literal')
  })
}

export function stringLiterals(nodes: readonly AstNode[]): string[] {
  return nodes
    .filter((node) => node.type === 'Literal')
    .map((node) => node.value)
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
}

/** Anything that makes the page longer: a new element, or written markup. */
export function growsThePage(nodes: readonly AstNode[]): boolean {
  return (
    callsFunction(nodes, 'createElement') ||
    callsFunction(nodes, 'appendChild') ||
    callsFunction(nodes, 'append') ||
    callsFunction(nodes, 'insertAdjacentHTML') ||
    assignsProperty(nodes, 'innerHTML') ||
    nodes.some(
      (node) =>
        node.type === 'AssignmentExpression' &&
        node.operator === '+=' &&
        propertyName(child(node, 'left')) === 'innerHTML',
    )
  )
}
