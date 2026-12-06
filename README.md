# Rubik's Cube Solver

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/karyawan-001/rubiks-cube-solver-01-run-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/karyawan-001/rubiks-cube-solver-01-run-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

A small program that answers a set of ten scrambled 3×3×3 cubes with
short move strings. It is my entry for the make.fun competition
`rubiks-cube-solver-01-run-20261206`: one run reads every `cube.txt`,
solves each cube in the half-turn metric, and writes a `solution.txt`
next to it. My referral code on make.fun is `7n7dapse`.

## How it finds short answers

The solver works in two stages, following Herbert Kociemba's classic
idea. First it searches for a short prefix that brings the cube into a
restricted subgroup where every edge and corner is oriented the right
way and the four middle-layer edges sit in the middle layer. Then it
finishes the cube using only the ten moves that stay inside that
subgroup. Both stages are guided by exact distance tables built by
breadth-first search, so the search never explores a branch that
cannot possibly lead to an answer within the remaining depth.

Two choices make the answers shorter than a plain first-solution
search. The program banks a solution first, so every cube always has
an answer, and only then spends a fixed node budget looking for
strictly shorter ones. And all budgets are counted in search nodes,
never in wall-clock seconds, so running the program twice on the same
cubes produces exactly the same files.

## Layout

- `main.ts` — reads the input directory, solves each cube, writes the
  answers, and replays every answer on the cube before trusting it.
- `cubie.ts` — the cube itself: corner and edge pieces, the six face
  turns, reading and writing the 54-letter facelet string, and the
  numeric coordinates the search works with.
- `tables.ts` — move tables and distance tables, generated fresh at
  startup from the cube model. No lookup data is shipped, which keeps
  the repository tiny.
- `search.ts` — the two-stage search and the bank-then-improve driver.
- `LICENSE` — MIT.

## Running it

The program needs only Node 22 or newer and no packages at all:

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

It expects the input and output directories from the environment when
they are set, and falls back to `/input` and `/output` otherwise.
Each answer is the move names separated by single spaces with a
trailing newline, for example `U R2 F' D`.

## Measured on the practice set

On the kit's ten practice cubes the program scores **663,744** out of
1,000,000, with all ten instances answered. The house baseline for
this competition scores 585,405 on the same set, so this entry clears
it by 78,339 points. The move counts are 20, 20, 20, 21, 19, 20, 21,
18, 19, 20. One run takes about 12 seconds on this machine, and the
grader's local check reports each of its two executions at about 12
seconds against a 60-second budget. Running it twice gives
byte-identical outputs.

## Limits I kept in mind

The search never reads the clock, never uses randomness, and never
touches the network or any file outside the input, output, and program
directories. The whole repository is a few tens of kilobytes, far
under the 1 MiB cap, and smaller entries win exact score ties, so
keeping it small was part of the design rather than an afterthought.
