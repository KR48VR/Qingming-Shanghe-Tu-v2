/* What gives shade or stands alone: umbrellas, mat awnings, tall posts, the banner and the tall frame of poles before
   the wineshop. */
import { V } from './craft.js';
import { LOW, lifted, lifter } from './hall.js';
import { surface, between } from './rainbow.js';
const { add, sub, mul, mix, unit } = V;

/** The place where something painted with its foot at (x, y) stands: on the bridge if the line of sight meets its deck, else on the ground. Gives { g, Y }.
    What is built after this call, until the next, is set down on the true bridge (craft.js, plant). */
export function foot(c, x, y, o = {}) {
  if (o.bank) { c.plant = null; return { g: y, Y: 0 }; }
  const S = surface(c), B = between(c), high = (X, Z) => { const [t, u] = B.inv(X, Z); return t > S.FROM && t < 1.03 && u > 0 && u < 1 ? S.Y(t) : null; };
  let best = null; for (let Y = 0; Y < 7; Y += .03) { const p = c.high(x, y, Y), h = high(p[0], p[2]); if (h != null && (!best || Math.abs(h - Y) < best.off)) best = { off: Math.abs(h - Y), Y: h, p }; }
  c.plant = null; if (!best || best.off > .12) return { g: y, Y: 0 }; const p = c.high(x, y, best.Y); c.plant = B.planter(...B.inv(p[0], p[2]), o.half); c.thing.placed = true; return { g: c.P.toPainting(p[0], 0, p[2])[1], Y: best.Y, deck: true };
}
const post4 = (c, p, r = .07) => c.wall([p[0] - r, 0, p[2] - r], [p[0] + r, 0, p[2] - r], [p[0] + r, 0, p[2] + r], [p[0] - r, 0, p[2] + r]);

