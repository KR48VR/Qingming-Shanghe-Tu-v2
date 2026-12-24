/* A FAINT INK SHADE under people, animals, carts, stalls, boats at the bank and buildings, so that they sit on the ground.
   The painter casts no shadows: it is ours, the same all round (no sun), and never dark.

   Before each picture whatever stands near the visitor is drawn, from straight above, into a small map: how shaded each place is.
   Where two shades meet the darker one counts; they do not add up. Then the ground and the floors read the map as they are drawn
   (looks/painted.js), so a shade lies ON them and nowhere else: water does not read it, and a floor reads only what stands at its own height.
     red    on the bare ground
     green  on something raised above .6 m (blue: its height, over 8 m): the bridge, a boat's roof
     alpha  on something low: a walkway, a landing, a boat's deck
   This file only reads world.figures, the built things and the moving bodies; it moves nothing. */
import * as THREE from 'three';

export const DARK = .112, SIDE = 768;                       // the most it takes away, in parts of one; dots along one side of the map
export const shade = { uShade: { value: null }, uShadeBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uShadeNo: { value: 0 } };
/** For fragment shaders: how much shade lies at a world place. */
export const SHADE_GLSL = `
uniform sampler2D uShade; uniform vec4 uShadeBox; uniform float uShadeNo;
float shadeAt(vec3 w, bool ground){ if (uShadeBox.z <= 0. || uLensOn > 0.) return 0.; vec2 p = (w.xz - uShadeBox.xy) / uShadeBox.z; if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) return 0.;
  vec4 s = texture2D(uShade, p); if (ground) return s.r; return w.y < .6 ? s.a : abs(s.b * 8. - w.y) < .75 ? s.g : 0.; }
`;

