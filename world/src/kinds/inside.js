/* What stands inside the houses is drawn from afar only on the sides from which it shows. From nearer than NEAR metres it is
   always drawn. From farther off, the lists in hidden-from.js say for each part, for 24 ways round and 6 heights of the
   eye, whether walls and roofs leave any of it in sight (world/checks/hidden_from.js looks and writes them). A part is left
   out only if it shows from none of the four looks round the eye's own way. */
import { hiddenFrom } from './hidden-from.js';
export const NEAR = 15, ROUND = 24, UP = [0, 8, 18, 32, 55, 80];
/** The parts asked about: what stands inside, the frame that carries the roof, the barred back windows. */
export const INSIDE = /^(tables-inside|shelves|jar|stove|tub-inside|tea-stove|counter-inside|stores|standing-screen|chest|bamboo|frame|rafters|back-window)$|^(?!gable).*-(frame|rafters|window)$/;
/** For the pools (pool.js): given the eye, is this part to be drawn? null: always. count: how many faces and lines it has now; a list made for another count is out of date. */
export function showsFrom(id, count) {
  const h = hiddenFrom[id]; if (!h || h[0] !== count) return null; const [, X, Y, Z, bits] = h, on = (a, e) => parseInt(bits[e * 6 + (((a % ROUND) + ROUND) % ROUND >> 2)], 16) >> (((a % ROUND) + ROUND) % ROUND & 3) & 1;
  return eye => { const x = eye.x - X, y = eye.y - Y, z = eye.z - Z, f = Math.hypot(x, z); if (Math.hypot(f, y) < NEAR) return true; const a = Math.atan2(x, z) / (2 * Math.PI) * ROUND, i = Math.floor(a), up = Math.atan2(y, f) * 180 / Math.PI; let e = 0; while (e < UP.length - 1 && UP[e + 1] <= up) e++; const g = Math.min(UP.length - 1, e + 1); return !!(on(i, e) | on(i + 1, e) | on(i, g) | on(i + 1, g)); };
}
