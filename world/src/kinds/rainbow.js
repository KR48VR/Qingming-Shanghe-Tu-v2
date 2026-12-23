/* The great bridge. Its plan is a strip across the river, u = 0 at the near edge (toward the boat in trouble) to 1 at
   the far edge, t = 0 at the near bank to 1 at the far bank. Heights are read from the painted near edge.
   Everything is given in painting dots. */
import { V, along } from './craft.js';
const { add, mix } = V;

/* the ground plan, in dots of level ground */
const NEAR = [[18030, 1065], [19230, 385]], FAR = [[17370, 900], [18660, 398]];
/* the near face, traced: the light edge beam above, the brown logs below */
export const BEAM_TOP = [[18012, 1062], [18030, 1000], [18050, 945], [18075, 890], [18100, 845], [18125, 795], [18150, 748], [18175, 700], [18205, 645], [18250, 592], [18300, 530], [18350, 480], [18400, 437], [18450, 402], [18500, 370], [18550, 340], [18600, 315], [18650, 293], [18700, 277], [18750, 267], [18800, 262], [18850, 261], [18900, 267], [18950, 275], [19000, 291], [19050, 310], [19100, 336], [19150, 360], [19200, 380], [19230, 385]];
export const BEAM_LOW = [[18030, 1055], [18050, 1000], [18075, 940], [18100, 893], [18125, 842], [18150, 790], [18175, 748], [18200, 706], [18250, 636], [18300, 566], [18350, 514], [18400, 468], [18450, 427], [18500, 392], [18550, 365], [18600, 338], [18650, 311], [18700, 297], [18750, 287], [18800, 281], [18850, 284], [18900, 290], [18950, 300], [19000, 313], [19050, 330], [19100, 357], [19130, 378], [19150, 393], [19180, 404], [19230, 404]];
/* lower edges of the outermost logs, as painted. A, D, F: the set of three logs. B, E: the set of four. */
const THREE_ = [[[18082, 1058], [18100, 1000], [18140, 895], [18180, 780], [18247, 628]], [[18247, 628], [18330, 555], [18450, 482], [18650, 353], [18800, 296]], [[18800, 296], [18970, 310], [19060, 350], [19150, 414]]];
const FOUR = [[[18086, 1062], [18104, 985], [18125, 862]], [[18125, 862], [18213, 741], [18330, 604], [18440, 487], [18560, 354]], [[18560, 354], [18700, 333], [18850, 314], [18965, 308], [19045, 326]], [[19045, 326], [19100, 362], [19162, 420]]];
export const PLATES = [[18105, 895], [18312, 570], [18548, 385], [18825, 290], [19078, 352]];
const LOG = 26;                                          // a log's painted thickness, upright, in dots
/* fence posts and the slanting braces outside them, near side, as painted: post foot x; brace top, brace foot */
const BRACES = [[18063, 830, 18100, 850], [18103, 755, 18146, 757], [18160, 612, 18200, 652], [18203, 548, 18248, 595], [18262, 478, 18312, 520], [18375, 378, 18412, 428], [18440, 330, 18475, 384], [18552, 280, 18580, 326], [18668, 240, 18690, 280], [18735, 226, 18758, 267], [18803, 218, 18825, 259], [18878, 225, 18900, 265], [18945, 238, 18967, 279], [19008, 250, 19030, 302], [19062, 280, 19082, 326], [19105, 300, 19136, 352], [19155, 334, 19175, 370]];
const RAIL_TOP = [[17975, 960], [18030, 830], [18070, 735], [18130, 605], [18200, 510], [18300, 395], [18400, 310], [18530, 262], [18690, 220], [18800, 208], [18900, 212], [19000, 243], [19100, 296], [19170, 330], [19228, 350]];

