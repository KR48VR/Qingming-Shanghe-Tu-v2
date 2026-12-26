/* The great bridge, built as a place: one width, true sizes, on the frame in bridge-frame.js. A place on it is s metres
   along from the near foot and u metres across from the middle, u negative toward the boat in trouble.
   The PAINTED bridge is kept here too (`surface`): it says where on the painting each part was seen, so that every face
   knows its painted place (its `rest`), and where on the deck the painter put each thing. On the painted one, u runs
   from 0 at the near edge to 1 at the far edge, and t from 0 at the near bank to 1 at the far bank. */
import { V, along } from './craft.js';
import { frame } from './bridge-frame.js';
const { add, sub, mul, mix, unit } = V;

/* the ground plan, in dots of level ground */
const NEAR = [[18030, 1065], [19230, 385]], FAR = [[17370, 900], [18660, 398]];
/* the near face, traced: the light edge beam above, the brown logs below */
export const BEAM_TOP = [[18012, 1062], [18030, 1000], [18050, 945], [18075, 890], [18100, 845], [18125, 795], [18150, 748], [18175, 700], [18205, 645], [18250, 592], [18300, 530], [18350, 480], [18400, 437], [18450, 402], [18500, 370], [18550, 340], [18600, 315], [18650, 293], [18700, 277], [18750, 267], [18800, 262], [18850, 261], [18900, 267], [18950, 275], [19000, 291], [19050, 310], [19100, 336], [19150, 360], [19200, 380], [19230, 385]];
export const BEAM_LOW = [[18030, 1055], [18050, 1000], [18075, 940], [18100, 893], [18125, 842], [18150, 790], [18175, 748], [18200, 706], [18250, 636], [18300, 566], [18350, 514], [18400, 468], [18450, 427], [18500, 392], [18550, 365], [18600, 338], [18650, 311], [18700, 297], [18750, 287], [18800, 281], [18850, 284], [18900, 290], [18950, 300], [19000, 313], [19050, 330], [19100, 357], [19130, 378], [19150, 393], [19180, 404], [19230, 404]];
/* lower edges of the outermost logs, as painted. A, D, F: the set of three logs. B, E: the set of four. */
const THREE_ = [[[18082, 1058], [18100, 1000], [18140, 895], [18180, 780], [18247, 628]], [[18247, 628], [18330, 555], [18450, 482], [18650, 353], [18800, 296]], [[18800, 296], [18970, 310], [19060, 350], [19150, 414]]];
const FOUR = [[[18086, 1062], [18104, 985], [18125, 862]], [[18125, 862], [18213, 741], [18330, 604], [18440, 487], [18560, 354]], [[18560, 354], [18700, 333], [18850, 314], [18965, 308], [19045, 326]], [[19045, 326], [19100, 362], [19162, 420]]];
export const PLATES = [[18105, 895], [18312, 570], [18548, 385], [18825, 290], [19078, 352]];
const ENDS = [[19055, 365], [18980, 370], [18935, 372], [18878, 378], [18818, 380], [18718, 385], [18660, 383]];      // the seven squared ends seen under the far side of the arch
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

let kept = null;                                         // the walking surface, shared by what is drawn, by walking and by the people
export function surface(c) {
  if (kept && kept.P === c.P) return kept; const { at, tOf, seen } = plan(c), pts = BEAM_TOP.map(([x, y]) => { const p = seen(x, y, 0); return [tOf(x, 0), p[1]]; });
  const top = t => t <= pts[0][0] ? pts[0][1] : t >= 1 ? 0 : Math.max(0, along(pts, t));
  const EASE = .09, FROM = -.14, hi = top(EASE), k = (top(EASE + .02) - hi) / .02 * (EASE - FROM);       // the eased ramp at the near bank: from the ground to the arch without a break
  const Y = t => { if (t < FROM) return .02; if (t < EASE) { const s = (t - FROM) / (EASE - FROM); return Math.max(.02, hi * s * s * (3 - 2 * s) + Math.min(k, hi * 1.6) * (s * s * s - s * s)); } if (t > .985) return Math.max(.02, top(.985) * (1.03 - t) / .045); return top(t) + .02; };
  const deck = []; for (let i = 0; i <= 52; i++) { const t = FROM + (1.03 - FROM) * i / 52, n = at(t, .015), f = at(t, 1); deck.push({ n: [n[0], n[2]], f: [f[0], f[2]], Y: Y(t) }); }
  return kept = { P: c.P, Y, top, deck, FROM, EASE, at, tOf, seen };
}

