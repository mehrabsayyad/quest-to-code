import { addsOne, assignsProperty, callsFunction, stringLiterals } from './checks'
import type { Quest } from './types'

export const q07: Quest = {
  id: 'q07',
  number: 7,
  title: 'The Gatehouse Bell',
  seal: 'Warden',
  concept: 'Events: addEventListener, the click, callbacks',
  story: `The Warden's problem is not the bell. The bell works. The problem is that nobody is standing next to it, and the Warden has other gates.

An event is the bell ringing. A listener is the instruction you leave behind: when this happens, do that. You hand the machine a function and go back to your desk; it will call you.`,
  lesson: `An event is something the page does: a click, a key pressed, a page finished loading. addEventListener is how you leave an instruction behind — when this happens, run this function.

The function you hand over is a callback. You do not run it; the page runs it, later, every time the event happens. That is why there are no brackets after its name: bell.addEventListener("click", ring) gives the function over, while ring() would run it once and give nothing.

Because the callback runs later, a value inside it must be read inside it. The count goes up in there, not once at the top where it would happen before anything was clicked.`,
  task: 'Listen for a click on the bell, count the rings in a let, and write the count into #news.',
  hints: [
    'bell.addEventListener("click", () => { … }) — the second thing is a function. Do not put brackets after it; you are handing it over, not calling it.',
    'rings = rings + 1 happens inside the callback. Outside it, the counter never moves.',
  ],
  starter: {
    html: `<h1>The Gatehouse</h1>
<p id="news">The bell has not been rung.</p>
<button id="bell">Ring the bell</button>
`,
    css: `body {
  padding: 2rem;
  color: #241b3f;
}

button {
  border: 1px solid #241b3f;
  background: #f5eddd;
  padding: 0.4rem 0.9rem;
}
`,
    js: `const bell = document.querySelector('#bell')
const news = document.querySelector('#news')

let rings = 0
`,
  },
  checks: [
    {
      id: 'listener',
      label: 'You added a listener to the bell.',
      test: ({ js }) => callsFunction(js, 'addEventListener'),
    },
    {
      id: 'click',
      label: 'The listener waits for a click.',
      test: ({ js }) => stringLiterals(js).includes('click'),
    },
    {
      id: 'count',
      label: 'The counter goes up by one each time.',
      test: ({ js }) => addsOne(js),
    },
    {
      id: 'write',
      label: 'The count is written into the page with .textContent.',
      test: ({ js }) => assignsProperty(js, 'textContent'),
    },
  ],
}
