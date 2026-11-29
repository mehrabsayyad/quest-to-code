import { callsFunction, declaredFunctionNames, hasFunctionWithReturn, parametersUsed } from './checks'
import type { Quest } from './types'

export const q06: Quest = {
  id: 'q06',
  number: 6,
  title: "The Scribe's Formulas",
  seal: 'Loremaster',
  concept: 'Functions: declaring, calling, parameters, return',
  story: `A formula is one job written once and used as often as the keep needs it. The scribe has three of them, all for ink, and refuses to explain the second one.

You write a function once: a name, a parameter in brackets, a body. It does nothing until you call it. What it hands back is what it returns.`,
  lesson: `A function is one job, written once and given a name: function compose(name) { … }. The name in the brackets is a parameter — the hole where a value goes in. It is not filled yet; it is filled each time you use the function.

return is what the function hands back. A function with no return still works, but it hands back nothing, and nothing is hard to write onto a page.

A function does nothing until it is called. compose("Aldric") is the call, and it is the brackets that run it: written and never called, a formula stays in the drawer.`,
  task: 'Write a function that takes at least one parameter and returns a line of text, then call it.',
  hints: [
    'function compose(name) { return "Deed of " + name } — the parameter is the hole in the formula, the return is what comes out.',
    'A function that is declared but never called is a formula still in the drawer. Call it on a line of its own.',
  ],
  starter: {
    html: `<h1>The Scribe's Desk</h1>
<p id="line">No formula has been written yet.</p>
`,
    css: `body {
  padding: 2rem;
  color: #241b3f;
}
`,
    js: `// One job, written once, used as often as you like.
const line = document.querySelector('#line')
`,
  },
  checks: [
    {
      id: 'declared',
      label: 'You wrote your own function.',
      test: ({ js }) => declaredFunctionNames(js).length >= 1,
    },
    {
      id: 'parameter',
      label: 'It takes at least one parameter.',
      test: ({ js }) => parametersUsed(js) >= 1,
    },
    {
      id: 'returns',
      label: 'It returns a value with return.',
      test: ({ js }) => hasFunctionWithReturn(js),
    },
    {
      id: 'called',
      label: 'You called your function, so it actually runs.',
      test: ({ js }) =>
        declaredFunctionNames(js).some((name) => callsFunction(js, name)),
    },
  ],
}
