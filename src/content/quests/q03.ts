import { hasClass, selectorClasses, styleValue } from './checks'
import type { Quest } from './types'

export const q03: Quest = {
  id: 'q03',
  number: 3,
  title: "The Sign Painter's Pigment",
  seal: 'Illuminator',
  concept: 'Selectors, color, background-color, classes',
  story: `The Sign Painter has left three pots of pigment on the bench and a note: a page with no colour is a page nobody reads. Then she left, which is the traditional way these things are taught.

Your CSS is the brush. A selector says what to paint; a class says "this part, wherever it moves".`,
  lesson: `A CSS rule has two halves: a selector that names what to paint, and a block of declarations that paints it. body names the page itself; h1 names every heading on it; .banner names whatever element carries class="banner".

The dot is what turns a name into a class, and it is the half of this quest that people forget. class="banner" in the HTML is written .banner in the CSS — same word, one dot, and it paints every element that carries it.

Two colours are worth keeping apart: color is the words themselves, background-color is what sits behind them.`,
  task: 'Paint the page: give the body a background colour, put a class on an element, and write a rule for that class.',
  hints: [
    'In the HTML a class looks like class="banner". In the CSS it is .banner — the dot is the whole trick, and forgetting it is the other whole trick.',
    'background-color: …; inside a rule colours that element. Inside body { } it colours the page.',
  ],
  starter: {
    html: `<h1>The Sign Painter's Shop</h1>
<p>Pigment, brush, and a page that is still the colour of nothing.</p>
`,
    css: `body {
  padding: 2rem;
  font-family: Georgia, serif;
}

h1 {
  font-size: 1.9rem;
}
`,
    js: '',
  },
  checks: [
    {
      id: 'body',
      label: 'The page itself has a background colour.',
      test: ({ css }) =>
        styleValue(css, 'body', 'background-color') !== null ||
        styleValue(css, 'body', 'background') !== null,
    },
    {
      id: 'class',
      label: 'A class in your HTML is painted by a rule in your CSS.',
      test: ({ html, css }) =>
        selectorClasses(css).some((className) => hasClass(html, className)),
    },
    {
      id: 'heading',
      label: 'The heading has a colour of its own.',
      test: ({ css }) => styleValue(css, 'h1', 'color') !== null,
    },
  ],
}