function umbrella(c, id, name, box, list, o = {}) {
  const T = c.begin(id, 'umbrella', { name, box, ground: o.ground });
  for (const [i, u] of list.entries()) {
    const [x0, x1, y0, y1, fy, more = {}] = u, k = i ? '-' + (i + 1) : '', f = foot(c, (x0 + x1) / 2, fy, { half: 1 });
    const dry = c.umbrella(x0, x1, y0, y1, f.g, { ...more, dry: true }), s = c.size([dry.C[0], 0, dry.C[2]]), lift = lifter(f.Y, dry.Y - .03 * s, LOW.umbrella * s - (dry.Y - .03 * s - f.Y)); T.raised = lift ? lift.by / s : 0;      // where the painter's rim would strike a grown person's head, the pole is longer
    lifted(c, lift, () => {
    c.as('cover' + k, ['Umbrella cover', '伞面'], more.r || 'seen', 'back'); const e = c.umbrella(x0, x1, y0, y1, f.g, { tone: o.tone, ...more });
    c.as('pole' + k, ['Umbrella pole', '伞杆'], o.pole || (lift ? 'raised-pole' : 'hidden-pole'), lift ? 'raised-pole' : 'hidden-pole'); const p = [e.C[0], f.Y, e.C[2]]; c.log(p, [e.C[0], e.top - .02, e.C[2]], .05); if (!f.deck) post4(c, p);
    c.as('hub' + k, ['Ring at the top', '伞顶'], more.cut ? 'hidden' : 'seen', 'back'); c.round([e.C[0], e.top - .02, e.C[2]], [[.12, 0], [.1, .04], [0, .06]], { n: 10, tone: o.tone || 'cloth' }); });
  }
  return T;
}
const SQUARE = Math.sin(89 * Math.PI / 180);
function awning(c, id, name, box, ground, list, o = {}) {
  const T = c.begin(id, 'awning', { name, box, ground });
  for (const [i, a] of list.entries()) {
    const k = i ? '-' + (i + 1) : '', [e0, e1, r1, r0, fy, more = {}] = a, mid = foot(c, (e0[0] + e1[0]) / 2, fy, { half: 1.15, bank: more.bank }), dg = mid.g - (e0[1] + e1[1]) / 2, E = [[...e0, e0[1] + dg], [...e1, e1[1] + dg]], P = E.map(p => c.at(...p)); const Y = (P[0][1] + P[1][1]) / 2, L = E.map(p => c.high(p[0], p[1], Y));   // the front edge is taken level
    const E2 = L.map((p, j) => [E[j][0], E[j][1], c.P.toPainting(p[0], 0, p[2])[1]]), R = c.ridgeOver([r0, r1], E2, more.k ?? .42);
    if (list.length === 1 && !mid.deck) { const d = [R[1][0] - R[0][0], R[1][2] - R[0][2]], q = [(L[0][0] + L[1][0] - R[0][0] - R[1][0]) / 2, (L[0][2] + L[1][2] - R[0][2] - R[1][2]) / 2]; if (Math.abs(d[0] * q[1] - d[1] * q[0]) / Math.hypot(...d) / Math.hypot(...q) < SQUARE) T.square = { d, q }; }      // drawn aslant: square corners in the place, as with houses
    const s = c.size(L[0]), under = Math.min(L[0][1], L[1][1], R[0][1], R[1][1]) - .03 * s, lift = lifter(mid.Y, under, LOW.mat * s - (under - mid.Y)); T.raised = lift ? lift.by / s : 0; T.lift = lift; const hidden = lift ? 'raised-pole' : 'hidden-pole';
    lifted(c, lift, () => {
    c.as('mat' + k, ['Mat of woven bamboo', '竹席'], more.r || 'seen', 'mats'); c.slope(R[0], R[1], L[0], L[1], { kind: 'mat', sag: .03, ...more.slope });
    if (more.cross !== false) { const up = p => add(p, [0, .03, 0]), q = (u, t) => up(mix(mix(R[0], R[1], u), mix(L[0], L[1], u), t)); c.ink([q(.05, 0), q(.95, 1)], { width: .05, dark: .6 }); c.ink([q(.95, 0), q(.3, 1)], { width: .05, dark: .6 }); }
    const floorAt = p => { if (!mid.deck) return 0; const S = surface(c), [t, u] = between(c).inv(p[0], p[2]); return u > -.05 && u < 1.05 ? S.Y(t) : mid.Y; };
    const corners = [mix(L[0], L[1], .06), mix(L[0], L[1], .94), mix(R[0], R[1], .94), mix(R[0], R[1], .06)]; (V.len(sub(L[1], L[0])) > 3 * s ? [...corners, mix(L[0], L[1], .5), mix(R[0], R[1], .5)] : corners).forEach((p, j) => { const front = j < 2 && (more.seenPost || []).includes(j); c.as(front ? 'posts' + k : 'poles' + k, ['Pole under the mat', '席下的撑杆'], front ? 'seen' : hidden, hidden); const b = [p[0], Math.max(0, floorAt(p)), p[2]]; if (p[1] - b[1] > .3) c.log(b, [p[0], p[1] - .03, p[2]], .045); if (!mid.deck) post4(c, b); });
    c.as('poles' + k, ['Pole under the mat', '席下的撑杆'], hidden, hidden); for (const [a1, b1] of [[0, 1], [3, 2], [0, 3], [1, 2]]) c.log(add(corners[a1], [0, -.05, 0]), add(corners[b1], [0, -.05, 0]), .035, { n: 5 }); });
  }
  return T;
}
/** A tall round post with crossed boards, and a bird on top where one is seen. */
function tallPost(c, id, name, box, o) {
  const T = c.begin(id, 'post', { name, box }), [x0, y0] = o.top, [x1, y1] = o.shown, g = o.foot[1], s = c.m(x1, g), at = (x, y, d = 0) => c.at(x, y, g + d), t = at(x0, y0), b0 = c.on(o.foot[0], g), low = at(x1, y1);
  c.as('post', ['Tall round post', '高圆柱'], 'seen', 'back'); c.log(low, t, o.r * 1.12, { r2: o.r, n: 8, tone: 'timber', s }); c.as('foot', ['Foot of the post', '柱脚'], 'hidden-pole', 'hidden-pole'); if (low[1] > .05) c.log([low[0] + (b0[0] - low[0]), 0, b0[2]], low, o.r * 1.15, { n: 8, tone: 'timber', s }); post4(c, b0, .12);
  for (const y of o.ties || []) { c.as('ties', ['Rope ties round the post', '柱上的绳箍'], 'seen', 'back'); const u = (y - y0) / (y1 - y0), p = mix(t, low, u); for (const d of [-.05, 0, .05]) { const l = []; for (let i = 0; i <= 8; i++) l.push([p[0] + o.r * 1.12 * s * Math.cos(i / 8 * 6.283), p[1] + d * s, p[2] + o.r * 1.12 * s * Math.sin(i / 8 * 6.283)]); c.ink(l, { width: .02 * s, dark: .75 }); } }
  if (o.boards) { c.as('boards', ['Crossed boards', '交叉的木板'], 'seen', 'back'); for (const [a, b] of o.boards) c.timber(at(...a, 6), at(...b, 6), .04, .14, { s, tone: 'timber', line: .03 }); }
  if (o.stake) { c.as('stake', ['Short stake beside the post', '柱旁的短桩'], 'seen', 'back'); const [x, yy] = o.stake; c.timber(c.on(x, g + 1), at(x, yy, 1), .1, .1, { s, tone: 'timber' }); }
  if (o.bird) bird(c, at, o.bird, s);
  return T;
}
function bird(c, at, [x, y, w, way], s) {
  c.as('bird', ['Bird figure on top', '柱顶的鸟形'], 'seen', 'back'); const p = (a, b, d = 0) => { const q = at(x + way * a * w, y + b * w); return [q[0], q[1], q[2] + d * s]; };
  const body = [[.45, .05], [.3, -.12], [0, -.2], [-.3, -.02], [-.42, .1], [-.2, .2], [.1, .2], [.35, .14]]; c.sheet(body.map(([a, b]) => p(a, b)), { tone: 'pale', shade: .06, thick: .1, edge: .03 });
  c.sheet([p(-.28, 0), p(-.62, .06), p(-.66, .26), p(-.34, .2)], { tone: 'dark', shade: .1, edge: .02 }); c.sheet([p(.36, .04), p(.52, -.2), p(.64, -.18), p(.5, .1)], { tone: 'pale', edge: .025 }); c.ink([p(.6, -.18), p(.86, -.34)], { width: .025 * s, dark: .8 }); for (const a of [-.06, .08]) c.ink([p(a, .18), p(a, .5)], { width: .03 * s, dark: .8 }); for (let i = 0; i < 4; i++) c.ink([p(-.2 + .12 * i, -.08), p(-.3 + .12 * i, .1)], { width: .018 * s, dark: .5 });
}

