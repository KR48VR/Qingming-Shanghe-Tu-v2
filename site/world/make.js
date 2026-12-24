/* What a kind of thing hands back, and how it is turned into something the graphics card can draw quickly.
   A kind draws with two things only, both placed in world metres:
     pen.face([[X, Y, Z], ...], { mark, part, tone, shade }) a flat face, 3 or more corners in order round. Marked `seen`
                                                            it is painted from the painting: see looks/painted.js
     pen.ink([[X, Y, Z], ...], { width, dark, taper, mark }) an ink line through the points; width in metres
   `out: [x, y, z]` on a face of something closed is the way outward: from behind, such a face need not be drawn.
   `back: true` on a line says that it lies on a side turned from the painter. Everything that stands still is joined
   into two objects (its faces, its lines): see pool.js. */
import * as THREE from 'three';
import { go } from './place.js';
import { FacePool, LinePool } from './pool.js';
import { measure, runs, faceCode, NARROW, PULLED, SMEAR } from './looks/plain.js';

const WOODS = new Set(['plank', 'pale', 'timber', 'wood', 'woodShade', 'redwood']);
export class Pen {
  constructor(look) { this.look = look; this.pos = []; this.tone = []; this.tag = []; this.a = []; this.b = []; this.w = []; this.itag = []; this.backs = []; this.over = []; this.out = []; this.starts = []; this.cut = []; this.cutRest = []; this.cutTag = []; this.foot = []; this.entry = 0; this.mark = 'reading'; this.seed = 0; this.rest = []; this.ra = []; this.rb = []; this.placing = null; this.placed = false; this.home = []; this.homeA = []; this.homeB = []; this.homeW = []; }
  /** Take a thing whole to its place (place.js): from here on every point given is the painter's layout, kept as `rest` for
      his pixels, and is set down scaled and moved. null: as it is given. placed: the points are already the place, and wear
      his pixels only where a face says where he drew it: `rest`, the same corners in the layout. */
  at(placing, placed = false) { this.placing = placing; this.placed = placed; return this; }
  begin(number, mark) { this.entry = number; this.mark = mark; this.starts.push([this.pos.length / 9, this.a.length / 3]); }
  /** Where a corner stands in the painter's view, "The world from his side": at the place he drew it (told as a place, since that view takes every
      place back to the layout: looks/lens.js). q: the corner in the layout, or null if it is not known; here: where it stands in the place. */
  homeOf(q, here) { if (!q || !this.placing && !this.placed && q === here) return here; const [X, Z] = go(q[0], q[2]); return [X, q[1], Z]; }
  tagOf(o) { const m = this.look.MARKS.indexOf(o.mark || this.mark); if (m < 1) throw new Error('no such mark: ' + (o.mark || this.mark)); return [this.entry, m]; }

