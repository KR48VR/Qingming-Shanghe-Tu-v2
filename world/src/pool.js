/* Many things in one draw. What stands still in the world lies in two pools: one of faces, one of ink lines. Each pool
   keeps a list of its clusters (one for each entry), and before each picture writes out which faces and lines to draw:
   only what is in sight, only what is large enough to show at that distance, near things first, and no line that would
   be thrown away anyway because, from the painter's side, his own line is there. Nothing else about the look changes. */
import * as THREE from 'three';
import * as P from './painter.js';
import { seenAt } from './place.js';
import { slim } from './looks/slim.js';

const WIDE = 1024 * 4;                                   // dots across the lines' table: a line takes 4
const LINE_W = .5, LINE_L = 7, FACE = 1.8, PACE = .5;             // in dots of the screen: a line thinner or shorter, or a face smaller, is not drawn
const step = v => Math.pow(2, Math.floor(Math.log2(Math.max(v, 1e-3)) * 3) / 3);      // sizes are taken in steps, so that the lists are not written again at every pace
const toEye = new THREE.Vector3(), mid = new THREE.Vector3();

/** Clusters of a pen: [{ box, faces: [from, to], lines: [from, to] }], from the marks the pen kept at every begin(). */
function clusters(pen) {
  const out = []; pen.starts.forEach((s, i) => { const e = pen.starts[i + 1] || [pen.pos.length / 9, pen.a.length / 3]; if (e[0] > s[0] || e[1] > s[1]) out.push({ faces: [s[0], e[0]], lines: [s[1], e[1]], from: s.from, box: new THREE.Box3() }); });
  for (const c of out) { for (let i = c.faces[0] * 9; i < c.faces[1] * 9; i += 3) c.box.expandByPoint(mid.set(pen.pos[i], pen.pos[i + 1], pen.pos[i + 2])); for (let i = c.lines[0] * 3; i < c.lines[1] * 3; i += 3) { c.box.expandByPoint(mid.set(pen.a[i], pen.a[i + 1], pen.a[i + 2])); c.box.expandByPoint(mid.set(pen.b[i], pen.b[i + 1], pen.b[i + 2])); } }
  return out;
}
/** What of a cluster can be seen, and how large a metre is there on the screen (0: not at all). */
function near(c, view) { return view.sees(c.box, view.eye || !c.home ? c.box.dots : c.home) ? step(86 / view.dotsPerPixel(c.box)) : 0; }

/** What stands in a house, or shuts it in, says which of its groups show from the eye's side (kinds/inside.js). null: all. */
const shown = (c, view) => (c.from && view.eye ? c.from.test(view.eye) : null);

