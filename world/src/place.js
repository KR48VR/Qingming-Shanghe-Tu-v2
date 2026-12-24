/* THE PLACE. painter.js gives the painter's LAYOUT: where his dots fall if his ground is laid out flat, with far things
   small and close together. This file turns the layout into a place one can stand in:

     go(X, Z)      where a spot of the layout lies in the place        back(X, Z)   the other way
     Placing       one thing, taken whole: scaled about its anchor to its TRUE size, turned by nothing, and set down

   The ground itself. The near bank stays where the layout has it. From the middle of the river outward the ground moves so
   that the far foot of the bridge lies where bridge-frame.json puts it: the river is a little narrower there than the
   layout by itself gives, because the bridge has the length the studies give it. Beyond the far shore the ground opens
   away from the painter by 1.6 (one over the size at which he draws people there), and along the river, away from the
   bridge's foot, by about a third: far things need more room at their true size than he gave them. Beyond the stretch it
   all eases back to the layout. It is a reading: see `about` in place.json.

   Nothing here needs three.js or a browser. */
import * as P from './painter.js';

const NEAR = 8.5, FOOT = [218.96, -5.604], SPAN = NEAR - FOOT[1], OPEN = .6, WEST = .3, IN = [118, 178], OUT = [236, 272];      // FOOT: the far foot as painted, in the layout
export const TRUE_EYE = 1.6;
let far = [-2.277, 2.4];                                  // how far the far foot moves
/** Once, with bridge-frame.json. */
export function setFrame(f) { const c = f.far_foot.centre; far = [c[0] - FOOT[0], c[1] - FOOT[1]]; }
const soft = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const span = X => soft((X - IN[0]) / (IN[1] - IN[0])) * (1 - soft((X - OUT[0]) / (OUT[1] - OUT[0])));
/** How far the ground at a layout place is moved: [along, toward the painter]. */
export function shift(X, Z) {
  const d = NEAR - Z, e = span(X); if (d <= 0 || !e) return [0, 0]; const v = soft(d / SPAN), on = Math.max(0, d - SPAN), west = Math.min(0, X - FOOT[0]);
  return [e * v * (far[0] + west * WEST), e * (v * far[1] - OPEN * on * on / (on + 1.2))];
}
export const go = (X, Z) => { const [a, b] = shift(X, Z); return [X + a, Z + b]; };
export function back(X, Z) { let x = X, z = Z; for (let i = 0; i < 200; i++) { const [a, b] = shift(x, z), nx = X - a, nz = Z - b, e = Math.abs(nx - x) + Math.abs(nz - z); x += (nx - x) * .8; z += (nz - z) * .8; if (e < 1e-11) break; } return [x, z]; }

/** What the ground is at a place: like P.groundAt, asked in place metres. */
export function groundAt(X, Z) { const [x, z] = back(X, Z); return P.groundAt(x, z); }
/** Painting dots of a place on level ground, and back. */
export const dotsOf = (X, Z) => { const [x, z] = back(X, Z); return P.toPainting(x, 0, z); };
/** The painter's view of any place: what `toPainting` is for the layout. */
export const seenAt = (X, Y, Z) => { const [x, z] = back(X, Z); return P.toPainting(x, Y, z); };
export const spot = (x, g) => { const p = P.toLevel(x, g), [X, Z] = go(p.X, p.Z); return { X, Y: 0, Z }; };

/** One thing taken whole. at: its anchor in the layout [X, Y, Z]; k: its true-size factor; to: where the anchor is set down. */
export class Placing {
  constructor(at, k, to) { this.at = at; this.k = k; this.to = to; this.m = null; }
  point(p) { const { at, k, to } = this, [x, z] = this.turn(p[0] - at[0], p[2] - at[2]); return [to[0] + x * k, to[1] + (p[1] - at[1]) * k, to[2] + z * k]; }
  turn(x, z) { const m = this.m; return m ? [m[0] * x + m[1] * z, m[2] * x + m[3] * z] : [x, z]; }
  /** A house drawn aslant gets square corners: every slice of it along the ridge (d) slides along until its slopes (q) stand square to the ridge. It covers as much ground as before. */
  square({ d, q }) { const l = Math.hypot(...d), a = d[0] / l, b = d[1] / l, along = q[0] * a + q[1] * b, off = q[1] * a - q[0] * b, g = -along / off; this.m = [1 - g * a * b, g * a * a, -g * b * b, 1 + g * a * b]; return this; }
  flat(p) { const { at, k, to } = this, [x, z] = this.turn(p[0] - at[0], p[1] - at[2]); return [to[0] + x * k, to[2] + z * k]; }       // [X, Z]
}

