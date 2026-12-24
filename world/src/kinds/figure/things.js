/* What people carry and hold. Each thing is drawn on one joint of the figure:
     pole            lies along the joint's Z: a shoulder pole, a sedan chair's pole
     loadA, loadB    hang down from the joint, which sits at the pole's end (A the front end, B the back end)
     heldR, heldL    held in a hand; long things lie along the joint's Z, others hang or sit at the joint
     chest           on the back
   A load: { type, on, len: [behind, ahead] or size: [across, tall], drop (length of its ropes), at (on the back) }, in body
   lengths. The words are in THINGS, with what a visitor is told and the rule that speaks of them. */
import { person as F } from './bones.js';
import { Shape } from './shape.js';
const I = F.index, TAU = Math.PI * 2;
export const THINGS = {
  'shoulder-pole': ['Shoulder pole', '扁担', 'street-peddlers'], 'chair-pole': ['Pole of the sedan chair', '轿杆', 'carts-sedan'], 'boat-pole': ['Boat pole', '撑篙', 'boats-poles'], stick: ['Stick or rod', '细棍', null], basket: ['Basket', '篮筐', null], tub: ['Tub', '桶', null], tray: ['Tray', '托盘', null],
  fold: ['A handful of the robe', '一把袍襟', null], sack: ['Sack', '布袋', 'street-porters-sacks'], bundle: ['Bundle', '包裹', null], pack: ['Load on the back', '背负之物', null], rope: ['Rope', '绳索', null], coil: ['Coil of rope', '绳圈', null], bowl: ['Bowl', '碗', null], bowls: ['Bowls', '数只碗', 'street-carrying-bowls'], bag: ['Bag', '提袋', null], fan: ['Round fan', '团扇', null], 'rod-with-strips': ['Rod hung with strips', '挂满长条的杆子', null],
};
export function thingsOf(s, loads = []) { for (const l of loads) (MAKE[l.type] || MAKE.bundle)(s, l, I[l.on], F.rest[I[l.on]]); }

const along = (s, j, o, stops, b, n = 5) => s.loft(stops.map(([z, w, h = w]) => ({ c: [o[0], o[1], o[2] + z], r: [w, h], u: [w, 0, 0], v: [0, h, 0], b: [j] })), { n, caps: b || 'tb' });
const hang = (s, j, o, drop, r, n = 3, at = .3) => { for (let i = 0; i < n; i++) { const a = TAU * (i + .5) / n; s.line([[o[0], o[1], o[2]], [o[0] + Math.sin(a) * r * .8, o[1] - drop * .7, o[2] + Math.cos(a) * r * .8], [o[0] + Math.sin(a) * r, o[1] - drop * (1 + at * .2), o[2] + Math.cos(a) * r]], { b: [j], width: .011, dark: .75, part: 'load' }); } };
/* the second kit: the cords run together below the pole, thick enough for a hand to close round, and part above the basket */
export const CORD = .0062;
const corded = (s, j, o, d, r) => { const y = Math.min(.125, d * .42), b = [j], c = (v, q) => ({ c: [o[0], o[1] - v, o[2]], r: [q, q], b, keep: true }); s.as('load', 'wood'); const k = s.loft([c(-.022, .004), c(-.010, .013), c(.004, .0085), c(.012, CORD), c(y, CORD), c(y + .012, .009)], { n: 6, caps: 'tb' }); s.ink(k, [[.1, .45], [.3, .6], [.5, .78]], { y: false, width: .005, dark: .5 }); for (let i = 0; i < 4; i++) { const a = TAU * (i + .5) / 4, S = Math.sin(a) * r, C = Math.cos(a) * r, p = [o[0] + S, o[1] - d, o[2] + C], q = [o[0], o[1] - y, o[2]], R = .0042; s.loft([{ c: q, r: [R, R], b, keep: true }, { c: [q[0] + S * .55, q[1] - (d - y) * .45, q[2] + C * .55], r: [R, R], b }, { c: p, r: [R, R], b, keep: true }], { n: 4 }); } };
const round = (s, j, o, rows, opt = {}) => s.loft(rows.map(([y, r, d = r, more]) => ({ c: [o[0], o[1] + y, o[2]], r: [r, d], b: [j], ...more })), { n: 10, caps: 'tb', ...opt });
const ringInk = (s, k, y, o = {}) => s.ink(k, Array.from({ length: 11 }, (_, i) => [i / 10, y]), { width: .009, dark: .8, ...o });