/** Between the painted bridge and the true one. rest(p): where the painter saw a place of the true bridge. */
let kept2 = null;
export function between(c) {
  if (kept2 && kept2.P === c.P) return kept2;
  const F = frame(c.P), S = surface(c), topOld = t => (t >= 0 && t <= 1 ? S.top(t) : S.Y(t));
  const rest = () => p => { const [s, u] = F.inBridge(p), t = F.tOf(s), q = S.at(t, u / F.width + .5); q[1] = topOld(t) + (p[1] - F.walk(s)) * F.sizeAt(t); return q; };
  /** [t, u] of a place on the painted plan */
  const inv = (X, Z, t = .5, u = .5) => { const o = S.at(0, 0), a = sub(S.at(1, 0), o), b = sub(S.at(0, 1), o), d = sub(sub(S.at(1, 1), S.at(1, 0)), b); for (let k = 0; k < 30; k++) { const p = S.at(t, u), A = add(a, mul(d, u)), B = add(b, mul(d, t)), x = X - p[0], z = Z - p[2], D = A[0] * B[2] - A[2] * B[0]; const lim = v => Math.max(-.3, Math.min(.3, v)); t += lim((x * B[2] - z * B[0]) / D); u += lim((A[0] * z - A[2] * x) / D); } return [t, u]; };
  const side = (u, half) => { const m = F.width / 2 - .45 - half; return Math.max(-m, Math.min(m, (u - .5) * F.width)); };      // nothing stands in the fence; half: half its own width
  /** the place on the true deck of someone or something the painter stood at (t, u) */
  const onto = (t, u, half = .3) => { const s = Math.max(F.start, Math.min(F.stop, F.sOf(t))), v = side(u, half); return F.place(s, v, F.walk(s)); };
  /** Sets a thing shaped at its painted place [t, u] down on the true deck, at its true size. */
  const planter = (t0, u0, half) => { const from = S.at(t0, u0, S.Y(t0)), to = onto(t0, u0, half), k = 1 / F.sizeAt(t0), f = p => { const q = add(to, mul(sub(p, from), k)), [t] = inv(p[0], p[2], t0, u0), h = p[1] - S.Y(t); if (Math.abs(h) < .2) { const [s] = F.inBridge(q); q[1] = Math.max(0, F.walk(s)) + h * k; } return q; }; f.k = k; return f; };
  return kept2 = { P: c.P, F, S, topOld, rest, inv, onto, planter };
}