/* ---- who stands where ---- */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), table = (rows, s) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < s) i++; const [a, b] = [rows[i], rows[i + 1]], t = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
/** place: data/place-bridge.json as the page has it: { moves: { id: [along, toward the painter] }, sizes: { id: factor } }; frame, deck: see data/sections/bridge. */
export class Places {
  constructor(place, frame, deck) { this.moves = place?.moves || {}; this.sizes = place?.sizes || {}; this.parents = place?.parents || {}; this.heights = place?.heights || {}; this.things = new Map(); this.frame = frame; if (frame) setFrame(frame); this.deck = deck; this.kept = new Map(); }
  /** What lies or stands under, in or at another thing goes with it, as in the layout: goods under their awning, guests at their table. */
  parent(id) { const t = this.things.get(this.parents[id]); return t ? this.built(t) : null; }
  /** The height of whatever a person or thing on the ground finds under it: 0, or the bridge's eased way up. */
  footing(X, Z) { const f = this.frame, c = f.near_foot.centre, x = X - c[0], z = Z - c[1], s = x * f.along[0] + z * f.along[1], u = x * f.across[0] + z * f.across[1], w = f.walking_surface; return Math.abs(u) <= f.width / 2 && s >= w.starts_at_s && s <= w.ends_at_s ? this.height(s) : 0; }
  move(id) { return this.moves[id] || [0, 0]; }
  /** Metres between an entry's spot in the layout and its place. */
  moved(e) { if (e.figure) return Math.hypot(e.figure.painted.X - e.figure.layout.X, e.figure.painted.Z - e.figure.layout.Z); if (e.doubt) return Math.hypot(e.place.X - e.layout.X, e.place.Z - e.layout.Z); const l = e.thing ? this.built(e.thing) : this.entry(e); return l ? Math.hypot(l.to[0] - l.at[0], l.to[2] - l.at[2]) : 0; }
  /** How far along (metres from the near foot) and across (metres from the middle, plus away from the boat in trouble) a layout place lies on the painted deck. */
  onDeck(X, Z) {
    const r = this.deck.rows; let best = null;
    for (let i = 0; i + 1 < r.length; i++) for (let k = 0; k <= 8; k++) { const f = k / 8, n = mix(r[i][1], r[i + 1][1], f), q = mix(r[i][2], r[i + 1][2], f), d = [q[0] - n[0], q[1] - n[1]], u = ((X - n[0]) * d[0] + (Z - n[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2), off = Math.hypot(n[0] + d[0] * u - X, n[1] + d[1] * u - Z); if (!best || off < best.off) best = { off, u, t: r[i][0] + (r[i + 1][0] - r[i][0]) * f, Y: r[i][3] + (r[i + 1][3] - r[i][3]) * f }; }
    return { s: best.t * this.frame.length, u: (best.u - .5) * this.frame.width, Y: best.Y, off: best.off, inside: best.u >= -.06 && best.u <= 1.06 && best.off < .4 };
  }
  /** Of the painted deck, the layout place that dot (x, y) shows. */
  seenOnDeck(x, y) { let best = null; for (let Y = 0; Y < 7; Y += .02) { const p = P.atHeight(x, y, Y), q = this.onDeck(p.X, p.Z), off = Math.abs(q.Y - Y) + q.off * 2 + Math.max(0, -q.u - 5, q.u - 5); if (!best || off < best.o) best = { o: off, p: { ...p, Y }, q }; } return best; }
  height(s) { return table(this.frame.walking_surface.heights, s); }
  /** The place on the bridge s metres along and u across. */
  onFrame(s, u) { const f = this.frame, c = f.near_foot.centre; return [c[0] + s * f.along[0] + u * f.across[0], this.height(s), c[1] + s * f.along[1] + u * f.across[1]]; }
  /** Placing of a thing standing on the ground or lying in the water, from its layout anchor. */
  still(id, at, size) { const g = P.toPainting(...at), k = this.sizes[id] || 1 / (size || P.localSize(g[0], P.toPainting(at[0], 0, at[2])[1])), [X, Z] = go(at[0], at[2]), m = this.move(id), up = this.parent(id), b = up ? up.point(at) : [X, at[1], Z]; return new Placing(at, k, [b[0] + m[0], at[1], b[2] + m[1]]); }
  /** Placing of a built thing, once for all its parts: anchored at the middle of its footing. */
  built(t) {
    if (t.placed) return null; if (this.kept.has(t.id)) return this.kept.get(t.id); if (t.same) { const l = this.built(t.same); this.kept.set(t.id, l); return l; }      // the other half of one house
    let lo = 1e9; for (const p of t.parts) for (const f of p.faces) for (const q of f.p) lo = Math.min(lo, q[1]); const d = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
    for (const p of t.parts) for (const f of p.faces) for (const q of f.p) if (q[1] < lo + .35 || t.boat) { d.x0 = Math.min(d.x0, q[0]); d.x1 = Math.max(d.x1, q[0]); d.z0 = Math.min(d.z0, q[2]); d.z1 = Math.max(d.z1, q[2]); }
    const h = t.hullPlan, X = h ? h.reduce((s, q) => s + q[0] / h.length, 0) : (d.x0 + d.x1) / 2, Z = h ? h.reduce((s, q) => s + q[2] / h.length, 0) : (d.z0 + d.z1) / 2, deck = this.onDeck(X, Z); let l;
    if (!t.boat && lo > .12 && deck.inside) { const g = P.toPainting(X, lo, Z), m = this.move(t.id), to = this.onFrame(deck.s + m[0], deck.u + m[1]); l = new Placing([X, lo, Z], this.sizes[t.id] || 1 / P.localSize(...g), to); l.deck = deck; } else l = this.still(t.id, [X, t.boat ? P.waterLevel() : Math.min(lo, 0) < -.1 ? P.waterLevel() : 0, Z]);
    if (t.square) l.square(t.square); this.kept.set(t.id, l); return l;
  }
  /** Placing of a thing from ground.json. */
  entry(e) { if (e.stretch !== 'bridge') { const at = e.at || e.footprint?.[0] || e.line?.[0]; if (!at) return null; const p = P.toLevel(...at), [X, Z] = go(p.X, p.Z); return X === p.X && Z === p.Z ? null : new Placing([p.X, 0, p.Z], 1, [X, 0, Z]); } const l = e.footprint || (e.at ? [e.at] : e.line); if (!l) return null; const m = l.map(q => P.toLevel(...q)).reduce((s, p) => [s[0] + p.X / l.length, s[1] + p.Z / l.length], [0, 0]); return this.still(e.id, [m[0], 0, m[1]]); }
}

/** `back` for the graphics card, from the same numbers. Used by the painter's view only. */
export const farFoot = () => far;
export const backGLSL = () => `
uniform vec2 uLensFar;
float plSoft(float t){ t = clamp(t, 0., 1.); return t * t * (3. - 2. * t); }
vec2 plShift(vec2 p){ float d = ${NEAR.toFixed(3)} - p.y; if (d <= 0.) return vec2(0.); float e = plSoft((p.x - ${IN[0]}.) / ${IN[1] - IN[0]}.) * (1. - plSoft((p.x - ${OUT[0]}.) / ${OUT[1] - OUT[0]}.)), v = plSoft(d / ${SPAN.toFixed(4)}), on = max(0., d - ${SPAN.toFixed(4)});
  return e * vec2(v * (uLensFar.x + min(0., p.x - ${FOOT[0].toFixed(3)}) * ${WEST.toFixed(3)}), v * uLensFar.y - ${OPEN.toFixed(3)} * on * on / (on + 1.2)); }
vec2 placeBack(vec2 w){ vec2 p = w; for (int i = 0; i < 26; i++) p += (w - plShift(p) - p) * .8; return p; }`;
