// Cube model and search coordinates, written fresh from the Kociemba
// facelet specification (faces U, R, F, D, L, B; 54 letters, U first).
// Corners URF UFL ULB UBR DFR DLF DBL DRB (0-7); edges UR UF UL UB DR DF
// DL DB FR FL BL BR (0-11). A move is face*3 + power (0 quarter, 1 half,
// 2 counter-quarter) in the half-turn metric.

export interface CubeState {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

export function blankCube(): CubeState {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

export function cloneCube(c: CubeState): CubeState {
  return { cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() };
}

export const FACES = 'URFDLB';

// Quarter-turn tables, one row per face U R F D L B: where each cubie
// comes from, and how its orientation changes.
const CP: number[][] = [
  [3, 0, 1, 2, 4, 5, 6, 7],
  [4, 1, 2, 0, 7, 5, 6, 3],
  [1, 5, 2, 3, 0, 4, 6, 7],
  [0, 1, 2, 3, 5, 6, 7, 4],
  [0, 2, 6, 3, 4, 1, 5, 7],
  [0, 1, 3, 7, 4, 5, 2, 6],
];
const CO: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [2, 0, 0, 1, 1, 0, 0, 2],
  [1, 2, 0, 0, 2, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 2, 0, 0, 2, 1, 0],
  [0, 0, 1, 2, 0, 0, 2, 1],
];
const EP: number[][] = [
  [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11],
  [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0],
  [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11],
  [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11],
  [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11],
  [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7],
];
const EO: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
];

export function turnFace(c: CubeState, f: number): void {
  const mcp = CP[f];
  const mco = CO[f];
  const mep = EP[f];
  const meo = EO[f];
  const ncp = new Array<number>(8);
  const nco = new Array<number>(8);
  const nep = new Array<number>(12);
  const neo = new Array<number>(12);
  for (let i = 0; i < 8; i++) {
    ncp[i] = c.cp[mcp[i]];
    nco[i] = (c.co[mcp[i]] + mco[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    nep[i] = c.ep[mep[i]];
    neo[i] = (c.eo[mep[i]] + meo[i]) % 2;
  }
  c.cp = ncp;
  c.co = nco;
  c.ep = nep;
  c.eo = neo;
}

export function turnMove(c: CubeState, m: number): void {
  const f = (m / 3) | 0;
  const reps = (m % 3) + 1;
  for (let k = 0; k < reps; k++) turnFace(c, f);
}

export function applyMoves(c: CubeState, moves: number[]): void {
  for (const m of moves) turnMove(c, m);
}

export function isSolved(c: CubeState): boolean {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

export function moveName(m: number): string {
  return FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
}

// Facelet indices (0-based) of each corner and edge position, in the
// Kociemba net order: U 0-8, R 9-17, F 18-26, D 27-35, L 36-44, B 45-53.
const CF: number[][] = [
  [8, 9, 20],
  [6, 18, 38],
  [0, 36, 47],
  [2, 45, 11],
  [29, 26, 15],
  [27, 44, 24],
  [33, 53, 42],
  [35, 17, 51],
];
const EF: number[][] = [
  [5, 10],
  [7, 19],
  [3, 37],
  [1, 46],
  [32, 16],
  [28, 25],
  [30, 43],
  [34, 52],
  [23, 12],
  [21, 41],
  [50, 39],
  [48, 14],
];
const CC = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EC = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

export function toFacelets(c: CubeState): string {
  const out = new Array<string>(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) {
    for (let n = 0; n < 3; n++) out[CF[i][(n + c.co[i]) % 3]] = CC[c.cp[i]][n];
  }
  for (let i = 0; i < 12; i++) {
    for (let n = 0; n < 2; n++) out[EF[i][(n + c.eo[i]) % 2]] = EC[c.ep[i]][n];
  }
  return out.join('');
}

export function fromFacelets(s: string): CubeState | null {
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const c = blankCube();
  const seenC = new Set<number>();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CF[i][ori]] !== 'U' && s[CF[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const a = s[CF[i][ori]];
    const b = s[CF[i][(ori + 1) % 3]];
    const d = s[CF[i][(ori + 2) % 3]];
    const j = CC.findIndex((cc) => cc[0] === a && cc[1] === b && cc[2] === d);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    c.cp[i] = j;
    c.co[i] = ori;
  }
  const seenE = new Set<number>();
  for (let i = 0; i < 12; i++) {
    const a = s[EF[i][0]];
    const b = s[EF[i][1]];
    let j = EC.findIndex((ec) => ec[0] === a && ec[1] === b);
    let o = 0;
    if (j < 0) {
      j = EC.findIndex((ec) => ec[0] === b && ec[1] === a);
      o = 1;
    }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    c.ep[i] = j;
    c.eo[i] = o;
  }
  if (toFacelets(c) !== s) return null;
  return c;
}

// ---- Combinations (small n, k) ----
const CNK: number[][] = [];
for (let n = 0; n <= 12; n++) {
  CNK.push(new Array<number>(13).fill(0));
  CNK[n][0] = 1;
  for (let k = 1; k <= n; k++) CNK[n][k] = CNK[n - 1][k - 1] + CNK[n - 1][k];
}
function C(n: number, k: number): number {
  if (k < 0 || k > n || n < 0) return 0;
  return CNK[n][k];
}

// ---- Coordinates ----
export function flipOf(c: CubeState): number {
  let v = 0;
  for (let i = 0; i < 11; i++) v |= c.eo[i] << i;
  return v;
}

export function cubeFromFlip(v: number): CubeState {
  const c = blankCube();
  let s = 0;
  for (let i = 0; i < 11; i++) {
    c.eo[i] = (v >> i) & 1;
    s += c.eo[i];
  }
  c.eo[11] = s % 2;
  return c;
}

export function twistOf(c: CubeState): number {
  let v = 0;
  let m = 1;
  for (let i = 0; i < 7; i++) {
    v += c.co[i] * m;
    m *= 3;
  }
  return v;
}

export function cubeFromTwist(v: number): CubeState {
  const c = blankCube();
  let s = 0;
  let x = v;
  for (let i = 0; i < 7; i++) {
    c.co[i] = x % 3;
    x = (x / 3) | 0;
    s += c.co[i];
  }
  c.co[7] = (3 - (s % 3)) % 3;
  return c;
}

// Slice positions: the four edge positions holding slice edges (8-11).
export function slicePositions(c: CubeState): number[] {
  const p: number[] = [];
  for (let i = 0; i < 12; i++) if (c.ep[i] >= 8) p.push(i);
  return p;
}

export function sliceOf(c: CubeState): number {
  const p = slicePositions(c);
  return C(p[0], 1) + C(p[1], 2) + C(p[2], 3) + C(p[3], 4);
}

export function decodeSlice(s: number): number[] {
  const pos = new Array<number>(4);
  let rem = s;
  for (let k = 4; k >= 1; k--) {
    let n = k - 1;
    while (n + 1 <= 11 && C(n + 1, k) <= rem) n++;
    pos[k - 1] = n;
    rem -= C(n, k);
  }
  return pos;
}

export function cubeFromSlice(s: number): CubeState {
  const c = blankCube();
  const pos = decodeSlice(s);
  const rest: number[] = [];
  for (let i = 0; i < 12; i++) if (!pos.includes(i)) rest.push(i);
  for (let j = 0; j < 4; j++) c.ep[pos[j]] = 8 + j;
  for (let j = 0; j < 8; j++) c.ep[rest[j]] = j;
  return c;
}

// FRtoBR: slice index * 24 + Lehmer code of the slice-edge order.
export function frToBrOf(c: CubeState): number {
  const s = sliceOf(c);
  const seq: number[] = [];
  for (let i = 0; i < 12; i++) if (c.ep[i] >= 8) seq.push(c.ep[i] - 8);
  let code = 0;
  for (let j = 0; j < 4; j++) {
    let cnt = 0;
    for (let k = j + 1; k < 4; k++) if (seq[k] < seq[j]) cnt++;
    code = code * (4 - j) + cnt;
  }
  return s * 24 + code;
}

export function cubeFromFrToBr(v: number): CubeState {
  const s = (v / 24) | 0;
  const perm = v % 24;
  const c = blankCube();
  const pos = decodeSlice(s);
  const rem = [0, 1, 2, 3];
  const d0 = (perm / 6) | 0;
  const r = perm % 6;
  const d1 = (r / 2) | 0;
  const d2 = r % 2;
  const digs = [d0, d1, d2, 0];
  for (let j = 0; j < 4; j++) c.ep[pos[j]] = 8 + rem.splice(digs[j], 1)[0];
  const rest: number[] = [];
  for (let i = 0; i < 12; i++) if (!pos.includes(i)) rest.push(i);
  for (let j = 0; j < 8; j++) c.ep[rest[j]] = j;
  return c;
}

// Inversion parity of a permutation array.
function permParity(a: number[]): number {
  let inv = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) inv++;
  }
  return inv % 2;
}

export function parityOf(c: CubeState): number {
  return permParity(c.cp);
}

// Placement of items 0..5 among 8 slots, mixed radix (8,7,6,5,4,3).
function placementCode(slots: number[], items: number[]): number {
  const pos = new Array<number>(6);
  for (let i = 0; i < 8; i++) if (items[i] < 6) pos[items[i]] = i;
  let v = 0;
  const free = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let k = 0; k < 6; k++) {
    const idx = free.indexOf(pos[k]);
    v = v * (8 - k) + idx;
    free.splice(idx, 1);
  }
  return v;
}