export class FacePool {
  constructor(pen, material) {
    const n = pen.pos.length / 9, g = new THREE.BufferGeometry(), f = (x, k) => new THREE.BufferAttribute(new Float32Array(x), k);
    g.setAttribute('position', f(pen.pos, 3)); g.setAttribute('aTone', f(pen.tone, 1)); g.setAttribute('aTag', f(pen.tag, 3)); g.setAttribute('aRest', f(pen.rest, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(n * 3), 1)); g.index.setUsage(THREE.DynamicDrawUsage);
    this.list = clusters(pen).filter(c => c.faces[1] > c.faces[0]); this.eye = new THREE.Vector3(1e9, 0, 0); this.here = Float32Array.from(pen.pos); this.there = Float32Array.from(pen.home);
    this.plane = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const o = pen.out, p = pen.pos; this.plane.set([o[3 * i], o[3 * i + 1], o[3 * i + 2], o[3 * i] * p[9 * i] + o[3 * i + 1] * p[9 * i + 1] + o[3 * i + 2] * p[9 * i + 2]], 4 * i); }      // each closed thing's faces: the plane they lie in
    for (const c of this.list) {                          // each cluster's faces from the largest to the smallest
      const size = []; for (let i = c.faces[0]; i < c.faces[1]; i++) { let m = 0; for (let k = 0; k < 3; k++) { const a = i * 9 + k * 3, b = i * 9 + (k + 1) % 3 * 3; m = Math.max(m, Math.hypot(pen.pos[a] - pen.pos[b], pen.pos[a + 1] - pen.pos[b + 1], pen.pos[a + 2] - pen.pos[b + 2])); } size.push([m, i]); }
      size.sort((a, b) => b[0] - a[0]); c.size = Float32Array.from(size, s => s[0]); c.order = Uint32Array.from(size, s => s[1]); if (c.from) c.of = Uint16Array.from(size, s => c.from.tri[s[1] - c.faces[0]]); c.dots = restOf(pen.rest, c.faces);
    }
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.renderOrder = -2; this.mesh.userData.pool = this; this.write(this.list.map(c => [c, c.order.length]));
  }
  /** The painter's view: everything stands where he drew it (make.js, homeOf). */
  seat(on) { if (!!this.seated === on) return; this.seated = on; const p = this.mesh.geometry.attributes.position; p.array.set(on ? this.there : this.here); p.needsUpdate = true; this.sign = null; if (on) for (const c of this.list) c.home ||= dotsIn(this.there, c.faces[0] * 9, c.faces[1] * 9); }
  /** eye: leave out the faces of closed things that turn away from it; [x, y, z, 1] a place, [x, y, z, 0] a direction. */
  write(what, eye) {
    const ix = this.mesh.geometry.index, a = ix.array, q = this.plane; let n = 0;
    for (const [c, m, , w] of what) for (let i = 0; i < m; i++) { if (w && !w.on[c.of[i]]) continue; const f = c.order[i], v = f * 3, k = f * 4; if (eye && (q[k] || q[k + 1] || q[k + 2]) && q[k] * eye[0] + q[k + 1] * eye[1] + q[k + 2] * eye[2] - q[k + 3] * eye[3] < (eye[3] ? -PACE : -.02)) continue; a[n++] = v; a[n++] = v + 1; a[n++] = v + 2; }
    ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true; this.mesh.geometry.setDrawRange(0, n); this.drawn = n / 3; this.sign = null;
  }
  update(view) {
    const what = []; let sign = 0;
    this.list.forEach((c, i) => { const s = near(c, view); if (!s) return; const w = shown(c, view); if (w && !w.any) return; let m = c.size.length; if (c.size[m - 1] * s < FACE) { let a = 0, b = m; while (a < b) { const k = (a + b) >> 1; if (c.size[k] * s >= FACE) a = k + 1; else b = k; } m = a; } if (!m) return; what.push([c, m, view.eye ? step(c.box.distanceToPoint(view.eye) + 1) : 0, w]); sign = (Math.imul(sign, 31) + i * 7919 + m + (w ? w.sign : 0)) | 0; });
    const moved = view.eye ? this.eye.distanceTo(view.eye) > PACE * .98 : this.eye.x < 1e8;      // the faces are chosen with half a metre to spare, so they hold until the eye has gone as far
    if (sign === this.sign && !moved) return; what.sort((a, b) => a[2] - b[2]); if (view.eye) this.eye.copy(view.eye); else this.eye.set(1e9, 0, 0); const sh = P.shares();
    this.write(what, view.eye ? [...view.eye, 1] : this.seated ? null : [0, sh.depth, sh.upright, 0]);      // where he drew them his bridge shows its top and its under side at once: there every face is drawn
    this.sign = sign;
  }
  /** For the painter's map: everything that stands in one box of the painting. */
  whole(b) { this.write(this.list.filter(c => c.dots.x1 > b.x0 && c.dots.x0 < b.x1).map(c => [c, c.order.length])); }
}

