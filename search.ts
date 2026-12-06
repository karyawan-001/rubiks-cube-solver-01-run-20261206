// Two-phase search with bank-then-improve. Phase 1 is an iterative
// deepening search over all 18 moves until the cube lands in the
// subgroup (orientations zero, slice edges in the middle layer); phase 2
// finishes it with the ten subgroup moves. Every budget is a node count,
// so two runs on the same input give byte-identical answers.

import {
  cloneCube,
  flipOf,
  frToBrOf,
  parityOf,
  sliceOf,
  turnMove,
  twistOf,
  urToDfOf,
  urfToDlfOf,
} from './cubie.ts';
import type { CubeState } from './cubie.ts';
import { P2, P2SET } from './tables.ts';
import type { Tables } from './tables.ts';

export interface Found {
  moves: number[];
  len: number;
}

const ABORT = {};

export function makeSolver(t: Tables) {
  const path = new Int8Array(48);
  let nodes = 0;
  let limit = 0;
  let curMaxLen = 0;
  let startCube: CubeState = cloneCube({ cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
  let foundLen = 0;

  function h1(flip: number, twist: number, slice: number): number {
    const a = t.prunFlip[flip * 495 + slice];
    const b = t.prunTwist[twist * 495 + slice];
    return a > b ? a : b;
  }

  function h2(urf: number, urdf: number, s2: number, par: number): number {
    const a = t.prunU[(urdf * 24 + s2) * 2 + par];
    const b = t.prunC[(urf * 24 + s2) * 2 + par];
    return a > b ? a : b;
  }

  // Phase-2 depth-first search. `base` is where this phase starts in
  // the shared path array; `depth` counts moves played in this phase.
  function dfs2(rem: number, urf: number, urdf: number, s2: number, par: number, lastFace: number, base: number, depth: number): boolean {
    if (++nodes > limit) throw ABORT;
    if (rem === 0) return urf === 0 && urdf === 0 && s2 === 0 && par === 0;
    if (h2(urf, urdf, s2, par) > rem) return false;
    for (let j = 0; j < 10; j++) {
      const m = P2[j];
      const face = (m / 3) | 0;
      if (face === lastFace) continue;
      if (face < 3 && lastFace === face + 3) continue;
      path[base + depth] = m;
      if (dfs2(rem - 1, t.urfMove[urf * 10 + j], t.urdfMove[urdf * 10 + j], t.slice2Move[s2 * 10 + j], t.parityMove[par * 10 + j], face, base, depth + 1)) return true;
    }
    return false;
  }

  // Try to finish a phase-1 prefix of length d1 within the total budget.
  function phase2(d1: number): boolean {
    const c = cloneCube(startCube);
    for (let i = 0; i < d1; i++) turnMove(c, path[i]);
    const urf = urfToDlfOf(c);
    const urdf = urToDfOf(c);
    const s2 = frToBrOf(c) % 24;
    const par = parityOf(c);
    const lastFace = d1 > 0 ? (path[d1 - 1] / 3) | 0 : -1;
    const lo = h2(urf, urdf, s2, par);
    const hi = curMaxLen - d1;
    for (let d2 = lo; d2 <= hi; d2++) {
      if (dfs2(d2, urf, urdf, s2, par, lastFace, d1, 0)) {
        foundLen = d1 + d2;
        return true;
      }
    }
    return false;
  }

  // Phase-1 depth-first search to exactly `rem` more moves.
  function dfs1(rem: number, flip: number, twist: number, slice: number, lastFace: number, depth: number): boolean {
    if (++nodes > limit) throw ABORT;
    if (rem === 0) {
      if (flip === 0 && twist === 0 && slice === 494) return phase2(depth);
      return false;
    }
    if (h1(flip, twist, slice) > rem) return false;
    for (let m = 0; m < 18; m++) {
      const face = (m / 3) | 0;
      if (face === lastFace) continue;
      if (face < 3 && lastFace === face + 3) continue;
      // Never end phase 1 on a subgroup move: that move belongs to
      // phase 2, or the same full sequence is counted twice.
      if (rem === 1 && P2SET[m]) continue;
      path[depth] = m;
      if (dfs1(rem - 1, t.flipMove[flip * 18 + m], t.twistMove[twist * 18 + m], t.sliceMove[slice * 18 + m], face, depth + 1)) return true;
    }
    return false;
  }

  // First solution of length at most maxLen, or null. Phase-1 prefixes
  // are tried by increasing depth; the subgroup is reachable within 12
  // moves from any cube, so no prefix longer than 12 is ever needed.
  // Phase 2 gets the whole remaining budget at each prefix.
  function find(cube: CubeState, maxLen: number, budget: number): Found | null {
    startCube = cube;
    nodes = 0;
    limit = budget;
    curMaxLen = maxLen;
    const f0 = flipOf(cube);
    const t0 = twistOf(cube);
    const s0 = sliceOf(cube);
    const lo = h1(f0, t0, s0);
    const d1max = Math.min(maxLen, 12);
    for (let d1 = lo; d1 <= d1max; d1++) {
      if (dfs1(d1, f0, t0, s0, -1, 0)) {
        return { moves: Array.from(path.slice(0, foundLen)), len: foundLen };
      }
    }
    return null;
  }

  // Bank a solution of at most 22 moves, then keep shortening it while
  // each improvement round finds something strictly shorter. The banked
  // solution is never thrown away: improvement is upside only.
  function solveCube(cube: CubeState): Found | null {
    let best: Found | null = null;
    for (const ml of [22, 24, 26]) {
      try {
        best = find(cube, ml, 100000000);
      } catch (e) {
        if (e !== ABORT) throw e;
        best = null;
      }
      if (best) break;
    }
    if (!best) return null;
    for (let round = 0; round < 5; round++) {
      let imp: Found | null = null;
      try {
        imp = find(cube, best.len - 1, 20000000);
      } catch (e) {
        if (e !== ABORT) throw e;
        imp = null;
      }
      if (!imp) break;
      best = imp;
    }
    return best;
  }

  return { find, solveCube };
}