export function build(c) {
  const T = c.begin('bridge-bridge', 'bridge', { name: ['The great wooden bridge', '大木桥'], box: [17480, 150, 19420, 1230], ground: ['bridge-bridge-1'], notes: 'Built at true size on world/data/sections/bridge/bridge-frame.json. It no longer lies on its painted places; each face keeps the place where the painter saw it.' });
  T.placed = true; T.disputes = ['red-paint', 'red-paint-yuhui', 'bindings', 'load-three', 'load-1999']; const { F, S, rest } = between(c), L = F.length, W = F.width / 2, at = F.place, walk = F.walk; c.metres = true; const on = by => { c.restOf = by === 'arch' ? woven : rest(); };
  T.deck = Array.from({ length: 53 }, (_, i) => { const s = F.start + (F.stop - F.start) * i / 52, n = at(s, -W + .42), f = at(s, W - .42); return { n: [n[0], n[2]], f: [f[0], f[2]], Y: Math.max(.01, walk(s)) }; });

  /* the woven logs. Every log is LOG square; planks lie on them. The two sets touch the five cross logs from above and below:
     the joints of one set ride on a cross log, and that cross log rides on the long logs of the other set. */
  const LOG = .36, CROSS = .3, PLANK = .09, mid = L / 2, crown = walk(mid) - PLANK, high = crown - LOG - CROSS;      // tops of the logs at the crown: the four-log set, and the three-log set under it
  const j2 = (() => { let lo = 4, hi = 13; while (hi - lo > 1e-6) { const m = (lo + hi) / 2; if (Math.hypot(m, high) < L - 2 * m) lo = m; else hi = m; } return lo; })();      // three logs of the same length
  const under = high - LOG - CROSS, fall = (crown - under) / (mid - j2), foot = high / j2, j1 = (under - fall * j2 - LOG - CROSS) / (foot - fall), y1 = under - fall * (j2 - j1);      // where the four-log set meets its first cross log
  const joints = [j1, j2, mid, L - j2, L - j1], topAt = [y1, high, crown, high, y1];
  const three = [[[0, 0], [j2, high]], [[j2, high], [L - j2, high]], [[L - j2, high], [L, 0]]], four = [[[0, 0], [j1, y1]], [[j1, y1], [mid, crown]], [[mid, crown], [L - j1, y1]], [[L - j1, y1], [L, 0]]];
  c.bridgeUnder = d => Math.min(d * y1 / j1, d * foot) - LOG * Math.sqrt(1 + foot * foot);      // the under side of the logs, d metres from a foot
  T.logs = { side: LOG, cross: CROSS, joints, tops: topAt, steepest: Math.max(foot, y1 / j1), three, four };
  /* where the painter saw the woven logs: the five cross logs are at the five painted plates, and the rest lies between them */
  const cy = topAt.map(y => y - LOG - CROSS / 2), knots = [[0, -.2, 0, 0], ...PLATES.map(([x, y], k) => [joints[k], cy[k], S.tOf(x, 0), S.seen(x, y, 0)[1]]), [L, -.2, 1, S.seen(19200, 432, 0)[1]]];
  const woven = p => { const [s, u] = F.inBridge(p); let k = 0; while (k < 5 && knots[k + 1][0] < s) k++; const [a, b] = [knots[k], knots[k + 1]], e = (s - a[0]) / (b[0] - a[0]), t = a[2] + (b[2] - a[2]) * e, q = S.at(t, (u / F.width + .5) * (1 + .13 * Math.max(0, t - .6) / .4)); q[1] = a[3] + (b[3] - a[3]) * e + (p[1] - a[1] - (b[1] - a[1]) * e) * F.sizeAt(t); return q; };
  const box = (a, b, u, w, h, o) => {                   // a squared log between two places [s, top], its middle at u
    const d = unit([b[0] - a[0], b[1] - a[1], 0]), n = [-d[1], d[0]], P4 = ([s, y], e) => [[-w / 2, 0], [w / 2, 0], [w / 2, -h], [-w / 2, -h]].map(([v, k]) => at(s + n[0] * k + d[0] * e, u + v, y + n[1] * k + d[1] * e)), A = P4(a, -(o.more || 0)), B = P4(b, o.more || 0), m = mix(A[0], B[2], .5);
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; c.face([A[i], A[k], B[k], B[i]], { tone: 'timber', shade: [.12, .24, .32, .08][i] + (o.shade || 0), out: m }); } for (const q of [A, B]) { c.face(q, { tone: 'timber', shade: .36, out: m }); c.ink([...q, q[0]], { width: .024, dark: .75 }); }
    for (let i = 0; i < 4; i++) c.ink([A[i], B[i]], { width: i > 1 ? .034 : .024, dark: i > 1 ? .8 : .6, back: i === 1 || i === 2 });
  };
  on('arch'); for (let i = 0; i < 21; i++) {
    const isFour = i % 2 === 0, out = i < 2, u = -W + LOG / 2 + .04 + (2 * W - LOG - .08) * i / 20;
    c.as(out ? 'outer-logs' : isFour ? 'ribs-of-four' : 'ribs-of-three', out ? ['Outermost logs of the arch', '桥拱最外侧的拱木'] : isFour ? ['Long timbers that carry the bridge: eleven ribs, each of four logs', '托住桥身的长木：十一榀拱肋，每榀四根'] : ['Long timbers that carry the bridge: ten ribs, each of three logs', '托住桥身的长木：十榀拱肋，每榀三根'], out ? 'seen-bridge' : 'underside', 'underside');
    for (const [a, b] of isFour ? four : three) box(a, b, u, LOG, LOG, { shade: .03 * (i % 2) });
  }
  c.as('log-ends', ['Squared log ends under the arch', '拱下的方形木端'], 'seen-bridge', 'underside'); for (const e of [0, 1]) for (let i = 2; i < 21; i += 2) { if (e) { const o = woven(at(L - j1 - .17, -W + LOG / 2 + .04 + (2 * W - LOG - .08) * i / 20, y1 + .1)), n = i / 2 - 1, [x, y] = ENDS[n] || [18660 - 62 * (n - 6), 383], d = sub(c.at(x, y, c.dots([o[0], 0, o[2]])[1]), o); c.restOf = p => add(woven(p), d); } const u = -W + LOG / 2 + .04 + (2 * W - LOG - .08) * i / 20, s = e ? L - j1 : j1, k = e ? -1 : 1; box([s, y1 - .02], [s + k * .34, y1 - .02 + (y1 / j1) * .34], u, LOG - .04, LOG - .04, { shade: .06 }); } on('arch');
  c.as('cross-logs', ['Five logs that run across under the bridge', '桥下横贯的五根木头'], 'cross-logs', 'cross-logs'); joints.forEach((s, k) => c.log(at(s, -W + .02, cy[k]), at(s, W - .02, cy[k]), CROSS / 2, { n: 8, tone: 'timber' }));
  /* The plates. Seen eight times enlarged: a border of two fine lines, its upright sides plumb and its long sides running with the beam; inside,
     a whorl in the middle and short wavy strokes curling round it out to both ends, like clouds or water. No plate is clear enough to copy stroke by stroke. */
  c.as('plates', ['Patterned plates at the cross logs’ ends', '横木端头的饰板'], 'seen-plates', 'cross-logs'); for (const e of [-1, 1]) joints.forEach((s, k) => { const w = .29, h = .2, u = e * (W + .03), run = (walk(s + .1) - walk(s - .1)) / .2, spot = (a, b, v) => at(s + a, v, cy[k] + b + a * run), ring = [[-w, -h], [w, -h], [w, h], [-w, h]], q = ring.map(([a, b]) => spot(a, b, u)), back = ring.map(([a, b]) => spot(a, b, e * (W - .05))), m = mix(q[0], back[2], .5);
    c.face(q, { tone: 'pale', shade: .1, out: m }); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; c.face([q[i], q[n], back[n], back[i]], { tone: 'timber', shade: .2, out: m }); } const p2 = (x, y) => spot(w * x, h * y, e * (W + .042)), o = { back: e > 0 }, line = (l, width, dark, taper) => c.ink(l.map(v => p2(...v)), { width, dark, taper, ...o });
    for (const v of [.96, .83]) line([[-v, -v], [v, -v], [v, v], [-v, v], [-v, -v]], v > .9 ? .022 : .012, .85); const arc = (rx, ry, a0, a1, wave, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, r = 1 + wave * Math.sin(a * 7 + k); return [rx * r * Math.cos(a), ry * r * Math.sin(a)]; });
    line(Array.from({ length: 13 }, (_, i) => { const a = i * .62 + k, r = .04 + .021 * i; return [r * Math.cos(a), r * 1.25 * Math.sin(a)]; }), .014, .8, .4); for (const [r, y, cuts] of [[.42, .5, [[.2, 1.5], [1.9, 3.0], [3.4, 4.6], [5.0, 6.1]]], [.6, .68, [[-.3, .75], [1.1, 2.2], [2.5, 3.6], [4.0, 5.2]]]]) for (const [a, b] of cuts) line(arc(r, y, a + .13 * k, b + .13 * k, .07), .012, .7, .5);
    for (const d of [-1, 1]) for (const y of [-.5, 0, .5]) { const x = .7 * d; line([[x - .07 * d, y - .16], [x + .06 * d, y - .1], [x + .08 * d, y + .06], [x - .02 * d, y + .1], [x - .03 * d, y]], .012, .7, .4); } });
  c.as('bindings', ['Rope bindings at the crossings', '木材交叉处的绳扎'], 'bindings', 'bindings'); joints.forEach((s, k) => { for (let i = 1; i < 20; i++) { const u = -W + .24 + (2 * W - .48) * i / 20, r = .3; for (const e of [-.07, .07]) c.ink(Array.from({ length: 7 }, (_, a) => at(s + r * Math.cos(a / 6 * 6.2832), u + e, cy[k] + r * 1.2 * Math.sin(a / 6 * 6.2832))), { width: .035, dark: .6 }); } });

  /* the walking surface, in planks of one width, on curved timbers that fill the room between it and the logs */
  on('walk'); const steep = s => Math.hypot(1, (walk(s + .01) - walk(s - .01)) / .02), edges = [F.start]; while (edges.at(-1) < F.stop) edges.push(edges.at(-1) + .26 / steep(edges.at(-1))); edges.pop(); if (F.stop - edges.at(-1) < .13) edges.pop(); edges.push(F.stop); const count = edges.length - 1;      // planks a quarter of a metre wide, measured up the slope
  const strip = (a, b, i, foot) => { const Y = s => Math.max(.015, walk(s)), p = [at(a, -W + .04, Y(a)), at(b, -W + .04, Y(b)), at(b, W - .04, Y(b)), at(a, W - .04, Y(a))]; const out = [p[0][0], p[0][1] - 9, p[0][2]];
    if (foot) { const E = (s, u) => { const y = Y(s), w = Math.abs(u) / W; return Math.min(.9, Math.max(0, 1 - y / 1.25) * .95 + (w > .9 ? .3 * Math.max(0, 1 - y / 1.7) : 0)); }, us = [-W + .04, -W * .72, 0, W * .72, W - .04]; for (let k = 0; k < 4; k++) { const [u, v] = [us[k], us[k + 1]]; c.face([at(a, u, Y(a)), at(b, u, Y(b)), at(b, v, Y(b)), at(a, v, Y(a))], { bare: true, tone: 'trodden', shades: [E(a, u), E(b, u), E(b, v), E(a, v)], out }); } }      // the way up: planks near the bridge, the bank's own trodden earth where it comes down to it
    else c.face(p, { bare: true, tone: 'plank', shade: .02 + .025 * (i * 7 % 3), out }); if (!foot) c.face(p.map(v => [v[0], v[1] - PLANK * steep(a), v[2]]), { tone: 'plank', shade: .42, out: [p[0][0], p[0][1] + 9, p[0][2]] }); const low = foot ? Math.min(1, Y(a) / 1.1) : 1; if (low > .25) c.ink([p[0], p[3]], { width: .012, dark: .28 * low }); };
  for (let i = 0; i < count; i++) { const a = edges[i], b = edges[i + 1], m = (a + b) / 2; if (m < 0) c.as('ramp', ['Eased way up at the near bank', '近岸桥头的缓坡'], 'ramp', 'ramp'); else if (m > L) c.as('far-ramp', ['Eased way down at the far bank', '对岸桥头的缓坡'], 'ramp', 'ramp'); else c.as('deck', ['The walking surface, in planks', '桥面木板'], 'bare-deck', 'deck'); strip(a, b, i, m < 0 || m > L); }
  const curve = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  const joist = (ss, u, w, top, h, o = {}) => { for (let i = 0; i + 1 < ss.length; i++) { const A = ss[i], B = ss[i + 1], q = (s, v, d) => { const g = (top(s + .01) - top(s - .01)) / .02, n = Math.hypot(1, g); return at(s + g * d / n, u + v, top(s) - d / n); }, a = [q(A, -w / 2, 0), q(A, w / 2, 0), q(A, w / 2, h), q(A, -w / 2, h)], b = [q(B, -w / 2, 0), q(B, w / 2, 0), q(B, w / 2, h), q(B, -w / 2, h)], m = mix(a[0], b[2], .5); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; if (k === 0 && o.hidden) continue; c.face([a[k], a[n], b[n], b[k]], { tone: o.tone || 'timber', shade: [.04, .14, .36, .1][k], out: m }); } } for (const [v, y, back] of [[-w / 2, 0, false], [w / 2, 0, true], [-w / 2, -h, false], [w / 2, -h, true]]) c.ink(ss.map(s => { const g = (top(s + .01) - top(s - .01)) / .02, n = Math.hypot(1, g); return at(s - g * y / n, u + v, top(s) + y / n); }), { width: .034, dark: .8, back }); };
  const run = curve(F.start + 1.6, F.stop - 1.6, 34), BEAM = .36; c.as('edge-beam', ['Light beam along the edge of the deck', '桥面边缘的浅色边梁'], 'seen-bridge', 'deck'); joist(run, -W - .02, .12, s => walk(s) + .03, BEAM, { tone: 'pale' }); c.as('far-beam', ['Beam along the far edge', '远侧边梁'], 'deck', 'deck'); joist(run, W + .02, .12, s => walk(s) + .03, BEAM, { tone: 'pale' });
  c.as('curved-timbers', ['Curved timbers that ease the way up', '使坡变缓的弯木'], 'ramp', 'ramp'); for (const u of [-3.4, -1.15, 1.15, 3.4]) joist(curve(-2.4, L + 2.4, 28), u, .16, s => walk(s) - PLANK, .22, { hidden: true });
  c.as('props', ['Short posts between arch and way', '拱与桥面之间的短柱'], 'ramp', 'ramp'); const logTop = s => { const e = Math.min(s, L - s); return e < j1 ? e * y1 / j1 : crown - fall * (mid - e); }; for (const e of [.9, 2, 3.2, 4.4]) for (const s of [e, L - e]) { const a = logTop(s) - .02, b = walk(s) - PLANK - .2; if (b - a > .12) for (const u of [-W + .24, -3.4, -1.15, 1.15, 3.4, W - .24]) c.timber(at(s, u, a), at(s, u, b), .16, .16, { tone: 'timber', few: true, ends: false }); }

  /* fences: posts every metre and a half, a hand rail, thin bars, and slanting braces outside */
  const IN = W - .38, RAIL = .95, fence = (e, key, name, r, b) => { c.as(key, name, r, b); const a = -2.7, n = 16, ss = curve(a, L + 2.7, n), fine = curve(a, L + 2.7, n * 2), u = e * IN, p = (s, k) => at(s, u, walk(s) + RAIL * k), far = e > 0;
    for (let i = 0; i + 1 < fine.length; i++) { const q = fine[i], z = fine[i + 1]; c.timber(p(q, 1), p(z, 1), .1, .09, { tone: 'timber', ends: false, line: .024, few: true }); c.timber(p(q, .8), p(z, .8), .05, .07, { tone: 'timber', ends: false, line: .018, few: true }); for (const k of [.12, .24, .36, .48, .6]) c.sheet([p(q, k - .022 * steep(q)), p(z, k - .022 * steep(z)), p(z, k + .022 * steep(z)), p(q, k + .022 * steep(q))], { tone: 'timber', shade: .16, edge: 0, thick: .02 }); } for (const k of [.12, .24, .36, .48, .6]) c.ink(fine.map(q => p(q, k + .022)), { width: .016, dark: .6, back: far });
    ss.forEach((s, i) => { const end = i === 0 || i === n; if (!end) { c.timber(at(s, u, walk(s) - .05), p(s, 1.04), .11, .11, { tone: 'timber' }); c.timber(at(s, u + e * .06, walk(s) + RAIL * .86), at(s, e * (W - .02), walk(s) + .02), .07, .07, { tone: 'timber', few: true }); } }); };
  fence(-1, 'near-fence', ['Fence of posts and rails, near side', '近侧栏杆'], 'seen-rail', 'far-rail'); fence(1, 'far-fence', ['Fence, far side', '远侧栏杆'], 'far-rail', 'far-rail');
  for (const [key, name, r, list] of [['end-post', ['Carved post at the end of the fence', '栏杆尽头的望柱'], 'seen-bridge', [[L + 2.7, -IN]]], ['end-posts', ['Carved posts at the other ends of the fences', '其他栏杆尽头的望柱'], 'far-rail', [[-2.7, -IN], [-2.7, IN], [L + 2.7, IN]]]]) { c.as(key, name, r, 'far-rail'); for (const [s, u] of list) { const y = walk(s), p = at(s, u, y - .1), h = y + 1.12; c.timber(p, [p[0], h, p[2]], .19, .19, { tone: 'pale' }); c.round([p[0], h, p[2]], [[.09, 0], [.12, .04], [.08, .09], [.11, .13], [.06, .22], [0, .25]], { tone: 'pale', n: 8, rings: [1, 3], s: 1 }); } }

  /* the feet: stone under the arch, and stone-faced banks under the two ways up, which are solid */
  on('walk'); const low = c.P.waterLevel(); for (const [key, name, e] of [['near-foot', ['Stone face at the near foot', '近岸桥脚的石面'], 0], ['banks', ['Stone face at the far foot', '对岸桥脚的石面'], 1]]) { { const r = e ? 'far-foot' : 'near-foot'; c.as(key, name, r, r); } const S = s => (e ? L - s : s), Q = [at(S(.32), -W + .02), at(S(.32), W - .02), at(S(-.5), W - .02), at(S(-.5), -W + .02)]; c.block(Q, low - .5, .02, { tone: 'stone', shade: .2 });
    const top = walk(-.5) - PLANK, face = [at(S(-.5), -W + .02, low - .4), at(S(-.5), W - .02, low - .4), at(S(-.5), W - .02, top), at(S(-.5), -W + .02, top)]; c.face(face, { tone: 'stone', shade: .22, out: at(S(-2), 0, .4) }); for (const y of [.42, .84, 1.24]) c.ink([at(S(-.49), -W + .02, y), at(S(-.49), W - .02, y)], { width: .022, dark: .55 });
    for (const u of [-W + .02, W - .02]) { const ss = curve(-.5, F.start + .4, 8), hi = ss.map(s => at(S(s), u, Math.max(.01, walk(s) - PLANK))), lo = ss.map(s => at(S(s), u, low - .4)); for (let i = 0; i < 8; i++) c.face([lo[i], lo[i + 1], hi[i + 1], hi[i]], { tone: 'stone', shade: .16, out: at(S(ss[i]), 0, .1) }); for (const y of [.42, .84, 1.24]) { let q = -.5; while (walk(q) - PLANK > y && q > F.start) q -= .05; if (q < -.7) c.ink([at(S(-.5), u * 1.001, y), at(S(q), u * 1.001, y)], { width: .022, dark: .55 }); } c.bar(at(S(.3), u), at(S(-3.1), u), .3); }
    c.bar(at(S(-.45), -W), at(S(-.45), W), .3); }

  ropes(c, T, on); c.restOf = null; quay(c, F); c.metres = false; c.restOf = null; return T;
}

