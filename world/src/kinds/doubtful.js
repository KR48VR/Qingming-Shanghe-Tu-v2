/* WHAT THE COUNT COULD NOT MAKE OUT. Twenty-one marks that may be people, and one that may be an animal, are in the count
   as `doubtful`. We do not make a body for them: that would claim more than anyone can see. In the painter's view each is
   a flat piece of his paint, upright over its foot point, square to him. To whoever goes about, it is a faint standing cloud of ink
   in the same place (looks/doubt.js), and from his side, at a fair distance, his own marks come up through it. It is marked
   `uncertain`, it is not on the clock, and it never moves. */
import * as P from '../painter.js';
import { Pen } from '../make.js';
import { Placing } from '../place.js';
import { clouds } from '../looks/doubt.js';

export const name = { en: 'Doubtful: perhaps a person', zh: '存疑：或为人物' };
export function draw() { /* drawn by addDoubtful */ }

export function says(e) {
  const r = e.doubt, animal = r.kind === 'animal', what = animal ? { en: `Seen here: ${r.seen}.`, zh: '画中可见：上边缘下有两条弯曲的腿，辨不出是什么动物。' } : r.doing;
  return [{ mark: 'uncertain', en: animal ? 'The painting does not show clearly what animal this is, or whether it is one.' : 'The painting does not show clearly whether this is a person.', zh: animal ? '画中看不清这是什么动物，也看不清是不是动物。' : '画中看不清这是不是一个人。' },
    { mark: 'uncertain', en: what.en, zh: what.zh },
    { mark: 'uncertain', en: 'So only a soft cloud of ink stands where the painter’s mark lies, and it does not move. Seen from the painter’s side, the painted mark shows through.' + (r.foot_hidden ? ' Its foot is not seen; where it stands is a guess.' : ''), zh: '所以这里只留一团淡墨，不会移动；从画家那一面看，他的笔迹会透出来。' + (r.foot_hidden ? '脚部不可见，站立的位置是估计的。' : '') }];
}

/* Two peep out of a boat, and the place we guess for the hidden foot lies inside our cabin wall. Each stands so many
   metres nearer, along the painter's own line of sight: its foot and its patch stay on their painted dots. */
const FORWARD = { 'bridge-p-198': .3, 'bridge-p-201': .3 };

/** list: the count's doubtful entries. Call it after the figures: they know how to find a place on a boat. */
export function addDoubtful(world, list) {
  const pen = new Pen(world.look), cloud = [];
  for (const r of list) {
    const [x0, y0, x1, y1] = r.box, [fx, fy] = r.foot, cx = (x0 + x1) / 2, foot = Math.max(fy, y1), c = Math.min(x1 - x0, y1 - y0) * .22;
    const e = { id: r.id, kind: 'doubtful', doubt: r, mark: 'uncertain', shape: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], at: [fx, fy], name: r.kind === 'animal' ? { en: 'Doubtful: perhaps an animal', zh: '存疑：或为牲畜' } : name };
    world.entries.push(e); e.number = world.entries.length; world.byId.set(e.id, e); pen.begin(e.number, 'uncertain');
    const rec = { id: r.id, foot: [fx, foot], dots: 1, on: r.on || 'ground' }, p = world.figures.layoutOf(rec), to = world.figures.placeOf(rec, p); const near = FORWARD[r.id] || 0, by = P.shares(); p.Z += near; p.Y += near * by.depth / by.upright; const g = P.toPainting(p.X, 0, p.Z)[1];      // g: where the painter would see the ground straight under it
    const up = (x, y) => { const q = P.toLevel(x, g); return [q.X, P.raised(x, g, y), p.Z]; };
    const round = [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]].map(q => up(...q)), m = up(cx, (y0 + y1) / 2);
    pen.at(new Placing([p.X, p.Y, p.Z], world.places.sizes[r.id] || 1 / P.localSize(...P.toPainting(p.X, p.on === 'deck' ? p.Y : 0, p.Z)), [to.X, to.Y, to.Z])); pen.face(round, { mark: 'uncertain', painted: true, out: [0, 0, 1] }); e.place = { X: to.X, Y: to.Y, Z: to.Z }; e.layout = { X: p.X, Y: p.Y, Z: p.Z };
    const l = pen.placing, k = l.k, low = up(cx, y1); cloud.push({ number: e.number, beast: r.kind === 'animal', box: r.box, foot: [l.point(m)[0], to.Y, l.point(m)[2]], low: (low[1] - p.Y) * k, high: (up(cx, y0)[1] - p.Y) * k, wide: (up(x1, y1)[0] - up(x0, y1)[0]) * k });
  }
  world.doubtful = pen.done(world.washes, world.lines).map(o => world.addObject(o)); if (world.renderer) world.addObject(clouds(cloud)); return world.doubtful;
}
