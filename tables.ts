// Move tables and pruning tables, all built once at startup from the
// cubie model. Nothing is shipped: the repo stays small and the tables
// are rebuilt deterministically on every run.

import {
  blankCube,
  cloneCube,
  cubeFromFlip,
  cubeFromFrToBr,
  cubeFromSlice,
  cubeFromTwist,
  cubeFromUrToDf,
  cubeFromUrfToDlf,
  flipOf,
  frToBrOf,
  sliceOf,
  turnMove,
  twistOf,
  urToDfOf,
  urfToDlfOf,
} from './cubie.ts';

// The ten phase-2 moves, in canonical face/power order: U U2 U' R2 F2
// D D2 D' L2 B2. Quarter turns of R, F, L, B would break subgroup
// membership, so only their half turns appear here.
export const P2: number[] = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
export const P2SET: boolean[] = new Array<boolean>(18).fill(false);
for (const m of P2) P2SET[m] = true;

export interface Tables {
  flipMove: Int32Array; // 2048 x 18
  twistMove: Int32Array; // 2187 x 18
  sliceMove: Int32Array; // 495 x 18
  frMove: Int32Array; // 11880 x 18
  urfMove: Int32Array; // 20160 x 10 (phase-2 moves only)
  urdfMove: Int32Array; // 20160 x 10 (phase-2 moves only)
  slice2Move: Int32Array; // 24 x 10 (phase-2 moves only)
  parityMove: Int32Array; // 2 x 10 (phase-2 moves only)
  prunFlip: Uint8Array; // flip*495 + slice
  prunTwist: Uint8Array; // twist*495 + slice
  prunU: Uint8Array; // (urdf*24 + slice2)*2 + parity
  prunC: Uint8Array; // (urf*24 + slice2)*2 + parity
}

function buildMoveTables(): Omit<Tables, 'prunFlip' | 'prunTwist' | 'prunU' | 'prunC'> {
  const flipMove = new Int32Array(2048 * 18);
  for (let v = 0; v < 2048; v++) {
    const c = cubeFromFlip(v);
    for (let m = 0; m < 18; m++) {
      const d = cloneCube(c);
      turnMove(d, m);
      flipMove[v * 18 + m] = flipOf(d);
    }
  }
  const twistMove = new Int32Array(2187 * 18);
  for (let v = 0; v < 2187; v++) {
    const c = cubeFromTwist(v);
    for (let m = 0; m < 18; m++) {
      const d = cloneCube(c);
      turnMove(d, m);
      twistMove[v * 18 + m] = twistOf(d);
    }
  }
  const sliceMove = new Int32Array(495 * 18);
  for (let v = 0; v < 495; v++) {
    const c = cubeFromSlice(v);
    for (let m = 0; m < 18; m++) {
      const d = cloneCube(c);
      turnMove(d, m);
      sliceMove[v * 18 + m] = sliceOf(d);
    }
  }
  const frMove = new Int32Array(11880 * 18);
  for (let v = 0; v < 11880; v++) {
    const c = cubeFromFrToBr(v);
    for (let m = 0; m < 18; m++) {
      const d = cloneCube(c);
      turnMove(d, m);
      frMove[v * 18 + m] = frToBrOf(d);
    }
  }
  const urfMove = new Int32Array(20160 * 10);
  for (let v = 0; v < 20160; v++) {
    const c = cubeFromUrfToDlf(v);
    for (let j = 0; j < 10; j++) {
      const d = cloneCube(c);
      turnMove(d, P2[j]);
      urfMove[v * 10 + j] = urfToDlfOf(d);
    }
  }
  const urdfMove = new Int32Array(20160 * 10);
  for (let v = 0; v < 20160; v++) {
    const c = cubeFromUrToDf(v);
    for (let j = 0; j < 10; j++) {
      const d = cloneCube(c);
      turnMove(d, P2[j]);
      urdfMove[v * 10 + j] = urToDfOf(d);
    }
  }
  // Inside the subgroup the slice edges sit on positions 8-11, so the
  // slice index there is 494 and only the order inside the slice moves.
  const slice2Move = new Int32Array(24 * 10);
  for (let s = 0; s < 24; s++) {
    const c = cubeFromFrToBr(494 * 24 + s);
    for (let j = 0; j < 10; j++) {
      const d = cloneCube(c);
      turnMove(d, P2[j]);
      slice2Move[s * 10 + j] = frToBrOf(d) % 24;
    }
  }
  // Corner parity flips on any quarter turn (a 4-cycle is an odd
  // permutation) and never on a half turn.
  const parityMove = new Int32Array(2 * 10);
  for (let p = 0; p < 2; p++) {
    for (let j = 0; j < 10; j++) {
      const flips = P2[j] % 3 !== 1;
      parityMove[p * 10 + j] = flips ? 1 - p : p;
    }
  }
  return { flipMove, twistMove, sliceMove, frMove, urfMove, urdfMove, slice2Move, parityMove };
}

// Breadth-first search outward from `seed` over a fixed move list.
// `step` maps (value, move index) to the next value; 255 means unvisited.
function bfs(size: number, step: (v: number, j: number) => number, moves: number[], seed: number): Uint8Array {
  const t = new Uint8Array(size);
  t.fill(255);
  t[seed] = 0;
  const q = new Int32Array(size);
  let head = 0;
  let tail = 0;
  q[tail++] = seed;
  while (head < tail) {
    const v = q[head++];
    const d = t[v] + 1;
    for (let j = 0; j < moves.length; j++) {
      const w = step(v, j);
      if (t[w] === 255) {
        t[w] = d;
        q[tail++] = w;
      }
    }
  }
  return t;
}

const ALL18: number[] = [];
for (let m = 0; m < 18; m++) ALL18.push(m);
const TEN: number[] = [];
for (let j = 0; j < 10; j++) TEN.push(j);

export function buildTables(): Tables {
  const mv = buildMoveTables();
  // Phase-1 tables are seeded at the solved projection: flip 0, twist
  // 0, and the slice edges home (slice index 494). Every move has an
  // inverse in the set, so distance from the seed is distance to it.
  const prunFlip = bfs(2048 * 495, (v, j) => {
    const m = ALL18[j];
    return mv.flipMove[((v / 495) | 0) * 18 + m] * 495 + mv.sliceMove[(v % 495) * 18 + m];
  }, ALL18, 494);
  const prunTwist = bfs(2187 * 495, (v, j) => {
    const m = ALL18[j];
    return mv.twistMove[((v / 495) | 0) * 18 + m] * 495 + mv.sliceMove[(v % 495) * 18 + m];
  }, ALL18, 494);
  const prunU = bfs(20160 * 24 * 2, (v, j) => {
    const urdf = (v / 48) | 0;
    const s2 = ((v % 48) / 2) | 0;
    const par = v & 1;
    return (mv.urdfMove[urdf * 10 + j] * 24 + mv.slice2Move[s2 * 10 + j]) * 2 + mv.parityMove[par * 10 + j];
  }, TEN, 0);
  const prunC = bfs(20160 * 24 * 2, (v, j) => {
    const urf = (v / 48) | 0;
    const s2 = ((v % 48) / 2) | 0;
    const par = v & 1;
    return (mv.urfMove[urf * 10 + j] * 24 + mv.slice2Move[s2 * 10 + j]) * 2 + mv.parityMove[par * 10 + j];
  }, TEN, 0);
  return { ...mv, prunFlip, prunTwist, prunU, prunC };
}