/** The rope thrown down from the deck, and the thin one hanging to the walkway: traced on the painting, then carried over to the true bridge. */
function ropes(c, T, on) {
  const { F, S, rest } = between(c), gRope = x => c.dots(S.at(S.tOf(x, -.02), -.02))[1]; on('walk');
  const over = (x, y, g) => { const o = c.at(x, y, g), t = S.tOf(x, -.02), s = F.sOf(t); return F.place(s, -F.width / 2 - .16, F.walk(s) + (o[1] - S.top(t)) / F.sizeAt(t)); }; void rest;
  const bend = P => { const out = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 4; k++) { const t = k / 4, h = j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); out.push([h(0), h(1)]); } } out.push(P.at(-1)); return out; }, thin = (P, g, r) => { const q = bend(P).map(([x, y]) => over(x, y, g)); for (let i = 0; i + 1 < q.length; i++) c.log(q[i], q[i + 1], r, { n: 4, s: 1, tone: 'pale', ends: false, line: 0 }); };
  c.as('thrown-rope', ['Loose rope hanging from the bridge', '桥上垂下的松绳'], 'tow-rope', 'back', { move: { kind: 'hang', at: over(18694, 270, gRope(18694)), axis: [0, 0, 1], range: [-40, 40], en: 'Hangs from the bridge fence; swings from its top end, and can be let go.', zh: '从桥栏垂下，可绕上端摆动，也可松手抛下。' } });
  { const g = gRope(18694); thin([[18700, 270], [18704, 284], [18715, 302], [18730, 316], [18748, 322], [18764, 331], [18780, 347], [18788, 361], [18786, 372], [18772, 368], [18756, 372], [18745, 381], [18762, 383], [18784, 386], [18795, 396], [18788, 401], [18770, 398], [18778, 408], [18790, 420], [18806, 420], [18813, 410], [18806, 412], [18814, 430], [18830, 441]], g, .016); thin([[18748, 322], [18730, 323], [18714, 324], [18712, 336], [18716, 348], [18730, 359], [18746, 365]], g, .016); }
  c.as('hanging-rope', ['Thin rope hanging to the walkway', '垂到栈道的细绳'], 'goods', 'back', { move: { kind: 'hang', at: over(18602, 292, gRope(18602)), axis: [0, 0, 1], range: [-25, 25], en: 'Hangs from the bridge fence; swings from its top end.', zh: '从桥栏垂下，可绕上端摆动。' } }); { const g = gRope(18602); thin([[18602, 292], [18606, 340], [18609, 420], [18611, 500], [18613, 556]], g, .012); }
}

