/* PARTS TOO THIN FOR A PATTERN. With Evidence on, a post a few dots wide, a rope or a rail has no room for the lines and dots of patterns.js. One of the ink
   lines that bound it then carries the mark: whole for documented, in dashes for a reading, in dots for uncertain, in small crosses where scholars disagree
   (looks/painted.js, inkMaterial). Here it is found out, once, when Evidence is first shown, which lines bound such a part, and how wide the part is.
   Lines of one thing that run side by side, each within WIDE of the next, bound one part. It is thin if they lie within WIDE all together, it is LONG times
   as long as wide, and it is no crease or edge of a broader face. */
const WIDE = .5, LONG = 2.5, ALONG = .985, ON = .025, BROAD = .15;      // metres; the cosine of 10 degrees; how near a face a line lies on it; how much farther than the part a face must go on to be a broader one
/** a, b: the lines' two ends, three numbers each; entry(i); faces { pos: nine numbers to a triangle, entry(i) }. Gives a number for each line: the thin part's width in centimetres, at least 1, on the one line that carries its mark; else 0. */
export function slim(a, b, n, entry, faces, tree) {
  const out = new Uint8Array(n), by = new Map(), wide = new Map(); const of = (m, k) => { let q = m.get(k); if (!q) m.set(k, q = []); return q; };
  for (let i = 0; i < n; i++) if (tree?.[i]) out[i] = 1; else of(by, entry(i)).push(i);      // each stroke of a tree is a twig of its own
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], p = faces?.pos;
  if (p) for (let i = 0; i < p.length / 9; i++) { const o = 9 * i, u = [p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]], v = [p[o + 6] - p[o], p[o + 7] - p[o + 1], p[o + 8] - p[o + 2]], N = cross(u, v), l = Math.hypot(...N); if (l > 1e-9) of(wide, faces.entry(i)).push({ o: [p[o], p[o + 1], p[o + 2]], u, v, N: N.map(q => q / l), l, r: Math.max(Math.hypot(...u), Math.hypot(...v)) + .3 }); }
  const lies = (f, m, near) => { const x = m[0] - f.o[0], y = m[1] - f.o[1], z = m[2] - f.o[2]; if (Math.abs(x) > f.r || Math.abs(y) > f.r || Math.abs(z) > f.r || Math.abs(x * f.N[0] + y * f.N[1] + z * f.N[2]) > near) return false; const d = [x, y, z]; const s = dot(cross(d, f.v), f.N) / f.l, t = dot(cross(f.u, d), f.N) / f.l, r = .06; return s > -r && t > -r && s + t < 1 + r; };
  /* does the line at m, running along d, lie on or at the edge of something broader than the part it bounds: does the face go on so far to one side of it. A line all alone is itself the part, or no part's edge at all: for it a few centimetres are enough */
  const touches = (e, m, d, w) => { const F = wide.get(e); if (!F) return false; for (const f of F) { if (!lies(f, m, w < .04 ? 2.5 * ON : ON)) continue; const out = cross(f.N, d); for (const s of [-1, 1]) if ((w < .04 ? [.3] : [.5, 1]).every(k => { const q = m.map((v, n) => v + out[n] * s * k * (BROAD + w)); return F.some(g => lies(g, q, ON + .3 * k * (BROAD + w))); })) return true; } return false; };
  const meets = (e, i) => { for (const f of wide.get(e) || []) for (const c of [f.o, f.o.map((v, k) => v + f.u[k]), f.o.map((v, k) => v + f.v[k])]) for (const q of [a, b]) if (Math.abs(q[3 * i] - c[0]) + Math.abs(q[3 * i + 1] - c[1]) + Math.abs(q[3 * i + 2] - c[2]) < .03) return true; return false; };      // a line alone that ends at a corner of a face is an outline of something, not a thing
  for (const [e, list] of by) {
    const L = list.map(i => { const d = [b[3 * i] - a[3 * i], b[3 * i + 1] - a[3 * i + 1], b[3 * i + 2] - a[3 * i + 2]], l = Math.hypot(...d) || 1e-6; return { i, l, d: d.map(q => q / l), m: [0, 1, 2].map(k => (a[3 * i + k] + b[3 * i + k]) / 2), top: null }; }).filter(q => q.l > .06), cells = new Map(), S = 1.7;
    const root = q => { while (q.top) q = q.top; return q; }, gap = (p, q) => { const v = [q.m[0] - p.m[0], q.m[1] - p.m[1], q.m[2] - p.m[2]], s = dot(v, p.d); return [Math.abs(s), Math.sqrt(Math.max(0, dot(v, v) - s * s))]; };
    for (const q of L) { const c = q.m.map(v => Math.floor(v / S)); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const r of cells.get(`${c[0] + x} ${c[1] + y} ${c[2] + z}`) || []) { if (Math.abs(dot(q.d, r.d)) < ALONG) continue; const [s, w] = gap(r, q); if (s < .45 * (q.l + r.l) && w < WIDE) { const A = root(q), B = root(r); if (A !== B) A.top = B; } } of(cells, c.join(' ')).push(q); }
    const sets = new Map(); for (const q of L) of(sets, root(q)).push(q);
    for (const g of sets.values()) {
      let w = 0; if (g.length > 24) continue; for (const p of g) for (const q of g) w = Math.max(w, gap(p, q)[1]); const l = Math.max(...g.map(q => q.l)); if (w > WIDE || l < LONG * w || g.some(q => touches(e, q.m, q.d, w)) || w < .04 && meets(e, g[0].i)) continue;
      const q = g.reduce((s, q) => (q.l > s.l * 1.01 ? q : s)); out[q.i] = Math.max(1, Math.min(60, Math.round(w * 100)));
    }
  }
  return out;
}
