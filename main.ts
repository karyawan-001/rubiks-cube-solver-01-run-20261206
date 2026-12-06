// Entrypoint: reads every cube.txt under the input directory, solves
// each cube with the two-phase search, and writes solution.txt for it.
// Only the two MAKEFUN_* environment variables are read; no clock, no
// network, no randomness, so repeated runs agree byte for byte.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyMoves, blankCube, cloneCube, fromFacelets, isSolved, moveName } from './cubie.ts';
import { buildTables } from './tables.ts';
import { makeSolver } from './search.ts';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const tables = buildTables();
const solver = makeSolver(tables);

for (const id of readdirSync(I).sort()) {
  let line = '\n';
  try {
    const s = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
    const cube = fromFacelets(s);
    if (cube) {
      const sol = solver.solveCube(cube);
      if (sol) {
        // Replay the answer on the cube itself before trusting it.
        const check = cloneCube(cube);
        applyMoves(check, sol.moves);
        if (isSolved(check)) line = sol.moves.map(moveName).join(' ') + '\n';
      }
    }
  } catch (e) {
    console.error('solve failed for ' + id + ': ' + String(e));
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), line);
}

// Keep the module importable without side effects elsewhere.
export { blankCube };