const MAKE = {
  'shoulder-pole'(s, l, j, o) { s.as('load', 'wood'); const [a, b] = l.len, k = along(s, j, o, [[-a, .008], [-a * .5, .0125, .009], [0, .015, .010], [b * .5, .0125, .009], [b, .008]], 'tb', 5); s.ink(k, [[.02, .1], [.02, .5], [.02, .9]], { y: false, width: .006, dark: .5 }); },
  'chair-pole'(s, l, j, o) { s.as('load', 'wood'); const [a, b] = l.len; along(s, j, o, [[-a, .013], [b, .013]], 'tb', 5); },
  'boat-pole'(s, l, j, o) { s.as('load', 'wood'); const [a, b] = l.len; along(s, j, o, [[-a, .011], [0, .011], [b, .009]], 'tb', 5); },
  /* a handful of cloth drawn out of another's robe, through the hand that holds it */
  fold(s, l, j, o) { s.as('load', 'cloth'); const b = [j], K = .0066, c = (y, a, z, u = 0) => ({ c: [o[0] + u, o[1], o[2] + y], r: [a, z], u: [a, 0, 0], v: [0, z, 0], b, keep: true }); const k = s.loft([c(-.050, .003, .014, 0), c(-.032, .007, .011), c(-.019, K, K), c(.019, K, K), c(.034, .008, .012), c(.058, .003, .015)], { n: 6, caps: 'tb' }); s.ink(k, [[.1, .05], [.12, .4]], { y: false, width: .006, dark: .6 }); s.ink(k, [[.1, .7], [.05, .95]], { y: false, width: .006, dark: .6 }); },
  stick(s, l, j, o) { s.as('load', 'wood'); const [a, b] = l.len; along(s, j, o, [[-a, .0055], [b, .004]], 'tb', 4); },
  basket(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) (s.near ? corded : hang)(s, j, o, d, r * .95); s.as('load', 'load'); const y = -d;
    const k = round(s, j, o, [[y + h * (s.near ? .02 : .10), r * .55, r * .55, { shade: .15 }], [y + h * (s.near ? -.04 : .02), r * .93, r * .93, { shade: .1 }], [y, r * 1.02], [y - h * .12, r], [y - h * .55, r * .92], [y - h * .92, r * .68], [y - h, r * .52]]);
    for (let i = 0; i < 6; i++) { const a = TAU * i / 6, R = i ? r * .52 : 0; s.as('load', 'load', .04); round(s, j, [o[0] + Math.sin(a) * R, o[1], o[2] + Math.cos(a) * R], s.near ? [[y + h * .11, r * .12], [y + h * .07, r * .30], [y - h * .06, r * .36]] : [[y + h * .30, r * .12], [y + h * .22, r * .30], [y - h * .02, r * .34]], { n: 6, caps: 't' }); } s.as('load', 'load');
    ringInk(s, k, o[1] + y, { far: true, width: .012 }); ringInk(s, k, o[1] + y - h * .10); for (const q of [.25, .4, .55, .7, .85]) ringInk(s, k, o[1] + y - h * q, { width: .006, dark: .5 });
    for (let i = 0; i < 16; i++) { const a = i / 16; for (let q = i % 2 ? .13 : .27; q < .9; q += .29) s.ink(k, [[a, o[1] + y - h * q], [a + .004, o[1] + y - h * (q + .13)]], { width: .007, dark: .6 }); }
  },
  tub(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r); s.as('load', 'load'); const y = -d;
    const k = round(s, j, o, [[y + h * .06, r * .5, r * .5, { shade: .05 }], [y + h * .02, r * .98], [y, r * 1.02], [y - h * .5, r * 1.0], [y - h, r * .9]]); for (const q of [0, .22, .30, .82, .90]) ringInk(s, k, o[1] + y - h * q, { far: q === .30 }); for (let i = 0; i < 12; i++) s.ink(k, [[i / 12, o[1] + y - h * .02], [i / 12, o[1] + y - h * .98]], { width: .006, dark: .5 });
  },
  /* a shallow tray with goods heaped on it */
  tray(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r); s.as('load', 'load'); const y = -d, t = Math.min(h, .07), up = l.mid ? .05 : Math.max(.05, .165 - t);
    const k = round(s, j, o, [[y - t * .35, r * .5, r * .5, { shade: .25 }], [y - t * .3, r * .9, r * .9, { shade: .2 }], [y, r], [y - t * .5, r * .97], [y - t, r * .85]]); ringInk(s, k, o[1] + y, { far: true }); ringInk(s, k, o[1] + y - t * .5, { width: .006, dark: .6 });
    if (l.goods !== false) for (let i = 0; i < 8; i++) { const a = TAU * i / 7, R = i < 7 ? r * .60 : 0, H = i < 7 ? up * (.62 + .2 * s.draw()) : up; s.as('load', 'load', .10); round(s, j, [o[0] + Math.sin(a) * R, o[1], o[2] + Math.cos(a) * R], [[y + H, r * .10], [y + H * .72, r * .26], [y + H * .2, r * .33], [y - t * .3, r * .30]], { n: 7, caps: 't' }); }
  },
  /* cloth gathered into a tied neck; the folds fall from the tie and the weight sits low */
  sack(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r * .4, 2); s.as('load', 'load'); const y = -d, m = Math.min(.05, h * .12);
    const k = round(s, j, o, [[y + m * .55, r * .30, r * .24], [y - m * .1, r * .15, r * .13, { keep: true }], [y - h * .16, r * .42, r * .36], [y - h * .40, r * .80, r * .70], [y - h * .70, r, r * .86, { keep: true }], [y - h * .90, r * .84, r * .72], [y - h, r * .42, r * .36]], { n: 11 });
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 + s.draw() * .03; s.ink(k, [[a, o[1] + y - h * .05], [a + .01, o[1] + y - h * .22], [a + .015, o[1] + y - h * (.36 + .22 * s.draw())]], { width: .008, dark: .7, taper: .75, far: i % 4 === 0 }); } ringInk(s, k, o[1] + y - m * .1, { width: .012, dark: .85 }); s.ink(k, [[-.2, o[1] + y - h * .84], [0, o[1] + y - h * .90], [.2, o[1] + y - h * .84]], { width: .007, dark: .5 });
  },
  /* a bundle that hangs is knotted cloth; one held or on the back (`mid`) is a roll with bands round it, as he draws those */
  bundle(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r * .6, 2); s.as('load', 'load');
    if (l.mid) { const y = h / 2, k = round(s, j, o, [[y, r * .4], [y - h * .12, r * .85, r * .7], [y - h * .45, r, r * .82], [y - h * .85, r * .85, r * .7], [y - h, r * .4]]); for (const q of [.3, .65]) ringInk(s, k, o[1] + y - h * q); s.ink(k, [[.02, o[1] + y - h * .05], [.03, o[1] + y - h * .5], [.02, o[1] + y - h * .95]], { width: .008, dark: .7 }); return; }
    const y = -d, D = Math.max(.88, Math.min(1, .096 / r)), k = round(s, j, o, [[y - h * .02, r * .20, r * .2], [y - h * .16, r * .62, r * .6 * D], [y - h * .42, r, r * D, { keep: true }], [y - h * .72, r * .94, r * .94 * D], [y - h * .94, r * .58, r * .58 * D], [y - h, r * .2, r * .2]], { n: 10 }), top = o[1] + y;
    for (const x of [-1, 1]) s.loft([{ c: [o[0], top - h * .04, o[2]], r: [r * .14, r * .12], b: [j] }, { c: [o[0] + x * r * .38, top + h * .06, o[2] + x * r * .1], r: [r * .20, r * .12], b: [j] }, { c: [o[0] + x * r * .62, top - h * .02, o[2] + x * r * .2], r: [r * .05, r * .05], b: [j] }], { n: 5, caps: 'tb' });
    for (let i = 0; i < 7; i++) { const a = (i + .5) / 7; s.ink(k, [[a, top - h * .06], [a + .03, top - h * .24], [a + .05, top - h * (.42 + .2 * s.draw())]], { width: .008, dark: .7, taper: .7, far: i % 3 === 0 }); }
  },
  pack(s, l, j, o) {
    const [w, h] = l.size, X = o[0], Y = l.at?.[1] ?? .80, Z = l.at?.[2] ?? -.13; s.as('load', 'load');
    const k = s.loft([{ c: [X, Y + h * .5, Z], r: [w * .28, .05], b: [j] }, { c: [X, Y + h * .42, Z - .004], r: [w * .46, .085], b: [j] }, { c: [X, Y + h * .14, Z - .010], r: [w * .53, .100], b: [j] }, { c: [X, Y - h * .22, Z - .010], r: [w * .53, .102], b: [j] }, { c: [X, Y - h * .44, Z - .004], r: [w * .44, .080], b: [j] }, { c: [X, Y - h * .5, Z], r: [w * .28, .05], b: [j] }], { n: 10, caps: 'tb' }); for (const a of [.38, .5, .62]) s.ink(k, [[a, Y + h * .46], [a, Y], [a, Y - h * .46]], { width: .010, dark: .75 });
    for (const q of [.42, .2, 0, -.2, -.4]) ringInk(s, k, Y + h * q, { width: .007, dark: .65 }); for (const x of [-1, 1]) s.line([[x * .05, .835, -.05], [x * .065, .82, .03], [x * .07, .74, .062], [x * .085, .66, .0]], { b: [I.chest], width: .014, dark: .75 });
  },
  rope(s, l, j, o) { const h = l.drop || .5, p = []; for (let i = 0; i <= 8; i++) p.push([o[0] + .012 * Math.sin(i * 1.3), o[1] - h * i / 8, o[2] + .010 * Math.cos(i * 1.7)]); s.as('load', 'wood'); s.line(p, { b: [j], width: .013, dark: .7, part: 'load' }); if (l.curl) for (let k = 0; k < 2; k++) { const q = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; q.push([o[0] + .05 * Math.sin(a) * (1 + k * .4), o[1] - h - .03 + .035 * Math.cos(a), o[2] + k * .02]); } s.line(q, { b: [j], width: .012, dark: .7, part: 'load' }); } },
  coil(s, l, j, o) { const [w, h] = l.size; s.as('load', 'wood'); for (let k = 0; k < 5; k++) { const q = [], e = k * .10; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU; q.push([o[0] + w * .5 * (1 - e) * Math.sin(a), o[1] - h * .5 + h * .5 * (1 - e * .6) * Math.cos(a), o[2] + (k - 2) * .010]); } s.line(q, { b: [j], width: .013, dark: .75, part: 'load' }); } },
  bowl(s, l, j, o) { const r = (l.size?.[0] || .1) / 2, h = r * .8; s.as('load', 'load'); const k = round(s, j, o, [[h * .55, r * .8, r * .8, { shade: .35 }], [h * .8, r], [h * .3, r * .8], [0, r * .4]], { caps: 't' }); ringInk(s, k, o[1] + h * .8, { far: true }); },
  bowls(s, l, j, o) { const w = (l.size?.[0] || .2) / 2; for (const x of [-1, 1]) MAKE.bowl(s, { size: [w * 1.05] }, j, [o[0], o[1], o[2] + x * w * .5]); },
  bag(s, l, j, o) { const [w, h] = l.size; MAKE.sack(s, { size: [w, h], drop: .02 }, j, o); },
  fan(s, l, j, o) { const r = (l.size?.[1] || .2) / 2, q = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [o[0], o[1] + r * .9 * Math.sin(a), o[2] + r * 1.1 + r * Math.cos(a)]; }); s.as('load', 'load'); s.sheet(q, [j]); s.line([...q, q[0]], { b: [j], width: .010, dark: .85, part: 'load' }); for (const i of [1, 2, 4, 5, 7, 8, 10, 11]) s.line([[o[0], o[1], o[2]], q[i]], { b: [j], width: .005, dark: .5, part: 'load' }); s.line([[o[0], o[1], o[2] - .06], [o[0], o[1], o[2] + r * .3]], { b: [j], width: .014, dark: .8, part: 'load' }); },
  'rod-with-strips'(s, l, j, o) { const [a, b] = l.len; s.as('load', 'wood'); along(s, j, o, [[-a, .007], [b, .005]], 'tb', 4); s.as('load', 'load'); for (let i = 0; i < 9; i++) { const z = b * (.15 + .1 * i), h = .16 + .08 * s.draw(), x = (s.draw() - .5) * .02, w = .008; s.sheet([[o[0] + x, o[1], o[2] + z - w], [o[0] + x, o[1], o[2] + z + w], [o[0] + x, o[1] - h, o[2] + z + w], [o[0] + x, o[1] - h, o[2] + z - w]], [j]); s.line([[o[0] + x, o[1], o[2] + z + w], [o[0] + x, o[1] - h, o[2] + z + w], [o[0] + x, o[1] - h, o[2] + z - w]], { b: [j], width: .007, dark: .7, part: 'load' }); } },
};

