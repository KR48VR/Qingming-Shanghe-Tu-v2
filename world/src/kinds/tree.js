/* A larger tree. Its place, height and width are read from the painting; the tree itself is drawn by us in the painter's
   manner, the same every time and whole from every side: a trunk with its bark, a knotted head for a willow, limbs that
   fork, and at their ends fans of fine twigs before leaf. The painter's own tree, cut from the painting, is seen only
   from his own seat: from anywhere else its strokes fall to scraps. */
import * as THREE from 'three';
import { willow as pollard } from './willow.js';
export const name = { en: 'Tree', zh: '树' };
const HIS_WAY = ['river-tree-139'];                       // drawn as the painter draws his willows (willow.js): so far only this one
export const drawn = new Map();

/** The trunk is solid: eight corners round its foot, as thick as it is drawn below. */
export function walls(e, P) {
  if (e.part_of) return null; const full = e.whole || e, [x, y] = e.at, f = P.toLevel(x, y), H = Math.min(24, Math.max(1.6 * P.localSize(x, y), P.raised(x, y, full.top[1]))), willow = ['willow', 'old-stump'].includes(full.form || 'bare'), r = Math.min(1.1, H * (willow ? .085 : .042)) * .5; return Array.from({ length: 8 }, (_, k) => [f.X + r * Math.cos(k * Math.PI / 4), f.Z + r * Math.sin(k * Math.PI / 4)]);
}

