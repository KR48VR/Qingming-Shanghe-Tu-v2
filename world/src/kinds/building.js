/* A building, for now: a plain pale block with ink edges, on the footprint traced from the painting, as high as the
   painting shows its ridge and front eave. The houses of the bridge stretch have real shapes (houses.js). */
import { tops } from './wall.js';
export const name = { en: 'Building', zh: '房屋' };

/** The top of the wall under a building that stands on one: the highest that has the building's middle within its footing. Without one, nothing. */
const wallUnder = f => { const x = f.reduce((s, p) => s + p[0] / f.length, 0), y = f.reduce((s, p) => s + p[1] / f.length, 0), on = [...tops.values()].filter(({ footprint: o }) => o.reduce((n, p, i) => { const q = o[(i + 1) % o.length]; return (p[1] > y) !== (q[1] > y) && x < p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) ? !n : n; }, false)); return on.length ? Math.max(...on.map(t => t.Y)) : Infinity; };
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** Where the ridge runs over the footprint, and how high ridge and eave are, in metres, read from the painting. */
export function measure(e, P) {
  const [nl, nr, fr, fl] = e.footprint, L = p => { const q = P.toLevel(p[0], p[1]); return [q.X, q.Z]; };
  const long = [mid(nl, fl), mid(nr, fr)], deep = [mid(nl, nr), mid(fl, fr)];
  const dir = l => { const a = L(l[0]), b = L(l[1]), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; };
  const r = e.ridge && dir(e.ridge), dot = (a, b) => Math.abs(a[0] * b[0] + a[1] * b[1]);
  const along = !r || dot(r, dir(long)) >= dot(r, dir(deep)) - .08, axis = along ? long : deep;
  const under = (l, x) => { const dx = l[1][0] - l[0][0], t = Math.abs(dx) < 1 ? .5 : Math.min(1, Math.max(0, (x - l[0][0]) / dx)); return l[0][1] + t * (l[1][1] - l[0][1]); };
  const high = (l, on) => l && l.length ? l.reduce((s, p) => s + P.raised(p[0], under(on, p[0]), p[1]), 0) / l.length : null;
  let ridge = high(e.ridge, axis), eave = high(e.eave, [nl, nr]), guessed = false;
  const size = P.localSize(...nl); if (!(ridge > size)) { ridge = 2.2 * size; guessed = true; }            // the painted lines cannot be read as a height here
  if (!(eave > .55 * size && eave < ridge * .95)) eave = ridge * .62;
  return { ridge, eave, along, guessed };
}
export const walls = (e, P) => e.on || e.floor_dots ? null : e.footprint.map(p => { const q = P.toLevel(p[0], p[1]); return [q.X, q.Z]; });

