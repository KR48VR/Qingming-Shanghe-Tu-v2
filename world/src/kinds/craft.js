/* The shaping tools the bridge stretch is built with: timbers, roofs, mats, umbrellas, tables.

   Places are painting dots with one number more: [x, y, g] is what is PAINTED at (x, y) and STANDS OVER the ground
   painted at height g. `at(x, y, g)` turns it into metres through painter.js, so a thing given this way always falls
   back on its own paint, whatever tilt or scale the painter's view has. Small sizes (the thickness of a post) are in
   local metres: the size beside the people painted there. No world length is kept here.

   A thing is made of parts. Each part names a rule from evidence.js for what the painter shows (`r`) and one for what
   he does not (`b`). Every face is given its outward side, and a face that turns away from the painter, or that
   covered.js lists as standing behind something else at the painted moment, takes the rule `b`. */
import { covered } from './covered.js';
import { RULES } from './evidence.js';
import { strokes, quiet } from './strokes.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const V = { sub, add, mul, dot, cross, len, unit, mix };
export const normal = p => { let n = [0, 0, 0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; n = add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]); } return unit(n); };   // for a face with its corners in order, seen from outside, counter-clockwise

/** A curve through [[x, y], ...], straight between them. */
export const along = (list, x) => { const up = list[0][0] < list.at(-1)[0]; let i = 0; while (i < list.length - 2 && (up ? list[i + 1][0] < x : list[i + 1][0] > x)) i++; const a = list[i], b = list[i + 1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); };

export class Craft {
  constructor(P) { this.P = P; this.things = []; this.thing = null; this.part = null; const a = P.atHeight(17900, 900, 0), b = P.atHeight(17900, 900, 1); this.eye = unit([0, 1, b.Z - a.Z]); }   // the way from a thing to the painter: two places at different heights that he paints on the same dot

  /* ---- things and parts ---- */
  begin(id, kind, o) { this.plant = null; this.thing = { id, kind, name: { en: o.name[0], zh: o.name[1] }, box: o.box, ground: o.ground || [], parts: [], walls: [], floors: [], notes: o.notes || null }; this.things.push(this.thing); this.part = null; return this.thing; }
  /** Start (or go back to) a part. o: r, b (rule names), mark notes; move (see moving.js) makes it a part of its own that can move. */
  as(key, name, r = 'seen', b = 'back', o = {}) {
    let p = this.thing.parts.find(q => q.key === key);
    if (!p) { for (const k of [r, b]) if (!RULES[k]) throw new Error('no such rule: ' + k); p = { id: this.thing.id + '/' + key, key, name: { en: name[0], zh: name[1] }, r, b, faces: [], inks: [], move: o.move ? (this.plant ? { ...o.move, at: this.plant(o.move.at) } : o.move) : null, covered: sets(covered[this.thing.id + '/' + key]) }; this.thing.parts.push(p); }
    this.part = p; return this;
  }
  wall(...points) { this.thing.walls.push(points.map(p => (this.plant && p.length > 2 ? this.plant(p) : p)).map(p => [p[0], p.length > 2 ? p[2] : p[1]])); }
  /** A wall for the walker's feet between two places, a little thick so that nobody slips through it. */
  bar(a, b, w = .28) { if (this.plant) { a = this.plant(a); b = this.plant(b); } const d = unit([b[0] - a[0], 0, b[2] - a[2]]), n = [-d[2] * w / 2, d[0] * w / 2], e = [d[0] * .06, d[2] * .06]; this.thing.walls.push([[a[0] - e[0] + n[0], a[2] - e[1] + n[1]], [b[0] + e[0] + n[0], b[2] + e[1] + n[1]], [b[0] + e[0] - n[0], b[2] + e[1] - n[1]], [a[0] - e[0] - n[0], a[2] - e[1] - n[1]]]); }
  /** A floor above the ground to stand on: near-left, near-right, far-right, far-left. */
  floor(a, b, c, d) { this.thing.floors.push([{ n: [a[0], a[2]], f: [d[0], d[2]], Y: a[1] }, { n: [b[0], b[2]], f: [c[0], c[2]], Y: b[1] }]); }

