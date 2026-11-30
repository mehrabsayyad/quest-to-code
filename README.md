# Quest to Code

Learn HTML, CSS and JavaScript through medieval office quests: the knight at the
retro computer, missions instead of lessons, bugs as monsters, and an old scribe
who guides rather than solves.

Progress, drafts and settings live in the browser only. There is no backend.
The scribe — the mentor who answers questions — is asked at a base URL the player
gives, with a key the player gives, straight from the tab.

## Stack

- React 19 + TypeScript + Vite (no router library, no CSS framework)
- CodeMirror 6 for the editor
- Acorn for the loop guard that instruments the player's JavaScript
- The scribe speaks the OpenAI chat API with `fetch`: no SDK, no proxy
- No runtime dependency on external services; fonts are vendored

## Scripts

| Command           | What it does                                        |
| ----------------- | --------------------------------------------------- |
| `npm run dev`     | Vite dev server                                     |
| `npm run build`   | Typecheck, test, then build into `dist/`            |
| `npm run preview` | Serve the production build locally                  |
| `npm run typecheck` | `tsc --noEmit`                                    |
| `npm run test`    | Run the tests once                                  |

The production build runs the typecheck and the tests before Vite, so neither a
type error nor a broken check can reach the browser. The tests read what can be
read without a page: the loop guard, the check toolbox, the scribe's address and
briefing, and the content itself. Anything that needs a rendered page — focus,
scrolling, a live answer — is checked by hand.

## Build stages

1. **Editor and preview** — layout, editor, sandboxed preview, console, loop
   guard, autosave. *(done)*
2. **Learning path** — the threshold before the quests, ten quests, static
   checks, seals, progress. *(done)*
3. **The scribe** — settings screen and streaming mentor. *(done)*
   Project storage and single-file export are still to come.
4. **Visual polish** — the illustration at the idle preview, hatched paper, the
   site icon, sheets that keep the keyboard inside them, touch-sized controls,
   and a contrast and motion audit. *(done)*

## Layout

```
src/
  ai/        the scribe: its settings, its briefing, the streaming request
  content/   the threshold before the quests, then ten quests and their checks
  engine/    sandbox document, postMessage protocol, loop guard, console
  i18n/      every user-facing string, behind t()
  storage/   localStorage wrappers (a draft per target, progress, threshold, scribe)
  styles/    design tokens, base styles, component, quest and scribe styles
  ui/        layout, quest band, threshold and index, editor, preview, console,
             the scribe, and the art (the crest, the illustration)
```

A quest's checks are static: they read the three ledgers with acorn and
DOMParser, never the running frame. See `docs/curriculum.md`.

Every quest also carries its idea in plain words — the `lesson` field, shown
above the task — because a task with no idea behind it is only a riddle.

## The threshold

Five steps come before quest 1, for a player who has never read a line of code:
a tag and the words between them, closing a tag, a CSS rule, `console.log`, and a
script that rewrites the page. They are not quests — no number, no seal — and they
share one draft, so the page grows from step to step. The threshold can be skipped,
and the index of quests offers it again. See `docs/curriculum.md`.

## The scribe

The mentor is a chat over the OpenAI chat API, called from the browser at the
base URL in its settings sheet: any address that answers it, hosted or a model on
the player's own machine. `/chat/completions` is called with `stream: true`, and
an address that ignores that and answers with one whole message is accepted too.

The key is the player's, never ours. There is no server that could hold it: it
lives in this browser — session storage unless the player asks for it to stay —
and is sent only to the address in the settings. An address must allow requests
from a page (CORS); one that refuses is indistinguishable from one out of reach,
because the browser does not tell a page which it was, and the error says both.

See `docs/curriculum.md` for the ten quests.
