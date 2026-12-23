/* WHAT THE COUNT COULD NOT MAKE OUT. Twenty-one marks that may be people, and one that may be an animal, are in the count
   as `doubtful`. We do not make a body for them: that would claim more than anyone can see. Each stands as a flat
   cut-out of its own painted patch, upright over its foot point, square to the painter. It is marked `uncertain`, it is
   not on the clock, and it never moves. Where the count puts the foot below the patch, a thin rod carries the patch, as
   it does a flat figure in a toy theatre; the rod is ours, and does not show from the painter's side. */
import * as P from '../painter.js';
import { Pen } from '../make.js';
import { Placing } from '../place.js';

export const name = { en: 'Doubtful: perhaps a person', zh: '存疑：或为人物' };
export function draw() { /* drawn by addDoubtful */ }

export function says(e) {
  const r = e.doubt, animal = r.kind === 'animal', what = animal ? { en: `Seen here: ${r.seen}.`, zh: '画中可见：上边缘下有两条弯曲的腿，辨不出是什么动物。' } : r.doing;
  return [{ mark: 'uncertain', en: animal ? 'The count could not tell what animal this is, or be sure that it is one.' : 'The count could not tell whether this is a person.', zh: animal ? '清点时无法判断这是什么动物，也不能确定它是动物。' : '清点时无法判断这是不是一个人。' },
    { mark: 'uncertain', en: what.en, zh: what.zh },
    { mark: 'uncertain', en: 'So it stands as a flat cut-out of the painted patch, and does not move.' + (r.foot_hidden ? ' Its foot is not seen; where it stands is a guess.' : ''), zh: '因此只立一片取自画面的平面剪影，不会移动。' + (r.foot_hidden ? '脚部不可见，站立的位置是估计的。' : '') }];
}

/* Two peep out of a boat, and the place we guess for the hidden foot lies inside our cabin wall. Each stands so many
   metres nearer, along the painter's own line of sight: its foot and its patch stay on their painted dots. */
const FORWARD = { 'bridge-p-198': .3, 'bridge-p-201': .3 };

/** list: the count's doubtful entries. Call it after the figures: they know how to find a place on a boat. */
export function addDoubtful(world, list) {
  const pen = new Pen(world.look);
  for (const r of list) {
    const [x0, y0, x1, y1] = r.box, [fx, fy] = r.foot, cx = (x0 + x1) / 2, foot = Math.max(fy, y1), c = Math.min(x1 - x0, y1 - y0) * .22;
    const e = { id: r.id, kind: 'doubtful', doubt: r, mark: 'uncertain', shape: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], at: [fx, fy], name: r.kind === 'animal' ? { en: 'Doubtful: perhaps an animal', zh: '存疑：或为牲畜' } : name };
    world.entries.push(e); e.number = world.entries.length; world.byId.set(e.id, e); pen.begin(e.number, 'uncertain');
    const rec = { id: r.id, foot: [fx, foot], dots: 1, on: r.on || 'ground' }, p = world.figures.layoutOf(rec), to = world.figures.placeOf(rec, p); const near = FORWARD[r.id] || 0, by = P.shares(); p.Z += near; p.Y += near * by.depth / by.upright; const g = P.toPainting(p.X, 0, p.Z)[1];      // g: where the painter would see the ground straight under it
    const up = (x, y) => { const q = P.toLevel(x, g); return [q.X, P.raised(x, g, y), p.Z]; };
    const round = [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]].map(q => up(...q)), m = up(cx, (y0 + y1) / 2);
    pen.at(new Placing([p.X, p.Y, p.Z], world.places.sizes[r.id] || 1 / P.localSize(...P.toPainting(p.X, p.on === 'deck' ? p.Y : 0, p.Z)), [to.X, to.Y, to.Z])); pen.face(round, { mark: 'uncertain', painted: true, out: [0, 0, 1] }); e.place = { X: to.X, Y: to.Y, Z: to.Z }; e.layout = { X: p.X, Y: p.Y, Z: p.Z };
    const low = up(cx, y1); if (low[1] - p.Y > .04) pen.ink([[p.X, p.Y, p.Z - .01], [m[0], low[1] + .02, p.Z - .01]], { width: .025, dark: .6, back: true });
  }
  world.doubtful = pen.done(world.washes, world.lines).map(o => world.addObject(o)); return world.doubtful;
}