export function build(c) {
  const U = ['Big umbrella', '大伞'];
  umbrella(c, 'bridge-s-03', ['Two big umbrellas over a table', '桌上的两把大伞'], [19366, 1424, 19638, 1522], [[19364, 19574, 1434, 1523, 1722], [19478, 19640, 1425, 1494, 1706]]);
  umbrella(c, 'bridge-s-08', U, [18874, 1148, 19012, 1236], [[18876, 19134, 1150, 1236, 1330]]); umbrella(c, 'bridge-s-12', U, [18570, 1054, 18828, 1116], [[18572, 18827, 1056, 1117, 1236]]);
  umbrella(c, 'bridge-s-13', ['Big umbrella over a stall', '摊上的大伞'], [18606, 0, 18706, 48], [[18606, 18707, -3, 48, 104, { ribs: 20, cut: true }]]); umbrella(c, 'bridge-s-18', ['Two umbrellas behind a gable end', '山墙后的两把伞'], [18250, 54, 18446, 130], [[18328, 18446, 83, 131, 212, { ribs: 20, lean: -10 }], [18248, 18376, 54, 94, 176, { ribs: 20, lean: -10 }]], { tone: 'cloth' });
  umbrella(c, 'bridge-s-21', ['Very large umbrella at the bridge foot', '桥脚的特大伞'], [17844, 858, 18106, 986], [[17845, 18106, 860, 986, 1090, { ribs: 34, lean: -34 }]]);
  umbrella(c, 'bridge-s-24', ['Umbrella at the drinks stand, behind', '饮子摊后面的大伞'], [17656, 1338, 17966, 1392], [[17657, 17965, 1339, 1391, 1548]]); umbrella(c, 'bridge-s-25', ['Umbrella at the drinks stand', '饮子摊的大伞'], [17574, 1390, 17906, 1446], [[17575, 17906, 1392, 1446, 1588]], { pole: 'seen' });
  { c.as('sign', ['Small hanging box sign', '小挂牌'], 'seen', 'box-sign', { move: { kind: 'hang', at: c.at(17665, 1444, 1600), axis: [0, 0, 1], range: [-25, 25], en: 'Hangs from the umbrella’s rim and can swing.', zh: '挂在伞沿下，可以摆动。' } }); c.part.also = ['drinks-read']; const g = 1600, p = (x, y, d = 0) => c.at(x, y, g + d), a = p(17656, 1489), s = c.m(17665, g), hi = p(17656, 1448)[1]; c.block([[p(17655, 1)[0], 0, a[2]], [p(17676, 1)[0], 0, a[2]], [p(17676, 1)[0], 0, a[2] - .18 * s], [p(17655, 1)[0], 0, a[2] - .18 * s]], a[1], hi, { tone: 'paper', s }); c.write('飲子', p(17657, 1486, 1), p(17674, 1451, 1), 'writing-read'); c.ink([p(17665, 1448), p(17665, 1440)], { width: .03 * s, dark: .8 }); }
  umbrella(c, 'bridge-s-26', ['Umbrella on the bridge', '桥上的大伞'], [17620, 424, 17784, 502], [[17621, 17785, 428, 502, 575, { lean: 26 }]]); umbrella(c, 'bridge-s-28', U, [17620, 8, 17722, 36], [[17621, 17722, 9, 36, 84, { ribs: 20 }]]); umbrella(c, 'bridge-s-30', U, [17544, 20, 17650, 56], [[17545, 17650, 23, 56, 108, { ribs: 20 }]]);
  umbrella(c, 'bridge-s-32', ['Very large umbrella over a stall', '货摊上的特大伞'], [17232, 856, 17504, 978], [[17234, 17504, 857, 978, 1066, { ribs: 34, lean: -14 }]]); umbrella(c, 'bridge-s-40', ['Dark thatched umbrella by the wineshop', '脚店旁的深色草伞'], [16500, 1122, 16682, 1298], [[16500, 16682, 1124, 1298, 1424, { ribs: 40, lean: -50 }]], { tone: 'thatch' });

  awning(c, 'bridge-s-09', ['Awning over a long table', '长桌上的遮棚'], [18790, 0, 18962, 62], [], [[[18786, 4], [18962, 5], [18972, -34], [18800, -34], 66, { r: 'off-picture', cross: false }]]);
  c.as('table', ['Long table', '长桌'], 'seen', 'back'); c.table(18796, 58, 74, 8, 18, 6); c.table(18884, 60, 66, 8, 18, 6);
  awning(c, 'bridge-s-10', ['Sloping mat between two tiled roofs', '两座瓦顶之间的斜席'], [18758, 1236, 18992, 1440], ['bridge-building-19'], [[[18757, 1372], [18897, 1356], [18992, 1246], [18852, 1262], 1560, { k: .35 }]]);
  awning(c, 'bridge-s-11', ['Mat awning on poles', '撑杆席棚'], [18536, 1120, 18930, 1222], ['bridge-building-18'], [[[18537, 1218], [18802, 1214], [18930, 1131], [18690, 1124], 1340, { seenPost: [1] }]]);
  { c.as('boards', ['Boards and benches under the awning', '席棚下的木板与长凳'], 'seen', 'back'); for (const [x, y0, y1] of [[18604, 1236, 1330], [18645, 1250, 1330], [18694, 1252, 1330]]) { const g = 1342, p = c.on(x, g), t = c.at(x, y0, g); c.timber(p, t, .08, .06, { tone: 'plank' }); void y1; } c.table(18566, 1352, 190, 26, 34, 40); }
  awning(c, 'bridge-s-20', ['Mat awning by the bridge rail', '桥栏边的席棚'], [17930, 598, 18170, 728], ['bridge-building-16'], [[[17938, 704], [18108, 728], [18171, 633], [17986, 598], 812]]);
  awning(c, 'bridge-s-27', ['Mat awning over a stall on the bridge', '桥上摊子的席棚'], [17504, 488, 17804, 606], ['bridge-building-15'], [[[17506, 582], [17690, 604], [17803, 502], [17630, 488], 735, { seenPost: [1], cross: false }]]);
  awning(c, 'bridge-s-33', ['Mat awning beside the laid-out tools', '摆放工具旁的席棚'], [17044, 908, 17362, 1092], ['bridge-building-13'], [[[17044, 1011], [17226, 1089], [17362, 979], [17165, 908], 1200, { k: .3 }]]);
  awning(c, 'bridge-s-34', ['Two mat awnings by the river edge', '河边两座席棚'], [17150, 716, 17536, 868], ['bridge-building-14'], [[[17222, 853], [17424, 866], [17536, 795], [17345, 768], 962, { bank: true }], [[17162, 787], [17340, 790], [17402, 738], [17298, 718], 916, { k: .3, bank: true }]]);

  tallPost(c, 'bridge-s-05', ['Tall post on the far bank', '对岸高柱'], [19212, 0, 19278, 262], { top: [19246, -26], shown: [19260, 326], foot: [19260, 328], r: .1, ties: [36, 120], boards: [[[19218, 9], [19272, 32]], [[19220, 31], [19274, 7]]], stake: [19280, 288] });
  tallPost(c, 'bridge-s-17', ['Tall post beside the bridge end', '桥头旁高柱'], [18362, 0, 18382, 190], { top: [18367, -40], shown: [18377, 190], foot: [18377, 206], r: .09, ties: [30] });
  tallPost(c, 'bridge-s-19', ['Tall post with a bird, near bank', '近岸立鸟高柱'], [18140, 634, 18266, 1245], { top: [18203, 676], shown: [18231, 1238], foot: [18232, 1300], r: .075, ties: [698, 712, 775, 828], boards: [[[18165, 732], [18261, 786]], [[18163, 780], [18252, 739]]], bird: [18205, 656, 62, -1] });
  tallPost(c, 'bridge-s-38', ['Tall post with a bird, by the wineshop', '脚店旁立鸟高柱'], [16768, 656, 16860, 1300], { top: [16803, 700], shown: [16842, 1292], foot: [16843, 1345], r: .085, ties: [722, 800, 900], boards: [[[16774, 768], [16856, 826]], [[16772, 818], [16848, 772]]], bird: [16806, 682, 68, 1] });
  { c.as('perch', ['Small cross-piece under the bird', '鸟下的小横木'], 'seen', 'back'); c.timber(c.at(16794, 719, 1350), c.at(16818, 719, 1350), .06, .05, {}); }
  frame(c); banner(c);
}