  /** o.cut: the picture's edge cuts it, so his brush cannot show it whole: it wears his paint in the painter's view only (rest.w: 6 and a bit); so too a face on which his patch would be drawn out into a smear (looks/plain.js). o.shades: a shade for each corner, in place of one for the whole face. */
  face(p, o = {}) {
    const t = this.look.toneIndex(o.tone || 'plain', o.fixed) + Math.min(o.shade || 0, 0.9), g = [...this.tagOf(o), (o.part || 0) + (o.painted ? 8 : 0) + (WOODS.has(o.tone) ? 16 * runs(o.rest || p) : 0) + 128 * faceCode(o.rest || p)];      // the last: whose tone, whether always painted, and which way its grain runs, and which way it looks
    const l = this.placing, from = o.rest || (this.placed ? null : p), at = l ? p.map(q => l.point(q)) : p, m = from && !o.cut && !o.painted ? measure(at, from) : null, w = (from ? (o.cut || m && m.pulled > (m.wide < NARROW ? PULLED : SMEAR) ? 6 : 2) : 4) + .1 * (l ? 1 / l.k : 1);      // rest.w: 2 and a bit, it may wear the painter's pixels; 4 and a bit, it may not; the bit is a tenth of the size at which he drew it
    for (let i = 1; i + 1 < p.length; i++) for (const j of [0, i, i + 1]) { this.pos.push(...at[j]); this.rest.push(...(from || o.home || p)[j], w); this.home.push(...this.homeOf((o.home || from)?.[j], at[j])); this.tone.push(o.shades ? this.look.toneIndex(o.tone, o.fixed) + Math.min(o.shades[j], 0.9) : t); this.tag.push(...g); }
    for (let i = 1; i + 1 < p.length; i++) this.out.push(...(o.out || [0, 0, 0]));
  }
  /** o.rest: the same points where the painter drew them, for a line of something set down higher than he drew it. */
  ink(p, o = {}) {
    const g = this.tagOf(o), l = this.placing, size = l ? l.k : 1, fit = l ? q => l.point(q) : q => q;
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1], n = o.tree ? 1 : Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1.6));      // a long line is several short ones, so that part of it can give way to the painter's
      this.seed = (this.seed * 0.754877 + 0.569840) % 1;
      for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n; const A = a.map((q, m) => q + (b[m] - q) * u), B = a.map((q, m) => q + (b[m] - q) * v); if (o.rest) { const c = o.rest[i], d = o.rest[i + 1]; this.ra.push(...c.map((q, m) => q + (d[m] - q) * u)); this.rb.push(...c.map((q, m) => q + (d[m] - q) * v)); } else { this.ra.push(...A); this.rb.push(...B); } { const r = o.home || o.rest, at = (q, u) => (r ? r[i].map((c, m) => c + (r[i + 1][m] - c) * u) : this.placed ? null : q), fa = fit(A), fb = fit(B); this.homeA.push(...(l || r ? this.homeOf(at(A, u), fa) : fa)); this.homeB.push(...(l || r ? this.homeOf(at(B, v), fb) : fb)); this.homeW.push((o.width || 0.05) * (o.homeSize || 1)); this.a.push(...fa); this.b.push(...fb); } this.w.push((o.width || 0.05) * size, this.seed + (o.tree ? 10 : 0), o.dark ?? 0.85, k === n - 1 ? o.taper || 0 : 0); this.itag.push(...g); this.backs.push(o.back ? 1 : 0); this.over.push(o.over || this.placed ? 1 : 0); }
    }
  }
  /** A painted outline stood up where it is painted: points in world metres, triangles in threes; foot [X, Z]. */
  stand(p, foot) { const l = this.placing; for (const q of p) { this.cut.push(...(l ? l.point(q) : q)); this.cutRest.push(...q); this.cutTag.push(this.entry, 1, 0); this.foot.push(...(l ? l.flat(foot) : foot)); } }
  /** The finished objects. pooled: for what stands still; only what shows at each distance is drawn (pool.js). */
  done(washes, lines, cuts, pooled) {
    const out = [], f32 = (x, n) => new THREE.BufferAttribute(new Float32Array(x), n); if (!this.starts.length) this.starts.push([0, 0]);
    if (this.pos.length && pooled) out.push(new FacePool(this, washes).mesh); else if (this.pos.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(this.pos, 3)); g.setAttribute('aTone', f32(this.tone, 1)); g.setAttribute('aTag', f32(this.tag, 3)); g.setAttribute('aRest', f32(this.rest, 4));
      const m = new THREE.Mesh(g, washes); m.frustumCulled = false; m.renderOrder = -2; out.push(m);
    }
    if (this.a.length && lines) { const l = new LinePool(this, lines), tag = out[0]?.geometry.attributes.aTag.array; l.faces = tag && { pos: pooled ? out[0].userData.pool.here : out[0].geometry.attributes.position.array.slice(), entry: i => tag[9 * i] }; out.push(l.mesh); }
    if (this.cut.length && cuts) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(this.cut, 3)); g.setAttribute('aDrawn', f32(this.cutRest, 3)); g.setAttribute('aTag', f32(this.cutTag, 3)); g.setAttribute('aFoot', f32(this.foot, 2));
      const m = new THREE.Mesh(g, cuts); m.frustumCulled = false; m.renderOrder = 4; m.userData.cut = true; out.push(m);
    }
    return out;
  }
}
