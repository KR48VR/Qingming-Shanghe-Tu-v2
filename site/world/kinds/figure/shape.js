/* What a body is built of: rings joined into skins, and ink strokes laid on them. Everything is in body lengths, on the
   standing body (see bones.js); each corner knows which one or two joints carry it. No three.js. */

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

/** Numbered chance draws for one figure: the same id always gives the same folds. */
export function draws(id) { let n = 7; for (const c of id) n = (Math.imul(n, 31) + c.codePointAt(0)) >>> 0; return () => { n = (n + 0x6D2B79F5) >>> 0; let t = Math.imul(n ^ (n >>> 15), n | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Shape {
  constructor(id, fine = true) { this.far = fine === 'far'; this.fine = fine === true; this.p = []; this.b = []; this.w = []; this.colour = []; this.shade = []; this.hang = []; this.part = []; this.tris = []; this.strokes = []; this.draw = draws(id); }
  /** Which joints carry what comes next, and what part and colour it is. */
  as(part, colour, shade = 0) { this.P = part; this.C = colour; this.S = shade; return this; }
  corner(p, b, shade = this.S, hang = 0) { this.p.push(p); this.b.push([b[0], b[1] ?? b[0]]); this.w.push(b[1] === undefined ? 0 : b[2]); this.colour.push(this.C); this.shade.push(shade); this.hang.push(hang); this.part.push(this.P); return this.p.length - 1; }

  /** A skin through rings, from the top ring to the bottom one. A ring: { c: [x, y, z], r: [across, deep], b, shade, hang }
      lies level unless it has its own `u` (a quarter round, toward the left) and `v` (the front). `b` is [joint] or
      [joint, joint, share of the second], or a sum giving that for (angle, point). `wave(angle)` moves a corner:
      [out, up]. A ring may give its places itself: `f(angle)` -> [x, y, z]. Angles: 0 is the front, a quarter is the left. Returns the skin, on which strokes can be laid. */
  loft(rings, { n = 8, caps = '', open = 0, full = false } = {}) {
    if (full && !this.fine) { n = this.far ? 7 : 10; rings = rings.filter((r, i) => i === 0 || i === rings.length - 1 || r.keep); }      // a big full sack goes flat when it loses the rings a coat can spare
    else if (this.far) { n = this.beast ? Math.max(4, Math.ceil(n * .5)) : /^(hat|load)/.test(this.P) ? Math.max(5, Math.ceil(n * (this.near && this.P === 'hat' ? .32 : .5))) : Math.max(3, Math.ceil(n * .28)); if (rings.length > 2) { const m = rings.length > 6 ? [Math.round((rings.length - 1) * .3), Math.round((rings.length - 1) * .65)] : rings.length > 3 ? [rings.length >> 1] : []; rings = rings.filter((r, i) => i === 0 || i === rings.length - 1 || m.includes(i)); } } else
    if (!this.fine) { n = Math.max(4, Math.ceil(n * .55)); if (rings.length > 3) rings = rings.filter((r, i) => i === 0 || i === rings.length - 1 || (r.keep ?? i % 2 === (rings.length > 5 ? 0 : 1))); }
    const at = (r, a) => {
      if (r.f) return r.f(a);
      const s = Math.sin(a), c = Math.cos(a), w = r.wave ? r.wave(a) : [1, 0], u = r.u || [r.r[0], 0, 0], v = r.v || [0, 0, r.r[1]];
      return [r.c[0] + (u[0] * s + v[0] * c) * w[0], r.c[1] + (u[1] * s + v[1] * c) * w[0] + w[1], r.c[2] + (u[2] * s + v[2] * c) * w[0]];
    };
    const bone = (r, a, p) => typeof r.b === 'function' ? r.b(a, p) : r.b, ids = rings.map(r => { const o = []; for (let i = 0; i < n; i++) { const a = TAU * i / n, p = at(r, a); o.push(this.corner(p, bone(r, a, p), r.shade ?? this.S, r.hang || 0)); } return o; });
    const small = this.far && !this.beast && /^(hand|foot|neck|face)/.test(this.P), skip = small && ((this.once ||= new Set()).has(this.P) || this.P === 'neck'); if (small) this.once.add(this.P);      // far off, fingers and toes are not told apart
    for (let k = 0; k + 1 < rings.length && !skip; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = ids[k][i], b = ids[k][j], c = ids[k + 1][j], d = ids[k + 1][i]; if (open && Math.abs(Math.PI - TAU * (i + .5) / n) < open) continue;
      this.tris.push([a, d, c], [a, c, b]);
    }
    if (caps.includes('t') && !skip) for (let i = 1; i + 1 < n; i++) this.tris.push([ids[0][0], ids[0][i], ids[0][i + 1]]);
    if (caps.includes('b') && !skip) { const e = ids[ids.length - 1]; for (let i = 1; i + 1 < n; i++) this.tris.push([e[0], e[i + 1], e[i]]); }
    /* the second kit: an open hem is turned in a little, so that the outline goes round it */
    if (this.near && this.fine && !caps.includes('b') && /^(top|leg|hips|arm)/.test(this.P) && !(rings[rings.length - 1].hang > .02)) { const e = ids[ids.length - 1], r = rings[rings.length - 1], q = e.map((i, k) => { const c = r.c; return this.corner(this.p[i].map((v, m) => c[m] + (v - c[m]) * (m === 1 ? 1 : .86)), bone(r, TAU * k / n, this.p[i]), .3, r.hang || 0); }); for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.tris.push([e[i], q[i], q[j]], [e[i], q[j], e[j]]); } }
    /* a place on the skin: `a` in turns (0 front, .25 left, .5 back), `t` from 0 at the first ring to 1 at the last, by ring */
    const on = (a, t) => {
      const f = clamp(t, 0, 1) * (rings.length - 1), k = Math.min(Math.floor(f), rings.length - 2), g = f - k, A = a * TAU, seg = ((A / TAU * n) % n + n) % n, i = Math.floor(seg), h = seg - i;
      const q = r => { const x = at(r, TAU * i / n), y = at(r, TAU * (i + 1) / n); return x.map((v, m) => v + (y[m] - v) * h); }, x = q(rings[k]), y = q(rings[k + 1]), p = x.map((v, m) => v + (y[m] - v) * g);
      const r = g < .5 ? rings[k] : rings[k + 1], b = bone(r, A, p), mid = rings[k].c.map((v, m) => v + (rings[k + 1].c[m] - v) * g), d = p.map((v, m) => v - mid[m]), l = Math.hypot(...d) || 1;
      return { p, b, n: d.map(v => v / l), hang: (rings[k].hang || 0) + ((rings[k + 1].hang || 0) - (rings[k].hang || 0)) * g };
    };
    const byY = y => { for (let k = 0; k + 1 < rings.length; k++) { const p = rings[k].c[1], q = rings[k + 1].c[1]; if ((y <= p && y >= q) || (y >= p && y <= q)) return (k + (p === q ? 0 : (y - p) / (q - p))) / (rings.length - 1); } return Math.abs(y - rings[0].c[1]) < Math.abs(y - rings[rings.length - 1].c[1]) ? 0 : 1; };
    return { on, byY, rings, part: this.P };
  }
  /** Loose faces, for flat things: corners in order round, all carried alike. Seen from both sides. */
  sheet(points, b, shade) { const i = points.map(p => this.corner(p, b, shade)); for (let k = 1; k + 1 < i.length; k++) this.tris.push([i[0], i[k], i[k + 1]]); }

  /** An ink stroke through places on a skin: [[turns round, height or share], ...]. `y`: the second number is a height. */
  ink(skin, places, { width = .0105, dark = .82, taper = 0, y = true, far = false, lift = .0035 } = {}) {
    if (!this.fine && !far) return; if (this.far && width < .0098) return;
    this.line(places.map(([a, t]) => { const o = skin.on(a, y ? skin.byY(t) : t); return { p: o.p.map((v, m) => v + o.n[m] * lift), b: o.b, n: o.n, hang: o.hang }; }), { width, dark, taper, part: skin.part });
  }
  /** An ink stroke through free points: { p, b, n } or [x, y, z] with one `b` for all. `taper` thins the end; -1 both ends. */
  line(points, { b, width = .0105, dark = .82, taper = 0, part = this.P, n = [0, 0, 0], dab = false } = {}) {
    if (this.far && (width < .0098 || (points.length > 4 && taper))) return; if (this.far && points.length > 4) points = points.filter((_, i) => i % 2 === 0 || i === points.length - 1);
    const q = points.map(p => Array.isArray(p) ? { p, b, n, hang: 0 } : p), m = q.length - 1;
    for (let i = 0; i < m; i++) this.strokes.push({ a: q[i], b: q[i + 1], width, dark, taper: taper && i === m - 1 ? taper : 0, seed: this.draw(), part, dab });
  }
}
