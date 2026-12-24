/* What holds a person up: every built surface of the bridge stretch as triangles, and the nearest of them to a hip, a hand or a back.
   Used by make_rest.mjs (who rests on what) and by try_rest.mjs (marks L3 and L4). Everything stands as at the painted moment; the boat
   in trouble is taken in its painted place, and people aboard are asked about there too. */
import { skinned } from '../src/kinds/figure/batch.js'; import * as Q from '../src/place.js';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], C = .3;
/** the nearest point of a triangle to p */
export function nearest(p, [a, b, c]) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a; const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b; const on = (o, v, t) => [o[0] + v[0] * t, o[1] + v[1] * t, o[2] + v[2] * t];
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return on(a, ab, d1 / (d1 - d3)); const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return on(a, ac, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return on(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6));
  const n = 1 / (va + vb + vc || 1); return on(on(a, ab, vb * n), ac, vc * n);
}
export class Holds {
  constructor(world) {
    this.world = world; this.cells = new Map(); this.all = []; const add = (t, id) => { const i = this.all.length; this.all.push({ t, id }); const lo = [0, 1, 2].map(k => Math.floor(Math.min(t[0][k], t[1][k], t[2][k]) / C)), hi = [0, 1, 2].map(k => Math.floor(Math.max(t[0][k], t[1][k], t[2][k]) / C)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = x + ',' + y + ',' + z; (this.cells.get(k) || this.cells.set(k, []).get(k)).push(i); } };
    const cut = (t, id) => { const L = Math.max(...[[0, 1], [1, 2], [2, 0]].map(([i, j]) => Math.hypot(...sub(t[i], t[j])))); if (L < 1.2) return add(t, id); const l = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].sort((p, q) => Math.hypot(...sub(t[q[0]], t[q[1]])) - Math.hypot(...sub(t[p[0]], t[p[1]])))[0], m = t[l[0]].map((v, k) => (v + t[l[1]][k]) / 2); cut([t[l[0]], m, t[l[2]]], id); cut([m, t[l[1]], t[l[2]]], id); };      // long ones in halves, so that the squares they lie in stay few
    for (const e of world.made.things) { const put = e.placed ? null : world.places.built(e); for (const p of e.parts) { if (/rope|stay|wash|shade/.test(p.key)) continue; for (const f of p.faces) { const q = put ? f.p.map(v => put.point(v)) : f.p; for (let k = 1; k + 1 < q.length; k++) cut([q[0], q[k], q[k + 1]], e.id + '/' + p.key); } } }
  }
  /** the nearest built surface within `far` metres: { d, at, id, up: how level it lies (1 a floor, 0 a wall) }, or null. ok(id) can leave some out */
  near(p, far = .5, ok) { const lo = p.map(v => Math.floor((v - far) / C)), hi = p.map(v => Math.floor((v + far) / C)), seen = new Set(); let best = null; for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (const i of this.cells.get(x + ',' + y + ',' + z) || []) { if (seen.has(i)) continue; seen.add(i); const { t, id } = this.all[i]; if (ok && !ok(id, t)) continue; const at = nearest(p, t), d = Math.hypot(...sub(at, p)); if (d < far && (!best || d < best.d)) best = { d, at, id, t }; } if (best) best.up = level(best.t); return best; }
  /** the highest near-level built surface under p, no more than `rise` above it: a seat, a table */
  under(p, rise = .35, down = .8, reach = .05) { const seen = new Set(); let best = null; const x0 = Math.floor((p[0] - reach) / C), x1 = Math.floor((p[0] + reach) / C), z0 = Math.floor((p[2] - reach) / C), z1 = Math.floor((p[2] + reach) / C); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = Math.floor((p[1] - down) / C); y <= Math.floor((p[1] + rise) / C); y++) for (const i of this.cells.get(x + ',' + y + ',' + z) || []) { if (seen.has(i)) continue; seen.add(i); const { t, id } = this.all[i]; if (level(t) < .85) continue; const flat = t.map(q => [q[0], 0, q[2]]), at = nearest([p[0], 0, p[2]], flat); if (Math.hypot(at[0] - p[0], at[2] - p[2]) > reach) continue; const Y = Math.max(...t.map(q => q[1])); if (Y > p[1] + rise || Y < p[1] - down) continue; if (!best || Math.abs(Y - p[1]) < Math.abs(best.Y - p[1])) best = { Y, id }; } return best; }
}
const level = t => { const a = sub(t[1], t[0]), b = sub(t[2], t[0]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; return Math.abs(n[1]) / (Math.hypot(...n) || 1); };
/** The places on a person's body that can rest on something, in the world: under the hips, the hands, the forearms, the back, the soles. */
export function touch(f, now = f.now) {
  const I = f.f.index, s = Math.sin(f.heading), c = Math.cos(f.heading), z = f.size, W = p => [f.X + p[0] * z, f.Y + p[1] * z, f.Z + p[2] * z], P = now.P, rot = (q, v) => { const [x, y, zz, w] = q, tx = 2 * (y * v[2] - zz * v[1]), ty = 2 * (zz * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - zz * ty, v[1] + w * ty + zz * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; }, off = (n, v) => { const o = rot(now.Q[I[n]], v), p = P[I[n]]; return W([p[0] + o[0], p[1] + o[1], p[2] + o[2]]); };
  void s; void c; return { pelvis: W(P[I.pelvis]), hipsUnder: W([P[I.pelvis][0], P[I.pelvis][1] - HIP, P[I.pelvis][2]]), hipsBack: off('pelvis', [0, 0, -.075]), hipsFront: off('pelvis', [0, 0, .07]), hands: ['R', 'L'].map(k => off('hand' + k, [0, -.045, 0])), arms: ['R', 'L'].map(k => W(P[I['fore' + k]].map((v, i) => v * .4 + P[I['hand' + k]][i] * .6))), elbows: ['R', 'L'].map(k => W(P[I['fore' + k]])), back: off('chest', [0, .04, -.075]), belly: off('spine', [0, .05, .07]), chest: off('chest', [0, 0, .08]), soles: ['R', 'L'].map(k => off('foot' + k, [0, -.042, .03])), knees: ['R', 'L'].map(k => W(P[I['shin' + k]])), neck: W(P[I.neck]), head: W(P[I.head]) };
}
export const HIP = .105;      // from the pelvis joint down to the underside of what one sits with, in body lengths: measured on the drawn shapes of the 20 sitters whose trousers show it, .059 to .148, middle .105
/** how far the trunk leans from upright, in degrees */
export const lean = f => { const I = f.f.index, a = f.now.P[I.pelvis], b = f.now.P[I.neck]; return Math.atan2(Math.hypot(b[0] - a[0], b[2] - a[2]), b[1] - a[1]) * 180 / Math.PI; };
export const ground = (world, f) => f.floor(f.X, f.Z, f.Y); void Q; void skinned;
const FLOOR = /\/(deck|ramp|far-ramp|landing|far-landing|road|quay|stone-face|floor)/, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const meets = (p, q, [a, b, c]) => { const d = sub(q, p), e1 = sub(b, a), e2 = sub(c, a), h = cross(d, e2), k = dot(e1, h); if (Math.abs(k) < 1e-12) return null; const s = sub(p, a), u = dot(s, h) / k; if (u < 0 || u > 1) return null; const g = cross(s, e1), v = dot(d, g) / k; if (v < 0 || u + v > 1) return null; const t = dot(e2, g) / k; return t >= 0 && t <= 1 ? p.map((x, i) => x + d[i] * t) : null; };
/** what a figure's drawn surface passes through, but for the floor it stands on: Map of built thing -> { n: edges, parts, at }. Every edge of its shape against every built surface near it */
export const through = (world, H, f) => {
  const s = world.figures.items[world.figures.list.indexOf(f)].shapes[0], P = skinned(s, f.now, f.f.rest).map(q => [f.X + q[0] * f.size, f.Y + q[1] * f.size, f.Z + q[2] * f.size]), done = new Set(), hits = new Map();
  for (const T of s.tris) for (let j = 0; j < 3; j++) { const a = Math.min(T[j], T[(j + 1) % 3]), b = Math.max(T[j], T[(j + 1) % 3]), key = a * 65536 + b; if (done.has(key)) continue; done.add(key); const p = P[a], q = P[b], lo = [0, 1, 2].map(k => Math.floor(Math.min(p[k], q[k]) / C)), hi = [0, 1, 2].map(k => Math.floor(Math.max(p[k], q[k]) / C)), seen = new Set();
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (const i of H.cells.get(x + ',' + y + ',' + z) || []) { if (seen.has(i)) continue; seen.add(i); const { t, id } = H.all[i]; if (FLOOR.test(id)) continue; const m = meets(p, q, t); if (!m) continue; const k = id.replace('bridge-', ''), h = hits.get(k) || { n: 0, parts: new Set(), at: m }; h.n++; h.parts.add(s.part[a]); hits.set(k, h); } }
  return hits; };
/* ---- seats, by the drawn surface (V6) ---- */
export const SITTERS = ['017', '024', '100', '129', '144', '155', '159', '169', '170', '177', '183', '189', '213'];
const inside = (o, x, z) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i][2] > z !== o[j][2] > z && x < (o[j][0] - o[i][0]) * (z - o[i][2]) / (o[j][2] - o[i][2]) + o[i][0]) c = !c; return c; };
/** the upper face of the seat that is someone's own (kinds/seats.js, and the stool o-38 for p-189): its corners, or null */
export function seatOf(world, f) {
  const n = f.id.slice(9), e = world.made.things.find(t => t.id === (n === '189' ? 'bridge-o-38' : f.id + '-seat')), put = e.placed ? null : world.places.built(e), hip = f.now.P[f.f.index.pelvis], x = f.X + hip[0] * f.size, z = f.Z + hip[2] * f.size, l = [];
  for (const p of e.parts) for (const q0 of p.faces) { const q = put ? q0.p.map(v => put.point(v)) : q0.p, Y = q.map(v => v[1]); if (Math.max(...Y) - Math.min(...Y) < .02 && inside(q, x, z)) l.push(q); }
  return l.filter(q => n !== '017' || q[0][1] < .48).sort((a, b) => b[0][1] - a[0][1])[0] || null;      // (over p-017's bench stands his table)
}
/** how the drawn surface of someone's hips and legs, with the cloth on them, lies to a seat: { deep: how far the lowest of it goes into it, gap: how far over it the lowest is, part, at, knees: how far each is bent, in degrees } */
export function onSeat(world, f, q) {
  const C = world.figures, s = C.items[C.list.indexOf(f)].shapes[0], P = skinned(s, f.now, f.f.rest).map(v => [f.X + v[0] * f.size, f.Y + v[1] * f.size, f.Z + v[2] * f.size]), top = q[0][1]; let low = 9, part = '', at = null;
  for (const T of s.tris) for (let j = 0; j < 3; j++) { const a = P[T[j]], b = P[T[(j + 1) % 3]], k = s.part[T[j]]; if (!/^(top|hips|leg|chest|belt|cloth|skirt|apron)/.test(k)) continue; for (let u = 0; u < 1; u += .1) { const p = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * u); if (p[1] - top >= low || p[1] < top - .3 || !inside(q, p[0], p[2])) continue; low = p[1] - top; part = k; at = p; } }
  const I = f.f.index, N = f.now.P, bend = k => { const a = N[I['thigh' + k]], b = N[I['shin' + k]], c = N[I['foot' + k]], u = sub(b, a), v = sub(c, b); return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / Math.hypot(...u) / Math.hypot(...v)))) * 180 / Math.PI; };
  return { deep: Math.max(0, -low), gap: Math.max(0, low), part, at, knees: [bend('R'), bend('L')], hips: f.Y + (N[I.pelvis][1] - HIP) * f.size - top, over: inside(q, f.X + N[I.pelvis][0] * f.size, f.Z + N[I.pelvis][2] * f.size) };
}
