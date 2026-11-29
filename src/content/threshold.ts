import {
  assignsProperty,
  callCount,
  countTag,
  styleValue,
  textOfTag,
  unclosedTags,
} from './quests/checks'
import type { DraftFiles, QuestCheck } from './quests/types'

/**
 * The threshold: five steps between a blank page and the first quest.
 *
 * A beginner who has never seen a tag cannot be handed "Tags: opening, closing,
 * nesting" with a task and be expected to begin. These five steps teach only the
 * bench and four words — tag, style, script, console — and each one is a small
 * change to one page, checked the same way a quest's checks are.
 *
 * They are not quests: no number, no seal, and the index of ten does not list
 * them. The five share a single draft on purpose — the page grows from step to
 * step, so what was written in the step before is still there when the next one
 * opens, and the last step is a page the player wrote half of.
 */

const STARTER_HEADING = 'The gate of the keep'
const STARTER_COLOUR = '#3a2f5c'

/** The one draft all five steps write into. */
export const THRESHOLD_DRAFT_ID = 'threshold'

export const THRESHOLD_STARTER: DraftFiles = {
  html: `<h1>The gate of the keep</h1>
<p>Nobody has come through it in years.</p>
`,
  css: `body {
  padding: 2rem;
}

p {
  color: #3a2f5c;
}
`,
  js: `console.log('The gate is quiet.')
`,
}

export interface ThresholdStep {
  /** This step's own name, for keys and for the hints of one step only. */
  id: string
  title: string
  /** The step in a handful of words, under the title. */
  concept: string
  /** The idea, for someone who has never read a line of code. */
  lesson: string
  task: string
  hint: string
  /** Exactly one mark, checked statically like a quest's. */
  checks: readonly QuestCheck[]
}

export const THRESHOLD: readonly ThresholdStep[] = [
  {
    id: 't1',
    title: 'Words on a Page',
    concept: 'Tags, and the words between them',
    lesson: `A page is written as plain words. Anything inside angle brackets is an instruction to the browser: <h1> means "a heading, the largest one there is". The words between <h1> and </h1> are what a reader sees.

The editor already holds a page. The first line is your heading, and the words in it are yours to change.`,
    task: 'Change the words inside the <h1> so the heading says something of your own, then press Run and look above.',
    hint: 'Only the words change. The brackets and their h1 stay exactly as they are: <h1>Your words here</h1>.',
    checks: [
      {
        id: 'words',
        label: 'The heading says words of your own.',
        test: ({ html }) => {
          const text = textOfTag(html, 'h1').trim()
          return text !== '' && text !== STARTER_HEADING
        },
      },
    ],
  },
  {
    id: 't2',
    title: 'A Tag Is Closed Again',
    concept: 'Opening, closing, and why the browser forgives you',
    lesson: `Every tag that opens is closed again: <p> starts a paragraph, </p> ends it, and the slash is the whole difference. A paragraph is a block of ordinary words, smaller than a heading, and the one you will use most.

A page with a missing </p> still shows something, because the browser quietly repairs what it reads. That is why the mistake is easy to make and hard to see: nothing complains, and the words after it belong to the wrong line.`,
    task: 'Add a second paragraph under the first, opened and closed, saying something true about where you are. Then press Run.',
    hint: 'One line is enough: <p>Your sentence.</p>. The words go between the two tags, not inside the brackets.',
    checks: [
      {
        id: 'paragraph',
        label: 'A second paragraph, opened and closed.',
        test: ({ files, html }) =>
          countTag(html, 'p') >= 2 && unclosedTags(files.html).length === 0,
      },
    ],
  },
  {
    id: 't3',
    title: 'The Look Lives Elsewhere',
    concept: 'CSS: a rule that paints what it names',
    lesson: `The HTML tab says what is on the page; the CSS tab says what it looks like. The tab you are in matters only to the editor — the browser reads all three ledgers together, and paints the page from them.

A rule in CSS names what to paint (p, meaning every paragraph) and then paints it: color is the colour of the words, background-color the colour behind them.`,
    task: 'Open the CSS tab and give the paragraphs a colour of your own: in the p rule, change #3a2f5c to another colour, such as red, olive or teal. Press Run.',
    hint: 'Only the value after color: changes. The braces { } and the semicolon are part of the rule and stay where they are.',
    checks: [
      {
        id: 'colour',
        label: 'The paragraphs have a colour of your own.',
        test: ({ css }) => {
          const value = styleValue(css, 'p', 'color')
          if (value === null) return false
          return value.trim().toLowerCase().replace(/\s+/g, '') !== STARTER_COLOUR
        },
      },
    ],
  },
  {
    id: 't4',
    title: 'The Console Speaks',
    concept: 'console.log, and where a mistake is said out loud',
    lesson: `The panel under the preview is the console. When the code is wrong, the browser says there what it did not understand and on which line: nothing explodes, and the page stays where it was.

console.log writes a line there too, which is how you look at what the code is doing without drawing it on the page.`,
    task: 'Leave the line already in the JavaScript tab, and add a second console.log under it with a number in the brackets: console.log(42). Press Run, then read the console.',
    hint: 'Two lines, one under the other. The quotes in the first line are for words; a number needs none.',
    checks: [
      {
        id: 'logged',
        label: 'The console prints two lines.',
        test: ({ js }) => callCount(js, 'log') >= 2,
      },
    ],
  },
  {
    id: 't5',
    title: 'The Page Changes Itself',
    concept: 'JavaScript: finding an element and giving it new words',
    lesson: `Until now the page has been the page as it was written. The JavaScript tab is the page while it runs, and it may change it.

document.querySelector('h1') finds the one heading on the page, and .textContent = '…' gives it new words. The script runs after the page exists, which is why there is a heading there to be found.`,
    task: `Add one more line to the script, so the heading says something new: document.querySelector('h1').textContent = 'The gate is open.' Then press Run and watch the heading change.`,
    hint: 'Copy the line you were given and change only the words inside its quotes. The parentheses, the dot and the quotes stay as they are.',
    checks: [
      {
        id: 'rewritten',
        label: 'The script writes new words into the heading.',
        test: ({ js }) => assignsProperty(js, 'textContent'),
      },
    ],
  },
]
