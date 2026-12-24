/* One batch of figures: many bodies, three draws. The skins of all of them lie in one mesh, the strokes in one texture,
   the joints in another (one row a figure). Moving a figure writes its joints, nothing else.

   Each figure is held at three sizes of detail, fine, plain and far; `setDetail` chooses for each figure 0 fine, 1
   plain, 2 far or -1 not drawn, `worn` 1 for those without outline and strokes, 2 for those without strokes, and only the lists of what to draw are written again. */
import * as THREE from 'three';
import { SLOTS, qRot, rows, add } from './bones.js';
import { figureMaterials } from '../../looks/figures-painted.js';

const WIDE = 1536;                                       // dots across the strokes' texture: a whole number of strokes
export const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/** Where every corner of a shape is, in body lengths, once its joints are placed: for fitting, marks and aHome. */
export function skinned(shape, now, rest) {
  const put = (j, p) => add(now.P[j], qRot(now.Q[j], [p[0] - rest[j][0], p[1] - rest[j][1], p[2] - rest[j][2]]));
  return shape.p.map((p, i) => { const [a, b] = shape.b[i], w = shape.w[i], A = put(a, p); if (w < .001) return A; const B = put(b, p); return [A[0] + (B[0] - A[0]) * w, A[1] + (B[1] - A[1]) * w, A[2] + (B[2] - A[2]) * w]; });
}

/** Even outward directions at every corner of a standing shape. Corners at the same place on the same part share one. */
function normals(s) {
  const n = s.p.map(() => [0, 0, 0]);
  for (const [a, b, c] of s.tris) { const A = s.p[a], B = s.p[b], C = s.p[c], u = B.map((v, i) => v - A[i]), v = C.map((q, i) => q - A[i]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [a, b, c]) for (let k = 0; k < 3; k++) n[i][k] += x[k]; }
  return n.map(v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; });
}