export function plan(c) {
  const N = NEAR.map(p => c.on(...p)), F = FAR.map(p => c.on(...p));
  const at = (t, u, Y = 0) => { const p = mix(mix(N[0], N[1], t), mix(F[0], F[1], t), u); return [p[0], Y, p[2]]; };
  /** the share of the way over (t) at which the line u of the plan is painted under dot x */
  const tOf = (x, u) => { const X = c.on(x, 600)[0]; let lo = -.3, hi = 1.3; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (c.dots(at(m, u))[0] < x) lo = m; else hi = m; } void X; return (lo + hi) / 2; };
  /** the world place on line u that is painted at (x, y) */
  const seen = (x, y, u) => { const p = at(tOf(x, u), u), g = c.dots(p)[1], q = c.at(x, y, g); return [p[0], q[1], p[2]]; };
  return { at, tOf, seen };
}

let kept = null;                                         // the walking surface, shared by drawing, walking and other builders' people
export function surface(c) {
  if (kept && kept.P === c.P) return kept; const { at, tOf, seen } = plan(c), pts = BEAM_TOP.map(([x, y]) => { const p = seen(x, y, 0); return [tOf(x, 0), p[1]]; });
  const top = t => t <= pts[0][0] ? pts[0][1] : t >= 1 ? 0 : Math.max(0, along(pts, t));
  const EASE = .09, FROM = -.14, hi = top(EASE), k = (top(EASE + .02) - hi) / .02 * (EASE - FROM);       // the eased ramp at the near bank: from the ground to the arch without a break
  const Y = t => { if (t < FROM) return .02; if (t < EASE) { const s = (t - FROM) / (EASE - FROM); return Math.max(.02, hi * s * s * (3 - 2 * s) + Math.min(k, hi * 1.6) * (s * s * s - s * s)); } if (t > .985) return Math.max(.02, top(.985) * (1.03 - t) / .045); return top(t) + .02; };
  const deck = []; for (let i = 0; i <= 52; i++) { const t = FROM + (1.03 - FROM) * i / 52, n = at(t, .015), f = at(t, 1); deck.push({ n: [n[0], n[2]], f: [f[0], f[2]], Y: Y(t) }); }
  return kept = { P: c.P, Y, top, deck, FROM, EASE, at, tOf, seen };
}

