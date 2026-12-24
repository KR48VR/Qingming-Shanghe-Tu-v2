/* WHAT THE COUNT COULD NOT MAKE OUT, seen as one goes about: a soft cloud of ink, thickest where the painter's mark lies and thinning down to where
   its foot would be. It turns to face whoever looks, so from no side is it a board, and it has no edge. From the painter's side, as far off as his
   picture can bear (painted.js, `bears`), his own marks come up through it. In the painter's view this is not drawn: there his marks stand by themselves (kinds/doubtful.js). */
import * as THREE from 'three';
import { doubtMaterial } from './painted.js';

/** list: [{ number, box: the patch in dots, foot: [X, Y, Z], low, high: the heights in metres of the patch's lower and upper edge over the foot, wide: its breadth in metres }] */
export function clouds(list) {
  const pos = [], corner = [], foot = [], size = [], box = [], tag = [];
  for (const d of list) { const half = Math.max(.34, d.wide * .95), top = Math.max(d.high + .16, .55); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { corner.push(u, v); pos.push(d.foot[0] + u * half, d.foot[1] + v * top, d.foot[2]); foot.push(...d.foot); size.push(half, top, d.low, d.high); box.push(...d.box); tag.push(d.number, d.wide / 2); } }
  const g = new THREE.BufferGeometry(), f = (x, n) => new THREE.BufferAttribute(new Float32Array(x), n); g.setAttribute('position', f(pos, 3)); g.setAttribute('aCorner', f(corner, 2)); g.setAttribute('aFoot', f(foot, 3)); g.setAttribute('aSize', f(size, 4)); g.setAttribute('aBox', f(box, 4)); g.setAttribute('aTag', f(tag, 2));
  const m = new THREE.Mesh(g, doubtMaterial()); m.frustumCulled = false; m.renderOrder = 3; return m;
}