export function draw(e, { P, pen, draws }) {
  const full = e.whole || e, [x, y] = e.at, f = P.toLevel(x, y), s = P.scaleAt(x), H = Math.min(24, Math.max(1.6 * P.localSize(x, y), P.raised(x, y, full.top[1]))), W = Math.min(H * 1.7, Math.max(1.5, (full.crown || 200) / s));      // whole: where the painting's edge cuts it off, the tree as we complete it
  const lean = Math.max(-H * .35, Math.min(H * .35, (full.top[0] - x) / s * .5)), form = full.form || 'bare', r = () => draws(), pm = v => (r() * 2 - 1) * v;
  const V = (a, b, t) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t], unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }, line = (pts, o) => pen.ink(pts, { mark: 'reading', tree: true, ...o });
  if (e.shape) {                                          // the painted tree itself, stood up at its foot, facing the painter
    const up = e.shape.map(([a, b]) => [P.toLevel(a, y).X, Math.max(0, P.raised(a, y, b)), f.Z]);
    for (const t of THREE.ShapeUtils.triangulateShape(e.shape.map(p => new THREE.Vector2(...p)), [])) pen.stand(t.map(i => up[i]), [f.X, f.Z]);
  }
  if (e.part_of) return;                                  // the same tree traced in two pieces: the other piece draws all of it
  if (HIS_WAY.includes(e.id)) { const k = 1 / P.localSize(x, y); drawn.set(e.id, pollard(pen, { X: f.X, Z: f.Z, H: H * k, W: W * k, lean: [lean * .3 * k, 0], r })); return; }
  const willow = form === 'willow' || form === 'old-stump', fork = H * (willow ? .36 : form === 'pine' ? .55 : .42), thick = Math.min(1.1, H * (willow ? .085 : .042)), N = 7;

  /* the trunk: rings of a rough round, one above another, wider at the foot; a willow's swells again into its head */
  const rings = willow ? 8 : 6, ring = [], heart = i => { const t = i / rings, w = Math.sin(t * 5 + x) * thick * (willow ? .22 : .12) * t; return [f.X + lean * .42 * t * t + w, fork * t, f.Z + w * .4]; };
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, g = thick * .5 * (willow ? 1.25 - .55 * t + .75 * Math.max(0, t - .6) / .4 : 1.2 - .75 * t) + (i ? 0 : thick * .12), c = heart(i);
    ring.push(Array.from({ length: N }, (_, k) => { const a = (k + .5 * (i % 2)) / N * 6.2832, q = g * (1 + pm(willow ? .16 : .07)); return [c[0] + Math.cos(a) * q, c[1] + (i && i < rings ? pm(fork * .02) : 0), c[2] + Math.sin(a) * q]; }));
  }
  const skin = (a, b, c, shade) => pen.face([a, b, c], { mark: 'reading', tone: 'bark', fixed: true, shade });
  for (let i = 0; i < rings; i++) for (let k = 0; k < N; k++) { const a = ring[i][k], b = ring[i][(k + 1) % N], c = ring[i + 1][(k + i % 2) % N], d = ring[i + 1][(k + i % 2 + N - 1) % N]; const sh = .04 + .05 * (k % 3); skin(a, b, c, sh); skin(a, c, d, sh); }
  const head = V(heart(rings), [0, thick * (willow ? .35 : .05), 0], 1); for (let k = 0; k < N; k++) skin(ring[rings][k], ring[rings][(k + 1) % N], head, .1);
  for (let k = 0; k < N; k++) line(ring.map((q, i) => (i % 2 ? q[k].map((v, m) => (v + q[(k + N - 1) % N][m]) / 2) : q[k])), { width: thick * .06, dark: k % 3 ? .42 : .7 });      // long strokes up the bark
  for (let j = 0; j < (willow ? 22 : 8); j++) {           // short strokes across it: knots and cracks
    const i = Math.floor(r() * rings), k = Math.floor(r() * N), a = ring[i][k], b = ring[i + 1][(k + i % 2) % N], c = heart(i), u = r(), p = V(a, b.map((v, m) => v - a[m]), u), o = unit([p[0] - c[0], 0, p[2] - c[2]]), side = [-o[2], 0, o[0]], w = thick * (.12 + .14 * r());
    line([V(V(p, o, .015), side, -w), V(V(p, o, .035), [0, 1, 0], pm(w * .8)), V(V(p, o, .015), side, w)], { width: thick * .07, dark: .75, taper: .4 });
  }
  if (form === 'old-stump') { for (let j = 0; j < 5; j++) { const a = r() * 6.28; line([head, V(head, [Math.cos(a) * .3, 1, Math.sin(a) * .3], thick * (.6 + r()))], { width: thick * .16, dark: .7, taper: .7 }); } return; }

  /* a fan of twigs along a limb and at its end: each leaves it forward and to one side, thin and a little bent */
  const fan = (a, b, len, n, wide) => {
    const d = unit(b.map((v, m) => v - a[m])), L = Math.hypot(...b.map((v, m) => v - a[m])), p = unit(Math.abs(d[1]) < .9 ? [-d[2], 0, d[0]] : [1, 0, 0]), q = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]];
    for (let i = 0; i < n; i++) { const t = .25 + .75 * (i + 1) / n, from = V(a, d, L * t), c = (i % 2 ? 1 : -1) * wide * (1.05 - .75 * t) + pm(.12), z = pm(wide * .8), dir = unit([0, 1, 2].map(m => d[m] + p[m] * c + q[m] * z + (m === 1 ? .12 : 0))), l = len * (.65 + .5 * r()), m = V(from, dir, l * .55), end = V(V(from, dir, l), [0, 1, 0], l * (form === 'pine' ? 0 : .10)); line([from, m, end], { width: e.whole ? .042 : willow ? .034 : .042, dark: .68, taper: .75 }); }
  };
  const limbs = willow ? 9 : form === 'pine' ? 9 : 7, top = heart(rings), rise = H - fork;
  for (let i = 0; i < limbs; i++) {
    const a = i / limbs * 6.2832 * (form === 'pine' ? 2.4 : 1) + pm(.35), low = i % 3, reach = W * .5 * (.62 + .3 * r()) * (low === 0 ? 1 : low === 1 ? .8 : .45), up = form === 'pine' ? rise * (.1 + .8 * i / limbs) : rise * (low === 0 ? .32 : low === 1 ? .62 : .84) * (.85 + .3 * r());
    const start = form === 'pine' ? V(top, [lean / H * 2, 1, 0], up * .9) : V(top, [Math.cos(a), 0, Math.sin(a)], thick * .4), over = lean * (fork + up) / H * .6;
    const knee = [start[0] + Math.cos(a + pm(.2)) * reach * .42, start[1] + (form === 'pine' ? up * .05 : up * .45), start[2] + Math.sin(a + pm(.2)) * reach * .42], tip = [top[0] + over + Math.cos(a) * reach * .8, form === 'pine' ? knee[1] + pm(H * .02) : fork + up * .85, top[2] + Math.sin(a) * reach * .8];
    line([start, knee], { width: thick * .24, dark: .82, taper: .3 }); line([knee, tip], { width: thick * .16, dark: .8, taper: .6 });
    const len = W * (willow ? .15 : .12); fan(knee, tip, len, e.whole ? 6 : willow ? 9 : 6, .95);
    for (let j = 0; j < (willow && !e.whole ? 3 : 2); j++) {           // it forks, and each fork ends in a fan of its own
      const t = .2 + .3 * j, from = V(knee, tip.map((v, m) => v - knee[m]), t), b = a + (j % 2 ? 1 : -1) * (.45 + .35 * r()), l = reach * (.42 + .2 * r()), g = [from[0] + Math.cos(b) * l, from[1] + (form === 'pine' ? pm(H * .02) : Math.min(H - from[1], rise * (.12 + .22 * r()))), from[2] + Math.sin(b) * l];
      line([from, g], { width: thick * .1, dark: .75, taper: .6 }); fan(from, g, len * .9, e.whole ? 4 : willow ? 8 : 5, 1);
    }
  }
}
export function says(e) {
  const w = e.whole && { mark: 'reading', en: e.whole.why, zh: e.whole.why_zh };
  return [
    ...(w ? [w] : []), w && e.mark === 'seen' ? { mark: 'seen', en: 'Where it stands, and the part of it that shows, are traced from the painting.', zh: '它的位置和露出的部分依画面描出。' } : e.mark === 'seen' ? { mark: 'seen', en: 'Where it stands, and how tall and wide it is, are traced from the painting.', zh: '它的位置、高低和宽窄依画面描出。' } : { mark: 'reading', en: e.why, zh: e.why_zh, work: true },
    { mark: 'reading', en: 'The tree you walk round is drawn by us in the painter’s manner, for the painting shows only one side. In the painter’s view you see the painted tree itself.', zh: '可以绕着走的这棵树，是我们仿画家的笔意画的，因为原画只画了一面。在“画家视角”里看到的是原画中的那棵。' },
  ];
}
