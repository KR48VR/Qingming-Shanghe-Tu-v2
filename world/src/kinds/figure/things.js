/* What people carry and hold. Each thing is drawn on one joint of the figure:
     pole            lies along the joint's Z: a shoulder pole, a sedan chair's pole
     loadA, loadB    hang down from the joint, which sits at the pole's end (A the front end, B the back end)
     heldR, heldL    held in a hand; long things lie along the joint's Z, others hang or sit at the joint
     chest           on the back
   A load: { type, on, len: [behind, ahead] or size: [across, tall], drop (length of its ropes), at (on the back) }, in body
   lengths. The words are in THINGS, with what a visitor is told and the rule that speaks of them. */
import { person as F } from './bones.js';
const I = F.index, TAU = Math.PI * 2;
export const THINGS = {
  'shoulder-pole': ['Shoulder pole', '扁担', 'street-peddlers'], 'chair-pole': ['Pole of the sedan chair', '轿杆', 'carts-sedan'], 'boat-pole': ['Boat pole', '撑篙', 'boats-poles'], stick: ['Stick or rod', '细棍', null], basket: ['Basket', '篮筐', null], tub: ['Tub', '桶', null], tray: ['Tray', '托盘', null],
  sack: ['Sack', '布袋', 'street-porters-sacks'], bundle: ['Bundle', '包裹', null], pack: ['Load on the back', '背负之物', null], rope: ['Rope', '绳索', null], coil: ['Coil of rope', '绳圈', null], bowl: ['Bowl', '碗', null], bowls: ['Bowls', '数只碗', 'street-carrying-bowls'], bag: ['Bag', '提袋', null], fan: ['Round fan', '团扇', null], 'rod-with-strips': ['Rod hung with strips', '挂满长条的杆子', null],
};
export function thingsOf(s, loads = []) { for (const l of loads) (MAKE[l.type] || MAKE.bundle)(s, l, I[l.on], F.rest[I[l.on]]); }

const along = (s, j, o, stops, b, n = 5) => s.loft(stops.map(([z, w, h = w]) => ({ c: [o[0], o[1], o[2] + z], r: [w, h], u: [w, 0, 0], v: [0, h, 0], b: [j] })), { n, caps: b || 'tb' });
const hang = (s, j, o, drop, r, n = 3, at = .3) => { for (let i = 0; i < n; i++) { const a = TAU * (i + .5) / n; s.line([[o[0], o[1], o[2]], [o[0] + Math.sin(a) * r * .8, o[1] - drop * .7, o[2] + Math.cos(a) * r * .8], [o[0] + Math.sin(a) * r, o[1] - drop * (1 + at * .2), o[2] + Math.cos(a) * r]], { b: [j], width: .011, dark: .75, part: 'load' }); } };
const round = (s, j, o, rows, opt = {}) => s.loft(rows.map(([y, r, d = r, more]) => ({ c: [o[0], o[1] + y, o[2]], r: [r, d], b: [j], ...more })), { n: 10, caps: 'tb', ...opt });
const ringInk = (s, k, y, o = {}) => s.ink(k, Array.from({ length: 11 }, (_, i) => [i / 10, y]), { width: .009, dark: .8, ...o });