  /* ---- places ---- */
  at(x, y, g) { const p = this.P.toLevel(x, g); return [p.X, this.P.raised(x, g, y), p.Z]; }
  on(x, g, Y = 0) { const p = this.P.toLevel(x, g); return [p.X, Y, p.Z]; }
  high(x, y, Y) { const p = this.P.atHeight(x, y, Y); return [p.X, Y, p.Z]; }
  water(x, y) { return this.high(x, y, this.P.waterLevel()); }
  /** One local metre here, in world metres. */
  m(x, g) { return this.metres ? 1 : this.P.localSize(x, g); }      // metres: set while a thing is built at its true size
  size(p) { if (this.metres) return 1; const [x, g] = this.P.toPainting(p[0], 0, p[2]); return this.m(x, g); }
  dots(p) { return this.P.toPainting(...p); }

  /* ---- faces and lines ----
     plant: set (see shades.js, foot) while something is built that the painter stood on the great bridge. It is shaped at its
     painted place, then set down on the true bridge at its true size; its painted place is kept as `rest`.
     restOf: the same for what is built at its true place at once, as the bridge is: gives the painted place of a point. */
  faces(n) { return dot(n, this.eye) > .02; }
  /** One face, corners in order. o.out: a point INSIDE the solid, so that the face is turned outward. o.r names another rule for it. */
  face(p, o = {}) {
    let n = normal(p); if (o.out && dot(n, sub(p[0], o.out)) < 0) { p = [...p].reverse(); n = mul(n, -1); if (o.shades) o = { ...o, shades: [...o.shades].reverse() }; }
    const part = this.part, i = part.faces.length, front = this.faces(n), k = part.covered;
    let r = o.r || part.r; if (RULES[r].mark === 'seen') { if (!front || o.back) r = o.b || part.b; else if (k && k.f.has(i)) r = 'hidden'; else if (k && k.o.has(i)) r = 'off-picture'; }
    if (o.back && !o.r) r = o.b || part.b;
    part.faces.push({ bare: !!o.bare, shades: o.shades, p: this.plant ? p.map(this.plant) : p, n, r, front, rest: this.plant ? p : this.restOf ? p.map(this.restOf) : undefined, tone: o.tone || 'plank', shade: o.shade ?? (n[1] > .7 ? .03 : n[1] < -.3 ? .42 : front ? .1 + .14 * Math.abs(n[0]) : .28) });
    return this;
  }
  ink(p, o = {}) { let r = o.r || this.part.r; const k = this.part.covered, i = this.part.inks.length; if (RULES[r].mark === 'seen') { if (o.back) r = o.b || this.part.b; else if (k && k.i.has(i)) r = 'hidden'; else if (k && k.p.has(i)) r = 'off-picture'; } this.part.inks.push({ p: this.plant ? p.map(this.plant) : p, r, rest: this.plant ? p : this.restOf ? p.map(this.restOf) : undefined, width: (o.width || .03) * (this.plant ? this.plant.k : 1), dark: o.dark ?? .75, taper: o.taper || 0, back: !!o.back }); return this; }
  /** A thin thing seen from both sides. The far side is a second face a finger's breadth behind. */
  sheet(p, o = {}) {
    let n = normal(p), q = p; if (dot(n, this.eye) < 0) { q = [...p].reverse(); n = mul(n, -1); }
    const s = this.size(p[0]), t = mul(n, -(o.thick || .015) * s); this.face(q, o); this.face(q.map(v => add(v, t)).reverse(), { ...o, shade: Math.min(.8, (o.shade ?? .1) + .2), back: true, r: undefined, b: o.b });
    if (o.edge !== 0) this.ink([...q, q[0]], { width: (o.edge || .03) * s, dark: o.dark ?? .75, r: o.r });
    return this;
  }

