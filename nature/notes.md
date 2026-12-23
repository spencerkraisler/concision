# Nature: investigation notes

A running log of short investigations. Newest at the bottom. Each entry says what was measured, what was found, and what to do about it.

---

## 2026-12-20: Chemistry (old CO2 / O2 / corpse / energy model)

**Question.** Does the air, corpse and energy system actually limit anything?

**Method.** 100x100 dishes, 3,000 updates, plain plant and body plant. Counted why each `photo` and `resp` call failed, and tracked air per cell and energy.

**Found.**
- Air never ran out. `photo` failed for lack of CO2 in under 1% of calls. The dish starts with 24 CO2 per cell, but a body holds at most 12 carbon, so the air can never be used up.
- Energy sat full. Median energy was 58 of 60. Most `resp` calls failed because energy was already full.
- A death treadmill. `photo` gave carbon and energy together, so a cell full of carbon could earn no energy. A baby born onto a corpse swallowed the corpse's carbon, started full, and starved in about 3 updates, leaving a full corpse for the next baby. About 8% of a plain-plant dish died this way every update.
- Only space was scarce.

**Done.** Replaced the whole system with one stock, carbon. Free carbon sits in each cell; body carbon sits in organisms; the total is exact. `photo` turns free carbon into body carbon. Every cost burns body carbon back into free carbon. Death returns all of it. O2, CO2, corpses, rot, the energy bar, `resp`, `ferm` and `pump` are gone. `air` became `soil`.

**Also done.** Diet is now set by each cell's behavior: its first successful `photo` makes it a plant, its first successful `bite` makes it an animal, and it can never do the other. No cell is an omnivore. A body can still hold both kinds of cell.

---

## 2026-12-20: The DNA system

**Question.** What do evolved genomes actually use, and what in an organism is not set by its DNA?

**Method.** New carbon model. 100x100, 2,500 updates, one dish from the plain plant and one from the body plant. Counted how often each instruction ran in the last 200 updates, how often each letter appears in genomes, and the complexity meter (letters used and kinds of instruction used per copy cycle).

**Found.**

| | Plant start | Body plant start |
| --- | --- | --- |
| Median genome length | 17 (ancestor 16) | 35 (ancestor 32) |
| Share of genome used | 89% | 83% |
| Median kinds of instruction used | 11 | 19 |
| Most kinds used by any cell | 19 | 25 |
| Animals | 9% | 2% |

1. **Single-celled genomes barely grow; body genomes grow a little.** From the plain plant, length stayed at 17 to 18 for 4,000 updates (new model). From the body plant, it stayed at 31 for 5,000 updates (new model) and reached 35 by update 1,000 in the old model. Spencer sees about 40 in the live (old) build. So growth happens mainly in bodies, which have more ways to use extra code. Nothing pays a single cell for extra code: a longer program only slows its copy loop. *Correction: a first draft of this entry said "genomes do not grow", which was too strong.*
2. **About 30 of the 44 instructions are noise.** Each runs under 0.5% of the time, mostly as hitchhikers. In the plant dish the top five (`photo`, `mov-head`, `h-copy`, `h-divide`, `if-label`) make up 73% of everything run. The math and stack instructions (`shift-l`, `shift-r`, `nand`, `push`, `pop`, `swap-stk`, `get-head`, `set-flow`) have almost nothing to compute. A point mutation picks one of 44 letters at random, so most mutations land on something useless.
3. **Defenses never evolve from the plain plant.** `shell`, `thorn` and `coat` ran 0.00% of the time. Animals are present (9%), so the pressure exists. A defense costs 2 carbon up front, out of a cap of 12, and pays off only after a bite.
4. **Not everything comes from the DNA.**
   - The lock-and-key signature and key are hidden 8-bit genes kept outside the genome.
   - The mutation rate is a hidden number kept outside the genome.
   - Lifespan (400) and the carbon cap (12) are fixed for everyone.
   - The direction a newborn faces is random.
5. **Senses are thin.** An organism can see one faced cell (`look`: empty, organism or wall), its own carbon, free carbon (`soil`), and whether it was bitten (`hurt`). It cannot tell a plant from an animal, or how crowded it is.

**Ideas, best first.**
1. **Put lock and key in the DNA.** Drop the hidden 8-bit genes. Use Avida-style labels instead: a cell's signature is the first nop label in its genome, and `bite` reads the nop label right after it as its key. A bite works best when the key matches the target's signature. Then the arms race is visible in the genome and evolves by ordinary mutation.
2. **Let `look` tell plant from animal.** Return 0 empty, 1 plant, 2 animal, 3 undecided, 4 wall. This is one small primitive, and it gives predators and prey something to act on (bite only plants, shell only when an animal is in front).
3. **Trim the instruction set.** Remove the math and stack instructions that nothing uses, or the rarest of them. Fewer letters means each mutation is more likely to matter. The catch: these are what a program would compute with, so trim only those that stay below 0.2% across several runs.
4. **Make defenses cheaper to start.** For example, the first shell point costs 1 instead of 2, while upkeep still grows with points squared.
5. **Give the program something to compute.** Genomes will only grow if longer programs pay. The best levers are ecological: a world that changes (light that moves, carbon pulses) and better senses, so that "if X then Y" logic has a payoff.
6. **Mutation rate from DNA (later).** For example, a rare `fix` instruction that lowers the copy error rate for the copy it is part of. Low priority: the hidden rate already evolves.

