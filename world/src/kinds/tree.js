/* A larger tree. Its place, height and width are read from the painting. Its branches are our own ink strokes in the
   painter's manner (a knotted willow with whips before leaf, a bare tree, a pine), the same every time. */
import * as THREE from 'three';
export const name = { en: 'Tree', zh: '树' };

export function draw(e, { P, pen, draws }) {
  const [x, y] = e.at, f = P.toLevel(x, y), s = P.scaleAt(x), H = Math.min(24, Math.max(1.6 * P.localSize(x, y), P.raised(x, y, e.top[1]))), W = Math.min(H * 1.7, Math.max(1.5, (e.crown || 200) / s));
  const lean = Math.max(-H * .35, Math.min(H * .35, (e.top[0] - x) / s * .5)), form = e.form || 'bare', r = () => draws(), pm = v => (r() * 2 - 1) * v;
  const at = (h, a, out) => [f.X + lean * h / H + Math.cos(a) * out, h, f.Z + Math.sin(a) * out];
  const line = (pts, o) => pen.ink(pts, { mark: 'reading', tree: true, ...o });
  if (e.shape) {                                          // the painted tree itself, stood up at its foot, facing the painter
    const up = e.shape.map(([a, b]) => [P.toLevel(a, y).X, Math.max(0, P.raised(a, y, b)), f.Z]);
    for (const t of THREE.ShapeUtils.triangulateShape(e.shape.map(p => new THREE.Vector2(...p)), [])) pen.stand(t.map(i => up[i]), [f.X, f.Z]);
  }
  const willow = form === 'willow' || form === 'old-stump', fork = H * (willow ? .36 : form === 'pine' ? .55 : .42), thick = Math.min(1.1, H * (willow ? .085 : .042));
  // trunk: a few overlapping strokes, knotted for a willow
  const knots = 5, heart = [at(0, 0, 0)];
  for (let i = 1; i <= knots; i++) heart.push(at(fork * i / knots, r() * 6.28, thick * (willow ? .45 : .22) * r()));
  const prev = heart[knots], girth = i => thick * (i === 0 ? 1.35 : willow ? 1.05 + .25 * Math.sin(i * 2.3) : 1.05 - .5 * i / knots) * .5;
  for (let j = 0; j < 11; j++) {                          // long strokes side by side round the trunk, the outer ones darker
    const a = j / 11 * 6.28, w = heart.map((p, i) => { const q = girth(i) * (.86 + .28 * r()); return [p[0] + Math.cos(a) * q, p[1], p[2] + Math.sin(a) * q]; });
    line(w, { width: thick * .24, dark: .5 + .22 * (j % 3 === 0) });
  }
  for (let j = 0; j < (willow ? 16 : 5); j++) { const i = Math.floor(r() * knots), a = r() * 6.28, p = heart[i], q = girth(i) * 1.05, h = p[1] + r() * fork / knots; line([[p[0] + Math.cos(a) * q, h, p[2] + Math.sin(a) * q], [p[0] + Math.cos(a + .9) * q, h + pm(.12), p[2] + Math.sin(a + .9) * q]], { width: .07, dark: .8 }); }   // knots in the bark
  if (form === 'old-stump') return;
  const boughs = willow ? 7 : 6;
  for (let i = 0; i < boughs; i++) {
    const a = i / boughs * 6.28 + pm(.4), reach = W * .5 * (.55 + .45 * r()), rise = (H - fork) * (.35 + .4 * r()), tip = at(fork + rise, a, reach * .55);
    const elbow = at(fork + rise * .45, a + pm(.3), reach * .22);
    line([prev, elbow, tip], { width: thick * .3, dark: .78, taper: .5 });
    const whips = willow ? 9 : 5;
    for (let j = 0; j < whips; j++) {
      const from = r() < .5 ? elbow : tip, b = a + pm(willow ? 1 : 1.3), far = reach * (.7 + .35 * r()), top = Math.min(H, fork + (H - fork) * (willow ? .55 + .5 * r() : .4 + .6 * r()));
      const q = form === 'pine' ? at(from[1] + pm(H * .04), b, far) : at(top * (1 - .12 * far / (W * .5)), b, far * (willow ? .95 : .9));
      const m = [(from[0] + q[0]) / 2 + pm(W * .03), (from[1] + q[1]) / 2 + (willow ? H * .05 : pm(H * .05)), (from[2] + q[2]) / 2 + pm(W * .03)];
      line([from, m, q], { width: willow ? .035 : .06, dark: .62, taper: .7 });
      if (!willow) for (let k = 0; k < 2; k++) line([m, [m[0] + pm(W * .13), m[1] + H * .05 * (form === 'pine' ? pm(1) : .6 + r()), m[2] + pm(W * .13)]], { width: .035, dark: .6, taper: .7 });
    }
  }
}
export function says(e) {
  return [
    e.mark === 'seen' ? { mark: 'seen', en: 'Where it stands, and how tall and wide it is, are traced from the painting.', zh: '它的位置、高低和宽窄依画面描出。' } : { mark: 'reading', en: e.why, zh: e.why_zh },
    { mark: 'reading', en: 'From the painter’s side you see his own tree, stood upright. As you walk round it, it gives way to branches of ours, drawn in his manner: the painting shows only one side.', zh: '从画家那一面看，是他亲笔画的树立了起来；绕着走时，会换成我们仿他笔意补画的枝条，因为原画只画了一面。' },
  ];
}
