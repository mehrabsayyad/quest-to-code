import type { SourceFiles } from '../engine/sandbox'

/**
 * Development harness, never part of the interface.
 *
 * `npm run dev` and a hash (`#demo-swallow`) or query (`?demo=swallow`) choose a
 * page to run, so each guard path can be checked in a real browser without
 * typing into the editor or overwriting a draft. The switch is off in the
 * shipped build: see DEMOS_ENABLED in Bench.
 */
export interface DemoScenario {
  files: SourceFiles
  /** False only for the one page that must NOT be guarded. */
  guardLoops: boolean
}

export const DEMO_SCENARIOS: Record<string, DemoScenario> = {
  /** Plain endless loop: the guard itself should stop it. */
  freeze: {
    guardLoops: true,
    files: {
      html: '<h1>Freeze test</h1>\n<p>If you can still read this, the guard held.</p>',
      css: 'h1 { color: #7c2033; }',
      js: 'let turns = 0\n\nwhile (true) {\n  turns = turns + 1\n}\n',
    },
  },

  /** A loop that catches everything and tries to carry on spinning. */
  swallow: {
    guardLoops: true,
    files: {
      html: '<h1>Swallow test</h1>\n<p>The guard should still win.</p>',
      css: 'h1 { color: #7c2033; }',
      js: `try {
  while (true) {
    try {
      while (true) {
        // the inner loop is stopped first
      }
    } catch (inner) {
      // swallowed on purpose
    }
  }
} catch (outer) {
  console.log('the outer catch swallowed the guard error')
}
`,
    },
  },

  /** The loop lives in an inline onclick attribute, not in the JavaScript tab. */
  handler: {
    guardLoops: true,
    files: {
      html: `<h1>Inline handler test</h1>
<p>Click the trap. The loop is written inside the attribute, where the JavaScript tab cannot see it.</p>
<button id="trap" onclick="let turns = 0; while (true) { turns = turns + 1 }">Click the trap</button>`,
      css: 'h1 { color: #7c2033; }',
      js: "console.log('handler demo ready')\n",
    },
  },

  /** A javascript: URL: no parser can see inside it, so it must be removed. */
  url: {
    guardLoops: true,
    files: {
      html: `<h1>javascript: URL test</h1>
<p>Click the trap. Its href carries a loop that the guard could never see, so the link is stripped instead.</p>
<a id="trap" href="javascript:while(true){}">Click the trap</a>`,
      css: 'h1 { color: #7c2033; }',
      js: '',
    },
  },

  /**
   * Deliberately unguarded: the handler is built at run time, where build-time
   * parsing cannot reach it. This exists to prove the frozen-frame recovery.
   *
   * The loop is *bounded* on purpose: six seconds of busy-waiting instead of
   * forever. That is long enough to see whether the parent page keeps
   * responding (and whether "Break the spell" works) while the frame is stuck,
   * and short enough that it can never hang a review browser for good.
   */
  unguarded: {
    guardLoops: false,
    files: {
      html: '<h1>Unguarded freeze test</h1>\n<p>Click the trap. The frame should stall for six seconds.</p>',
      css: 'h1 { color: #7c2033; }',
      js: `document.body.insertAdjacentHTML(
  'beforeend',
  '<button id="trap" onclick="const start = Date.now(); while (Date.now() - start < 6000) {}">Click the trap (stalls 6s)</button>',
)
`,
    },
  },
}

/** Read the scenario from `?demo=name` or `#demo-name`; null when absent. */
export function readDemoScenario(): DemoScenario | null {
  if (typeof window === 'undefined') return null

  const fromQuery = new URLSearchParams(window.location.search).get('demo')
  if (fromQuery && DEMO_SCENARIOS[fromQuery]) return DEMO_SCENARIOS[fromQuery]

  const hash = window.location.hash.replace(/^#/, '')
  const name = hash.startsWith('demo=') ? hash.slice(5) : hash.startsWith('demo-') ? hash.slice(5) : ''
  return name && DEMO_SCENARIOS[name] ? DEMO_SCENARIOS[name] : null
}