---

## Goal (Spencer, 2026-12-20)

Encourage multicellularity, specialization of cells within a body, and longer genomes. Every feature an organism has should come from its DNA. Bodies are where open-ended growth can happen, because a body can always find new uses for extra code.

---

## 2026-12-20: Red cells scattered in green (symbiosis or bug?)

**Question.** In the old build's Traits view, red cells sit scattered through green plant areas, often in small clumps, and the green survives around them. Is this symbiosis, or a bug?

**Method.** Old engine (commit 180a81f), 100x100 from the plain plant, 2,000 to 2,500 updates, conservation check on. One short run of the new engine.

**Found.** Ordinary predation by predators that stay put. Not symbiosis, not a bug.
- All red cells descend from the predators dropped at update 300. None evolved from plants, and none ever photosynthesized. Top genome: the dropped predator plus one extra `h-alloc`.
- They live briefly: median life 5 updates, median 1 child. 23% never gain any carbon.
- They clump because a child is born next to its parent, into the prey's freed cell. Then they eat each other: 19% of red bites hit red, and most red deaths (669 of 946) come from other reds.
- Green next to red does worse overall: 37% survive 50 updates, versus 76% elsewhere. It has more children (0.68 vs 0.37 per 50 updates) only because predators open up space in an otherwise full, shaded lawn.
- The new engine shows the same pattern, and carbon stayed exact.
- Old-engine bug, now gone: a baby born on a big corpse in a low-oxygen cell could start far above the carbon cap (up to 56 to 80). About 1% of births. The new model has no corpses, so this cannot happen.

**What real symbiosis would need.** A cell that gives something that helps a different genome, and a reason not to kill the partner. Today a predator gains nothing from keeping its prey alive.

---

## 2026-12-20: Carnivore bug sweep

**Method.** Code review of `bite`, `spend`, diet lock and the predator genome. Instrumented every `bite` call on 100x100 dishes (plant start and body-plant start, 1,500 updates) and checked invariants every 100 updates.

**Invariants: clean.** No plant ever gained bite carbon, no animal ever photosynthesized, no cell went over the cap or lived with under 1 carbon. Carbon stayed exact.

**Bugs found and fixed.**
1. Unpaid costs were forgiven. When a cost was bigger than the body, `spend` took what was there and dropped the rest. A biter with 1 carbon could hit a prey with 3 thorns, pay 1, and then eat anyway. Now the unpaid part stays as debt, and a biter that can't pay the thorns starves before it eats.
2. Cells ate their own body. About 1% of real bites hit a cell bonded to the biter. Now `bite` does nothing to a bonded cell. A body does not eat itself.

**Design problems (not fixed).**
3. Carnivores eat their own kind a lot. Of real bites, 16 to 18% hit an exact clone (siblings, children or parents), and 13 to 15% hit another animal. One cause: every organism starts with signature 0 and key 0, so a lineage's key fits its own signature. The fix belongs with idea 1 in the DNA entry (lock and key as nop labels in the genome).
4. `kin` exists (genome similarity of the faced organism, 0 to 100) and could let a carnivore spare relatives, but it ran only 0.2% of the time. The hand-written predator doesn't use it.
5. In body dishes, about 30% of `bite` calls come from plant cells whose genomes carry a stray `bite`. Each such call is blocked but still costs 0.5. That is a real tax on body genomes that hold both letters.

---

## 2026-12-20: Bodies, carnivore die-offs, and ways to grow bodies

**Method.** Body bug probe (bond symmetry, re-merging, wasted `stick`, death causes). A/B tests on 100x100 dishes, 1,200 updates, 2 runs per setting (noisy). Switches live in the engine as `PSIG`, `KILLB`, `BSHADE`, `BLOCKFREE`, `PKIN`.

**Why carnivores died out.** Mostly cannibalism. In a plain-plant dish: 26,302 animal deaths by being eaten by another animal, 11,739 by starving, 42 by age. Every organism starts with signature 0 and key 0, so a lineage's key fits its own signature.

**Why bodies broke up.** By update 1,000 in a body-plant dish, 47 bodies had split into 129 pieces, mostly because a full carnivore killed a body cell outright. Pieces re-joined 217 times when a clone was born into the gap (same body id).

