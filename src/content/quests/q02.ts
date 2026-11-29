import { countTag, textsOf, unclosedTags } from './checks'
import type { Quest } from './types'

export const q02: Quest = {
  id: 'q02',
  number: 2,
  title: 'The Hall of Records',
  seal: 'Chronicler',
  concept: '<p>, <h2>, <ul> and <li>',
  story: `The keep remembers its deeds in a ledger, and a ledger is a list. The Chronicler will not write prose for you: three lines, one deed each, and a heading above them to say what the shelf is for.

She has, she notes, been waiting since the last reign.`,
  task: 'Add an <h2> above a <ul> that holds three <li> deeds.',
  hints: [
    'A list is <ul> wrapped around its <li> lines — the <ul> opens before the first deed and closes after the last.',
    'The <h2> goes outside the list. A title, not a fourth entry.',
  ],
  starter: {
    html: `<h1>The Hall of Records</h1>
<p>The shelf is empty. The Chronicler waits with a quill.</p>
`,
    css: `body {
  padding: 2rem;
  color: #241b3f;
}

p {
  color: #3a2f5c;
}
`,
    js: '',
  },
  checks: [
    {
      id: 'subheading',
      label: 'There is an <h2> to say what is listed.',
      test: ({ html }) => countTag(html, 'h2') >= 1,
    },
    {
      id: 'list',
      label: 'The deeds are in a <ul>.',
      test: ({ html }) => countTag(html, 'ul') >= 1,
    },
    {
      id: 'three',
      label: 'Three <li> entries, each with words in it.',
      test: ({ html }) => textsOf(html, 'li').filter((text) => text.trim().length > 0).length >= 3,
    },
    {
      id: 'closed',
      label: 'Every tag you opened is closed again.',
      test: ({ files }) => unclosedTags(files.html).length === 0,
    },
  ],
}
