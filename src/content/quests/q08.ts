import { assignsProperty, hasIfWithElse, hasMemberProperty, hasStrictComparison } from './checks'
import type { Quest } from './types'

export const q08: Quest = {
  id: 'q08',
  number: 8,
  title: 'The Forked Path',
  seal: 'Judge',
  concept: 'Conditionals: if / else if / else, ===',
  story: `Two roads leave the gatehouse and only one of them is a road. The Judge's rule is short: a condition is a question the machine can answer yes or no, and every question here is asked with ===, never with the loose ==.

If the answer is yes, one thing happens. Otherwise, another. The machine will not decide for you, and it will not be flattered.`,
  lesson: `A condition is a question with two answers, true or false. === asks whether two values are the same, type and all, and here that is the only way to ask. == also compares, but it converts the types first, which is how a number quietly becomes a word and a gate lets in the wrong visitor.

if runs the block after it when the answer is true; else runs when it is not. else if is a second question, asked only when the first was false.

A block runs at the moment the page reads it. The text a visitor types is in input.value, and it is empty when the page loads — read it inside the click, when there is something in the box, never once at the top.`,
  task: 'Read the visitor\'s name from the input, decide with an if and an else, and write the verdict into #verdict.',
  hints: [
    'if (name === "Aldric") { … } else { … } — the comparison is three equals signs. Two compares after converting types, which is how surprises get in.',
    'The typed text lives in input.value. Read it inside the click, not once at the top, or you will always judge the empty box.',
  ],
  starter: {
    html: `<h1>The Gate</h1>

<label for="visitor">Name, traveller</label>
<input id="visitor" />
<button id="ask">Ask the gate</button>

<p id="verdict">The gate waits.</p>
`,
    css: `body {
  padding: 2rem;
  color: #241b3f;
}

input {
  border: 1px solid #241b3f;
  padding: 0.3rem 0.5rem;
}
`,
    js: `const visitor = document.querySelector('#visitor')
const ask = document.querySelector('#ask')
const verdict = document.querySelector('#verdict')
`,
  },
  checks: [
    {
      id: 'strict',
      label: 'You compared with === (or !==).',
      test: ({ js }) => hasStrictComparison(js),
    },
    {
      id: 'else',
      label: 'There is an else, so the other path is taken too.',
      test: ({ js }) => hasIfWithElse(js),
    },
    {
      id: 'value',
      label: "You read what the traveller typed, from the input's .value.",
      test: ({ js }) => hasMemberProperty(js, 'value'),
    },
    {
      id: 'verdict',
      label: 'The verdict is written into the page.',
      test: ({ js }) => assignsProperty(js, 'textContent'),
    },
  ],
}
