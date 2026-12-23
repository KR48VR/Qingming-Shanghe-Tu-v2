/* What a kind of thing hands back, and how it is turned into something the graphics card can draw quickly.
   A kind draws with two things only, both placed in world metres:
     pen.face([[X, Y, Z], ...], { mark, part, tone, shade }) a flat face, 3 or more corners in order round. Marked `seen`
                                                            it is painted from the painting: see looks/painted.js
     pen.ink([[X, Y, Z], ...], { width, dark, taper, mark }) an ink line through the points; width in metres
   Everything in one part of the scroll is joined into two objects (its washes, its lines), so it costs two draws. */
import * as THREE from 'three';

export class Pen {
  constructor(look) { this.look = look; this.pos = []; this.tone = []; this.tag = []; this.a = []; this.b = []; this.w = []; this.itag = []; this.cut = []; this.cutTag = []; this.foot = []; this.entry = 0; this.mark = 'reading'; this.seed = 0; }
  begin(number, mark) { this.entry = number; this.mark = mark; }
  tagOf(o) { const m = this.look.MARKS.indexOf(o.mark || this.mark); if (m < 1) throw new Error('no such mark: ' + (o.mark || this.mark)); return [this.entry, m]; }

  face(p, o = {}) {
    const t = this.look.toneIndex(o.tone || 'plain', o.fixed) + Math.min(o.shade || 0, 0.9), g = [...this.tagOf(o), o.part || 0];
    for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) { this.pos.push(...q); this.tone.push(t); this.tag.push(...g); }
  }
  ink(p, o = {}) {
    const g = this.tagOf(o);
    for (let i = 0; i + 1 < p.length; i++) {
      this.seed = (this.seed * 0.754877 + 0.569840) % 1;
      this.a.push(...p[i]); this.b.push(...p[i + 1]); this.w.push(o.width || 0.05, this.seed + (o.tree ? 10 : 0), o.dark ?? 0.85, o.taper || 0); this.itag.push(...g);
    }
  }
  /** A painted outline stood up where it is painted: points in world metres, triangles in threes; foot [X, Z]. */
  stand(p, foot) { for (const q of p) { this.cut.push(...q); this.cutTag.push(this.entry, 1, 0); this.foot.push(...foot); } }
  done(washes, lines, cuts) {
    const out = [], f32 = (x, n) => new THREE.BufferAttribute(new Float32Array(x), n), inst = (x, n) => new THREE.InstancedBufferAttribute(new Float32Array(x), n);
    if (this.pos.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(this.pos, 3)); g.setAttribute('aTone', f32(this.tone, 1)); g.setAttribute('aTag', f32(this.tag, 3));
      const m = new THREE.Mesh(g, washes); m.frustumCulled = false; out.push(m);
    }
    if (this.a.length) {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', f32([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('aA', inst(this.a, 3)); g.setAttribute('aB', inst(this.b, 3)); g.setAttribute('aW', inst(this.w, 4)); g.setAttribute('aTag', inst(this.itag, 2));
      g.instanceCount = this.a.length / 3;
      const m = new THREE.Mesh(g, lines); m.frustumCulled = false; m.renderOrder = 5; out.push(m);
    }
    if (this.cut.length && cuts) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(this.cut, 3)); g.setAttribute('aTag', f32(this.cutTag, 3)); g.setAttribute('aFoot', f32(this.foot, 2));
      const m = new THREE.Mesh(g, cuts); m.frustumCulled = false; m.renderOrder = 4; m.userData.cut = true; out.push(m);
    }
    return out;
  }
}
