import { bootstrapSource } from './bootstrap'
import { DEFAULT_LIMITS, instrumentLoops, type GuardLimits, type ParseProblem } from './loopGuard'

/**
 * Builds the document that runs inside the preview iframe.
 *
 * The frame is sandboxed with `allow-scripts` and nothing else, so it has an
 * opaque origin: it cannot read the parent document, the parent's storage, or
 * the API key that lives there.
 *
 * Player HTML is parsed in an inert document first (DOMParser never runs
 * scripts or loads images). That gives us three fixes the markup alone cannot
 * give:
 *   - inline <script> blocks are lifted out and sent through the loop guard;
 *   - inline `onclick="..."` and friends are parsed as function bodies and
 *     guarded too, because the browser would otherwise compile them itself;
 *   - `javascript:` links (and data: URLs that hold a document) are removed,
 *     since code inside a URL cannot be seen by the guard at all.
 */

export interface SourceFiles {
  html: string
  css: string
  js: string
}

export interface BuildOptions {
  nonce: string
  limits?: GuardLimits
  /**
   * False only from the development harness, which needs one genuinely
   * unguarded page to prove the frozen-frame recovery works. Never false in
   * shipped code.
   */
  guardLoops?: boolean
}

export interface CompiledSandbox {
  srcdoc: string
  /** Loops that received a guard call. */
  loops: number
  /** catch/finally blocks that now rethrow a halted guard. */
  tryGuards: number
  /** Inline scripts lifted out of the HTML tab. */
  inlineScripts: number
  /** Inline event handlers that were instrumented. */
  handlers: number
  /** Executable URLs removed from the markup. */
  blockedUrls: number
  parseError: ParseProblem | null
}

/** Defaults for the frame: readable paper, so an unstyled page is not ugly. */
const PREVIEW_BASE_CSS = `
:root { color-scheme: light; }
html, body { margin: 0; }
body {
  min-height: 100vh;
  padding: 18px;
  background: #fdf9f0;
  color: #241b3f;
  font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
  font-size: 17px;
  line-height: 1.55;
}
h1 { font-size: 1.7rem; line-height: 1.2; }
h2 { font-size: 1.35rem; }
button, input, select, textarea { font: inherit; }
`

export const BLANK_SRCDOC =
  '<!doctype html><html><head><meta charset="utf-8"><title>Preview</title></head><body></body></html>'

/** A `</script>` inside a string must not close the tag we are building. */
function escapeScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script')
}

function escapeStyle(code: string): string {
  return code.replace(/<\/style/gi, '<\\/style')
}

/** `onclick`, `onload`, `ontouchstart`… but not an attribute merely starting with "on". */
const HANDLER_ATTRIBUTE = /^on[a-z]{3,}$/i

/** Attributes a browser resolves as a URL when clicked, loaded or submitted. */
const URL_ATTRIBUTES = new Set(['href', 'src', 'action', 'formaction', 'xlink:href', 'data'])

function isExecutableUrl(value: string): boolean {
  // Browsers ignore whitespace and control characters inside a scheme, so
  // `java\tscript:` is still a script URL. Normalise before looking.
  const normalized = value.replace(/[\s\u0000-\u001f\u007f]+/g, '').toLowerCase()
  return (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('data:text/html') ||
    normalized.startsWith('data:application/xhtml') ||
    normalized.startsWith('data:text/javascript') ||
    normalized.startsWith('data:application/javascript')
  )
}

interface PreparedHtml {
  bodyHtml: string
  headHtml: string
  scripts: string[]
  handlers: number
  blockedUrls: number
}

function prepareHtml(html: string, guardLoops: boolean): PreparedHtml {
  if (!html.trim()) {
    return { bodyHtml: '', headHtml: '', scripts: [], handlers: 0, blockedUrls: 0 }
  }

  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const scripts: string[] = []
  let handlers = 0
  let blockedUrls = 0

  // Inline scripts are lifted out so they can be instrumented. Scripts with a
  // src are left alone: they are someone else's file, and they still load.
  for (const element of Array.from(parsed.querySelectorAll('script'))) {
    if (element.hasAttribute('src')) continue
    const code = element.textContent ?? ''
    element.remove()
    if (code.trim()) scripts.push(code)
  }

  if (guardLoops) {
    for (const element of Array.from(parsed.querySelectorAll('*'))) {
      for (const attribute of Array.from(element.attributes)) {
        const name = attribute.name.toLowerCase()

        if (URL_ATTRIBUTES.has(name) && isExecutableUrl(attribute.value)) {
          element.removeAttribute(attribute.name)
          blockedUrls += 1
          continue
        }

        if (!HANDLER_ATTRIBUTE.test(name)) continue

        const result = instrumentLoops(attribute.value, { asFunctionBody: true })
        // A handler we cannot parse is left exactly as written: the browser
        // will report its own syntax error, which the console translates.
        if (!result.ok) continue
        element.setAttribute(attribute.name, result.code)
        handlers += 1
      }
    }
  }

  return {
    bodyHtml: parsed.body ? parsed.body.innerHTML : '',
    headHtml: parsed.head ? parsed.head.innerHTML : '',
    scripts,
    handlers,
    blockedUrls,
  }
}

export function buildSandboxDocument(files: SourceFiles, options: BuildOptions): CompiledSandbox {
  const limits = options.limits ?? DEFAULT_LIMITS
  const guardLoops = options.guardLoops !== false
  const prepared = prepareHtml(files.html ?? '', guardLoops)

  const sources = [...prepared.scripts, files.js ?? ''].filter((source) => source.trim().length > 0)

  const compiled: string[] = []
  let loops = 0
  let tryGuards = 0
  let parseError: ParseProblem | null = null

  for (const source of sources) {
    if (!guardLoops) {
      compiled.push(source)
      continue
    }
    const result = instrumentLoops(source)
    loops += result.loops
    tryGuards += result.tryGuards
    if (!result.ok && result.parseError && !parseError) {
      parseError = result.parseError
    }
    compiled.push(result.code)
  }

  const bootstrap = bootstrapSource({
    nonce: options.nonce,
    maxSteps: limits.maxSteps,
    maxMs: limits.maxMs,
    maxTimerCallbacks: limits.maxTimerCallbacks,
  })

  const parts = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<style>${PREVIEW_BASE_CSS}</style>`,
    prepared.headHtml,
    `<style>${escapeStyle(files.css ?? '')}</style>`,
    `<script>${escapeScript(bootstrap)}</script>`,
    '</head>',
    '<body>',
    prepared.bodyHtml,
    ...compiled.map((code) => `<script>${escapeScript(code)}</script>`),
    '<script>if (window.__qtc) { window.__qtc.done(); }</script>',
    '</body>',
    '</html>',
  ]

  return {
    srcdoc: parts.join('\n'),
    loops,
    tryGuards,
    inlineScripts: prepared.scripts.length,
    handlers: prepared.handlers,
    blockedUrls: prepared.blockedUrls,
    parseError,
  }
}
