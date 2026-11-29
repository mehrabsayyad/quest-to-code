# Curriculum: ten quests

One concept per quest, one small build, one seal. Story first, then the idea,
then the task, then automatic checks, then the reward. The mentor's ladder for
each quest lives with its content file in stage 2.

| # | Quest | Concept | Build | Seal |
| --- | --- | --- | --- | --- |
| 1 | The First Inscription | Tags: opening, closing, nesting | Name the keep in an `<h1>` | Scribe |
| 2 | The Hall of Records | `<p>`, `<h2>`, `<ul>` / `<li>` | A three-entry list of deeds | Chronicler |
| 3 | The Sign Painter's Pigment | CSS selectors, `color`, `background-color`, classes | Paint the page in royal indigo | Illuminator |
| 4 | The Iron Frame | Box model: `padding`, `border`, `margin` | A bordered parchment card | Armourer |
| 5 | Whispers to the Machine | `let`, `document.querySelector`, `.textContent` | Rewrite the heading from code | Familiar |
| 6 | The Scribe's Formulas | Functions: declaring, calling, parameters, `return` | A function that composes a line of text | Loremaster |
| 7 | The Gatehouse Bell | Events: `addEventListener`, the click, callbacks | A counter that answers the bell | Warden |
| 8 | The Forked Path | Conditionals: `if` / `else if` / `else`, `===` | A gate that decides who may enter | Judge |
| 9 | The Turning Wheel | Loops: `for`, `while`, arrays, `forEach` | A ledger that writes one row per item | Wheelwright |
| 10 | The Everlist | Everything, together | An interactive to-do list | Knight-Architect |

## Notes for content work

- Functions (6) and events (7) stay separate; conditionals (8) and loops (9)
  come before the to-do capstone so nothing in quest 10 is new.
- Quests 1–4 need no JavaScript, so the first hour produces something visible.
- Quest 9 is where the loop guard earns its keep: the player writes a loop that
  runs twice, and the mentor can point at the guard's message when they write
  one that never stops.
- Every quest's starter must run without errors the moment it is loaded, so
  "Run" is never a failed first experience.
- A quest's checks are static: they read the three ledgers with acorn and
  DOMParser, never the running frame. What cannot be checked honestly — that a
  handler really counted, that the pigment really is royal indigo — is left to
  the story rather than promised in a mark.
