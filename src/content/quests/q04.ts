import { classStyleValue } from './checks'
import type { Quest } from './types'

export const q04: Quest = {
  id: 'q04',
  number: 4,
  title: 'The Iron Frame',
  seal: 'Armourer',
  concept: 'The box model: padding, border, margin',
  story: `A card on a desk is not made of words. It is made of edges, and the Armourer will tell you that at length while holding a hammer for emphasis.

Padding is the space inside the frame. Border is the frame. Margin is the space it keeps from its neighbours — the armourer's real subject, he says, is respect.`,
  task: 'Give the .card in your HTML padding, a border, and a margin, so the card looks pressed into the page.',
  hints: [
    'Padding pushes the writing away from the frame; margin pushes the frame away from everything else.',
    'A border needs three parts: border: 1px solid #241b3f; — width, style, colour.',
  ],
  starter: {
    html: `<h1>The Armoury</h1>

<div class="card">
  <h2>One iron frame</h2>
  <p>Awaiting the smith's measurements.</p>
</div>
`,
    css: `body {
  padding: 2rem;
  color: #241b3f;
}

.card {
  background: #fdf9f0;
}
`,
    js: '',
  },
  checks: [
    {
      id: 'padding',
      label: 'The card has padding inside it.',
      test: ({ css }) => classStyleValue(css, 'card', 'padding') !== null,
    },
    {
      id: 'border',
      label: 'The card has a border.',
      test: ({ css }) => classStyleValue(css, 'card', 'border') !== null,
    },
    {
      id: 'margin',
      label: 'The card keeps a margin around itself.',
      test: ({ css }) => classStyleValue(css, 'card', 'margin') !== null,
    },
  ],
}