export function build(c) {
  const T = c.begin('bridge-bridge', 'bridge', { name: ['The great wooden bridge', '大木桥（虹桥）'], box: [17480, 150, 19420, 1230], ground: ['bridge-bridge-1'] });
  const { at, tOf, seen, Y, deck, FROM, EASE } = surface(c); T.deck = deck;
  const s = c.m(18600, 700), dotsUp = (x, g, d) => c.P.heightOf(x, g, d);

  /* the woven logs: 21 ribs side by side, four-log ribs on the outside and at every other place between */
  const profile = (logs, u) => logs.map(l => l.map(([x, y]) => { const p = seen(x, y, u), g = c.dots(p)[1]; return { t: tOf(x, u), Y: p[1], h: dotsUp(x, g, LOG) }; }));
  const four = profile(FOUR, 0), three = profile(THREE_, .012), W = .40 * s;
  for (let i = 0; i < 21; i++) {
    const isFour = i % 2 === 0, logs = isFour ? four : three, u = i / 20, out = i < 2;
    c.as(out ? 'outer-logs' : isFour ? 'ribs-of-four' : 'ribs-of-three', out ? ['Outermost logs of the arch', '桥拱最外侧的拱木'] : isFour ? ['Ribs of four logs (eleven)', '四根一榀的拱肋（十一榀）'] : ['Ribs of three logs (ten)', '三根一榀的拱肋（十榀）'], out ? 'seen-bridge' : 'underside', 'underside');
    const wide = isFour ? 0 : .012;
    logs.forEach((l, k) => {
      l = l.map(q => ({ ...q, h: Math.max(.1, Math.min(q.h, Math.max(Y(q.t) - .12 * s, .3) - q.Y)) }));      // no log stands up through the planks
      const pts = l.map(q => ({ lo: at(q.t, u + wide, q.Y), hi: at(q.t, u + wide, q.Y + q.h) })), uw = .38 / 9.5 * (i === 20 ? -1 : 1), far = l.map(q => ({ lo: at(q.t, u + wide + uw, q.Y), hi: at(q.t, u + wide + uw, q.Y + q.h) }));
      const w = .024 * s, body = mix(pts[0].lo, far.at(-1).hi, .5);
      for (let j = 0; j + 1 < pts.length; j++) {
        const a = pts[j], b = pts[j + 1], e = far[j], f = far[j + 1], mid = mix(a.lo, f.hi, .5);
        c.face([a.lo, b.lo, b.hi, a.hi], { tone: 'timber', shade: .06, out: mid }); c.face([a.lo, b.lo, f.lo, e.lo], { tone: 'timber', shade: .3 + .05 * (i % 2), out: mid });
        c.face([e.lo, f.lo, f.hi, e.hi], { tone: 'timber', shade: .3, out: mid }); c.face([a.hi, b.hi, f.hi, e.hi], { tone: 'timber', shade: .2, out: mid });
      }
      c.ink(pts.map(p => p.lo), { width: w * 1.7, dark: .85 }); c.ink(pts.map(p => p.hi), { width: w, dark: .7 }); c.ink(far.map(p => p.lo), { width: w, dark: .6, back: true });
      // squared ends, where one log stops against a cross log
      for (const [p, q, e] of [[pts[0], far[0], pts[1]], [pts.at(-1), far.at(-1), pts.at(-2)]]) { c.face([p.lo, q.lo, q.hi, p.hi], { tone: 'timber', shade: .34, out: e.lo }); c.ink([p.lo, q.lo, q.hi, p.hi, p.lo], { width: w, dark: .8 }); }
      void k; void body;
    });
  }

  /* the squared ends seen in a row under the arch: where the short logs of the four-log ribs start, along the last cross log */
  c.as('log-ends', ['Squared log ends under the arch', '拱下的方形木端'], 'seen-bridge', 'two-sets');
  for (const [x, y] of [[18660, 383], [18718, 385], [18770, 383], [18818, 380], [18878, 378], [18935, 372], [18980, 370], [19055, 365]]) {
    const t5 = tOf(PLATES[4][0], 0) - .026; let u = 0; for (let k = 0; k < 30; k++) { const d = c.dots(at(t5, u))[0] - x; u += d / 600; }
    const g = c.dots(at(t5, u))[1], Yc = c.at(x, y, g)[1], h = dotsUp(x, g, 9), a = at(t5, u - .015, 0), b = at(t5, u + .015, 0), e = at(t5 + .044, u + .015, 0), f = at(t5 + .044, u - .015, 0);
    c.block([a, b, e, f], Yc - h, Yc + h, { tone: 'timber', shade: x === 18770 ? .3 : .22, r: x === 18770 ? 'hidden' : undefined, s });
  }

  /* five cross logs, with a patterned plate over each near end */
  const ends = PLATES.map(([x, y]) => { const p = seen(x, y, 0); return { t: tOf(x, 0), Y: p[1] }; });
  c.as('cross-logs', ['Five cross logs', '五根横木'], 'cross-logs', 'cross-logs'); for (const e of ends) c.log(at(e.t, .008, e.Y), at(e.t, 1.02, e.Y), .17, { n: 8, tone: 'timber', s });
  c.as('plates', ['Patterned plates at the cross logs’ ends', '横木端头的饰板'], 'seen-plates', 'cross-logs');
  PLATES.forEach(([x, y], i) => {
    const w = [13, 17, 21, 23, 19][i], h = [36, 21, 13, 13, 11][i], lean = [-2.35, -1.25, -.62, 0, .62][i], q = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => { const e = i === 0 ? [a + b * -.42, b] : [a, b + a * lean]; return seen(x + e[0], y + e[1], -.008); });
    const back = q.map((p, j) => { const r = seen(x + (j === 0 || j === 3 ? -w : w) * .9, y, .006); return add(p, [r[0] - seen(x + (j === 0 || j === 3 ? -w : w) * .9, y, -.008)[0], 0, r[2] - seen(x + (j === 0 || j === 3 ? -w : w) * .9, y, -.008)[2]]); }), mid = mix(q[0], back[2], .5);
    c.face(q, { tone: 'pale', shade: .1, out: mid }); for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; c.face([q[j], q[k], back[k], back[j]], { tone: 'timber', shade: .2, out: mid }); }
    const P2 = (a, b) => { const p = mix(mix(q[0], q[1], a), mix(q[3], q[2], a), b); return add(p, V.mul(c.eye, .012 * s)); };
    for (const m of [0, .1]) c.ink([P2(m, m), P2(1 - m, m), P2(1 - m, 1 - m), P2(m, 1 - m), P2(m, m)], { width: .026 * s, dark: .85 });
    for (let k = 0; k < 4; k++) { const a = .2 + .2 * k; c.ink([P2(a - .06, .3), P2(a + .02, .55), P2(a - .04, .78)], { width: .018 * s, dark: .7 }); c.ink([P2(a + .06, .25), P2(a, .45), P2(a + .1, .7)], { width: .018 * s, dark: .6 }); }
  });
  c.as('bindings', ['Rope bindings at the crossings', '木材交叉处的绳扎'], 'bindings', 'bindings');
  for (const e of ends) for (let i = 1; i < 21; i++) { const p = at(e.t, i / 20, e.Y), r = .235 * s, d = V.unit(V.sub(at(e.t + .02, i / 20, 0), at(e.t, i / 20, 0))); for (const k of [-.5, .5]) { const l = []; for (let a = 0; a <= 6; a++) { const w = a / 6 * 6.2832; l.push([p[0] + d[0] * r * Math.cos(w) + k * .12 * s, p[1] + r * 1.15 * Math.sin(w), p[2] + d[2] * r * Math.cos(w)]); } c.ink(l, { width: .035 * s, dark: .6 }); } }

  /* the light beam along the near edge, and its copy on the far edge */
  const xs = []; for (let x = 18030; x <= 19230; x += 24) xs.push(x);
  c.as('edge-beam', ['Light beam along the edge of the deck', '桥面边缘的浅色边梁'], 'seen-bridge', 'deck');
  const beam = u => { const hi = xs.map(x => seen(x, along(BEAM_TOP, x), 0)), lo = xs.map(x => seen(x, along(BEAM_LOW, x), 0)), shift = (p, i, v) => { const t = tOf(xs[i], 0), q = at(t, v); return [q[0], p[1], q[2]]; }, f = u ? (p, i) => shift(p, i, 1) : p => p, H = hi.map(f), L = lo.map(f), v = u ? .985 : .015, H2 = hi.map((p, i) => shift(p, i, v)), L2 = lo.map((p, i) => shift(p, i, v));
    for (let i = 0; i + 1 < xs.length; i++) { const mid = mix(H[i], L2[i + 1], .5); c.face([L[i], L[i + 1], H[i + 1], H[i]], { tone: 'pale', shade: .1, out: mid }); c.face([H[i], H[i + 1], H2[i + 1], H2[i]], { tone: 'pale', shade: .03, out: mid }); c.face([L2[i], L2[i + 1], H2[i + 1], H2[i]], { tone: 'pale', shade: .3, out: mid }); c.face([L[i], L[i + 1], L2[i + 1], L2[i]], { tone: 'pale', shade: .4, out: mid }); }
    c.ink(H, { width: .04 * s, dark: .8 }); c.ink(L, { width: .045 * s, dark: .85 }); };
  beam(0); c.as('far-beam', ['Beam along the far edge', '远侧边梁'], 'deck', 'deck'); beam(1);

  /* the walking surface, in planks that follow the curve */
  const rows = 104, tA = EASE - .03, tB = 1;
  const strip = (a, b, u0, u1) => { const p = [at(a, u0, Y(a)), at(b, u0, Y(b)), at(b, u1, Y(b)), at(a, u1, Y(a))], th = .09 * s; c.face(p, { tone: 'plank', shade: .02 + .05 * (Math.abs(Math.round(a * 997)) % 3) / 2, out: [p[0][0], p[0][1] - 9, p[0][2]] }); c.face(p.map(v => [v[0], v[1] - th, v[2]]), { tone: 'plank', shade: .42, out: [p[0][0], p[0][1] + 9, p[0][2]] }); c.ink([p[0], p[3]], { width: .018 * s, dark: .38 }); };
  c.as('deck-seen', ['Planks between the fence and the edge', '栏杆与边梁之间的桥板'], 'seen-bridge', 'deck'); for (let i = 0; i < rows; i++) { const a = tA + (tB - tA) * i / rows, b = tA + (tB - tA) * (i + 1) / rows; strip(a, b, .015, .06); }
  c.as('deck', ['The walking surface, in planks', '桥面木板'], 'seen-deck', 'deck'); for (let i = 0; i < rows; i++) { const a = tA + (tB - tA) * i / rows, b = tA + (tB - tA) * (i + 1) / rows; strip(a, b, .06, .985); }
  c.as('ramp', ['Eased ramp at the near bank', '近岸桥头的缓坡'], 'ramp', 'ramp'); for (let i = 0; i < 26; i++) { const a = FROM + (tA - FROM) * i / 26, b = FROM + (tA - FROM) * (i + 1) / 26; strip(a, b, .06, .985); }
  for (const u of [.06, .3, .55, .8, .985]) { const n = 9; for (let i = 0; i < n; i++) { const a = FROM + (tA + .03 - FROM) * i / n, b = FROM + (tA + .03 - FROM) * (i + 1) / n, h = .24 * s, d = u > .06 && u < .985 ? .22 * s : .09 * s; if (Y(b) < .5 * s) continue; const p = at(a, u, Y(a) - d), q = at(b, u, Y(b) - d), lo = v => [v[0], Math.max(0, v[1] - h), v[2]]; c.sheet([lo(p), lo(q), q, p], { tone: 'timber', shade: .16, edge: .02 }); } }
  c.as('far-ramp', ['Eased end at the far bank', '对岸桥头的缓坡'], 'ramp', 'ramp'); strip(1, 1.03, .015, .985);

  /* fences */
  const RU = .06, railH = x => { const p = seen(x, along(RAIL_TOP, x), RU); return p[1]; };
  const fence = (u, own) => {
    const px = [], X0 = own ? 18000 : 18030, X1 = 19222, cols = 46, rail = [];
    for (let i = 0; i <= cols; i++) { const x = X0 + (X1 - X0) * i / cols, t = tOf(x, RU), base = Y(t) + .02, top = Math.max(base + .5 * s, Math.min(base + 1.25 * s, railH(x))); rail.push({ t, base, top }); }
    for (let i = 0; i < cols; i++) { const a = rail[i], b = rail[i + 1], p = (q, k) => at(q.t, u, q.base + (q.top - q.base) * k); c.timber(p(a, 1), p(b, 1), .10, .09, { s, tone: 'timber', ends: false, line: .024, few: true }); c.timber(p(a, .8), p(b, .8), .05, .07, { s, tone: 'timber', ends: false, few: true, line: .02 }); for (const k of [.12, .23, .34, .45, .56, .67]) { c.sheet([p(a, k - .025), p(b, k - .025), p(b, k + .03), p(a, k + .03)], { tone: 'timber', shade: .16, edge: 0 }); c.ink([p(a, k + .03), p(b, k + .03)], { width: .017 * s, dark: .6 }); } }
    const feet = own ? BRACES : [...Array(20)].map((_, i) => [18040 + i * 62, 0, 18070 + i * 62, 0]);
    for (const [x, y, x2, y2] of feet) { const t = tOf(x, RU), b = Y(t), top = own ? Math.max(b + .4 * s, seen(x, y, RU)[1]) : Math.min(b + 1.1 * s, Math.max(b + .55 * s, railH(x))); px.push(at(t, u, b)); c.timber(at(t, u, b - .05), at(t, u, top + .03 * s), .11, .11, { s, tone: 'timber' }); if (own) { const f = seen(x2, y2, .008); c.timber(at(t, u - .012, top - .06 * s), f, .08, .08, { s, tone: 'timber' }); } else { c.timber(at(t, u + .01, top - .05 * s), at(t + .012, .995, b), .08, .08, { s, tone: 'timber' }); } }
  };
  c.as('near-fence', ['Fence of posts and rails, near side', '近侧栏杆'], 'seen-rail', 'far-rail'); fence(RU, true);
  c.as('far-fence', ['Fence, far side', '远侧栏杆'], 'far-rail', 'far-rail'); fence(.955, false);
  c.as('end-post', ['Carved post at the end of the fence', '栏杆尽头的望柱'], 'seen-bridge', 'back'); { const g = 384, p = c.on(19229, g), h = c.at(19229, 325, g)[1], z = c.at(19229, 306, g)[1]; c.timber(p, [p[0], h, p[2]], .19, .19, { s: c.m(19229, g), tone: 'pale' }); const S = c.m(19229, g); c.round([p[0], h, p[2]], [[.09, 0], [.12, .04], [.08, .09], [.11, .13], [.06, (z - h) / S - .03], [0, (z - h) / S]], { tone: 'plank', n: 8, rings: [1, 3], s: S }); }

  /* the near foot */
  const low = c.P.waterLevel();
  c.as('near-foot', ['Stone face at the near foot', '近岸桥脚的石面'], 'near-foot', 'near-foot');
  { const a = at(.03, -.01), b = at(.03, 1), d = at(-.01, 1), e = at(-.01, -.01), H = .5 * s; c.block([a, b, d, e], low - .4, Math.min(H, .5), { tone: 'stone', shade: .2, s }); c.bar(at(.035, .0), at(.035, 1), .3); }
  c.as('banks', ['Stone face behind the far foot', '对岸桥脚后的石面'], 'near-foot', 'near-foot'); { const a = at(.985, .05), b = at(.985, .97), h = Y(.985) - .1; if (h > .1) c.sheet([[a[0], 0, a[2]], [b[0], 0, b[2]], [b[0], h, b[2]], [a[0], h, a[2]]], { tone: 'stone', shade: .25 }); }

  /* the rope thrown down from the deck, and the thin one hanging to the walkway */
  // traced from the painting six times enlarged: the rope is pale, thin and curved
  const bend = P => { const out = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 4; k++) { const t = k / 4, h = j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); out.push([h(0), h(1)]); } } out.push(P.at(-1)); return out; }, thin = (P, g, r) => { const q = bend(P).map(([x, y]) => c.at(x, y, g)); for (let i = 0; i + 1 < q.length; i++) c.log(q[i], q[i + 1], r, { n: 4, s, tone: 'pale', ends: false, line: 0 }); };
  const gRope = x => c.dots(at(tOf(x, -.02), -.02))[1];
  c.as('thrown-rope', ['Rope thrown from the bridge', '从桥上抛下的绳'], 'tow-rope', 'back', { move: { kind: 'hang', at: seen(18694, 270, -.02), axis: [0, 0, 1], range: [-40, 40], en: 'Hangs from the bridge fence; swings from its top end, and can be let go.', zh: '从桥栏垂下，可绕上端摆动，也可松手抛下。' } });
  { const g = gRope(18694); thin([[18700, 270], [18704, 284], [18715, 302], [18730, 316], [18748, 322], [18764, 331], [18780, 347], [18788, 361], [18786, 372], [18772, 368], [18756, 372], [18745, 381], [18762, 383], [18784, 386], [18795, 396], [18788, 401], [18770, 398], [18778, 408], [18790, 420], [18806, 420], [18813, 410], [18806, 412], [18814, 430], [18830, 441]], g, .016); thin([[18748, 322], [18730, 323], [18714, 324], [18712, 336], [18716, 348], [18730, 359], [18746, 365]], g, .016); }
  c.as('hanging-rope', ['Thin rope hanging to the walkway', '垂到走道的细绳'], 'goods', 'back', { move: { kind: 'hang', at: seen(18602, 292, -.02), axis: [0, 0, 1], range: [-25, 25], en: 'Hangs from the bridge fence; swings from its top end.', zh: '从桥栏垂下，可绕上端摆动。' } });
  { const g = gRope(18602); thin([[18602, 292], [18606, 340], [18609, 420], [18611, 500], [18613, 556]], g, .012); }
  /* the far foot: a stone face over the water, the walkway along it, a log beam behind, and the posts that carry the bridge */
  const K = c.begin('bridge-s-07', 'walkway', { name: ['Walkway and bank wall under the bridge', '桥下的走道与岸墙'], box: [18430, 420, 19400, 566] });
  const gw = 447, gf = 505, wx = [18430, 19400], lip = x => along([[18430, 496], [18486, 509], [18700, 506], [18900, 502], [19400, 500]], x);
  const stone = [18486, 19400];
  c.as('stone-face', ['Bank wall of squared stone blocks', '方石砌成的岸墙'], 'seen-far-foot', 'near-foot');
  { const step = 57, xs2 = []; for (let x = stone[0]; x < stone[1]; x += step) xs2.push(x); xs2.push(stone[1]);
    for (let i = 0; i + 1 < xs2.length; i++) { const a = c.on(xs2[i], lip(xs2[i])), b = c.on(xs2[i + 1], lip(xs2[i + 1])), ya = c.at(xs2[i], 561, lip(xs2[i]))[1], yb = c.at(xs2[i + 1], 561, lip(xs2[i + 1]))[1], yd = Math.min(low - .4, ya - .02), inn = [a[0], -2, a[2] - 5];
      c.face([[a[0], ya, a[2]], [b[0], yb, b[2]], b, a], { tone: 'stone', shade: .1 + .03 * (i % 2), out: inn }); c.face([[a[0], yd, a[2]], [b[0], yd, b[2]], [b[0], yb, b[2]], [a[0], ya, a[2]]], { tone: 'stone', shade: .2, out: inn, r: 'hidden' });
      c.ink([a, b], { width: .035 * c.m(xs2[i], 505), dark: .75 }); for (const k of [.36, .7, 1]) c.ink([mix(a, [a[0], ya, a[2]], k), mix(b, [b[0], yb, b[2]], k)], { width: .024 * s, dark: k === 1 ? .8 : .6 });
      [[.3, 0, .36], [.75, .36, .7], [.15, .7, 1]].forEach(([f, k0, k1]) => { const p = mix(a, b, f), q = [p[0], mix(a, [a[0], ya, a[2]], 1)[1], p[2]]; c.ink([mix(p, q, k0), mix(p, q, k1)], { width: .022 * s, dark: .55 }); }); } 
    const a = c.on(stone[0], lip(stone[0])), b = c.on(stone[0], gw), y = c.at(stone[0], 562, lip(stone[0]))[1]; c.face([a, b, [b[0], y, b[2]], [a[0], y, a[2]]], { tone: 'stone', shade: .3, out: c.on(18800, 470, -.5) }); c.ink([a, [a[0], y, a[2]]], { width: .04 * s, dark: .85 }); }
  c.as('stone-return', ['Bank wall going on behind, to the left', '岸墙向左延伸的一段'], 'seen-far-foot', 'near-foot'); { const g0 = 474, a = c.on(18380, g0), b = c.on(18486, g0), y0 = c.at(18430, 500, g0)[1], y1 = Math.max(low + .01, c.at(18430, 552, g0)[1]); c.sheet([[a[0], y1, a[2]], [b[0], y1, b[2]], [b[0], y0, b[2]], [a[0], y0, a[2]]], { tone: 'stone', shade: .2 }); for (const k of [.3, .62]) c.ink([[a[0], y0 + (y1 - y0) * k, a[2] + .01], [b[0], y0 + (y1 - y0) * k, b[2] + .01]], { width: .022 * s, dark: .55 }); }
  c.as('walkway', ['Walkway under the bridge', '桥下走道'], 'seen-far-foot', 'walkway-end');
  { const n = 18; for (let i = 0; i < n; i++) { const a = wx[0] + (wx[1] - wx[0]) * i / n, b = wx[0] + (wx[1] - wx[0]) * (i + 1) / n, q = [c.on(a, lip(a), .02), c.on(b, lip(b), .02), c.on(b, gw, .02), c.on(a, gw, .02)]; c.face(q, { tone: 'plank', shade: .1 + .03 * (i % 2), out: [q[0][0], -9, q[0][2]] }); c.ink([q[0], q[3]], { width: .015, dark: .35 }); K.floors.push([{ n: [q[0][0], q[0][2]], f: [q[3][0], q[3][2]], Y: .02 }, { n: [q[1][0], q[1][2]], f: [q[2][0], q[2][2]], Y: .02 }]); } }
  c.as('wall-beam', ['Heavy beam behind the walkway, on which the arch stands', '走道后承托桥拱的大木'], 'seen-far-foot', 'near-foot');
  { const top = [[18430, 433], [18650, 428], [18850, 423], [18950, 418], [19160, 416], [19400, 414]]; for (let x = 18430; x < 19165; x += 73.4) { const a = c.on(x, gw), b = c.on(x + 73.4, gw), a2 = c.on(x, gw - 10), b2 = c.on(x + 73.4, gw - 10), h = c.at(x, along(top, x), gw)[1]; c.block([a, b, b2, a2], 0, h, { tone: 'timber', shade: .16, s: c.m(x, gw), bottom: false }); for (const k of [.3, .55, .8]) c.ink([[a[0], h * k, a[2] + .01], [b[0], h * k, b[2] + .01]], { width: .02 * s, dark: .5 }); } const a = c.on(18430, gw - 5), b = c.on(19165, gw - 5); c.bar(a, b, .24); }
  c.as('walkway-fence', ['Fence along the walkway', '走道边的栏杆'], 'seen-far-foot', 'back');
  { const rails = [[.96, .08], [.78, .035], [.62, .035], [.46, .035], [.3, .06], [.14, .03]], xs3 = [18436, 18478, 18517, 18569, 18615, 18662, 18718, 18785, 18845, 18905, 18967, 19035, 19098, 19160], gx = x => lip(x) - 4, h = x => c.at(x, 455, gx(x))[1];
    for (let i = 0; i < xs3.length; i++) { const x = xs3[i], p = c.on(x, gx(x)); c.timber(p, [p[0], h(x), p[2]], .07, .07, { s: c.m(x, 500), tone: 'pale' }); if (i) { const x0 = xs3[i - 1], q = c.on(x0, gx(x0)); for (const [k, w] of rails) c.timber([q[0], h(x0) * k, q[2]], [p[0], h(x) * k, p[2]], w * .8, w, { s: c.m(x, 500), tone: 'timber', ends: false, few: true, line: .016 }); } } }
  c.as('bridge-posts', ['Posts on the walkway that hold the bridge', '走道上支撑桥身的立柱'], 'seen-far-foot', 'back');
  for (const [x, y] of [[18517, 440], [18718, 398], [18967, 380], [19160, 393]]) { const g = lip(x) - 6, p = c.on(x, g), h = c.at(x, y, g)[1]; c.timber(p, [p[0], h, p[2]], .15, .15, { s: c.m(x, g), tone: 'timber' }); }

  return T;
}
