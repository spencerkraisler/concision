# Bodies: investigation notes

## 2026-12-24: Germ cells split off, and defaults for big bodies

**Change.** A body used to drop a finished egg nearby. Now it has to grow a germ cell at the tip of a limb, pay for it, and split it off into open water.

**Search.** About 190 random settings on a 100-wide dish, two seeds each, 40,000 ticks. Then the best ones for 80,000 ticks, three seeds each. "Size" is the average number of cells per living body at the end.

- Size settled near 25 for most good settings. Differences of 2 or 3 cells are within the noise between seeds.
- A body stores 2 energy per cell, so the price of a germ cell sets a smallest size that can breed. The first organism gets just enough leaves to afford one, plus one spare.
- With upkeep .03 and light .08, many dishes died out when germ cells were expensive.

**Undoing one change at a time** (100 wide, cap 75, 60,000 ticks, three seeds; the new defaults gave 26):

| Setting put back | Size |
| --- | --- |
| Shell strength 65% | 20 |
| Germ cell price 3 | 19 |
| No grazers | 17 |
| Upkeep 3 | 24 |
| Light 8 | 27 |
| Life span 1,000 | 24 |

Only the first three are clearly outside the noise. Without grazers, size was still 12 until late in the run.

**Full dish** (200 wide, cap 200, 80,000 ticks, three new seeds): size 33, 27 and 34, biggest body about 50, no extinctions, about 2.1 ms per tick. A cap of 300 gave size 30 but 9,000 cells and 3.4 ms per tick, so the cap is 200.

**Bug fixed.** A body whose DNA put germ cells first could wait forever for a limb that had not grown yet. It now grows the body instead.

After the snag fix below, two of those seeds gave 27 and 26 at 60,000 ticks (28 to 30 on average at that point before), with 5,200 cells and 1.5 ms per tick. That gap is within the noise.

**Bug fixed.** A fleeing body with a grazer caught between its limbs kept pulling, and joined cells could stretch to 8 apart instead of 1.75. A snagged body now stops swimming until its shape recovers. The most seen since is 3.3, for at most 7 ticks (`tests/stretch.js`).

## 2026-12-24: Lineage colors on a sphere

**Question.** Lineage colors looked 1-dimensional, though they lived on a torus (hue, tone).

**Found.** Colors of a whole dish spread only about 0.05 to 0.09 along their widest direction in OKLab (a and b doubled), out of a space about 0.4 wide. One of the two torus directions was nearly pure lightness.

**Done.** A color is now a unit vector on a round sphere in OKLab, center L 0.64, radius 0.206 (a and b doubled), about the largest that fits in sRGB. Each changed child takes an isotropic step, 30 degrees root mean square. Repainting two recorded family trees, the second widest spread went from 0.055 and 0.026 to 0.115 and 0.088 (measured with center 0.68, radius 0.218).

## 2026-12-24: A wall across the middle

**Question.** Do two halves cut off from each other evolve differently?

**Method.** Closed edges, a full-width wall drawn at tick 1,000, 12 seeds, averages over ticks 17,000 to 20,000. The control has no wall and compares the same two halves.

**Bug found first.** One half died out in 10 of 12 runs. Grazers were counted over the whole dish but could not cross the wall, so the half with less food got more grazers than its food called for. With no grazers, both halves lived in 6 of 6 runs. Grazers are now counted room by room, and both halves lived in 11 of 12.

**Found.** The halves split into armor and hunters. Median gap between halves, wall vs control: shells 16 vs 4 points, swimmers + eyes + mouths 21 vs 5 points. In 9 of the 11 dishes, the half with more shells had fewer hunting cells. Either half can end up as either.

## 2026-12-24: A grazer crash, and who comes back

**Question.** After a spike in grazers, who takes over the empty water?

**Method.** Spencer's settings: closed edges, a wall across the middle, body cap 2,000, light 25, room to split off 4.5, grazers 8. Grazers go to 23 from tick 10,000 to 11,500, then back to 8. Eight seeds, two halves each, to tick 22,000. The control is the same eight seeds with no spike.

**Found.** Averages per half:

| | Before | End of the spike | Tick 22,000 | Control at 22,000 |
| --- | --- | --- | --- | --- |
| Bodies | 329 | 225 | 303 | 295 |
| Shells (% of cells) | 20 | 26 | 31 | 27 |
| Swimmers, eyes and mouths (%) | 16 | 14 | 16 | 21 |

- Bodies come back almost at once once the grazers are gone.
- Armor wins the empty water. At the end of the spike, shells were above the control in 15 of 16 halves; at tick 22,000 still in 12 of 16. Hunting cells were below the control in 12 of 16.
- Body size was no different from the control in the long run.

## 2026-12-24: Open water or a maze

**Question.** Do bodies evolve differently in a dense maze than in open water?

**Method.** `tests/maze.js`. Dish 300 wide, closed edges, body cap 2,000, light 25, room to split off 4.5, grazers 8. The bottom half is a maze with corridors 8 wide, just enough for a grazer (6.8), and five doors. Six seeds, 24,000 ticks; one died out within 2,000 ticks. The control is three seeds with no maze. Averages over ticks 20,000 to 24,000:

| | Open half | Maze half | No maze, top | No maze, bottom |
| --- | --- | --- | --- | --- |
| Bodies | 618 | 231 | 645 | 629 |
| Cells per body | 16.3 | 12.0 | 16.3 | 16.6 |
| Shells (% of cells) | 27 | 9 | 21 | 28 |
| Germ cells (% of cells) | 11 | 19 | 13 | 12 |
| Grazers | 97 | 5 | 62 | 105 |

**Found.** In all five dishes the maze bodies were smaller, had fewer shells and more germ cells. The maze is a refuge: few grazers find their way in, so armor doesn't pay and breeding fast does. Bodies were still spreading through it at 24,000 ticks.

**Changed first.** New grazers used to land anywhere, so a maze filled up with starving ones: about 50 for 200 bodies. Now they arrive only in open water and leave after 1,500 ticks without a catch. In a dish with no walls this changes nothing (same run, bit for bit). Making them arrive next to food instead was tried and dropped: it cut the average size in a normal dish from 20 to 14.

## 2026-12-25: Wider mazes

The 50% and 75% maze buttons now use corridors 16 wide (they were 8) and walls 4 thick (they were 2). The experiment above used the narrow maze in `tests/maze.js`.

**Bugs fixed.** About 1 new maze dish in 40 died out at once: the first body's limb pointed at a wall, so its germ cell had no clear way out. Next to walls, germ cells may now leave at a wider angle, and dishes start farther from walls. After that, 0 of 360 died. A new cell could also grow exactly on the face of a wall.
