/* A bridge: its footings traced, its deck raised to the height the painting shows.
   One picture cannot give a height by itself. The rule used here: seen from above the deck runs straight from foot to
   foot, so whatever the painted deck stands above that straight line is its height. */
export const name = { en: 'Bridge', zh: '桥' };

const N = 32, cache = new Map();
/** The deck as N + 1 cross lines from its first foot to its last: near edge, far edge, height. */
export function deck(e, P) {
  if (cache.has(e.id)) return cache.get(e.id);
  const run = line => {                                   // the edge's plan: a straight line between its two feet, on the ground
    const a = line[0], b = line[line.length - 1], A = P.toLevel(...a), B = P.toLevel(...b);
    return i => {
      const t = i / N, X = A.X + (B.X - A.X) * t, Z = A.Z + (B.Z - A.Z) * t, p = P.toPainting(X, 0, Z);
      let k = 0; while (k < line.length - 2 && line[k + 1][0] < p[0]) k++;
      const u = Math.min(1, Math.max(0, (p[0] - line[k][0]) / (line[k + 1][0] - line[k][0] || 1))), y = line[k][1] + u * (line[k + 1][1] - line[k][1]);
      return { X, Z, Y: Math.max(0, P.raised(p[0], p[1], y)) };
    };
  };
  const near = run(e.deck_near), far = run(e.deck_far), out = [];
  for (let i = 0; i <= N; i++) { const n = near(i), f = far(i); out.push({ n: [n.X, n.Z], f: [f.X, f.Z], Y: n.Y }); }
  for (let r = 0; r < 2; r++) for (let i = 1; i < N; i++) out[i].Y = (out[i - 1].Y + 2 * out[i].Y + out[i + 1].Y) / 4;    // the hand's small tremors
  for (const s of out) s.Y += .12;
  const on = (p, q, m) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[0] - q[0]) / l * m, p[1] + (p[1] - q[1]) / l * m]; };   // a short ramp on to each bank
  const [a, a2] = out, [z2, z] = out.slice(-2); out.unshift({ n: on(a.n, a2.n, 1.4), f: on(a.f, a2.f, 1.4), Y: .02 }); out.push({ n: on(z.n, z2.n, 1.4), f: on(z.f, z2.f, 1.4), Y: .02 });
  cache.set(e.id, out); return out;
}
export function draw(e, { P, pen }) {
  const d = deck(e, P), at = (p, Y) => [p[0], Y, p[1]], big = Math.max(...d.map(s => s.Y)) > 2, th = big ? .55 : .22, mid = d[d.length >> 1], rail = (big ? 1.0 : e.rails === false ? 0 : .8) * P.sizeAt(mid.n[0], mid.Y, mid.n[1]);
  for (let i = 0; i < d.length - 1; i++) {
    const a = d[i], b = d[i + 1];
    pen.face([at(a.n, a.Y), at(b.n, b.Y), at(b.f, b.Y), at(a.f, a.Y)], { mark: 'seen', tone: 'wood', shade: .03 });
    pen.face([at(a.n, a.Y - th), at(b.n, b.Y - th), at(b.f, b.Y - th), at(a.f, a.Y - th)], { mark: 'seen', part: 1, tone: 'woodShade', shade: .4 });
    for (const k of ['n', 'f']) {
      pen.face([at(a[k], a.Y), at(b[k], b.Y), at(b[k], b.Y - th), at(a[k], a.Y - th)], { mark: 'seen', part: 1, tone: 'woodShade', shade: k === 'n' ? .05 : .25 });
      pen.ink([at(a[k], a.Y), at(b[k], b.Y)], { width: .06 }); pen.ink([at(a[k], a.Y - th), at(b[k], b.Y - th)], { width: .06 });
      if (rail) { pen.ink([at(a[k], a.Y + rail), at(b[k], b.Y + rail)], { width: .07 }); pen.ink([at(a[k], a.Y + rail * .5), at(b[k], b.Y + rail * .5)], { width: .04, dark: .7 }); if (i % 2 === 0) pen.ink([at(a[k], a.Y), at(a[k], a.Y + rail)], { width: .07 }); }
    }
    pen.ink([at(a.n, a.Y + .01), at(a.f, a.Y + .01)], { width: .03, dark: .4 });
  }
}
export function says(e) {
  return [
    e.mark === 'seen' ? { mark: 'seen', en: 'The edges of its deck and where it meets the banks are traced from the painting.', zh: '桥面边缘和两岸桥脚依画面描出。' } : { mark: 'reading', en: e.why, zh: e.why_zh, work: true },
    { mark: 'reading', en: 'Its height is worked out: seen from above, the deck is taken to run straight from bank to bank. This plain shape only marks where the bridge stands. It has not been studied closely yet.', zh: '高度是推算的：假定从上往下看，桥面在两岸之间成一直线。这个简单的形状只标出桥的位置，还没有仔细研究过。' },
  ];
}