/** The far foot: a wall of squared stone over the water, and in front of it, under the arch, the railed walkway. It runs along the bridge's own foot, square to it. */
const FRONT = 3.6, IN = 1.1, LEVEL = -.32;               // the walkway's outer and inner edge, metres back from the far foot toward the river, and its height
function quay(c, F) {
  const K = c.begin('bridge-s-07', 'walkway', { name: ['Walkway and bank wall under the bridge', '桥下的栈道与岸墙'], box: [18430, 420, 19400, 566], notes: 'Runs square to the bridge along its far foot. The painter lays it level along the scroll.' }), L = F.length, low = c.P.waterLevel(), E = F.width / 2 + 2.6, at = (d, u, Y) => F.place(L - d, u, Y);
  /* where the painter saw it: along the wall from x 18430 (under the far edge) to 19230 (the near edge); down from the wall's top */
  const seenAt = p => { const [s, u] = F.inBridge(p), d = L - s, x = along([[-3.95, 19160], [-1.45, 18967], [1.45, 18718], [3.95, 18517]], u), k = c.P.localSize(x, 480), g = 447 + Math.max(-.2, Math.min(1.1, (d - IN) / (FRONT - IN))) * 58, o = c.on(x, g); return [o[0], (p[1] - LEVEL) * k, o[2]]; }; c.restOf = seenAt; K.placed = true;
  const us = Array.from({ length: 16 }, (_, i) => -E + 2 * E * i / 15), Y0 = LEVEL;
  c.as('stone-face', ['Bank wall of squared stone blocks', '方石砌成的岸墙'], 'seen-far-foot', 'far-foot'); const wall = (a, b, y0, y1, n, o = {}) => { const m = mix(a, b, .5), inn = o.inn; c.face([[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]]], { tone: 'stone', shade: .12, out: inn }); for (let k = 0; k <= n; k++) { const y = y0 + (y1 - y0) * k / n; c.ink([[a[0], y, a[2]], [b[0], y, b[2]]], { width: k === n ? .035 : .024, dark: k === n ? .75 : .55 }); if (k < n) { const L2 = Math.hypot(b[0] - a[0], b[2] - a[2]), q = Math.max(1, Math.round(L2 / .9)); for (let i = 0; i < q; i++) { const t = (i + .5 + .5 * (k % 2)) / q; if (t < 1) { const v = mix(a, b, t); c.ink([[v[0], y, v[2]], [v[0], y + (y1 - y0) / n, v[2]]], { width: .02, dark: .5 }); } } } } void m; };
  wall(at(FRONT, E), at(FRONT, -E), low - .4, Y0, 3, { inn: at(0, 0, -.5) }); wall(at(FRONT, -E), at(-.4, -E), low - .4, Y0, 3, { inn: at(1, 0, -.5) }); wall(at(FRONT, E), at(-.4, E), low - .4, Y0, 3, { inn: at(1, 0, -.5) });
  c.as('walkway', ['Walkway under the bridge', '桥下栈道'], 'seen-far-foot', 'walkway-end'); for (let i = 0; i < 15; i++) { const q = [at(FRONT, us[i], Y0), at(FRONT, us[i + 1], Y0), at(-.4, us[i + 1], Y0), at(-.4, us[i], Y0)]; c.face(q, { tone: 'trodden', shades: [.12, .12, .4, .4], out: [q[0][0], -9, q[0][2]] }); c.ink([q[0], q[3]], { width: .015, dark: .35 }); K.floors.push([{ n: [q[0][0], q[0][2]], f: [q[3][0], q[3][2]], Y: Y0 }, { n: [q[1][0], q[1][2]], f: [q[2][0], q[2][2]], Y: Y0 }]); }
  /* the bank as painted slants away under the boat side of the way down: a landing squares it off, so that the way down ends on firm ground */
  const LAND = -7.1, IN2 = 1.2; c.as('landing', ['Stone landing at the foot of the bridge', '桥脚的石砌平台'], 'walkway-end', 'walkway-end'); { const Y = .03, q = [at(-.4, -E, Y), at(LAND, -E, Y), at(LAND, IN2, Y), at(-.4, IN2, Y)]; c.restOf = null;
    wall(at(-.4, -E), at(LAND, -E), low - .4, Y, 4, { inn: at(-3, 0, -.5) }); wall(at(LAND, -E), at(LAND, IN2), low - .4, Y, 4, { inn: at(-3, 0, -.5) }); wall(at(-.4, -E), at(-.4, -F.width / 2), Y0, Y, 1, { inn: at(-3, -6, -.2) });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const p = (a, b) => mix(mix(q[0], q[3], a), mix(q[1], q[2], a), b), f = [p(j / 7, i / 6), p((j + 1) / 7, i / 6), p((j + 1) / 7, (i + 1) / 6), p(j / 7, (i + 1) / 6)]; const rim = i === 0 || i === 5 || j === 0; if (!rim) { c.face(f, { tone: 'trodden', shades: [.9, .9, .9, .9], out: [f[0][0], -9, f[0][2]] }); continue; }      // stone along the water, the bank's own earth within
      c.face(f, { tone: 'stone', shade: .1 + .03 * ((i + j) % 2), out: [f[0][0], -9, f[0][2]] }); c.ink([f[0], f[1]], { width: .02, dark: .4 }); c.ink([f[0], f[3]], { width: .02, dark: .4 }); }
