import { callsFunction, hasMemberProperty, stringLiterals } from './checks'
import type { Quest } from './types'

export const q10: Quest = {
  id: 'q10',
  number: 10,
  title: 'The Everlist',
  seal: 'Knight-Architect',
  concept: 'Everything, together',
  story: `The keep keeps one list that matters: what is to be done. It has been a slate, a boy with a good memory, and once a chicken. Now it is yours.

Nothing in this one is new. An input, a button, a click, a new element, and a list that grows. That is the whole of it — which is what the Knight-Architect said about the keep itself, and was, on the whole, right.`,
  lesson: `Nothing here is new; what is new is the order. One click, and inside it four things happen in a row: read the box, make an element, fill it, put it on the page.

document.createElement("li") makes an element that belongs to no page yet — it exists, and nobody can see it. list.appendChild(element) is the step that puts it into the list, and forgetting it is the oldest bug in this quest.

entry.value = "" afterwards empties the box, so the next deed does not arrive with the last one still in front of it.`,
  task: 'Build the list: a click on the button takes what is typed in the input and adds it to the <ul> as a new <li>.',
  hints: [
    'document.createElement("li") makes the element but puts it nowhere. appendChild is the step that puts it on the page, and forgetting it is the classic bug.',
    'Read entry.value inside the click — the box is empty when the page loads. Then clear it: entry.value = "" leaves it ready for the next deed.',
  ],
  starter: {
    html: `<h1>The Everlist</h1>
<p>Every deed, written down, struck through when done.</p>

<input id="entry" placeholder="A new deed" />
<button id="add">Enter it in the list</button>

<ul id="list"></ul>
`,
    css: `body {
  padding: 2rem;
  color: #241b3f;
}

input {
  border: 1px solid #241b3f;
  padding: 0.3rem 0.5rem;
}

button {
  border: 1px solid #241b3f;
  background: #f5eddd;
  padding: 0.4rem 0.9rem;
}

#list li {
  padding: 0.15rem 0;
  border-bottom: 1px dotted #241b3f;
}
`,
    js: `const entry = document.querySelector('#entry')
const add = document.querySelector('#add')
const list = document.querySelector('#list')
`,
  },
  checks: [
    {
      id: 'click',
      label: 'Your code listens for the button to be clicked.',
      test: ({ js }) =>
        callsFunction(js, 'addEventListener') && stringLiterals(js).includes('click'),
    },
    {
      id: 'value',
      label: 'It reads the typed deed from the input.',
      test: ({ js }) => hasMemberProperty(js, 'value'),
    },
    {
      id: 'element',
      label: 'A new element is created for the deed.',
      test: ({ js }) => callsFunction(js, 'createElement'),
    },
    {
      id: 'append',
      label: 'That element is put into the list with appendChild.',
      test: ({ js }) => callsFunction(js, 'appendChild'),
    },
  ],
}
