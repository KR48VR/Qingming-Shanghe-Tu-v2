/* A wall, fence, or the great earth base of the city gate: its footing traced, raised to the top edge as painted. */
import * as THREE from 'three';
export const name = { en: 'Wall', zh: '墙' };

/** How high each wall was built, by its id, with its footing in dots: what stands on a wall (building.js) comes down to it. */
export const tops = new Map();
export function height(e, P) {
  if (e.height_dots) return P.heightOf(e.footprint[1][0], (e.footprint[1][1] + e.footprint[2][1]) / 2, e.height_dots);
  const f = e.footprint, near = x => { let g = null; for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length]; if ((p[0] <= x) !== (q[0] <= x)) { const y = p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); g = g === null ? y : Math.max(g, y); } } return g; };
  const h = (e.top || []).map(p => { const g = near(p[0]); return g === null ? null : P.raised(p[0], g, p[1]); }).filter(v => v !== null && v > .2);
  h.sort((a, b) => a - b); return Math.min(14, h.length ? h[h.length >> 1] : 1.4 * P.localSize(...f[0]));
}
const lay = (l, P) => l.map(p => { const q = P.toLevel(p[0], p[1]); return [q.X, q.Z]; });
/** The outlines that stand in a walker's way. A gate with a passage is two of them, with the way through between. */
export function walls(e, P) {
  if (!e.passage_foot) return [lay(e.footprint, P)];
  const [a, b, c, d] = lay(e.footprint, P), [o1, o2, i2, i1] = lay(e.passage_foot, P);
  return [[a, b, o1, i1], [i2, o2, c, d]];
}
export function draw(e, { P, pen }) {
  const Y = height(e, P); tops.set(e.id, { Y, footprint: e.footprint }); const earth = e.of === 'earth', at = (p, y) => [p[0], y, p[1]];
  const block = (f, y0, y1) => {
    f.forEach((p, i) => { const q = f[(i + 1) % f.length], s = .06 + .2 * Math.abs(p[1] - q[1]) / (Math.hypot(p[0] - q[0], p[1] - q[1]) || 1); pen.face([at(p, y0), at(q, y0), at(q, y1), at(p, y1)], { mark: 'seen', tone: earth ? 'brick' : 'wall', shade: s }); pen.ink([at(p, y0), at(p, y1), at(q, y1)], { width: .06 }); pen.ink([at(p, y0), at(q, y0)], { width: .05, dark: .6 }); });
    for (const t of THREE.ShapeUtils.triangulateShape(f.map(p => new THREE.Vector2(...p)), [])) { pen.face(t.map(i => at(f[i], y1)), { mark: 'seen', tone: earth ? 'brick' : 'wall', shade: 0 }); if (y0) pen.face(t.map(i => at(f[i], y0)), { tone: 'brickShade', shade: .3 }); }
  };
  for (const f of walls(e, P)) block(f, 0, Y);
  if (e.passage_foot) block(lay(e.passage_foot, P), Math.min(Y - .5, P.heightOf(e.passage_foot[0][0], e.passage_foot[0][1], e.passage_dots)), Y);
}
export function says(e) {
  return [
    e.mark === 'seen' ? { mark: 'seen', en: 'Its footing and its top edge are traced from the painting.', zh: '墙脚和墙头依画面描出。' } : { mark: 'reading', en: e.why, zh: e.why_zh, work: true },
    { mark: 'reading', en: 'We built it as a plain block. The sides that the painter could see wear the painting’s own brushwork. Its far side is ours.', zh: '我们把它搭成一个简单的块体，画家看得见的那几面铺着原画的笔墨；背面是我们补的。' },
    ...(e.thin ? [{ mark: 'reading', en: e.thin.en, zh: e.thin.zh }] : []),
  ];
}
