# Concision

A phone-first digital evolution lab in the style of Avida-ED.

Tiny self-copying programs live on a 100 × 100 dish. Each one is a genome written in a small assembly language: 26 lowercase instructions from Avida's heads-based set, plus 8 uppercase "senses and actions" instructions (A–H). Copies mutate. Organisms that compute logic functions on their inputs earn more CPU time, so they reproduce faster and take over.

Live version: https://claude.ai/artifact/WXXJ8M3RUUGZp2bA3uXMe4

## What's in the app

- **Dish:** the grid, median stats, a color mode picker (Fitness, Score, Length, Function, Lineage), the function ladder, and a Release parasites button.
- **Organism:** step through any organism's program instruction by instruction, with Story, Compute, Map and CPU lenses.
- **Graphs:** a Species map, the ladder heatmap, population, score distribution, median fitness, score, infection, parasite virulence, mutation rate and genome length. Time plots show the last 10,000 updates.
- **Records:** all-time bests in the dish.
- **Settings:** each setting has a one-line explanation in the app.
- **Guide:** full help text.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The built app. Open it in a browser. |
| `engine.js` | The simulation. Also loads in Node for the tests. |
| `page.html` | The app with a `/*ENGINE*/` placeholder where the engine goes. |
| `../build.py` | Puts `engine.js` into `page.html` to make `index.html` (run it from the repository root). |
| `tests/` | `t1.js` (the starter divides), `sweep.js` (invariants), `instr.js` (each uppercase instruction), `fuzz.js` (random settings for 6 runs), `err.py` (page errors in headless Chromium). |

## Build and test

```
python3 build.py                   # from the repository root; builds both apps
node concision/tests/t1.js
node concision/tests/sweep.js
node concision/tests/instr.js
node concision/tests/fuzz.js        # about 4 minutes
python3 concision/tests/err.py      # needs Playwright and Chromium
```

Run the commands from the repository root. `sweep.js` can fail now and then with "extinct mu0.01". That's a known issue: a new dish sometimes dies out when the single starter's first copy gets a mutation in its end label.

## Credits

Concision is an independent project. Its code was written from scratch and does not contain Avida source code. Its design borrows ideas from:

- **Avida**, the digital evolution platform from the Digital Evolution Laboratory at Michigan State University: https://avida.devosoft.org/ and https://github.com/devosoft/avida
- **Avida-ED**, the educational version of Avida: https://avida-ed.msu.edu/
- C. Ofria and C. O. Wilke, "Avida: A software platform for research in computational evolutionary biology," *Artificial Life* 10(2), 2004.
- R. E. Lenski, C. Ofria, R. T. Pennock and C. Adami, "The evolutionary origin of complex features," *Nature* 423, 139–144, 2003.

Concision is not affiliated with or endorsed by Michigan State University or the Avida projects.

## License

MIT. See `LICENSE`.