export class LinePool {
  constructor(pen, material) {
    const n = this.n = pen.a.length / 3, tall = Math.max(1, Math.ceil(n * 4 / WIDE)), d = this.data = new Float32Array(WIDE * tall * 4);
    this.a = pen.a; this.b = pen.b; const ra = pen.ra, rb = pen.rb; this.back = Uint8Array.from(pen.backs); this.over = Uint8Array.from(pen.over);      // over: it runs across faces the painter did not show, so his own line cannot be there
    this.saw = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const o = i * 16; d[o + 3] = pen.w[4 * i]; d[o + 7] = pen.w[4 * i + 1]; d[o + 8] = pen.w[4 * i + 2]; d[o + 9] = pen.w[4 * i + 3]; d[o + 10] = pen.itag[2 * i]; d[o + 11] = pen.itag[2 * i + 1]; }
    this.places(pen.a, pen.b);
    this.table = new THREE.DataTexture(d, WIDE, tall, THREE.RGBAFormat, THREE.FloatType); this.table.needsUpdate = true;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const s = new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1); s.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aStroke', s); g.instanceCount = n;
    const m = this.mesh = new THREE.Mesh(g, material); m.frustumCulled = false; m.renderOrder = 5; m.userData.pool = this;
    m.onBeforeRender = (r, sc, cam, geo, mat) => { mat.uniforms.uLines.value = this.table; mat.uniformsNeedUpdate = true; };
    /* where the painter saw each end of each line: [x, y, nearness] twice, kept from the painted moment */
    this.rest = new Float32Array(n * 6); this.byChunk = new Map(); const sh = P.shares();
    for (let i = 0; i < n; i++) for (let e = 0; e < 2; e++) { const q = e ? rb : ra, X = q[3 * i], Y = q[3 * i + 1], Z = q[3 * i + 2], [x, y] = P.toPainting(X, Y, Z); this.rest.set([x, y, Z * sh.upright + Y * sh.depth], 6 * i + 3 * e); const c = Math.max(0, Math.min(17, Math.floor(x / 2048))); if (!this.byChunk.has(c)) this.byChunk.set(c, []); this.byChunk.get(c).push(2 * i + e); }
    this.tree = Uint8Array.from({ length: n }, (_, i) => pen.w[4 * i + 1] >= 5 ? 1 : 0); this.width = Float32Array.from({ length: n }, (_, i) => pen.w[4 * i]);
    this.homeA = Float32Array.from(pen.homeA); this.homeB = Float32Array.from(pen.homeB); this.homeW = Float32Array.from(pen.homeW); this.list = clusters(pen).filter(c => c.lines[1] > c.lines[0]); this.sort(this.list);
  }
  /** The painter's view: as for the faces. */
  seat(on) { if (!!this.seated === on || !this.homeA) return; this.seated = on; for (let i = 0; i < this.n; i++) this.data[16 * i + 3] = on ? this.homeW[i] : this.width[i]; this.places(on ? this.homeA : this.a, on ? this.homeB : this.b); this.sign = null; if (on) for (const c of this.list) c.home ||= dotsIn(this.homeA, c.lines[0] * 3, c.lines[1] * 3, this.homeB); }
  /** Evidence is shown for the first time: which lines carry the mark of a part too thin for a pattern. Kept with the mark: 8 for each centimetre of the part's width. */
  slim() { if (this.slimmed) return; this.slimmed = true; const d = this.data, w = slim(this.a, this.b, this.n, i => d[16 * i + 10], this.faces, this.tree); for (let i = 0; i < this.n; i++) if (w[i]) d[16 * i + 11] += 8 * w[i]; this.table.needsUpdate = true; }
  places(a, b) { const d = this.data; for (let i = 0; i < this.n; i++) { const o = i * 16; d[o] = a[3 * i]; d[o + 1] = a[3 * i + 1]; d[o + 2] = a[3 * i + 2]; d[o + 4] = b[3 * i]; d[o + 5] = b[3 * i + 1]; d[o + 6] = b[3 * i + 2]; } if (this.table) this.table.needsUpdate = true; }
  /** Lines in three groups, each from the most to the least visible: always wanted; hidden or drawn by the painter as seen from his side; a tree's branches. */
  sort(list) {
    for (const c of list) {
      const g = [[], [], [], []]; for (let i = c.lines[0]; i < c.lines[1]; i++) { const l = Math.hypot(this.a[3 * i] - this.b[3 * i], this.a[3 * i + 1] - this.b[3 * i + 1], this.a[3 * i + 2] - this.b[3 * i + 2]), s = Math.min(this.width[i] / LINE_W, l / (this.tree[i] ? 6 : LINE_L)); g[this.tree[i] ? 3 : this.saw[i] === 3 ? 1 : this.back[i] ? 2 : 0].push([s, i]); }
      c.groups = g.map(q => { q.sort((a, b) => b[0] - a[0]); return { size: Float32Array.from(q, s => s[0]), order: Uint32Array.from(q, s => s[1]), of: c.from ? Uint16Array.from(q, s => c.from.seg[s[1] - c.lines[0]]) : null }; });
    }
    this.sign = null;
  }
  /** The painter's map of one part of the scroll is ready: note which ends of which lines he drew himself. drew(x, y, nearness, entry): and his own patch is still worn there; drewAll: whatever became of the patch, for his own view */
  heed(chunk, drew, drewAll) {
    const mine = this.byChunk.get(chunk); if (!mine) return; let changed = false;
    for (const k of mine) { const i = k >> 1, e = k & 1, o = 6 * i + 3 * e, bit = 1 << e, was = this.saw[i]; const D = 16 * i + 14 + e, all = !this.over[i] && drewAll(this.rest[o], this.rest[o + 1], this.rest[o + 2], this.data[16 * i + 10]) ? 1 : 0; if (this.data[D] !== all) { this.data[D] = all; changed = true; } if (!this.over[i] && drew(this.rest[o], this.rest[o + 1], this.rest[o + 2], this.data[16 * i + 10])) this.saw[i] |= bit; else this.saw[i] &= ~bit; if (this.saw[i] !== was) { this.data[16 * i + 12] = this.saw[i] & 1; this.data[16 * i + 13] = this.saw[i] >> 1; changed = true; } }
    if (changed) { this.table.needsUpdate = true; this.sort(this.list); }
  }
  update(view) {
    const s = this.mesh.geometry.attributes.aStroke, what = []; let sign = 0;
    this.list.forEach((c, i) => {
      const k = near(c, view); if (!k) return; const w = shown(c, view); if (w && !w.any) return; let side = 1, square = true, his = true; if (view.eye) { c.box.getCenter(mid); toEye.copy(view.eye).sub(mid); side = toEye.z / Math.max(.01, Math.hypot(toEye.x, toEye.z)); square = side > .8 && toEye.y < .42 * toEye.length() && c.box.distanceToPoint(view.eye) > 3; const l = toEye.length(), d = c.box.distanceToPoint(view.eye); his = d > 6 && (toEye.y * .4104 + toEye.z * .9119) / l > .96 && toEye.y / l < .7; if (d < 3) side = 0; }
      c.groups.forEach((g, j) => { if (!g.size.length || (j === 1 && his) || (j === 2 && square) || (j === 3 && !view.eye)) return; let a = 0, b = g.size.length; while (a < b) { const q = (a + b) >> 1; if (g.size[q] * k >= 1) a = q + 1; else b = q; } if (a) { what.push([g.order, a, w, g.of]); sign = (Math.imul(sign, 31) + i * 7919 + j * 104729 + a + (w ? w.sign : 0)) | 0; } });
    });
    if (sign === this.sign) return; let n = 0; for (const [o, m, w, of] of what) for (let i = 0; i < m; i++) if (!w || w.on[of[i]]) s.array[n++] = o[i];
    s.clearUpdateRanges(); s.addUpdateRange(0, n); s.needsUpdate = true; this.mesh.geometry.instanceCount = this.drawn = n; this.sign = sign;
  }
}
/** The dots a run of points covers in the painting: places, taken back to the layout. */
const dotsIn = (a, i0, i1, b) => { const d = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; for (const l of b ? [a, b] : [a]) for (let i = i0; i < i1; i += 3) { const [x, y] = seenAt(l[i], l[i + 1], l[i + 2]); d.x0 = Math.min(d.x0, x); d.x1 = Math.max(d.x1, x); d.y0 = Math.min(d.y0, y); d.y1 = Math.max(d.y1, y); } return d; };
/** Where the painter drew the faces of a cluster. */
const restOf = (r, [a, b]) => { const d = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; for (let i = a * 3; i < b * 3; i++) if (r[4 * i + 3] < 4 || r[4 * i + 3] >= 6) { const [x, y] = P.toPainting(r[4 * i], r[4 * i + 1], r[4 * i + 2]); d.x0 = Math.min(d.x0, x); d.x1 = Math.max(d.x1, x); d.y0 = Math.min(d.y0, y); d.y1 = Math.max(d.y1, y); } return d; };
export const dotsOf = b => { const d = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; for (let i = 0; i < 8; i++) { const [x, y] = P.toPainting(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); d.x0 = Math.min(d.x0, x); d.x1 = Math.max(d.x1, x); d.y0 = Math.min(d.y0, y); d.y1 = Math.max(d.y1, y); } return d; };
