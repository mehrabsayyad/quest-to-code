import { parse } from 'acorn'

/**
 * The loop guard.
 *
 * A sandboxed iframe is not guaranteed its own thread: in some browsers a
 * `while (true) {}` in the frame stalls the whole tab, and no amount of
 * parent-side watchdogging can save it. So the protection has to live in the
 * code itself.
 *
 * We parse with acorn (a real JavaScript parser, not a regex) so that every
 * `for`, `for...in`, `for...of`, `while` and `do...while` is found — including
 * ones nested in functions, callbacks and inline event handlers — and so that
 * identifiers inside strings and comments are never mistaken for loops.
 *
 * Two rules make the guard impossible to swallow:
 *
 * 1. The guard call is inserted as the *first* statement of the loop body,
 *    before anything the player wrote, so a `try` inside the body cannot catch
 *    it. A bare-statement body is wrapped in braces first, so the guard cannot
 *    change which statement belongs to the loop.
 * 2. Every `catch` and `finally` block begins with `__qtc.rethrowIfHalted()`,
 *    which throws the guard's error again once a run has been stopped. An error
 *    can be caught once, but the next handler raises it again, so a script
 *    cannot hide a trip and carry on spinning.
 *
 * The transform is *insertion only*: it never re-prints the AST, so the
 * player's indentation, comments and line numbers survive, which keeps the
 * error line numbers the browser reports meaningful.
 */

export interface GuardLimits {
  /** Iterations allowed before the guard fires. */
  maxSteps: number
  /** Milliseconds a single burst may run before the guard fires. */
  maxMs: number
  /** Timer callbacks allowed per second. */
  maxTimerCallbacks: number
}

export const DEFAULT_LIMITS: GuardLimits = {
  maxSteps: 2_000_000,
  maxMs: 600,
  maxTimerCallbacks: 250,
}

export interface ParseProblem {
  message: string
  line: number
  column: number
}

export interface InstrumentOptions {
  /**
   * Parse the source as an inline event-handler body, where a top-level
   * `return` is legal (`onclick="return false"`).
   */
  asFunctionBody?: boolean
  /** Skip the catch/finally rethrow. Off by default. */
  withoutTryGuards?: boolean
}

export interface InstrumentResult {
  /** Code to run: the original source, or the original with guards inserted. */
  code: string
  /** How many loops were guarded. */
  loops: number
  /** How many catch/finally blocks now rethrow a halted guard. */
  tryGuards: number
  /** False when acorn could not parse the source; `code` is then untouched. */
  ok: boolean
  parseError?: ParseProblem
}

interface AstNode {
  type: string
  start: number
  end: number
  body?: AstNode
  finalizer?: AstNode
  param?: AstNode | null
  name?: string
}

interface Edit {
  pos: number
  text: string
}

const STEP_CALL = '__qtc.step();'
const RETHROW_CALL = '__qtc.rethrowIfHalted();'

const LOOP_TYPES = new Set([
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
])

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

function toParseProblem(error: unknown): ParseProblem {
  const candidate = error as { message?: unknown; loc?: { line?: number; column?: number } }
  const raw = typeof candidate?.message === 'string' ? candidate.message : 'Unexpected token'
  const message = raw.replace(/\s*\(\d+:\d+\)\s*$/, '')
  return {
    message,
    line: candidate?.loc?.line ?? 1,
    column: (candidate?.loc?.column ?? 0) + 1,
  }
}

export function instrumentLoops(
  source: string,
  options: InstrumentOptions = {},
): InstrumentResult {
  if (!source.trim()) {
    return { code: source, loops: 0, tryGuards: 0, ok: true }
  }

  let ast: unknown
  try {
    ast = parse(source, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      allowHashBang: true,
      allowReturnOutsideFunction: options.asFunctionBody === true,
      locations: true,
    })
  } catch (error) {
    return { code: source, loops: 0, tryGuards: 0, ok: false, parseError: toParseProblem(error) }
  }

  const edits: Edit[] = []
  let loops = 0
  let tryGuards = 0

  walk(ast, (node) => {
    if (LOOP_TYPES.has(node.type)) {
      const body = node.body
      if (!body) return
      loops += 1
      if (body.type === 'BlockStatement') {
        edits.push({ pos: body.start + 1, text: STEP_CALL })
      } else {
        edits.push({ pos: body.start, text: '{' + STEP_CALL })
        edits.push({ pos: body.end, text: '}' })
      }
      return
    }

    if (options.withoutTryGuards) return

    if (node.type === 'CatchClause' && node.body && node.body.type === 'BlockStatement') {
      let caught = ''
      if (node.param?.type === 'Identifier' && typeof node.param.name === 'string') {
        caught = node.param.name
      } else if (!node.param) {
        // Optional catch binding: add a parameter so the guard can recognize a
        // caught stack-overflow error as well as its own halted state.
        source.startsWith('catch', node.start) &&
          edits.push({ pos: node.start + 5, text: ' (__qtcCaught)' })
        caught = '__qtcCaught'
      }
      const call = caught
        ? `__qtc.rethrowIfHalted(${caught});`
        : RETHROW_CALL
      edits.push({ pos: node.body.start + 1, text: call })
      tryGuards += 1
      return
    }

    if (node.type === 'TryStatement' && node.finalizer && node.finalizer.type === 'BlockStatement') {
      edits.push({ pos: node.finalizer.start + 1, text: RETHROW_CALL })
      tryGuards += 1
    }
  })

  if (edits.length === 0) {
    return { code: source, loops, tryGuards, ok: true }
  }

  edits.sort((a, b) => a.pos - b.pos)

  let output = ''
  let cursor = 0
  for (const edit of edits) {
    if (edit.pos < cursor) continue
    output += source.slice(cursor, edit.pos) + edit.text
    cursor = edit.pos
  }
  output += source.slice(cursor)

  return { code: output, loops, tryGuards, ok: true }
}