export class Batch {
  /** items: [{ number, frame, shapes: [fine, plain], colours: { slot: [r, g, b] }, marks(shape) -> { tri, stroke }, homes(shape) -> [[X, Y, Z], ...], each corner's place in the world at the painted moment }] */
  constructor(items, { steady = false } = {}) {
    this.n = items.length; this.items = items; this.detail = new Int8Array(this.n).fill(1);
    const pos = [], nor = [], bone = [], col = [], hang = [], tag = [], home = [], stroke = []; this.faces = []; this.lines = [];
    items.forEach((it, f) => {
      const F = [], L = [];
      for (const s of it.shapes) {
        const base = pos.length / 3, n = normals(s), m = it.marks(s), homes = it.homes ? it.homes(s) : null, own = new Int8Array(s.p.length).fill(-1), list = [], extra = [];
        /* a face's mark is read from its last corner; a corner wanted by two marks is doubled */
        s.tris.forEach((t, i) => {
          const want = m.tri[i]; let k = [2, 1, 0].find(q => own[t[q]] === want); if (k === undefined) k = [2, 1, 0].find(q => own[t[q]] === -1);
          let r = k === undefined ? t : k === 2 ? t : k === 1 ? [t[2], t[0], t[1]] : [t[1], t[2], t[0]];
          if (k === undefined) { const j = s.p.length + extra.length; extra.push([t[2], want]); r = [t[0], t[1], j]; } else own[r[2]] = want;
          list.push(base + r[0], base + r[1], base + r[2]);
        });
        const corner = (i, mark) => { pos.push(...s.p[i]); nor.push(...n[i]); bone.push(s.b[i][0], s.b[i][1], s.w[i], f); const c = it.colours[s.colour[i]] || it.colours.top || [190, 160, 110]; col.push(c[0], c[1], c[2], Math.round(Math.min(1, s.shade[i]) * 255)); hang.push(s.hang[i]); tag.push(it.number, Math.max(1, mark)); home.push(...(homes ? homes[i] : [0, 0, 0])); };
        s.p.forEach((_, i) => corner(i, own[i])); for (const [i, mark] of extra) corner(i, mark);
        F.push(new Uint32Array(list)); const from = stroke.length / 24, pack = b => b[0] + 32 * (b[1] ?? b[0]) + 1024 * Math.round((b[1] === undefined ? 0 : b[2]) * 63);
        s.strokes.forEach((k, i) => stroke.push(...k.a.p, pack(k.a.b), ...k.b.p, pack(k.b.b), k.width, k.seed, k.dark, k.taper, f, it.number, Math.max(1, m.stroke[i]), k.dab ? 1 : 0, ...k.a.n, k.a.hang || 0, ...k.b.n, k.b.hang || 0));
        L.push([from, stroke.length / 24]);
      }
      this.faces.push(F); this.lines.push(L);
    });
    const tall = Math.max(1, Math.ceil(stroke.length / 4 / WIDE)), data = new Float32Array(WIDE * tall * 4); data.set(stroke);
    const tex = (d, w, h) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    this.joints = new Float32Array(SLOTS * 3 * this.n * 4); this.bones = tex(this.joints, SLOTS * 3, this.n); this.strokes = tex(data, WIDE, tall);
    const g = this.skin = new THREE.BufferGeometry(), f32 = (x, n) => new THREE.BufferAttribute(new Float32Array(x), n);
    g.setAttribute('position', f32(pos, 3)); g.setAttribute('normal', f32(nor, 3)); g.setAttribute('aBone', f32(bone, 4)); g.setAttribute('aColour', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); g.setAttribute('aHang', f32(hang, 1)); g.setAttribute('aTag', f32(tag, 2)); g.setAttribute('aHome', f32(home, 3));
    const most = this.faces.reduce((s, F) => s + Math.max(...F.map(l => l.length)), 0); g.setIndex(new THREE.BufferAttribute(new Uint32Array(most), 1));
    const edge = this.edge = new THREE.BufferGeometry(); for (const k in g.attributes) edge.setAttribute(k, g.attributes[k]); edge.setIndex(g.index);      // the same skins, for the outline: it may stop sooner
    const h = this.line = new THREE.InstancedBufferGeometry(); h.setAttribute('position', f32([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); h.setIndex([0, 1, 2, 0, 2, 3]);
    h.setAttribute('aStroke', new THREE.InstancedBufferAttribute(new Float32Array(this.lines.reduce((s, L) => s + Math.max(...L.map(([a, b]) => b - a)), 0) || 1), 1));
    const m = figureMaterials({ bones: this.bones, strokes: this.strokes, strokesWide: WIDE, steady });
    this.meshes = [new THREE.Mesh(edge, m.outline), new THREE.Mesh(g, m.wash), new THREE.Mesh(h, m.stroke)]; this.meshes.forEach((o, i) => { o.frustumCulled = false; o.renderOrder = [-2.9, -3, 6][i]; });      // people before buildings, skins before outlines: what they hide is then not worked out
    this.list();
  }
  /** Write one figure's joints. where: { X, Y, Z } the ground under it, `size` metres to a body length, `now` its placed joints already turned to its heading. */
  pose(i, now, rest, where, size) {
    const d = this.joints, o = i * SLOTS * 12;
    for (let j = 0; j < now.P.length; j++) {
      const r = rows(now.Q[j]), p = now.P[j], c = rest[j], k = o + j * 12;
      for (let a = 0; a < 3; a++) { const x = r[a * 3], y = r[a * 3 + 1], z = r[a * 3 + 2]; d[k + a * 4] = x * size; d[k + a * 4 + 1] = y * size; d[k + a * 4 + 2] = z * size; d[k + a * 4 + 3] = (p[a] - x * c[0] - y * c[1] - z * c[2]) * size + (a === 0 ? where.X : a === 1 ? where.Y : where.Z); }
    }
    this.bones.needsUpdate = true;
  }
  /** order: the figures from the nearest on, if wanted. */
  setDetail(want, order, worn) { let same = true; if (order) this.order = order; if (worn) { this.worn ||= new Uint8Array(this.n); for (let i = 0; i < this.n; i++) if (this.worn[i] !== worn[i]) { this.worn[i] = worn[i]; same = false; } } for (let i = 0; i < this.n; i++) if (this.detail[i] !== want[i]) { this.detail[i] = want[i]; same = false; } if (!same) this.list(); }
  list() {
    const ix = this.skin.index, st = this.line.attributes.aStroke; let a = 0, b = 0;
    const any = this.order || this.items.map((_, i) => i), all = this.worn ? [...any.filter(i => this.worn[i] !== 1), ...any.filter(i => this.worn[i] === 1)] : any; let lined = 0; for (const i of all) { const d = Math.min(this.detail[i], this.faces[i].length - 1); if (d < 0) continue; ix.array.set(this.faces[i][d], a); a += this.faces[i][d].length; if (this.worn?.[i] === 1) continue; lined = a; if (this.worn?.[i] === 2) continue; const [p, q] = this.lines[i][d]; for (let k = p; k < q; k++) st.array[b++] = k; }
    for (const [x, n] of [[ix, a], [st, b]]) { x.clearUpdateRanges(); x.addUpdateRange(0, n); x.needsUpdate = true; } this.skin.setDrawRange(0, a); this.edge.setDrawRange(0, lined); this.line.instanceCount = b; this.counts = { faces: a / 3, strokes: b, triangles: (a + lined) / 3 + b * 2 };
    for (const m of this.meshes) m.visible = a > 0;
  }
  dispose() { this.skin.dispose(); this.edge.dispose(); this.line.dispose(); this.bones.dispose(); this.strokes.dispose(); this.meshes.forEach(m => m.material.dispose()); }
}