  /* ---- solids ---- */
  /** A squared timber from p to q (world places), w wide and h high, in local metres. */
  timber(p, q, w, h, o = {}) {
    const s = o.s || this.size(p), d = unit(sub(q, p)); let a = Math.abs(d[1]) > .985 ? (o.side || [1, 0, 0]) : unit(cross(d, [0, 1, 0])); const b = unit(cross(a, d)); a = unit(cross(d, b));
    const c = (e, i, j) => add(e, add(mul(a, i * w * s / 2), mul(b, j * h * s / 2))), A = [c(p, -1, -1), c(p, 1, -1), c(p, 1, 1), c(p, -1, 1)], B = [c(q, -1, -1), c(q, 1, -1), c(q, 1, 1), c(q, -1, 1)], mid = mix(p, q, .5), front = [];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, f = [A[i], A[j], B[j], B[i]]; this.face(f, { tone: 'plank', ...o, out: mid }); front.push(this.faces(this.part.faces.at(-1).n)); }
    if (o.ends !== false) { this.face(A, { tone: 'plank', ...o, out: mid }); this.face(B, { tone: 'plank', ...o, out: mid }); }
    const W = (o.line || .022) * s; if (W) for (let i = 0; i < 4; i++) { const f = front[i] || front[(i + 3) % 4]; if (o.few && !f) continue; this.ink([A[i], B[i]], { width: W, dark: o.dark ?? .75, back: !f, r: o.r }); }
    if (W && o.ends !== false && !o.few) { this.ink([...A, A[0]], { width: W, dark: .6, r: o.r, back: !this.faces(mul(d, -1)) }); this.ink([...B, B[0]], { width: W, dark: .6, r: o.r, back: !this.faces(d) }); }
    return this;
  }
  /** A round log or pole. */
  log(p, q, r, o = {}) {
    const n = o.n || 6, s = o.s || this.size(p), d = unit(sub(q, p)), a = unit(cross(d, Math.abs(d[1]) > .98 ? [1, 0, 0] : [0, 1, 0])), b = cross(a, d), R = (o.r2 ?? r) * s, mid = mix(p, q, .5); r *= s;
    const ring = (e, k) => Array.from({ length: n }, (_, i) => add(e, add(mul(a, k * Math.cos(i / n * 6.2832)), mul(b, k * Math.sin(i / n * 6.2832))))), A = ring(p, r), B = ring(q, R);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.face([A[i], A[j], B[j], B[i]], { tone: 'plank', ...o, r: o.rule, out: mid }); }
    if (o.ends !== false) { this.face(A, { tone: 'woodShade', r: o.rule, b: o.b, out: mid }); this.face(B, { tone: 'woodShade', r: o.rule, b: o.b, out: mid }); }
    const side = unit(cross(d, this.eye)), W = (o.line || .02) * s; if (o.line !== 0) for (const k of [-1, 1]) this.ink([add(p, mul(side, k * r * .96)), add(q, mul(side, k * R * .96))], { width: W, dark: o.dark ?? .75, r: o.rule });
    return this;
  }
  /** An upright block on a ground plan [[X, , Z], ...] from Y0 to Y1. */
  block(plan, Y0, Y1, o = {}) {
    const lo = plan.map(p => [p[0], Y0, p[2]]), hi = plan.map(p => [p[0], Y1, p[2]]), n = plan.length, mid = mul(add(lo.reduce(add), hi.reduce(add)), .5 / n), s = o.s || this.size(plan[0]), W = (o.line ?? .025) * s, fr = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.face([lo[i], lo[j], hi[j], hi[i]], { ...o, out: mid }); fr.push(this.faces(this.part.faces.at(-1).n)); }
    if (o.top !== false) this.face(hi, { ...o, out: mid, shade: o.topShade }); if (o.bottom !== false && Y0 > .02) this.face(lo, { ...o, out: mid });
    if (W) for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = (i + n - 1) % n; this.ink([lo[i], hi[i]], { width: W, dark: .7, r: o.r, back: !(fr[i] || fr[k]) }); this.ink([hi[i], hi[j]], { width: W, dark: .75, r: o.r }); this.ink([lo[i], lo[j]], { width: W, dark: .6, r: o.r, back: !fr[i] }); }
    return this;
  }
  /** A slack or curved line through world places. sag in local metres. */
  rope(p, q, sag = 0, o = {}) { const n = o.n || 8, s = this.size(p), out = []; for (let i = 0; i <= n; i++) { const t = i / n, v = mix(p, q, t); v[1] -= 4 * sag * s * t * (1 - t); out.push(v); } this.ink(out, { width: (o.width || .035) * s, dark: o.dark ?? .7, r: o.r }); return out; }
  through(list, o = {}) { const s = this.size(list[0]); return this.ink(list, { ...o, width: (o.width || .03) * s }); }

  /** Characters one under another on an upright board, from its lower left corner to its upper right. No text: quiet marks that are not characters. */
  write(text, a, b, r) {
    const list = text ? [...text].map(ch => { if (!strokes[ch]) throw new Error('no strokes for ' + ch); return strokes[ch]; }) : [quiet, quiet], n = list.length, H = b[1] - a[1], w = Math.hypot(b[0] - a[0], b[2] - a[2]), cell = Math.min(H / n, w * 1.25);
    list.forEach((ch, i) => { for (const l of ch) this.ink(l.map(([x, y]) => { const t = x / 10; return [a[0] + (b[0] - a[0]) * t, b[1] - H * (i + .5) / n + cell * (.5 - y / 10) * .92, a[2] + (b[2] - a[2]) * t]; }), { width: Math.min(cell, w) * .085, dark: .92, r }); });
    return this;
  }

  /* ---- roofs and shades ---- */
  /** One slope of a roof between a ridge line and an eave line (world places), hanging a little between them.
      kind: tile, mat, thatch, plank, cloth. */
  slope(r0, r1, e0, e1, o = {}) {
    const s = o.s || this.size(e0), kind = o.kind || 'tile', sag = (o.sag ?? .1) * s, n = o.strips || (sag ? 5 : 1), th = (o.thick ?? (kind === 'thatch' ? .16 : kind === 'tile' ? .09 : .03)) * s, tone = o.tone || { tile: 'roof', mat: 'mat', thatch: 'thatch', plank: 'plank', cloth: 'cloth' }[kind];
    const p = (u, t) => { const v = mix(mix(r0, r1, u), mix(e0, e1, u), t); v[1] -= sag * Math.sin(Math.PI * t) * (1 - .25 * t); return v; }, inside = add(mix(mix(r0, r1, .5), mix(e0, e1, .5), .5), [0, -9 * s, 0]);
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, top = [p(0, a), p(1, a), p(1, b), p(0, b)]; this.face(top, { tone, shade: (o.shade ?? .06) + .04 * (i % 2), out: inside, b: o.b }); this.face(top.map(v => [v[0], v[1] - th, v[2]]), { tone: o.under || (kind === 'tile' ? 'reed' : tone), shade: .38, out: add(inside, [0, 30 * s, 0]), b: o.ub || o.b }); }
    const front = this.faces(normalUp(p)), low = [p(0, 1), p(1, 1)]; this.face([low[0], low[1], [low[1][0], low[1][1] - th, low[1][2]], [low[0][0], low[0][1] - th, low[0][2]]], { tone, shade: .3, out: mix(r0, r1, .5), b: o.b });
    for (const u of [0, 1]) for (let i = 0; i < n; i++) { const a = p(u, i / n), b = p(u, (i + 1) / n); this.face([a, b, [b[0], b[1] - th, b[2]], [a[0], a[1] - th, a[2]]], { tone, shade: .26, out: p(.5, .5), b: o.b }); }
    const line = (f, w, dark) => { const l = []; for (let i = 0; i <= n; i++) l.push(f(i / n)); this.ink(l, { width: w * s, dark, back: !front, b: o.b }); };
    line(t => p(0, t), .045, .8); line(t => p(1, t), .045, .8); this.ink([low[0], low[1]], { width: .05 * s, dark: .85, back: !front, b: o.b }); this.ink([p(0, 0), p(1, 0)], { width: .04 * s, dark: .75, back: !front, b: o.b });
    const L = len(sub(e1, e0)) / s, D = len(sub(mix(r0, r1, .5), mix(e0, e1, .5))) / s;
    const lift = v => [v[0], v[1] + .012 * s, v[2]];
    if (front && !o.back && RULES[this.part.r].mark === 'seen') return p;      // the painter's own tiles and mats lie on this slope: no need to draw them again
    if (kind === 'tile') {
      const cols = Math.max(4, Math.round(L / (o.tile || .24))), rows = Math.max(4, Math.round(D / (o.course || .22)));
      for (let i = 1; i < cols; i++) line(t => lift(p(i / cols, t)), .02, .3);
      for (let j = 1; j < rows; j++) for (let i = 0; i < cols; i++) { const t = (j + (i % 2) * .5) / rows; if (t >= 1) continue; this.ink([lift(p((i + .1) / cols, t)), lift(p((i + .9) / cols, t))], { width: .035 * s, dark: .5, back: !front, b: o.b }); }
    } else if (kind === 'mat') {
      const a = o.battens || [Math.max(3, Math.round(L / .75)), Math.max(2, Math.round(D / .55))];
      for (let i = 1; i < a[0]; i++) line(t => lift(p(i / a[0], t)), .025, .6);
      for (let j = 1; j < a[1]; j++) this.ink([lift(p(0, j / a[1])), lift(p(1, j / a[1]))], { width: .03 * s, dark: .65, back: !front, b: o.b });
      const w = Math.round(L / .16), h = Math.round(D / .16), k = Math.min(14, h); for (let i = -k; i < w; i++) for (const d of [1, -1]) { const u0 = i / w, u1 = (i + k) / w, c0 = Math.max(0, u0), c1 = Math.min(1, u1); if (c1 <= c0) continue; const t0 = (c0 - u0) / (u1 - u0), t1 = (c1 - u0) / (u1 - u0); this.ink([lift(p(c0, d > 0 ? t0 : 1 - t0)), lift(p(c1, d > 0 ? t1 : 1 - t1))], { width: .012 * s, dark: .28, back: !front, b: o.b }); }
    } else if (kind === 'thatch') {
      const c = Math.round(L / .1); for (let i = 0; i < c; i++) { const a = (i % 5) * .17, u = i / c; this.ink([lift(p(u, a)), lift(p(Math.min(1, u + .01), Math.min(1, a + .35)))], { width: .02 * s, dark: .45, taper: .5, back: !front, b: o.b }); }
    } else { const c = Math.max(3, Math.round(L / (o.board || .28))); for (let i = 1; i < c; i++) line(t => lift(p(i / c, t)), .018, .5); }
    return p;
  }
  /** Where the ridge stands, when the painter shows ridge and front eave and the rule gives the slope: rise over run. */
  ridgeOver(ridge, eave, k = .5) {
    const [a, b] = ridge, [c, d] = eave, line = q => { const [x, , g] = [q[0], 0, q[2]], t = d[0] === c[0] ? 0 : (x - c[0]) / (d[0] - c[0]); return c[2] + t * (d[2] - c[2]); }, E = [this.at(...c), this.at(...d)], dir = unit([E[1][0] - E[0][0], 0, E[1][2] - E[0][2]]);
    const far = p => { const v = sub(p, E[0]); return Math.abs(v[0] * dir[2] - v[2] * dir[0]); };
    const base = o => (o.length > 2 ? o[2] : c[2]); let lo = -900, hi = 900;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], Ye = (E[0][1] + E[1][1]) / 2, level = g => this.at(mid[0], mid[1], g), side = p => { const v = sub(p, E[0]); return v[0] * dir[2] - v[2] * dir[0]; };
    const f = g => { const p = level(g); return p[1] - Ye - k * far(p); };              // too high on the near side, too low on the far
    let g0 = Math.max(c[2], d[2]) + 400, sign = side(level(-400)); lo = -900; hi = g0; while (hi - lo > .05) { const g = (lo + hi) / 2, p = level(g); if (side(p) * sign <= 0 || f(g) > 0) hi = g; else lo = g; }
    const G = level((lo + hi) / 2), Y = G[1];                                          // the ridge is level: its two ends at the same height
    return [this.high(a[0], a[1], Y), this.high(b[0], b[1], Y)];
  }
  /** The other slope: each place under the front one carried on as far again beyond the ridge, along the slant the painter gave the roof's ends. e: the place; R, E: the ridge's and the front eave's two ends. */
  mirror(e, R, E) { const d = [E[1][0] - E[0][0], E[1][2] - E[0][2]], u = ((e[0] - E[0][0]) * d[0] + (e[2] - E[0][2]) * d[1]) / (d[0] ** 2 + d[1] ** 2), r = mix(R[0], R[1], u), f = mix(E[0], E[1], u); return [e[0] + 2 * (r[0] - f[0]), e[1], e[2] + 2 * (r[2] - f[2])]; }

  /** A big umbrella: painted box x0..x1, y0..y1, its pole standing at g. */
  umbrella(x0, x1, y0, y1, g, o = {}) {
    const cx = (x0 + x1) / 2, C = this.on(cx, g), R = (this.on(x1, g)[0] - this.on(x0, g)[0]) / 2, s = this.m(cx, g), flat = Math.min(1, .47 * (y1 - y0) / (this.P.toPainting(C[0], 0, C[2] + R)[1] - g)), Rz = R * flat, [, gz] = this.P.toPainting(C[0], 0, C[2] + Rz), n = o.ribs || 28;   // where the painter's rim is flatter than a level circle would be, it is kept as flat as he drew it
    const lean = o.lean || 0, Y = this.P.raised(cx, gz, y1 - Math.abs(lean) * .3), top = this.P.raised(cx, g, y0 + 2), tilt = (this.P.raised(cx, g, 0) - this.P.raised(cx, g, lean)) / 2;
    const rim = i => { const a = i / n * 6.28318; return [C[0] + R * Math.cos(a), Y + tilt * Math.cos(a), C[2] + Rz * Math.sin(a)]; }, belly = i => { const a = i / n * 6.28318, k = .55; return [C[0] + k * R * Math.cos(a), Y + (top - Y) * .62 + tilt * k * Math.cos(a), C[2] + k * Rz * Math.sin(a)]; }, tip = [C[0], top, C[2]], under = [C[0], Y - 4 * s, C[2]], over = [C[0], top + 9 * s, C[2]] /* well above: the rim falls more steeply than the crown, and the tip itself lies below its slope */, down = v => [v[0], v[1] - .03 * s, v[2]], tone = o.tone || 'cloth'; if (o.dry) return { C, Y: Y - Math.abs(tilt), top, R };
    for (let i = 0; i < n; i++) {
      const a = rim(i), b = rim(i + 1), c = belly(i), d = belly(i + 1); this.face([a, b, d, c], { tone, shade: .06 + .03 * (i % 2), out: under }); this.face([c, d, tip], { tone, shade: .04 + .03 * (i % 2), out: under });
      this.face([down(a), down(b), down(d), down(c)], { tone, shade: .34, out: over, b: 'under-umbrella' }); this.face([down(c), down(d), down(tip)], { tone, shade: .4, out: over, b: 'under-umbrella' });
      this.ink([a, b], { width: .05 * s, dark: .8 }); this.ink([tip, c, a], { width: .022 * s, dark: .5 }); if (i % 2 === 0) this.ink([down(down(c)), [C[0], Y - .25 * s, C[2]]], { width: .02 * s, dark: .5, r: 'under-umbrella' });
    }
    return { C, Y, top, R };
  }

  /* ---- furniture ---- */
  /** A table or bench: its near-left foot at (x, g); w dots along, d dots back, slant dots its far side is shifted along; h dots high. */
  table(x, g, w, d, h, slant = 0, o = {}) {
    const Y = this.P.heightOf(x, g, h) + (o.up || 0), q = [[x, g], [x + w, g], [x + w + slant, g - d], [x + slant, g - d]].map(p => this.on(p[0], p[1])), s = this.m(x, g), t = (o.thick || .05) * s, b = o.up || 0;
    this.block(q, Y - t, Y, { tone: o.tone || 'plank', s, topShade: 0, r: o.r }); const c = mul(q.reduce(add), .25), leg = o.leg || .055;
    for (const v of q) { const p = mix(v, c, .08); this.timber([p[0], b, p[2]], [p[0], Y - t, p[2]], leg, leg, { ends: false, few: true, s, r: o.r }); }
    if (o.rail !== false) for (const [i, j] of [[0, 3], [1, 2], [0, 1]]) { const a = mix(q[i], c, .08), e = mix(q[j], c, .08), y = b + (Y - b) * (o.rail || .45); this.timber([a[0], y, a[2]], [e[0], y, e[2]], leg * .7, leg * .8, { ends: false, few: true, s, r: o.r }); }
    if (o.wall !== false) this.wall(...q);
    return { Y, q, put: (u, v) => { const p = mix(mix(q[0], q[1], u), mix(q[3], q[2], u), v); return [p[0], Y, p[2]]; } };
  }
  /** A round thing of turned profile [[radius, height], ...] in local metres standing at p: a bowl, a jar, a basket. */
  round(p, prof, o = {}) {
    const n = o.n || 10, s = (o.s || this.size(p)) * (o.big || 1), ring = ([r, h]) => Array.from({ length: n }, (_, i) => [p[0] + r * s * Math.cos(i / n * 6.2832), p[1] + h * s, p[2] + r * s * Math.sin(i / n * 6.2832)]), R = prof.map(ring);
    for (let k = 0; k + 1 < prof.length; k++) { const c = [p[0], p[1] + (prof[k][1] + prof[k + 1][1]) / 2 * s, p[2]], inner = o.open && k >= o.open; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = R[k][i], b = R[k][j], q = R[k + 1][j], e = R[k + 1][i], f = [a, b, q, e]; if (Math.abs(prof[k][0]) < 1e-6) f.splice(0, 2, a); else if (Math.abs(prof[k + 1][0]) < 1e-6) f.splice(2, 2, e); if (prof[k][0] === prof[k + 1][0] && prof[k][1] === prof[k + 1][1]) continue; const nn = normal(f), away = sub(f[0], [p[0], 0, p[2]]), slopeUp = prof[k + 1][1] - prof[k][1]; let g = f; const wantOut = inner ? -1 : 1, d = Math.abs(prof[k][1] - prof[k + 1][1]) > 1e-6 ? dot(nn, [away[0], 0, away[2]]) * wantOut : nn[1] * (o.flatUp === false ? -1 : 1); if (d < 0) g = [...f].reverse(); void c; void slopeUp; this.face(g, { tone: o.tone || 'plain', shade: o.shade, r: o.r }); } }
    const W = (o.line ?? .018) * s / (o.big || 1); if (W) { for (const k of o.rings || [0, prof.length - 1]) this.ink([...R[k], R[k][0]], { width: W, dark: .7, r: o.r }); for (const k of [-1, 1]) this.ink(prof.map(([r, h]) => [p[0] + k * r * s, p[1] + h * s, p[2]]), { width: W, dark: .7, r: o.r }); }
    return this;
  }
  bowl(p, o = {}) { return this.round(p, [[.035, 0], [.09, .05], [.07, .05], [.0, .025]], { n: 8, tone: 'pale', open: 2, rings: [1], ...o }); }
  jar(p, big = 1, o = {}) { return this.round(p, [[.13, 0], [.2, .16], [.19, .32], [.11, .42], [.13, .46], [.1, .46], [0, .44]], { n: 10, tone: 'clay', rings: [4], big, open: 5, ...o }); }
  basket(p, big = 1, o = {}) { this.round(p, [[.2, 0], [.27, .16], [.28, .32], [.25, .32], [0, .27]], { n: 12, tone: 'basket', rings: [0, 2], big, open: 3, ...o }); const s = this.size(p) * big; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; this.ink([[p[0] + .2 * s * Math.cos(a), p[1], p[2] + .2 * s * Math.sin(a)], [p[0] + .275 * s * Math.cos(a + .2), p[1] + .32 * s, p[2] + .275 * s * Math.sin(a + .2)]], { width: .012 * s, dark: .45, r: o.r }); } return this; }
  sack(p, L = .8, r = .17, a = 0, o = {}) { const s = this.size(p), c = Math.cos(a) * L / 2 * s, d = Math.sin(a) * L / 2 * s, y = p[1] + r * s; this.log([p[0] - c, y, p[2] - d], [p[0], y + .02 * s, p[2]], r * .6, { r2: r, n: 8, tone: 'cloth', rule: o.r, line: .016 }); this.log([p[0], y + .02 * s, p[2]], [p[0] + c, y, p[2] + d], r, { r2: r * .6, n: 8, tone: 'cloth', rule: o.r, line: .016 }); return this; }
}
const sets = c => c && Object.fromEntries(['f', 'o', 'i', 'p'].map(k => [k, new Set((c[k] || '').split(',').filter(Boolean).flatMap(r => { const [a, b = a] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }))]));   // the lists in covered.js: '3,7-12'
const normalUp = p => { const n = normal([p(0, 0), p(1, 0), p(1, 1), p(0, 1)]); return n[1] < 0 ? mul(n, -1) : n; };
