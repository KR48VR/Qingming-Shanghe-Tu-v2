/* POSTS AND THIN TIMBERS. A post a hand wide is ten dots wide in the painting. Worn by the post one stands beside, those ten dots are a blotch, and on
   a side the painter saw only at a slant they are drawn out into smears. Such a part is drawn plainly by us: the middle tone of its own paint, and
   ink strokes along it. In the painter's view it still shows as he painted it.   All numbers here come from the shapes and from painter.js. */
import * as P from '../painter.js';
export const NARROW = .3, PULLED = 2.4, SMEAR = 4;                       // metres; times, on a narrow face; times, on any
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
/** A flat face. now: its corners at true size; rest: where the painter drew them. Gives { wide: its narrower measure in metres, pulled: how many times wider than its due his patch is drawn out, the way it is worst, area }. */
export function measure(now, rest) {
  let long = null; for (let i = 0; i < now.length; i++) { const d = sub(now[(i + 1) % now.length], now[i]), l = len(d); if (!long || l > long.l) long = { l, d }; } if (!long.l) return { wide: 0, pulled: 1, area: 0 };
  const u = long.d.map(v => v / long.l), across = q => { const d = sub(q, now[0]), a = dot(d, u); return [a, d.map((v, k) => v - a * u[k])]; }, far = now.map(across).sort((a, b) => len(b[1]) - len(a[1]))[0][1], w = len(far); if (w < 1e-6) return { wide: 0, pulled: 1, area: 0 };
  const v = far.map(q => q / w), at = now.map(q => { const d = sub(q, now[0]); return [dot(d, u), dot(d, v)]; }), wide = Math.min(...[0, 1].map(k => Math.max(...at.map(q => q[k])) - Math.min(...at.map(q => q[k]))));
  const D = rest.map(q => P.toPainting(...q)); let best = null; for (let i = 1; i + 1 < now.length; i++) { const det = (at[i][0] - at[0][0]) * (at[i + 1][1] - at[0][1]) - (at[i + 1][0] - at[0][0]) * (at[i][1] - at[0][1]); if (!best || Math.abs(det) > Math.abs(best.det)) best = { det, i }; } if (Math.abs(best.det) < 1e-7) return { wide, pulled: 1, area: 0 };
  const i = best.i, a = sub([...at[i], 0], [...at[0], 0]), b = sub([...at[i + 1], 0], [...at[0], 0]), J = [0, 1].map(k => { const p = D[i][k] - D[0][k], q = D[i + 1][k] - D[0][k]; return [(p * b[1] - q * a[1]) / best.det, (q * a[0] - p * b[0]) / best.det]; });      // dots of the painting for a metre along u and along v
  const s = J[0][0] ** 2 + J[0][1] ** 2 + J[1][0] ** 2 + J[1][1] ** 2, d = Math.abs(J[0][0] * J[1][1] - J[0][1] * J[1][0]), least = Math.sqrt(Math.max(0, (s - Math.sqrt(Math.max(0, s * s - 4 * d * d))) / 2)), g = P.toPainting(rest[0][0], 0, rest[0][2])[1], due = P.scaleAt(D[0][0]) * P.localSize(D[0][0], g);
  return { wide, pulled: due / Math.max(least, 1e-6), area: at.reduce((q, p, k) => { const r = at[(k + 1) % at.length]; return q + p[0] * r[1] - r[0] * p[1]; }, 0) / 2 * Math.sign(best.det), due };
}
/** The way a face looks, in one whole number (1 to 65536; 0: it has none): what the screen would guess from dot to dot flickers. Read back in looks/painted.js. */
export function faceCode(q) {
  let n = [0, 0, 0]; for (let i = 1; i + 1 < q.length; i++) { const a = sub(q[i], q[0]), b = sub(q[i + 1], q[0]); n = [n[0] + a[1] * b[2] - a[2] * b[1], n[1] + a[2] * b[0] - a[0] * b[2], n[2] + a[0] * b[1] - a[1] * b[0]]; }
  const w = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]); if (!(w > 1e-9)) return 0; let [x, y, z] = n.map(v => v / w); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
  return 1 + Math.round((x * .5 + .5) * 254) * 256 + Math.round((y * .5 + .5) * 254);
}
/** Which way a face runs, for the grain of its wood: eighths of a half turn from level, in the measures looks/painted.js draws by (level along the face, and up it). */
export function runs(q) {
  let d = null, l = 0; for (let i = 0; i < q.length; i++) { const e = sub(q[(i + 1) % q.length], q[i]), m = len(e); if (m > l * 1.001) { l = m; d = e; } } if (!d) return 0;
  let n = [0, 0, 0]; for (let i = 1; i + 1 < q.length; i++) { const a = sub(q[i], q[0]), b = sub(q[i + 1], q[0]); n = [n[0] + a[1] * b[2] - a[2] * b[1], n[1] + a[2] * b[0] - a[0] * b[2], n[2] + a[0] * b[1] - a[1] * b[0]]; } const w = len(n); if (w < 1e-9) return 0; n = n.map(v => v / w);
  let s = [-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]; const m = len(s); s = m * m > .02 ? s.map(v => v / m) : [0, 0, 1]; const u = [s[1] * n[2] - s[2] * n[1], s[2] * n[0] - s[0] * n[2], s[0] * n[1] - s[1] * n[0]]; return ((Math.round(Math.atan2(dot(d, s), dot(d, u)) / Math.PI * 8) % 8) + 8) % 8;
}
const STICK = /post|pole|frame|fence|rail|stake|prop|stilt|timber|rafter|mast|spar|yoke|shaft|shelves|ties|upright|brace|beam$|perch|stand/;
const BOARD = /fascia|gable-boards/;                        // boards along an eave: up to .6 m, but hardly a stroke of his on them, so that close by only the grain of the scan shows
/** The numbers of the entries that are thin throughout: of what the painter saw of them, six parts in ten or more is narrower than NARROW, and they are sticks by name or his patch on them is pulled out. */
export function thin(world) {
  const out = new Set(); for (const e of world.entries) { if (!e.thing || !e.part) continue; const l = world.places.built(e.thing), k = l ? l.k : 1; let all = 0, slim = 0, pulled = 0; const name = e.id.split('/').pop(), most = BOARD.test(name) ? .6 : NARROW; for (const f of e.part.faces) { if (f.bare) continue; const m = measure(f.p.map(q => q.map(v => v * k)), f.rest || f.p); all += m.area; if (m.wide < most) { slim += m.area; if (m.pulled > PULLED) pulled += m.area; } } if (slim > .6 * all && (STICK.test(name) || BOARD.test(name) || pulled > .5 * slim)) out.add(e.number); } return out;
}
