# Quest to Code

Learn HTML, CSS and JavaScript through medieval office quests: the knight at the
retro computer, missions instead of lessons, bugs as monsters, and an old scribe
who guides rather than solves.

Progress, drafts and settings live in the browser only. There is no backend.

## Stack

- React 19 + TypeScript + Vite (no router library, no CSS framework)
- CodeMirror 6 for the editor
- Acorn for the loop guard that instruments the player's JavaScript
- No runtime dependency on external services; fonts are vendored

## Scripts

| Command           | What it does                          |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Vite dev server                       |
| `npm run build`   | Production build into `dist/`         |
| `npm run preview` | Serve the production build locally    |
| `npm run typecheck` | `tsc --noEmit`                      |

## Build stages

1. **Editor and preview** — layout, editor, sandboxed preview, console, loop
   guard, autosave. *(done)*
2. Quest system — content model, 10 quests, automatic checks, seals, progress.
   *(current)*
3. AI mentor and Workshop — settings screen, streaming mentor, project storage,
   single-file export.
4. Visual polish — woodcut art, knight, hatching, responsive and accessibility
   pass.

## Layout

```
src/
  content/   quests: ten quests, their prose, their static checks
  engine/    sandbox document, postMessage protocol, loop guard, console
  i18n/      every user-facing string, behind t()
  storage/   localStorage wrappers (a draft per quest, progress)
  styles/    design tokens, base styles, component styles
  ui/        layout, quest band and index, editor, preview, console panels
```

A quest's checks are static: they read the three ledgers with acorn and
DOMParser, never the running frame. See `docs/curriculum.md`.

See `docs/curriculum.md` for the ten quests.