/* the tall frame of lashed poles: [x at the top, y at the top, x at the foot, y where it goes behind the railing] */
function frame(c) {
  c.begin('bridge-s-43', 'gate-frame', { name: ['Tall frame of poles before the wineshop (欢门)', '脚店门前的彩楼欢门'], box: [16005, 508, 16540, 1255] }); c.thing.same = c.things.find(t => t.id === 'bridge-s-42');      // it stands round the wineshop's front, and is set down with it
  const s = c.m(16300, 1550), F = 1546, B = 1500, side = x => (x < 16345 ? 0 : (x - 16345) * .95), at = (x, y, d = 0) => c.at(x, y, F - side(x) + d);
  const pole = (a, b, r, o = {}) => c.log(at(...b, o.d || 0), at(...a, o.d || 0), r, { n: 5, tone: 'timber', s, line: .02, ends: false, ...o }), lash = (x, y, d = 1) => { const p = at(x, y, d); for (const k of [-1, 1]) c.ink([[p[0] - .07 * s, p[1] - .06 * k * s, p[2]], [p[0] + .07 * s, p[1] + .06 * k * s, p[2]]], { width: .035 * s, dark: .85 }); };
  c.as('masts', ['Tall poles', '高杆'], 'welcome', 'welcome-back'); for (const [x, y, x2] of [[16078, 632, 16104], [16214, 512, 16244], [16287, 601, 16312], [16428, 480, 16462]]) { pole([x, y], [x2, 1252], .075, { r2: .05 }); const b = at(x2, 1252), q = [b[0], 0, b[2]]; c.as('mast-feet', ['Feet of the tall poles', '高杆的脚'], 'hidden-pole', 'hidden-pole'); c.log(q, b, .08, { n: 5, tone: 'timber', s, ends: false }); c.as('masts', ['Tall poles', '高杆'], 'welcome', 'welcome-back'); }
  // the level bars, tier over tier, with uprights between them
  c.as('tiers', ['Level bars and uprights, lashed in tiers', '分层捆扎的横竖杆'], 'welcome', 'welcome-back');
  const rows = [[958, 16078, 16350], [972, 16082, 16345], [1024, 16052, 16518], [1052, 16048, 16352], [1062, 16360, 16518], [1096, 16078, 16516], [1102, 16084, 16480], [1165, 16042, 16480], [1198, 16040, 16470], [1232, 16046, 16440]];
  for (const [y, a, b] of rows) { const pts = [a, ...[16345].filter(x => x > a && x < b), b]; for (let i = 0; i + 1 < pts.length; i++) c.timber(at(pts[i], y - (pts[i] > 16345 ? (pts[i] - 16345) * 0 : 0)), at(pts[i + 1], y), .05, .05, { s, tone: 'timber', few: true, line: .02 }); for (let x = a + 6; x < b; x += 26) lash(x, y); }
  for (const [y0, y1, a, b, d] of [[958, 1024, 16100, 16345, 22], [1052, 1100, 16084, 16345, 25], [1165, 1240, 16048, 16460, 30], [1024, 1100, 16355, 16515, 18], [1100, 1165, 16110, 16460, 40]]) for (let x = a; x <= b; x += d) c.ink([at(x, y0), at(x + 1, y1)], { width: .038 * s, dark: .65 });
  for (const [a, b] of [[[16105, 1165], [16190, 1105]], [[16190, 1165], [16110, 1105]], [[16200, 1165], [16290, 1105]], [[16240, 1165], [16170, 1105]], [[16250, 1015], [16300, 975]], [[16180, 1015], [16230, 975]], [[16360, 1095], [16440, 1030]], [[16440, 1160], [16380, 1100]]]) c.ink([at(...a), at(...b)], { width: .035 * s, dark: .6 });
  // the pointed tops: [tip x, tip y, base left, base right, base y, rungs]
  c.as('spires', ['Pointed tops', '尖顶'], 'welcome', 'welcome-back');
  for (const [x, y, l, r, by, n] of [[16180, 640, 16156, 16216, 955, 9], [16121, 790, 16108, 16140, 1022, 2], [16255, 694, 16244, 16290, 900, 2], [16322, 597, 16300, 16356, 955, 8], [16370, 588, 16362, 16402, 960, 10], [16400, 682, 16394, 16414, 950, 5], [16422, 704, 16412, 16440, 950, 6]]) {
    for (const u of [0, .33, .67, 1]) c.log(at(l + (r - l) * u, by, u * 4), at(x + (u - .5) * 3, y + (u === .33 ? 0 : 26), u * 4), .03, { n: 4, r2: .018, tone: 'timber', s, ends: false, line: .018 });
    for (let i = 1; i <= n; i++) { const t = .18 + .8 * i / n, yy = y + (by - y) * t, a = x + (l - x) * t, b = x + (r - x) * t; c.timber(at(a - 5, yy, 2), at(b + 5, yy, 2), .035, .04, { s, tone: 'timber', few: true, line: .016, ends: false }); lash(a, yy, 3); lash(b, yy, 3); } lash(x, y + 24, 2); }
  c.as('fans', ['Poles fanned out at both sides', '两侧斜伸的杆束'], 'welcome', 'welcome-back');
  for (const [tip, ...feet] of [[[16020, 852], [16046, 1024], [16084, 960], [16076, 1022]], [[16008, 924], [16046, 1052], [16054, 996], [16080, 1024]], [[16144, 742], [16168, 800]], [[16510, 728], [16456, 846], [16462, 906]], [[16502, 782], [16450, 930], [16484, 880]], [[16534, 780], [16476, 902], [16520, 900], [16462, 946]]]) { for (const f of feet) c.log(at(...f), at(...tip), .032, { n: 4, r2: .02, tone: 'timber', s, ends: false, line: .018 }); lash(...tip); }
  for (let i = 0; i < 6; i++) c.ink([at(16462 + i * 9, 944 - i * 7), at(16520 - i * 2, 902 - i * 4)], { width: .035 * s, dark: .65 });
  // a second row behind, so that it can stand
  c.as('back-poles', ['Second row of poles behind', '后面一排杆子'], 'welcome-back', 'welcome-back'); for (const [x, y] of [[16110, 960], [16200, 950], [16250, 900], [16318, 950]]) { const p = c.at(x, y, B - 24), q = [p[0], 0, p[2]]; c.log(q, p, .06, { n: 5, tone: 'timber', s, ends: false }); for (const yy of [1024, 1100, 1165]) { const a = at(x, yy), d = [p[0], a[1], p[2]]; c.timber(a, d, .045, .045, { s, few: true, ends: false, tone: 'timber' }); } }
}
function banner(c) {
  c.begin('bridge-s-39', 'banner', { name: ['Wine banner of three strips', '三幅酒旗'], box: [16574, 880, 16786, 1112] }); c.thing.same = c.things.find(t => t.id === 'bridge-s-42');      // its pole is tied to the frame
  const g = 1430, s = c.m(16680, g), at = (x, y, d = 0) => c.at(x, y, g + d);
  c.as('pole', ['Long pole from the frame', '从欢门伸出的长杆'], 'banner', 'back'); c.log(at(16416, 896), at(16786, 881), .055, { r2: .04, n: 6, tone: 'timber', s }); c.as('cord', ['Cord that steadies the banner', '牵住酒旗的绳'], 'banner', 'back'); c.through([at(16628, 898), at(16590, 1000), at(16553, 1090)], { width: .035 }); c.timber(at(16626, 903, 1), at(16768, 898, 1), .04, .04, { s, few: true });
  for (const [i, [a, b, name]] of [[16632, 16652, ['Left strip', '左幅']], [16684, 16712, ['Middle strip with writing', '写字的中幅']], [16744, 16766, ['Right strip', '右幅']]].entries()) {
    c.as('strip-' + (i + 1), name, 'banner', 'back', { move: { kind: 'hang', at: at((a + b) / 2, 903), axis: [1, 0, 0], range: [-50, 50], en: 'Hangs from the pole and can blow in the wind.', zh: '挂在杆上，可以随风飘动。' } });
    const q = (x0, x1, y0, y1, tone, d = 0) => { const n = 4; for (let k = 0; k < n; k++) { const u = y0 + (y1 - y0) * k / n, v = y0 + (y1 - y0) * (k + 1) / n, w = y => 2.5 * Math.sin(y / 40 + i); c.sheet([at(x0 + w(v) * .6, v, w(v) + d), at(x1 + w(v) * .6, v, w(v) + d), at(x1 + w(u) * .6, u, w(u) + d), at(x0 + w(u) * .6, u, w(u) + d)], { tone, shade: .05 + .03 * (k % 2), edge: .02 }); } };
    if (i === 1) { q(a, b, 905, 962, 'clothDark'); q(a, b, 962, 1022, 'paper'); q(a, b, 1022, 1106, 'clothDark'); c.write('新酒', at(a + 6, 1019, 5), at(b - 5, 965, 5), 'writing-read'); } else q(a, b, 905, i ? 1102 : 1106, 'clothDark');
    if (i < 2) { c.as('light-' + (i + 1), ['Light cloth between the strips', '竖幅之间的浅色布'], 'banner', 'back', { move: { kind: 'hang', at: at(i ? 16728 : 16668, 903), axis: [1, 0, 0], range: [-50, 50], en: 'Hangs from the pole and can blow in the wind.', zh: '挂在杆上，可以随风飘动。' } }); q(i ? 16713 : 16653, i ? 16743 : 16683, 905, 1099, 'cloth', -1); }
  }
}
