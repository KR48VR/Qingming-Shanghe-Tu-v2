/* Draws what is built, from the painter's view, on a grid of dots, without a browser. In the painter's view the nearer
   of two things on one dot is the one that stands over the lower ground, whatever tilt is used, so this holds
   for any setting of the view. Used by try_built.mjs and seen_faces.mjs. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import * as P from '../src/painter.js';
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f)));
export const STEP = 2, X0 = 15800, X1 = 19980, W = (X1 - X0) / STEP, H = Math.ceil(1757 / STEP);
P.start(read('world/data/painter.json'), read('world/data/ground.json'));
if (process.env.UNCOVERED) { const { covered } = await import('../src/kinds/covered.js'); for (const k in covered) delete covered[k]; }
const { make } = await import('../src/kinds/built.js'), { RULES } = await import('../src/kinds/evidence.js');
export { P, RULES }; export const built = make(P);
const see = p => { const [x, y] = P.toPainting(...p); return [(x - X0) / STEP, y / STEP, p[1] * built.craft.eye[1] + p[2] * built.craft.eye[2]]; };
/** Call put(cell, depth) for each dot of a face. */
export function fill(pts, put) {
  const q = pts.map(see), under = P.waterLevel() - .01;
  for (let i = 1; i + 1 < q.length; i++) { const [a, b, c] = [q[0], q[i], q[i + 1]], area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(area) < 1e-9) continue;
    const Y = [pts[0][1], pts[i][1], pts[i + 1][1]];
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - .5)); y <= Math.min(H - 1, Math.max(a[1], b[1], c[1]) - .5); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - .5)); x <= Math.min(W - 1, Math.max(a[0], b[0], c[0]) - .5); x++) {
      const X = x + .5, V = y + .5, w1 = ((X - a[0]) * (c[1] - a[1]) - (V - a[1]) * (c[0] - a[0])) / area, w2 = ((b[0] - a[0]) * (V - a[1]) - (b[1] - a[1]) * (X - a[0])) / area, w0 = 1 - w1 - w2; if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
      const wet = w0 * Y[0] + w1 * Y[1] + w2 * Y[2] < under; put(y * W + x, w0 * a[2] + w1 * b[2] + w2 * c[2], wet);
    } }
}
/** The dots along an ink line. */
export function trace(pts, put) { const q = pts.map(see); for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], n = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))) + 1; for (let k = 0; k <= n; k++) { const t = k / n, x = Math.floor(a[0] + (b[0] - a[0]) * t), y = Math.floor(a[1] + (b[1] - a[1]) * t); if (x >= 0 && x < W && y >= 0 && y < H) put(y * W + x, a[2] + (b[2] - a[2]) * t); } } }