const stand = (d0, d1, u0, u1) => { const [a, b, e, f] = [at(d0, u0), at(d1, u0), at(d1, u1), at(d0, u1)]; K.floors.push([{ n: [a[0], a[2]], f: [f[0], f[2]], Y }, { n: [b[0], b[2]], f: [e[0], e[2]], Y }]); }; stand(-.4, L - F.stop, -E, -F.width / 2); stand(L - F.stop, LAND, -E, IN2);      // not under the way down itself
    c.restOf = seenAt; }
  c.as('wall-beam', ['Heavy beam behind the walkway, at the foot of the arch', '栈道后、拱脚处的大木'], 'seen-far-foot', 'far-foot'); for (let i = 0; i < 8; i++) { const a = -F.width / 2 + F.width * i / 8, b = a + F.width / 8, q = [at(IN, a), at(IN, b), at(IN - .3, b), at(IN - .3, a)]; c.block(q, Y0, Y0 + .42, { tone: 'timber', shade: .16, bottom: false }); for (const k of [.35, .7]) c.ink([at(IN + .01, a, Y0 + .42 * k), at(IN + .01, b, Y0 + .42 * k)], { width: .02, dark: .5 }); } c.bar(at(IN - .15, -F.width / 2), at(IN - .15, F.width / 2), .3);
  c.as('walkway-fence', ['Fence along the walkway', '栈道边的栏杆'], 'seen-far-foot', 'back'); { const d = FRONT - .12, n = 14; for (let i = 0; i <= n; i++) { const u = -E + .1 + (2 * E - .2) * i / n, p = at(d, u, Y0); c.timber(p, [p[0], Y0 + .72, p[2]], .08, .08, { tone: 'pale' }); if (i) { const v = -E + .1 + (2 * E - .2) * (i - 1) / n; for (const [k, w] of [[.7, .08], [.56, .035], [.44, .035], [.32, .035], [.2, .06]]) c.timber(at(d, v, Y0 + k), at(d, u, Y0 + k), w * .8, w, { tone: 'timber', ends: false, few: true, line: .016 }); } } c.bar(at(d, -E), at(d, E), .24); }
  c.as('bridge-posts', ['Posts on the walkway that hold the bridge', '栈道上支撑桥身的立柱'], 'seen-far-foot', 'back'); for (const u of [3.95, 1.45, -1.45, -3.95]) { const d = FRONT - .4, p = at(d, u, Y0), s = d; void s; const top = c.bridgeUnder(d); c.timber(p, [p[0], top, p[2]], .16, .16, { tone: 'timber' }); }
}