const MAKE = {
  'shoulder-pole'(s, l, j, o) { s.as('load', 'wood'); const [a, b] = l.len, k = along(s, j, o, [[-a, .008], [-a * .5, .0125, .009], [0, .015, .010], [b * .5, .0125, .009], [b, .008]], 'tb', 5); s.ink(k, [[.02, .1], [.02, .5], [.02, .9]], { y: false, width: .006, dark: .5 }); },
  'chair-pole'(s, l, j, o) { s.as('load', 'wood'); const [a, b] = l.len; along(s, j, o, [[-a, .013], [b, .013]], 'tb', 5); },
  'boat-pole'(s, l, j, o) { s.as('load', 'wood'); const [a, b] = l.len; along(s, j, o, [[-a, .011], [0, .011], [b, .009]], 'tb', 5); },
  stick(s, l, j, o) { s.as('load', 'wood'); const [a, b] = l.len; along(s, j, o, [[-a, .0055], [b, .004]], 'tb', 4); },
  basket(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r * .95); s.as('load', 'load'); const y = -d;
    const k = round(s, j, o, [[y + h * .10, r * .55, r * .55, { shade: .15 }], [y + h * .02, r * .93, r * .93, { shade: .1 }], [y, r * 1.02], [y - h * .12, r], [y - h * .55, r * .92], [y - h * .92, r * .68], [y - h, r * .52]]);
    ringInk(s, k, o[1] + y, { far: true, width: .012 }); ringInk(s, k, o[1] + y - h * .10); for (const q of [.25, .4, .55, .7, .85]) ringInk(s, k, o[1] + y - h * q, { width: .006, dark: .5 });
    for (let i = 0; i < 16; i++) { const a = i / 16; for (let q = i % 2 ? .13 : .27; q < .9; q += .29) s.ink(k, [[a, o[1] + y - h * q], [a + .004, o[1] + y - h * (q + .13)]], { width: .007, dark: .6 }); }
  },
  tub(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r); s.as('load', 'load'); const y = -d;
    const k = round(s, j, o, [[y + h * .06, r * .5, r * .5, { shade: .05 }], [y + h * .02, r * .98], [y, r * 1.02], [y - h * .5, r * 1.0], [y - h, r * .9]]); for (const q of [0, .22, .30, .82, .90]) ringInk(s, k, o[1] + y - h * q, { far: q === .30 }); for (let i = 0; i < 12; i++) s.ink(k, [[i / 12, o[1] + y - h * .02], [i / 12, o[1] + y - h * .98]], { width: .006, dark: .5 });
  },
  tray(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r); s.as('load', 'load'); const y = -d, t = Math.min(h, .07);
    const k = round(s, j, o, [[y - t * .35, r * .5, r * .5, { shade: .25 }], [y - t * .3, r * .9, r * .9, { shade: .2 }], [y, r], [y - t * .5, r * .97], [y - t, r * .85]]); ringInk(s, k, o[1] + y, { far: true }); ringInk(s, k, o[1] + y - t * .5, { width: .006, dark: .6 });
    if (l.goods !== false) for (let i = 0; i < 5; i++) { const a = TAU * i / 5, R = r * .5; s.as('load', 'load', .12); round(s, j, [o[0] + Math.sin(a) * R, o[1], o[2] + Math.cos(a) * R], [[y + t * .5, r * .10], [y + t * .2, r * .24], [y - t * .3, r * .24]], { n: 6, caps: 't' }); }
  },
  sack(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r * .4, 2); s.as('load', 'load'); const y = -d;
    const k = round(s, j, o, [[y + .012, r * .25], [y - h * .06, r * .55, r * .45], [y - h * .25, r * .95, r * .75], [y - h * .7, r, r * .8], [y - h * .94, r * .75, r * .6], [y - h, r * .3, r * .3]]); for (let i = 0; i < 6; i++) { const a = i / 6 + s.draw() * .06; s.ink(k, [[a, o[1] + y - h * .05], [a + .02, o[1] + y - h * .2], [a + .015, o[1] + y - h * .38]], { width: .008, dark: .65, taper: .7 }); } s.ink(k, [[-.2, o[1] + y - h * .8], [0, o[1] + y - h * .86], [.2, o[1] + y - h * .8]], { width: .007, dark: .5 });
  },
  bundle(s, l, j, o) {
    const [w, h] = l.size, r = w / 2, d = l.drop || 0; if (d > .03) hang(s, j, o, d, r * .6, 2); s.as('load', 'load'); const y = l.mid ? h / 2 : -d;
    const k = round(s, j, o, [[y, r * .4], [y - h * .12, r * .85, r * .7], [y - h * .45, r, r * .82], [y - h * .85, r * .85, r * .7], [y - h, r * .4]]); for (const q of [.3, .65]) ringInk(s, k, o[1] + y - h * q); s.ink(k, [[.02, o[1] + y - h * .05], [.03, o[1] + y - h * .5], [.02, o[1] + y - h * .95]], { width: .008, dark: .7 });
  },
  pack(s, l, j, o) {
    const [w, h] = l.size, X = o[0], Y = l.at?.[1] ?? .80, Z = l.at?.[2] ?? -.13; s.as('load', 'load');
    const k = s.loft([{ c: [X, Y + h * .5, Z], r: [w * .35, .05], b: [j] }, { c: [X, Y + h * .42, Z], r: [w * .5, .07], b: [j] }, { c: [X, Y - h * .1, Z], r: [w * .52, .075], b: [j] }, { c: [X, Y - h * .5, Z], r: [w * .45, .06], b: [j] }], { n: 8, caps: 'tb' });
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