**Body bugs.**
- Diagonal bonds: a body joined only at a corner was drawn as separate boxes (Spencer's screenshot). Fixed: bodies are now 4-connected. A stuck child is born only up, down, left or right, and mesh bonds are orthogonal only.
- `far` plus `stick` wasted the `stick` (109 of 4,816 stuck births): the child landed 2 cells away and couldn't bond. Fixed: `far` is ignored for a stuck child.
- Otherwise clean. Bonds are always two-sided, and sharing conserves carbon.

**A/B results (animals at end, lowest animals after update 400, share of cells in bodies, average body size).**

| Setting | Plant start | Body start |
| --- | --- | --- |
| Old defaults | 541–1,180 animals, low 48–126; 1 of 4 dishes died out completely | 10–306 animals; 71–74% in bodies; avg 9–14 |
| Predator signature ≠ key (no kin sense) | one dish died out: carnivores ate every plant, then starved | — |
| Kin-aware predator (`if-other bite`) | 1,080–1,201, low 629–776 | — |
| New defaults (kin predator, no body kills, 4-connected) | 795–1,062, low 516–799; 0 of 4 died | 242–434; 20–40%; avg 4–7 |
| + bonded cells don't shade each other | — | 12–187; 52–71%; avg 10–16 |
| + a plant's blocked bite is free | — | 473–489; 28–48%; avg 4–5 |
| + both | — | 637–676; 25–37%; avg 12–18 |

**Done (commit 4ae018a).**
1. New instruction `if-other`: run the next instruction only if the faced organism is not kin (k-mer similarity under 0.65). The starter predator is now `if-other bite turn`. Cannibalism was killing carnivores; a kin check fixes it and still comes from the DNA.
2. A full carnivore can't kill a body cell (KILLB 0). It can still bite it; the body tops it up by sharing.
3. Bodies are 4-connected.
4. Bonded cells don't shade each other (BSHADE 0). This was the strongest body-growth lever.

**Other ideas, not built.**
1. **A changing world.** Light that slowly moves, or seasons. Single cells must find new spots; a body can grow toward light. Gives programs something to compute.
2. **Alarm signals inside a body.** `send` along a bond already exists. Make `hurt` + `send` cheap and visible so a bitten edge cell can tell its neighbours to shell up.
3. **Bodies that bud.** A cell with high `fate` runs `unbond` to split off a piece as a new body, so whole bodies reproduce as bodies.
4. **Germline vs soma.** Let a body's inner cells skip copying (a `rest` primitive that saves carbon) while edge cells reproduce. Division of labor with a real payoff.
5. **Lock and key in the DNA** (nop labels), so the arms race shows in genomes. With `if-other` in place, this is less urgent.
6. **Free blocked bites** (BLOCKFREE 1): mixed results; revisit with more runs.
7. **Mouth cells.** A body with leaf cells and an inner animal cell could evolve if bites by a body cell fed the whole body via sharing (they already do). Seed a hand-written "leaf + mouth" body to see if it holds.

---

## 2026-12-20: Day and night, rest, budding, lock and key in the DNA

**Built (commit 8e94e18).**
- Day and night (Settings, on by default): a day is 100 updates, and the last 10 have no light. A 120/20 cycle killed a young body dish on its first night (a cell burns about 0.5 carbon per update, and a fresh child holds about 6). 100/10 works: about half the plants die each night, and dishes recover by day.
- New primitives: `light` (BX = light this update), `rest` (end the turn now; saves instruction costs), `bud` (cut all bonds, new body id), `sig` (signature = the nop label after it).
- Lock and key are in the DNA. The key is the nop label right after `bite`; the match is (matching slots of 4) / 4. The hidden 8-bit genes and PBIT are gone.
- Predators return: if none are left, a new group arrives at the next multiple of 200 updates.

**Measured.**
- `rest` evolves on its own under day and night: about 3,000 cells carried it by update 2,400, in both plant and body dishes.
- Carnivores with everything combined, 3 plant dishes and 3 body dishes, 2,000 updates: no die-offs. Plant dishes held 160 to 670 animals; body dishes rose to 380 to 500.

---

## 2026-12-20 (late): Day/night removed; lock and key removed

- Day and night removed at Spencer's request. `light`, `rest` and `bud` stay (`light` now reads shading).
- **Why carnivores died out around update 7,000.** Lock and key in the DNA gave plants a free escape. Plain-plant dish: 84% of plants had a signature by update 2,500, the average bite chance fell from 0.99 to 0.48, and carnivores crashed from about 1,040 to 31, then starved out. Charging upkeep for signatures did not fix it reliably: at 0.03 carbon per letter per update carnivores still crashed, and at 0.08 one dish held and another crashed.
- **Removed lock and key** (Spencer's call). A bite always lands unless shell or thorns stop it. `sig` is a removed slot.
- **After removal (5,000 updates, safety net off):** no die-outs. Plain-plant dish: carnivores went from about 1,100 down to about 110. Body dish: down to 35, then back up to about 290. So carnivores still slowly decline. A likely cause to check next: predators stay put, their children fill the cells around them, and `if-other` (correctly) stops them biting kin, so a predator can end up walled in by family and starve.
- The safety net stays: if carnivores die out, a new group arrives within 200 updates.

---

## 2026-12-23: Spencer's leaf-and-mouth body

Genome (35 letters): `wycagcOSCzSCvxPcyySCzSNzBaxggcySCab`

**How it works.** Two loops, and the diet lock does the rest.
- **Loop A, "grow" (letters 0 to 13):** h-alloc, h-search, mov-head, `stick`, `if-other bite`, turn, `if-other bite`, h-copy, h-divide. While there is room, a cell copies itself and sticks every child to the body. Before each copy it bites the cell in front, but only if it's a stranger. It never photosynthesizes in this loop.
- **Loop B, "settle" (letters 14 to 27):** `h-divide` does nothing while a child is still waiting for room, so a crowded cell falls through into loop B: `unbond`, two h-searches, `if-other bite`, turn, `if-other far`, turn, `photo`, then back to the start.
- **The diet lock picks each cell's job.** A new cell has no diet. If its first successful action is a bite on a stranger, it becomes an animal for life: a mouth. If it gets crowded first and runs `photo`, it becomes a plant for life: a leaf. So cells on a border with foreigners become mouths, and crowded inner cells become leaves. Sharing feeds the mouths from the leaves, and the mouths' bites feed the body.
- Cell fate comes from the cell's surroundings, not from a gene switch. Same DNA, different jobs, which is how real development works.

**Measured.** On its own, with mutation off, it makes one giant all-leaf body (3,577 of 3,600 cells), because there are no strangers to bite. With mutation on, mutants count as strangers, and mixed bodies appear: by update 900, 18 bodies held both leaf and mouth cells, with 2,659 cells in them. The biggest body reached 1,717 cells.

---

## 2026-12-23: Job trade-offs, richer look, light gradient, more duplication, cell-types meter

**Built.** Thorns block 20% of light each (like shells). After `rest`, a cell pays half upkeep on its next update but can't place a child. `look` returns 0 empty, 1 plant, 2 animal, 3 undecided, 4 wall, 5 own body. Light gradient: 1.5x LIGHT on the left edge, 0.5x on the right (Settings switch, on). DUP 0.02 -> 0.05. Cell-types-per-body meter (type = diet x thorns x shell x rested in the last 10 updates), stat and graph, and a "best bodies so far" list. Leaf-and-mouth starter.

**First measurements (one 100x100 body-plant dish per setting, noisy).** New rules: 92% of cells in bodies by update 500, one body of 7,954 cells, genomes averaging 41 letters (versus 32), and a body with 15 cell types. But carnivores rose to about 760 by update 1,500 and broke the bodies up (21% in bodies). The average body stays under 2 cell types under both old and new rules. Next: protect big bodies from being torn down, and measure the leaf-and-mouth start.

---

## 2026-12-23: Bug sweep and balance sweep

**Bugs.**
- Fixed: a cell that rested could still place a child later in the same update (the block only covered the start of its turn). Now `place2` refuses for that whole update.
- Checked clean: instruction descriptions match all 57 slots; a 40-run fuzz with random settings and the bond stress test pass; carbon stays exact.

**Why dishes "freeze".** The evolving mutation rate drifts down, because mutations mostly break children. From Spencer's 51-letter organism (`wycaEgcShSCvxsMyySsBSFRBaxggcySyhSCOCPycaEgcxsMyyab`), the average rate fell from 1.03% to 0.19% by update 1,500. Distinct genomes fell from 4,568 to 810, and one genome held 42% of the dish. Fix: rate floor MUMIN raised from 0.05% to 0.25%.

**Balance (100x100, 1,500 updates, one dish per setting, noisy).**

| Setting | Body plant: animals / cells in bodies | Leaf-and-mouth | Plain plant |
| --- | --- | --- | --- |
| EFF 0.75 (was) | 680 / 49% | 957 / 0% | 990 |
| EFF 0.7 | 511 / 7% | — | — |
| EFF 0.6 | 5 / 28% | — | 867 |
| EFF 0.5 | 27 / 83% | — | — |
| **Grazing on, EFF 0.75** | **871 / 71%** | **1,506 / 82%** | — |

Carnivore efficiency is a poor lever: carnivores either crush bodies or vanish. **Grazing** fixes the structure instead: a bite can't take a body cell below 1 carbon, so carnivores feed on bodies without dismantling them. Shipped GRAZE 1.
