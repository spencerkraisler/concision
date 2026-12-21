# Nature

A phone-first evolution sim of a tiny ecosystem.

Each organism is one pixel on a 100 × 100 dish (200 × 200 in Settings). Its genome is a program in a small assembly language, with Avida's heads-based copy loop plus instructions for chemistry, senses and actions. Programs copy themselves, and copies mutate. There are no hard-coded plants or animals: an organism that runs `photo` acts like a plant, and one that runs `bite` and `resp` acts like a predator.

## Carbon

Carbon is the only thing that is counted. Each cell of the dish holds free carbon, and each organism holds body carbon. The total never changes.

- `photo`: 1 free carbon in the cell + light → 1 body carbon. A cell's first `photo` that works makes it a plant for life.
- `bite`: takes body carbon from a neighbor. The eater keeps 75%; the rest drops back to free carbon. A cell's first `bite` that lands makes it an animal for life. No cell is an omnivore, but a body can hold both kinds of cell.
- Costs: every instruction, upkeep and action burns body carbon back into free carbon. There is no separate energy.
- Death returns all body carbon to free carbon. Free carbon spreads slowly between cells.

## Other features

- Predators arrive at update 300, and again if they ever die out. A bite always lands unless a defense stops it; there is no lock and key. The starter predator checks `if-other` first, so it doesn't eat its own kin.
- Defenses: `shell` (absorbs a bite, blocks 20% of light per point), `thorn` (costs a biter 2 energy per bite), `coat` (shell a bonded neighbor), `hurt` (sense a recent bite). Upkeep grows with the square of the points.
- Bodies: `stick` makes the next child be born bonded to its parent and to every neighbor in the same body, so a body is a mesh. Bonded cells always share carbon; separate organisms never share. `fate` passes a number from parent to child, so one genome can make different cell types. A hand-written body plant is included.
- Save an organism from the Organism tab and start a new dish with it.
- Complexity meter: each cell records how many genome letters and how many kinds of instruction it used in its last copy cycle.

The dish screen has View, Stats and Release dropdowns. The in-app Guide explains every rule and instruction.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The built app. Open it in a browser. |
| `engine.js` | The simulation. Also loads in Node for the tests. |
| `page.html` | The app with a `/*ENGINE*/` placeholder where the engine goes. |
| `notes.md` | Log of short investigations: what was measured, what was found, what to do. |
| `tests/` | `instr.js` (each instruction), `t1.js` (starters copy, predators eat), `conserve.js` and `fuzz.js` (exact conservation and invariants under random settings), `bonds.js` (bond stress test), `err.py` (page errors in headless Chromium), `ui.py` (clicks through every control). |

## Build and test

From the repository root:

```
python3 build.py
node nature/tests/instr.js
node nature/tests/t1.js
node nature/tests/conserve.js
node nature/tests/fuzz.js
node nature/tests/bonds.js
python3 nature/tests/err.py      # needs Playwright and Chromium
python3 nature/tests/ui.py
```
