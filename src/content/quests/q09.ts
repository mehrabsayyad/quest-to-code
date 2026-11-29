import { growsThePage, hasArrayOf, hasLoop } from './checks'
import type { Quest } from './types'

export const q09: Quest = {
  id: 'q09',
  number: 9,
  title: 'The Turning Wheel',
  seal: 'Wheelwright',
  concept: 'Loops: for, while, arrays, forEach',
  story: `Three deeds. Three lines. Written by hand that is a page; written a hundred times it is a life wasted, which is what the Wheelwright says before every wheel.

An array holds the deeds in order. A loop walks them: one turn per item, the same instruction each time. This is also the first place a careless loop can freeze the page — the machine has a guard for that, and it will tell you when it trips.`,
  task: 'Put the deeds in an array and let a loop write one row into the #ledger list for each of them.',
  hints: [
    'The array is ["Sharpen the quill", "Feed the machine", "Answer the bell"] — square brackets, commas between the items.',
    'Inside the loop, build the row and put it on the page: ledger.innerHTML += "<li>" + deed + "</li>" works, and createElement with appendChild is the tidier way.',
  ],
  starter: {
    html: `<h1>The Deeds Ledger</h1>
<p>The page has no rows. The wheel has not turned.</p>

<ul id="ledger"></ul>
`,
    css: `body {
  padding: 2rem;
  color: #241b3f;
}

#ledger {
  padding-left: 1.2rem;
}
`,
    js: `const ledger = document.querySelector('#ledger')

// Three deeds, in order. An array keeps them that way.
`,
  },
  checks: [
    {
      id: 'array',
      label: 'The deeds are in an array of three.',
      test: ({ js }) => hasArrayOf(js, 3),
    },
    {
      id: 'loop',
      label: 'A loop walks them: for, while or forEach.',
      test: ({ js }) => hasLoop(js),
    },
    {
      id: 'rows',
      label: 'Each turn puts something new into the page.',
      test: ({ js }) => growsThePage(js),
    },
  ],
}
