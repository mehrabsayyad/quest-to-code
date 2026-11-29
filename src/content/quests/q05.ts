import { assignsProperty, callsFunction, declaresWith } from './checks'
import type { Quest } from './types'

export const q05: Quest = {
  id: 'q05',
  number: 5,
  title: 'Whispers to the Machine',
  seal: 'Familiar',
  concept: 'let, document.querySelector, textContent',
  story: `The machine in the corner has a mouth: document.querySelector. Speak the name of an element and it answers with the element itself, not a copy of it.

Whatever you set its .textContent to, the page will say instead. The first time this works it is unsettling. The second time it is a career.`,
  lesson: `let keeps a value under a name, and the name keeps it while the page is open: let heading = document.querySelector('#banner'). From then on, heading is that element — not a copy, the element itself.

document.querySelector asks the page for one element. Its argument is a CSS selector, the same language as the CSS tab: '#banner' means the element with id="banner", and the # is what says id.

Every element has .textContent: the words inside it. Reading it gives the words; writing to it replaces them, and the page changes while it runs.`,
  task: 'Keep a value in a let, find the #banner heading with document.querySelector, and change its .textContent from your code.',
  hints: [
    'document.querySelector("#banner") — the # means id, and the quotes are part of the string, not decoration.',
    'Hold it once, then use it: let heading = document.querySelector("#banner"), and on the next line heading.textContent = "The gate is awake".',
  ],
  starter: {
    html: `<h1 id="banner">The gate is silent</h1>
<p>The machine hums, waiting for a word.</p>
`,
    css: `body {
  padding: 2rem;
  color: #241b3f;
}

h1 {
  border-bottom: 2px solid #241b3f;
}
`,
    js: `// The machine is listening. Write below this line.
`,
  },
  checks: [
    {
      id: 'let',
      label: 'You kept something in a let.',
      test: ({ js }) => declaresWith(js, 'let'),
    },
    {
      id: 'query',
      label: 'You asked the machine for an element with document.querySelector.',
      test: ({ js }) => callsFunction(js, 'querySelector'),
    },
    {
      id: 'text',
      label: 'You set .textContent, so the page says something else.',
      test: ({ js }) => assignsProperty(js, 'textContent'),
    },
  ],
}
