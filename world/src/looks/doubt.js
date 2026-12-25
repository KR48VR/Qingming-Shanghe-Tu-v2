/* WHAT THE COUNT COULD NOT MAKE OUT, seen as one goes about: a faint wisp of ink, standing where the painter put the shape, about as tall as whoever
   it may be, and thinning down to the ground. It turns to face whoever looks, so from no side is it a board, and it has no edge. From the painter's side, as far off as his
   picture can bear (painted.js, `bears`), his own marks come up through it. In the painter's view this is not drawn: there his marks stand by themselves (kinds/doubtful.js). */
import * as THREE from 'three';
import { doubtMaterial } from './painted.js';

/** How a cloud stands: from just over the ground to a little above the painter's mark, never lower than a child nor taller than a grown person. It is thickest half way up, so it reads as somebody's place and not as a stain on the ground. */
export const stands = d => ({ top: Math.min(1.75, Math.max(d.beast ? 1.3 : 1.55, d.high + .22)), half: Math.min(.36, Math.max(.28, d.wide * .4)) });

/** list: [{ number, box: the patch in dots, foot: [X, Y, Z], low, high: the heights in metres of the patch's lower and upper edge over the foot, wide: its breadth in metres }] */
export function clouds(list) {
  const pos = [], corner = [], foot = [], size = [], box = [], tag = [], nth = [];
  for (const d of list) { const { top, half } = stands(d); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { corner.push(u, v); pos.push(d.foot[0] + u * half, d.foot[1] + v * top, d.foot[2]); foot.push(...d.foot); size.push(half, top, d.low, d.high); box.push(...d.box); tag.push(d.number, d.wide / 2); nth.push(nth.length / 6 | 0); } }
  const g = new THREE.BufferGeometry(), f = (x, n) => new THREE.BufferAttribute(new Float32Array(x), n); g.setAttribute('position', f(pos, 3)); g.setAttribute('aCorner', f(corner, 2)); g.setAttribute('aFoot', f(foot, 3)); g.setAttribute('aSize', f(size, 4)); g.setAttribute('aBox', f(box, 4)); g.setAttribute('aTag', f(tag, 2)); g.setAttribute('aNth', f(nth, 1));
  const m = new THREE.Mesh(g, doubtMaterial(list.length)); m.frustumCulled = false; m.renderOrder = 3;
  const k = m.material; Object.assign(k, { blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); /* two in one line would make one dark place: the farther of them gives way, little by little */
  const at = list.map(d => ({ ...stands(d), foot: d.foot })), gives = eye => { const l = at.map(d => { const x = d.foot[0] - eye.x, y = d.foot[1] + d.top / 2 - eye.y, z = d.foot[2] - eye.z, flat = Math.hypot(x, z), far = Math.hypot(flat, y); return { far, turn: Math.atan2(x, z), up: Math.atan2(y, flat), w: d.half / far, h: d.top / 2 / far, c: flat / far }; });
    l.forEach((a, i) => { let v = 1; for (const b of l) if (b.far < a.far) { let t = Math.abs(a.turn - b.turn); if (t > Math.PI) t = 2 * Math.PI - t; const d = Math.hypot(t * a.c / (a.w + b.w), (a.up - b.up) / (a.h + b.h)), q = Math.min(1, Math.max(0, (d - .8) / .35)); v = Math.min(v, q * q * (3 - 2 * q)); } k.uniforms.uGives.value[i] = v; }); };
  m.onBeforeRender = () => { gives(k.uniforms.uEye.value); k.blending = k.uniforms.uShow.value ? THREE.NormalBlending : THREE.CustomBlending; }; return m;      // thin ink over what is there already; the marks and the counting picture are laid on in the ordinary way
}
