# Bodies

A phone-first evolution sim of multicellular life.

Each body grows from one germ cell by reading its DNA. The DNA is a list of genes, and each gene builds one limb: which cell, how many in a row, how fast, and where the limb starts. Nothing makes a body symmetric, and there is no limit on its size.

## Life cycle

1. A loose germ cell settles and becomes the **core** of a new body.
2. The body grows the parts its DNA lists. A lost part grows back.
3. It grows new germ cells at the tips of its limbs. A germ cell costs far more energy than any other cell.
4. When it has energy to send along, and there is room, a random germ cell splits off and drifts away with a copy of the DNA.

If the core is eaten, the body dies. The first organism is a core, one arm of leaves, and a germ cell at the tip.

## Cells

One job per cell.

| Cell | Job |
| --- | --- |
| Core | Holds the body together |
| Germ cell | Splits off to start a new body |
| Leaf | Earns energy |
| Shell | Usually survives a bite |
| Swimmer | Moves the body |
| Eye | Sees grazers, hunters and prey |
| Mouth | Bites other bodies, but spares kin |

Grazers roam the dish and bite cells off. They don't evolve. Life span, mutation chance and kin limit are part of the DNA or inherited with it, so they evolve.

## Walls

Tap **Walls** under the dish to draw or erase them. Nothing passes, grows, bites, sees or smells through a wall. A cell fits through gaps that a grazer can't. **Settings** can also build a random maze over 50% or 75% of the largest dish.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The built app. Open it in a browser. |
| `engine.js` | The sim |
| `host.js` | Runs the sim in a worker thread and paces it |
| `page.html` | The page, before the build |
| `notes.md` | What was measured, and why the defaults are what they are |
| `tests/` | See below |

Run `python3 build.py` from the repository root after changing the source.

## Tests

From `bodies/tests`:

```
node bugs.js                     # invariants under extreme settings, books, regressions
node germ.js                     # rules for growing and splitting off germ cells
node kin.js                      # who a mouth spares
node div.js                      # DNA distance and diversity
node crush.js                    # overlap between bodies and grazers
node stretch.js                  # how far joined cells get pulled apart
node traj.js 60000 3 GERM=3      # average size over time for some settings
node maze.js 1 1 24000           # half open water, half maze
node color.js                    # the random walk of lineage colors over the sphere
node walls.js                    # nothing gets into or through a wall
python3 ui.py                    # the page, in Chrome through Playwright
python3 walls_ui.py              # the wall pen
```