export function draw(e, { P, pen, deckPoint }) {
  if (e.on === 'bridge') { stall(e, pen, deckPoint, P); return; }
  const f = e.footprint.map(p => { const q = P.toLevel(p[0], p[1]); return [q.X, q.Z]; }), m = measure(e, P);
  const q = m.along ? f : [f[1], f[2], f[3], f[0]];             // turned so that the ridge runs from side 3-0 to side 1-2
  const up = e.floor_dots ? Math.min(wallUnder(e.footprint), P.heightOf(e.footprint[0][0], (e.footprint[0][1] + e.footprint[2][1]) / 2, e.floor_dots)) : 0;      // a tower stands on its base: its roof stays as high as he drew it, and its walls come down to the top of the base as we built it, with no air between
  const [a, b, c, d] = q, at = (p, Y) => [p[0], Y || up, p[1]], E = m.eave, R = m.ridge, w = { width: .055, dark: .8 };
  const cut = [...(e.eave || []), ...(e.ridge || [])].some(p => p[1] > P.PAINTING.h - 8), roof = /thatch|reed|straw|mat\b/i.test(e.name.en + ' ' + e.why) ? 'thatch' : 'roof';      // cut: the bottom of the silk runs through its roof
  const g0 = mid(a, d), g1 = mid(b, c), out = (p, o, by) => { const n = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1, s = by / n; return [p[0] + (p[0] - o[0]) * s, p[1] + (p[1] - o[1]) * s]; };
  // walls
  for (const [p, r, s] of [[a, b, .05], [b, c, .22], [c, d, .3], [d, a, .16]]) pen.face([at(p, 0), at(r, 0), at(r, E - .05), at(p, E - .05)], { mark: 'seen', cut, tone: 'wall', shade: s });
  for (const [p, r, g] of [[b, c, g1], [d, a, g0]]) pen.face([at(p, E - .05), at(r, E - .05), at(g, R - .14)], { mark: 'seen', cut, tone: 'wall', shade: .14 });
  for (const p of q) pen.ink([at(p, 0), at(p, E - .16)], w);
  pen.ink([at(a, 0), at(b, 0), at(c, 0), at(d, 0), at(a, 0)], { ...w, dark: .65 });
  // the roof, carried a little past the walls
  const by = Math.min(.55, .12 * Math.hypot(a[0] - d[0], a[1] - d[1])), half = Math.hypot(a[0] - d[0], a[1] - d[1]) / 2 || 1, drop = (R - E) * by / half;
  const h0 = out(g0, g1, by), h1 = out(g1, g0, by), A = out(a, d, by), B = out(b, c, by), C = out(c, b, by), D = out(d, a, by);
  const o = (p, g, h) => [p[0] + h[0] - g[0], p[1] + h[1] - g[1]], y = E - drop;
  const ea = at(o(A, g0, h0), y), eb = at(o(B, g1, h1), y), ec = at(o(C, g1, h1), y), ed = at(o(D, g0, h0), y), r0 = at(h0, R), r1 = at(h1, R);
  pen.face([ea, eb, r1, r0], { mark: 'seen', cut, part: 1, tone: roof, shade: .02 }); pen.face([ec, ed, r0, r1], { mark: 'seen', cut, part: 1, tone: roof, shade: .16 });
  pen.ink([r0, r1], { width: .13, dark: .9 }); pen.ink([ea, eb], { width: .07 }); pen.ink([ec, ed], { width: .07 });
  pen.ink([ea, r0, ed], { width: .08 }); pen.ink([eb, r1, ec], { width: .08 });
}
/** A mat awning standing on the bridge: four posts and a sloping mat, over the deck. */
function stall(e, pen, deckPoint, P) {
  const n = e.footprint.length, m = e.footprint.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), f = deckPoint(m[0], m[1], e.footprint), high = f.reduce((a, p) => a + p.Y / 4, 0), top = f.map((p, i) => [p.X, high + (i < 2 ? 1.8 : 2.2) * P.localSize(...e.footprint[0]), p.Z]);
  f.forEach((p, i) => pen.ink([[p.X, p.Y, p.Z], top[i]], { width: .06 })); pen.face(top, { mark: 'seen', tone: 'roof' }); pen.ink([...top, top[0]], { width: .06 });
}
export function says(e) {
  return [
    e.mark === 'seen' ? { mark: 'seen', en: 'Where it stands is traced from the painting.', zh: '位置依画面描出。' } : { mark: 'reading', en: e.why, zh: e.why_zh, work: true },
    ...(e.sign || []),                                    // what is painted on its sign, and who reads it how (ground.json)
    { mark: 'reading', en: 'This plain block only marks where the house stands. It is clothed in the painting’s own brushwork where the painter could see it. Its height is worked out from the painted roof, where the roof can be read; its shape, its back and its walls are ours. This house has not been studied closely yet.', zh: '这个简单的块体只标出房屋的位置，画家看得见的那几面铺着原画的笔墨：能看清屋顶的，高度依画中的屋顶推算；形状、背面和墙面都是我们补的。这座房屋还没有仔细研究过。' },
    ...(e.thin ? [{ mark: 'reading', en: e.thin.en, zh: e.thin.zh }] : []),
  ];
}
