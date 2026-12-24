/* What stands inside the houses, and the walls that shut it in, are drawn from afar only on the sides from which they show. From nearer
   than NEAR metres all of it is drawn. From farther off the lists in hidden-from.js say, for every few faces and lines of such
   a part (a group), for 24 ways round and 6 heights of the eye, whether walls and roofs leave any of them in sight
   (world/checks/hidden_from.js looks and writes them). A group is left out only if it shows from none of the sixteen looks nearest the eye's own way . */
import { hiddenFrom } from './hidden-from.js';
export const NEAR = 25, ROUND = 24, UP = [0, 8, 18, 32, 55, 80], FACES = 12, LINES = 6;
/** The parts asked about: what stands inside, the frame that carries the roof, walls, doors and windows. */
export const INSIDE = /^(tables-inside|shelves|jar|stove|tub-inside|tea-stove|counter-inside|stores|standing-screen|chest|bamboo|frame|rafters|front-\d|inner-front|back-posts|front-posts)$|(^|-)(frame|rafters|window|wall|door|posts|screen)$/;
/** Which group a face or a line of a part belongs to, by its number. */
export const groups = p => { const f = Math.ceil(p.faces.length / FACES); return { face: k => Math.floor(k / FACES), line: k => f + Math.floor(k / LINES), count: f + Math.ceil(p.inks.length / LINES) }; };
/** For the pools (pool.js): test(eye) gives { on: 1 or 0 for each group, sign, any }, or null: all of it. null instead of a test: always all. A list made for another count is out of date. */
export function showsFrom(p) {
  const h = hiddenFrom[p.id]; if (!h || h[0] !== p.faces.length + p.inks.length) return null; const [, X, Y, Z, hex] = h, n = hex.length / (UP.length * ROUND / 4), looks = UP.length * ROUND, bits = new Uint8Array(n * looks); for (let i = 0; i < hex.length; i++) { const v = parseInt(hex[i], 16); for (let k = 0; k < 4; k++) bits[4 * i + k] = v >> k & 1; }
  let x0, y0, z0, last = null;
  return eye => { if (eye.x === x0 && eye.y === y0 && eye.z === z0) return last; x0 = eye.x; y0 = eye.y; z0 = eye.z; const x = x0 - X, y = y0 - Y, z = z0 - Z, f = Math.hypot(x, z); if (Math.hypot(f, y) < NEAR) return last = null;
    const a = Math.atan2(x, z) / (2 * Math.PI) * ROUND, i = ((Math.floor(a) % ROUND) + ROUND) % ROUND, ways = [ROUND - 1, 0, 1, 2].map(k => (i + k) % ROUND), up = Math.atan2(y, f) * 180 / Math.PI; let e = 0; while (e < UP.length - 1 && UP[e + 1] <= up) e++; const g = Math.min(UP.length - 1, e + 1), from = rows => rows.flatMap(u => ways.map(w => u * ROUND + w)), wide = from([...new Set([Math.max(0, e - 1), e, g, Math.min(UP.length - 1, g + 1)])]), on = new Uint8Array(n); let any = false, sign = 7;
    for (let k = 0, o = 0; k < n; k++, o += looks) { for (const w of wide) if (bits[o + w]) { on[k] = 1; any = true; break; } sign = (Math.imul(sign, 31) + on[k]) | 0; } return last = { on, any, sign }; };
}
