import { countTag, countWords, textOfTag, unclosedTags } from './checks'
import type { Quest } from './types'

export const q01: Quest = {
  id: 'q01',
  number: 1,
  title: 'The First Inscription',
  seal: 'Scribe',
  concept: 'Tags: opening, closing, nesting',
  story: `The gate of the keep is bare. Every other door in the building announces itself on a sign, and yours says nothing at all — which the steward has now noticed twice, and mentioned once, at length.

An inscription is a tag: a name in angle brackets, closed the way it was opened.`,
  lesson: `You met this at the threshold, and it has a name. A tag is a name in angle brackets: <h1> opens a heading, </h1> closes it again, and the slash is the whole difference. Whatever sits between the two is what a reader sees; the tag itself is never shown.

Tags sit inside one another like boxes: <h1> and <p> both live inside the page, and each one closes before the next opens. A tag left open does not stop the page — the browser quietly repairs it, which is why it is worth looking for.`,
  task: 'Give the page a heading with an <h1> tag, and put the name of the keep inside it.',
  hints: [
    'A tag opens with <h1> and closes with </h1>. The words go between the two, not inside the brackets.',
    'Leave the <p> line as it is. One heading is the whole of this quest.',
  ],
  starter: {
    html: `<p>The gate of the keep is bare stone.</p>
<p>Nothing here has a name.</p>
`,
    css: `body {
  padding: 2rem;
}

p {
  color: #3a2f5c;
}
`,
    js: '',
  },
  checks: [
    {
      id: 'heading',
      label: 'The page has an <h1> heading.',
      test: ({ html }) => countTag(html, 'h1') >= 1,
    },
    {
      id: 'named',
      label: 'The heading is at least two words long.',
      test: ({ html }) => countWords(textOfTag(html, 'h1')) >= 2,
    },
    {
      id: 'closed',
      label: 'Every tag you opened is closed again.',
      test: ({ files }) => unclosedTags(files.html).length === 0,
    },
  ],
}