export class Shade {
  constructor(world, renderer) {
    this.under = new Map(); this.world = world; this.renderer = renderer; this.target = new THREE.WebGLRenderTarget(SIDE, SIDE, { depthBuffer: false }); shade.uShade.value = this.target.texture; this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(0, 1, 0, 1, -50, 50);
    const e = this.entry = { id: 'shade', kind: 'shade', mark: 'reading', stretch: 'all', at: [18400, 1150] }; world.entries.push(e); e.number = world.entries.length; world.byId.set(e.id, e); shade.uShadeNo.value = e.number;
    const mat = body => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: body, fragmentShader: `varying vec2 v; varying vec3 k; void main(){ float d = v.y < -1.5 ? v.x : length(v), s = k.x * (1. - smoothstep(.42, 1., d)); if (s <= 0.) discard; gl_FragColor = k.y < .5 ? vec4(s, 0., 0., 0.) : k.y < 1.5 ? vec4(0., s, k.z, 0.) : vec4(0., 0., 0., s); }` });
    /* spots: an oval each: place, half length and breadth, heading, strength, on what, how high */
    this.most = 700; this.a = new Float32Array(this.most * 4); this.b = new Float32Array(this.most * 4); const g = this.spots = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', new THREE.InstancedBufferAttribute(this.a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(this.b, 4));
    const m = new THREE.Mesh(g, mat('attribute vec4 aA, aB; varying vec2 v; varying vec3 k; void main(){ v = position.xy; k = vec3(aB.y, aB.z, aB.w); vec2 p = v * aA.zw; float c = cos(aB.x), s = sin(aB.x); gl_Position = projectionMatrix * viewMatrix * vec4(aA.x + c * p.x + s * p.y, 0., aA.y - s * p.x + c * p.y, 1.); }')); m.frustumCulled = false; this.scene.add(m);
    /* and the foot of whatever has walls: dark along the wall, gone within half a metre; a roof on poles: a lighter shade under all of it */
    const pos = [], ed = [], kk = [], tri = (p, d, s) => { for (const i of [0, 1, 2]) { pos.push(p[i][0], 0, p[i][1]); ed.push(d[i], -2); kk.push(s, 0, 0); } }, rim = (h, out, s) => { const n = h.length, c = h.reduce((q, p) => [q[0] + p[0] / n, q[1] + p[1] / n], [0, 0]), turn = h.reduce((q, p, i) => { const r = h[(i + 1) % n]; return q + p[0] * r[1] - r[0] * p[1]; }, 0) > 0 ? 1 : -1, wide = h.map((p, i) => { const a = h[(i + n - 1) % n], b = h[(i + 1) % n], u = unit(p[0] - a[0], p[1] - a[1]), w = unit(b[0] - p[0], b[1] - p[1]), q = unit((u[1] + w[1]) * turn, -(u[0] + w[0]) * turn); return [p[0] + q[0] * out, p[1] + q[1] * out]; }); for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri([h[i], h[j], c], [.42, .42, 0], s); tri([h[i], h[j], wide[j]], [.42, .42, 1], s); tri([h[i], wide[j], wide[i]], [.42, 1, 1], s); } };
    const W = world.places; for (const t of world.made.things) { if (t.boat || t.id === 'bridge-bridge' || t.kind === 'walkway') continue; const l = W.built(t), low = []; for (const p of t.parts) for (const f of p.faces) for (const q of f.p) { const v = l ? l.point(q) : q; low.push(v); } const y = Math.min(...low.map(v => v[1])); if (y > .4 || !low.length) { if (y > .4) this.raised(low, y); continue; }
      const open = ['umbrella', 'awning', 'shed'].includes(t.kind); if (open) rim(hull(low.map(v => [v[0], v[2]])), .35, .5); else if (t.kind === 'house' || t.kind === 'wall' || t.kind === 'gate-frame') rim(hull(low.filter(v => v[1] < 1.2).map(v => [v[0], v[2]])), .55, .8); else rim(hull(low.filter(v => v[1] < 1.2).map(v => [v[0], v[2]])), .22, .9); }
    for (const b of world.blocks) if (!b.e.thing && b.e.kind !== 'tree') rim(hull(b.b), .55, .8);
    this.fixed = { pos, ed, kk }; this.edge = new THREE.BufferGeometry(); for (const [n, x, k] of [['position', pos, 3], ['aD', ed, 2], ['aK', kk, 3]]) this.edge.setAttribute(n, new THREE.BufferAttribute(new Float32Array(x), k)); const r = new THREE.Mesh(this.edge, mat('attribute vec2 aD; attribute vec3 aK; varying vec2 v; varying vec3 k; void main(){ v = aD; k = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }')); r.frustumCulled = false; this.scene.add(r);
  }
  /** A thing that stands on the bridge's deck: one oval under it. */
  raised(v, y) { const o = this.oval(v, y), g = this.world.deckHeight(o[0], o[1], y); if (!g || y - g.Y > 1.6) return; o[7] = g.Y; (this.up ||= []).push(o); }
  oval(v, y) { const h = hull(v.map(q => [q[0], q[2]])), x = h.map(p => p[0]), z = h.map(p => p[1]), c = [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2], r = Math.max(...h.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))); let far = [1, 0], m = 0; for (const p of h) { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d > m) { m = d; far = [(p[0] - c[0]) / d, (p[1] - c[1]) / d]; } } const across = Math.max(...h.map(p => Math.abs((p[0] - c[0]) * far[1] - (p[1] - c[1]) * far[0]))); return [c[0], c[1], r * 1.1, Math.max(.12, across * 1.25), Math.atan2(-far[1], far[0]), .6, 1, y]; }
  /** Everything that throws a shade now, as spots: [X, Z, half length, half breadth, heading, strength, on what (0 ground, 1 raised, 2 low), height]. */
  now() {
    const w = this.world, out = [...(this.up || [])];
    for (const f of w.figures?.list || []) { const s = f.size || 1, beast = f.kind === 'beast', thing = f.kind === 'thing', b = f.away ? w.moving.bodies.get(f.r.on.split(':')[1]) : null; let X = f.X, Z = f.Z, Y = f.Y; if (b) { const p = b.pose, m = b.middle || [0, 0, 0], c = Math.cos(p.yaw || 0), n = Math.sin(p.yaw || 0), x = X - m[0], z = Z - m[2]; X = m[0] + c * x + n * z + (p.x || 0); Z = m[2] - n * x + c * z + (p.z || 0); Y += p.up || 0; }
      const under = f.r.rides && w.figures.byId.get(f.r.rides); if (under && Math.hypot(under.X - X, under.Z - Z) < 1) Y = under.Y;      // a rider's shade lies under the animal
      let k = this.under.get(f); if (!k || k[0] !== X || k[1] !== Z || k[2] !== Y) { const at = [X, Z, Y]; if (Y > .6) { const g = w.deckHeight(X, Z, Y); if (g && Math.abs(g.Y - Y) < 1.6) Y = g.Y; }      // a load is carried: its shade lies on the planks
      k = [...at, Y, Y > .6 ? 1 : Math.abs(Y) < .04 && w.groundOn?.(X, Z) !== 'water' ? 0 : 2]; this.under.set(f, k); }      // found again only for whoever has moved
      out.push([X, Z, beast ? .86 * s : thing ? .8 : .42, beast ? .42 * s : thing ? .5 : .34, (f.heading || 0) - Math.PI / 2, 1, k[4], k[3]]); }
    return out;
  }
  prepare(view, ground) {
    const e = view.eye; if (!e) { shade.uShadeBox.value.z = 0; return; } this.world.groundOn = ground;
    const wide = Math.min(190, Math.max(34, 26 + 2.6 * Math.abs(e.y))), d = view.ahead || [0, -1], cx = e.x + d[0] * wide * .36, cz = e.z + d[1] * wide * .36, grid = wide / SIDE * 8, x0 = Math.round((cx - wide / 2) / grid) * grid, z0 = Math.round((cz - wide / 2) / grid) * grid;
    const list = this.now(); let n = 0, sum = wide * 7 + x0 * 13 + z0 * 17; for (const s of list) { if (n >= this.most) break; if (s[0] < x0 - 3 || s[0] > x0 + wide + 3 || s[1] < z0 - 3 || s[1] > z0 + wide + 3) continue; this.a.set([s[0], s[1], s[2], s[3]], 4 * n); this.b.set([s[4], s[5], s[6], s[7] / 8], 4 * n); sum += s[0] * (n + 3) + s[1] * (n + 7) + s[4] + s[7]; n++; }
    shade.uShadeBox.value.set(x0, z0, wide, 0); if (sum === this.last) return; this.last = sum; this.drawn = n; for (const k of ['aA', 'aB']) this.spots.attributes[k].needsUpdate = true; this.spots.instanceCount = n;
    const c = this.camera, r = this.renderer, was = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); c.left = x0; c.right = x0 + wide; c.top = z0 + wide; c.bottom = z0; c.updateProjectionMatrix(); c.matrixWorldInverse.set(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false;
    r.setRenderTarget(this.target); r.setClearColor(0, 0); r.clear(); r.render(this.scene, c); r.setRenderTarget(was); r.setClearColor(col, al);
  }
}
const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** The outline round a set of places on the ground. */
function hull(p) { p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = q => { const h = []; for (const v of q) { while (h.length > 1 && c(h.at(-2), h.at(-1), v) <= 0) h.pop(); h.push(v); } h.pop(); return h; }; return p.length < 3 ? p : [...half(p), ...half([...p].reverse())]; }

export const name = { en: 'A faint shade', zh: '淡影' };
export const draw = () => {};
export const says = () => [{ mark: 'reading', en: 'This faint shade is ours. The painter casts no shadows, on people or on anything else. It is here only so that they stand on the ground.', zh: '这片淡影是我们加的。画家不画影子，人和物都没有；加上它，只是为了让人和物稳稳落在地上。' }];