function placementDecode(v: number): number[] {
  const d = new Array<number>(6);
  let x = v;
  for (let k = 5; k >= 0; k--) {
    const base = 8 - k;
    d[k] = x % base;
    x = (x / base) | 0;
  }
  const free = [0, 1, 2, 3, 4, 5, 6, 7];
  const pos = new Array<number>(6);
  for (let k = 0; k < 6; k++) {
    pos[k] = free[d[k]];
    free.splice(d[k], 1);
  }
  return pos.concat(free);
}

// URFtoDLF: corners 0-5 placed among the 8 corner slots; slots left over
// hold corners 6,7 in the order that makes the whole permutation even.
export function urfToDlfOf(c: CubeState): number {
  return placementCode(c.cp, c.cp);
}

export function cubeFromUrfToDlf(v: number): CubeState {
  const c = blankCube();
  const slots = placementDecode(v);
  for (let k = 0; k < 6; k++) c.cp[slots[k]] = k;
  c.cp[slots[6]] = 6;
  c.cp[slots[7]] = 7;
  if (permParity(c.cp) === 1) {
    c.cp[slots[6]] = 7;
    c.cp[slots[7]] = 6;
  }
  return c;
}

// URtoDF (phase-2 form): edges 0-5 placed among the 8 non-slice slots
// (positions 0-7); leftover slots hold edges 6,7, even parity.
export function urToDfOf(c: CubeState): number {
  const items = c.ep.slice(0, 8);
  return placementCode(items, items);
}

export function cubeFromUrToDf(v: number): CubeState {
  const c = blankCube();
  const slots = placementDecode(v);
  for (let k = 0; k < 6; k++) c.ep[slots[k]] = k;
  c.ep[slots[6]] = 6;
  c.ep[slots[7]] = 7;
  if (permParity(c.ep) === 1) {
    c.ep[slots[6]] = 7;
    c.ep[slots[7]] = 6;
  }
  return c;
}