/* ---- things that stand by themselves ---- */
/** The sedan chair, in body lengths of its bearers. w, d: half its width and depth. low, eaves, top: heights. pole: the height of the two poles, x: how far each lies from the middle. bar: the height of the cross-pieces, barR: half their thickness, half: how far before and behind the middle they lie. */
export const CHAIR = { w: .150, d: .235, low: .150, eaves: .870, top: 1.115, x: .182, pole: .790, bar: .8135, barR: .0115, half: .84, over: .13 };
export const VEHICLES = { chair: ['Sedan chair', '轿子', 'carts-sedan'], barrow: ['Wheelbarrow with one big wheel', '独轮车', 'carts-barrow-load'] };
/* eight corners: the four below, then the four above them */
function hull(s, b, p) { const face = (q, sh) => s.sheet(q.map(i => p[i]), b, sh); face([3, 2, 1, 0], .3); face([4, 5, 6, 7], 0); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face([i, j, 4 + j, 4 + i], .08); } for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; for (const [u, v] of [[i, j], [4 + i, 4 + j], [i, 4 + i]]) s.line([p[u], p[v]], { b, width: .009, dark: .8 }); } }
function box(s, b, [x0, x1], [y0, y1], [z0, z1]) {
  const p = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], face = (q, sh) => s.sheet(q.map(i => p[i]), b, sh);
  face([3, 2, 6, 7], .02); face([1, 0, 4, 5], .10); face([2, 1, 5, 6], .06); face([0, 3, 7, 4], .06); face([4, 7, 6, 5], 0); face([0, 1, 2, 3], .3);
  const mid = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; for (const [a, c] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) s.line([p[a], p[c]].map(q => q.map((v, i) => v + Math.sign(v - mid[i]) * .003)), { b, width: .011, dark: .85 });
}
/** On the frame `thing` of bones.js: joint 0 the body, joint 1 the wheel. */
export function vehicle(kind, { id = 'v', fine = true, r } = {}) {
  const s = new Shape(id, fine), b = [0], flat = (x, y, z, r) => ({ c: [x, y, z], r: [r, r], u: [r, 0, 0], v: [0, r, 0], b }), side = (x, y, z, r, j = b) => ({ c: [x, y, z], r: [r, r], u: [0, r, 0], v: [0, 0, r], b: j }), rod = (x, y, z0, z1, r = .012) => s.loft([flat(x, y, z0, r), flat(x, y, z1, r)], { n: 5, caps: 'tb' });
  if (kind === 'rail') {                                   // a piece of the bridge's railing, for one who leans on it on the try-out page: r.rail, measured from the built one (checks/make_near.mjs)
    const { at, along, wide, tall, posts, bars, long } = r.rail, h = Math.hypot(along[0], along[2]), n = [along[2] / h, 0, -along[0] / h], q = (t, y) => [at[0] + along[0] * t, at[1] + along[1] * t + y, at[2] + along[2] * t];
    s.as('body', 'wood'); const beam = (a, z, hi, lo, w) => { const c = [[a, lo, -1], [a, lo, 1], [z, lo, 1], [z, lo, -1], [a, hi, -1], [a, hi, 1], [z, hi, 1], [z, hi, -1]].map(([t, y, k]) => q(t, y).map((v, i) => v + n[i] * k * w / 2)); hull(s, b, c); };
    beam(long[0], long[1], 0, -tall, wide); for (const y of bars) beam(long[0], long[1], y, y - .030, wide * .4); for (const t of posts) { const c = q(t, 0), k = wide * .55, u = [along[0] / h * k, 0, along[2] / h * k], v = [n[0] * k, 0, n[2] * k], f = (y, a, e) => [c[0] + u[0] * a + v[0] * e, y, c[2] + u[2] * a + v[2] * e], y0 = r.rail.foot[posts.indexOf(t)], y1 = c[1] - tall * .5; hull(s, b, [f(y0, -1, -1), f(y0, -1, 1), f(y0, 1, 1), f(y0, 1, -1), f(y1, -1, -1), f(y1, -1, 1), f(y1, 1, 1), f(y1, 1, -1)]); }
  } else if (kind === 'chair') {
    /* As he draws it: a narrow box in a dark frame, two and a half times as tall as it is wide; cloth or matting in its panels,
       dark above and reddish below; a lattice blind at the front; a domed dark roof whose four corners turn up; two poles
       that run along its sides above the middle, and at each end a cross-piece from pole to pole, which lies on the bearer's
       shoulders. CHAIR below says where. */
    const { w, d, low, eaves, pole: py, half, over, bar } = CHAIR, post = .013; const beam = (p, q, r, c = 'hat', sh = 0, J = b) => { const v = p.map((e, i) => q[i] - e), k = v.map(Math.abs).indexOf(Math.max(...v.map(Math.abs))), U = k === 0 ? [0, r, 0] : [r, 0, 0], V = k === 2 ? [0, r, 0] : [0, 0, r]; s.as('body', c, sh); return s.loft([{ c: p, r: [r, r], u: U, v: V, b: J }, { c: q, r: [r, r], u: U, v: V, b: J }], { n: fine === 'far' ? 8 : 5, caps: 'tb' }); };
    s.as('body', 'wood'); const X = w - .004, Z = d - .004, P = [[X, Z], [X, -Z], [-X, -Z], [-X, Z]], mid = low + (eaves - low) * .52;
    for (let i = 0; i < 4; i++) { const A = P[i], C = P[(i + 1) % 4]; s.as('body', 'cloth', .0); s.sheet([[A[0], mid, A[1]], [C[0], mid, C[1]], [C[0], low, C[1]], [A[0], low, A[1]]], b, i % 2 ? .06 : 0); s.as('body', 'hat', .0); s.sheet([[A[0], eaves, A[1]], [C[0], eaves, C[1]], [C[0], mid, C[1]], [A[0], mid, A[1]]], b, 0); }
    s.as('body', 'cloth', .3); s.sheet(P.map(([x, z]) => [x, low + .004, z]), b, .4);
    for (const [x, z] of [[w, d], [w, -d], [-w, d], [-w, -d]]) beam([x, eaves + .01, z], [x, low - .045, z], post);
    for (const y of [low, mid]) { for (const x of [-w, w]) beam([x, y, -d], [x, y, d], y === low ? .014 : .009); for (const z of [-d, d]) beam([-w, y, z], [w, y, z], y === low ? .014 : .009); }
    const L = (p, q, width = .009, dark = .75) => s.line([p, q], { b, width, dark, part: 'body' });
    for (const x of [-1, 1]) { const e = x * (w + .002); for (const z of [-d / 3, d / 3]) L([e, eaves, z], [e, low, z]); for (const y of [.36, .76]) L([e, low + (eaves - low) * y, -d], [e, low + (eaves - low) * y, d]); }
    for (const z of [-1, 1]) { const e = z * (d + .002); L([0, mid, e], [0, low, e]); if (z < 0) { L([0, eaves, e], [0, mid, e]); L([-w, low + (eaves - low) * .76, e], [w, low + (eaves - low) * .76, e]); } }
    /* the blind in front: matting on a pale ground */
    s.as('body', 'top'); const bx = w - .022, by = [mid + .03, eaves - .02], bz = d + .004; s.sheet([[-bx, by[1], bz], [bx, by[1], bz], [bx, by[0], bz], [-bx, by[0], bz]], b, .02); L([-bx, by[1], bz + .002], [bx, by[1], bz + .002], .010, .85); L([bx, by[1], bz + .002], [bx, by[0], bz + .002], .010, .85); L([bx, by[0], bz + .002], [-bx, by[0], bz + .002], .010, .85); L([-bx, by[0], bz + .002], [-bx, by[1], bz + .002], .010, .85);
    for (let i = -7; i < 8; i++) for (const k of [-1, 1]) { const H = by[1] - by[0], q = t => [i * bx / 4 + k * (t - .5) * H, by[0] + t * H, bz + .002], a = [0, 1].map(t => { let u = t; for (let n = 0; n < 12 && Math.abs(q(u)[0]) > bx; n++) u += (t ? -1 : 1) / 12; return u; }); if (a[1] > a[0]) L(q(a[0]), q(a[1]), .006, .5); }
    /* the roof */
    s.as('body', 'hat'); const top = CHAIR.top, sq = a => Math.sin(2 * a) ** 2, k = s.loft([[top, .02, .03, 0, 0], [top - .012, .075, .115, .02, 0], [top - .050, .125, .195, .06, 0], [top - .115, .160, .250, .10, 0], [eaves + .045, .178, .275, .16, .004], [eaves + .012, .200, .298, .24, .034], [eaves - .004, .186, .280, .22, .024], [eaves + .004, .14, .22, .2, 0]].map(([y, x, z, corner, up], i) => ({ c: [0, y, 0], r: [x, z], b, shade: i > 5 ? .35 : 0, keep: i % 2 === 1, wave: a => [1 + corner * sq(a), up * sq(a) ** 3] })), { n: 16, caps: 't' });
    for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 - .02 * (i % 2 ? 1 : -1); s.ink(k, [[a, .10], [a, .42], [a, .70]], { y: false, width: .009, dark: .7 }); } s.ink(k, Array.from({ length: 17 }, (_, i) => [i / 16, .57]), { y: false, width: .009, dark: .75 });
    /* poles and cross-pieces */
    for (const x of [-CHAIR.x, CHAIR.x]) { beam([x, py, -half - over], [x, py, half + over], .0125, 'load'); for (const z of [-d, d]) beam([x - Math.sign(x) * .03, py, z], [x + Math.sign(x) * .016, py, z], .010); }
    for (const z of [-half, half]) beam([-CHAIR.x - .03, bar, z], [CHAIR.x + .03, bar, z], CHAIR.barR, 'load', 0, [z > 0 ? 1 : 2]);
  } else {
    const W = [1], r = .30, q = (a, R, x) => [x, .30 + R * Math.sin(a), R * Math.cos(a)], n = fine === true ? 20 : 10; s.as('wheel', 'wood');
    for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, R = r * .87; s.sheet([q(a, R, .014), q(c, R, .014), q(c, r, .014), q(a, r, .014)], W); s.sheet([q(a, R, -.014), q(a, r, -.014), q(c, r, -.014), q(c, R, -.014)], W); s.sheet([q(a, r, -.014), q(a, r, .014), q(c, r, .014), q(c, r, -.014)], W, .1); }
    for (const x of [-.018, .018]) for (const R of [r * .86, r]) s.line(Array.from({ length: n + 1 }, (_, i) => q(i / n * TAU, R, x)), { b: W, width: .010, dark: .85 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; s.line([q(a, .03, 0), q(a, r * .88, 0)], { b: W, width: .016, dark: .8 }); } s.loft([side(-.05, .30, 0, .035, W), side(.05, .30, 0, .035, W)], { n: 7, caps: 'tb' });
    s.as('body', 'wood'); for (const x of [-.17, .17]) { rod(x, .47, -.98, .50, .015); rod(x * .72, .40, -.36, .42, .012); } for (const z of [-.34, .34, .48]) s.loft([side(-.19, .455, z, .012), side(.19, .455, z, .012)], { n: 5, caps: 'tb' }); for (const x of [-.16, .16]) s.loft([{ c: [x, .45, -.34], r: [.012, .012], b }, { c: [x * 1.05, .05, -.40], r: [.010, .010], b }], { n: 5, caps: 'tb' });
    s.as('load', 'load'); for (const x of [-1, 1]) { const X = x * .20, k = s.loft([[-.40, .050, .070], [-.36, .105, .150], [-.22, .150, .220], [0, .165, .240], [.22, .150, .220], [.36, .105, .150], [.40, .050, .070]].map(([z, w, h], i) => ({ c: [X * 1.06, .635, z], r: [w, h], u: [w, 0, 0], v: [0, h, 0], b, keep: i % 2 === 1 })), { n: 12, caps: 'tb' }); for (const t of [.24, .5, .76]) for (const q of [0, .018]) s.ink(k, Array.from({ length: 13 }, (_, i) => [i / 12, t + q]), { y: false, width: .011, dark: .8, far: t === .5 && !q });      /* two turns of rope at three places */ for (let i = 0; i < 16; i++) for (let q = .10 + (i % 2) * .05; q < .88; q += .10) s.ink(k, [[i / 16, q], [i / 16 + .006, q + .055]], { y: false, width: .007, dark: .55 });      /* basketwork */ for (let q = .15; q < .9; q += .10) s.ink(k, Array.from({ length: 9 }, (_, i) => [i / 8, q]), { y: false, width: .006, dark: .4 }); }
  }
  return s;
}
