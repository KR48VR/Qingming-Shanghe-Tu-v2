/* Animals: donkey, mule, horse, ox, pig and dog, on one four-legged skeleton (bones.js). 1 is the height at the withers.
   dress = { kind, colours, loads: ['sacks' | 'sack-across' | 'saddle-cloth' | 'saddle' | 'collar' | 'breeching'] } */
import { Shape, ease } from './shape.js';
import { beast as F } from './bones.js';
const I = F.index, TAU = Math.PI * 2;
export const BEASTS = { donkey: ['Donkey', '驴'], mule: ['Mule', '骡'], horse: ['Horse', '马'], ox: ['Ox', '牛'], pig: ['Pig', '猪'], dog: ['Dog', '狗'] };
export const GEAR = { sacks: ['Sacks on both sides', '两侧驮袋', 'carts-packs'], 'sack-across': ['A long sack laid across', '横驮的长袋', 'carts-packs'], 'saddle-cloth': ['Saddle cloth', '鞍褥', null], saddle: ['Saddle', '鞍', null], collar: ['Collar for pulling', '套具', null], breeching: ['Straps round the hindquarters', '后鞧', null] };
/* how each kind differs: barrel [width, height], neck and leg thickness, head [length, depth], ear length, mane, low head */
const KIND = {
  donkey: { barrel: [.185, .225], neck: 1, leg: 1, head: [.36, .092], ear: .22, mane: 1, tail: 'tuft' }, mule: { barrel: [.185, .22], neck: 1.05, leg: 1, head: [.36, .092], ear: .17, mane: 1, tail: 'full' },
  horse: { barrel: [.19, .23], neck: 1.15, leg: .95, head: [.36, .092], ear: .08, mane: 1.5, tail: 'full' }, ox: { barrel: [.25, .29], low: .06, neck: 1.5, leg: 1.35, head: [.36, .125], ear: .08, mane: 0, tail: 'tuft', horns: 1 },
  pig: { barrel: [.30, .35], low: .20, neck: 2.2, leg: 1.35, head: [.44, .16], ear: .16, mane: 0, tail: 'thin' }, dog: { barrel: [.16, .20], neck: 1.0, leg: .9, head: [.30, .085], ear: .10, mane: 0, tail: 'thin' },
};
const back = z => z < -.18 ? [I.pelvis] : z < .16 ? [I.pelvis, I.chest, ease(-.18, .14, z)] : z < .36 ? [I.chest] : [I.chest, I.neck, ease(.34, .52, z)];

export function beast(dress, { id = 'a', fine = true } = {}) {
  const s = new Shape(id, fine); s.beast = true; const k = KIND[dress.kind] || KIND.donkey, [bw, bh] = k.barrel, dy = k.low || 0, R = (z, y, w, h, more) => ({ c: [0, y - dy, z], r: [w, h], u: [w, 0, 0], v: [0, h, 0], b: back(z), ...more });
  s.as('body', 'body');
  const body = s.loft([R(-.66, .84, bw * .30, bh * .35), R(-.62, .82, bw * .72, bh * .72), R(-.50, .815, bw * .98, bh * .95), R(-.32, .80, bw * .98, bh * .93), R(-.10, .775, bw * 1.04, bh * 1.03), R(.12, .775, bw * 1.0, bh * 1.02), R(.30, .795, bw * .90, bh * .98), R(.44, .82, bw * .66, bh * .78), R(.50, .84, bw * .36, bh * .42)], { n: 10, caps: 'tb' });
  s.ink(body, [[.18, .12], [.27, .20], [.33, .28]], { y: false, width: .012, dark: .55, taper: .7 }); s.ink(body, [[-.18, .12], [-.27, .20], [-.33, .28]], { y: false, width: .012, dark: .55, taper: .7 }); s.ink(body, [[.20, .80], [.28, .77], [.33, .72]], { y: false, width: .012, dark: .55, taper: .7 }); s.ink(body, [[-.20, .80], [-.28, .77], [-.33, .72]], { y: false, width: .012, dark: .55, taper: .7 });
  /* neck and head */
  const slope = (p, q, t, w, h, b, more) => { const d = [0, q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[1], d[2]), v = [0, d[2] / l * h, -d[1] / l * h]; return { c: [0, p[1] + d[1] * t, p[2] + d[2] * t], r: [w, h], u: [w, 0, 0], v, b, ...more }; };
  const n0 = [0, .84, .34], n1 = [0, 1.19, .70], g = k.neck; s.as('neck', 'body');
  const neck = s.loft([slope(n0, n1, 0, .11 * g, .17 * g, [I.chest, I.neck, .3]), slope(n0, n1, .35, .085 * g, .135 * g, [I.neck]), slope(n0, n1, .70, .066 * g, .105 * g, [I.neck]), slope(n0, n1, 1.02, .058 * g, .085 * g, [I.neck, I.head, .6])], { n: 8, caps: 'b' });
  if (k.mane) { s.as('mane', 'mane'); s.loft([slope(n0, n1, .02, .020, .16 * g, [I.chest, I.neck, .5]), slope(n0, n1, .35, .026 * k.mane, .165 * g, [I.neck]), slope(n0, n1, .75, .026 * k.mane, .14 * g, [I.neck]), slope(n0, n1, 1.10, .020, .10 * g, [I.neck, I.head, .7])], { n: 6, caps: 'tb' }); for (let i = 0; i < 9; i++) for (const x of [-.09, .09]) s.ink(neck, [[x, .06 + i * .1], [x * 1.9, .02 + i * .1]], { y: false, width: .011, dark: .7, taper: .6 }); }
  const [hl, hd] = k.head, h0 = [0, 1.20, .68], a = -.75, h1 = [0, 1.20 + Math.sin(a) * hl, .68 + Math.cos(a) * hl], H = [I.head]; s.as('head', 'body');
  const head = s.loft([slope(h0, h1, -.16, .045, .055, H), slope(h0, h1, 0, .066, hd, H), slope(h0, h1, .28, .064, hd * .98, H), slope(h0, h1, .60, .044, hd * .70, H), slope(h0, h1, .88, .043, hd * .60, H, { shade: dress.kind === 'donkey' ? -.1 : .15 }), slope(h0, h1, 1, .028, hd * .36, H, { shade: .15 })], { n: 8, caps: 'tb' });
  for (const x of [-1, 1]) { s.ink(head, [[x * .13, .30], [x * .17, .36], [x * .14, .42]], { y: false, width: .016, dark: .95, far: true }); s.ink(head, [[x * .16, .86], [x * .19, .90]], { y: false, width: .014, dark: .9 }); s.ink(head, [[x * .33, .80], [x * .28, .93]], { y: false, width: .010, dark: .7 }); s.ink(head, [[x * .30, .28], [x * .36, .42], [x * .42, .30]], { y: false, width: .010, dark: .5 }); }
  s.as('head', 'mane'); for (const x of [-1, 1]) s.loft([{ c: [x * .034, 1.24, .655], r: [.018, .016], b: H }, { c: [x * .052, 1.24 + k.ear * .5, .64], r: [.024, .013], b: H }, { c: [x * .062, 1.24 + k.ear, .635], r: [.004, .004], b: H }].reverse(), { n: 5, caps: 'tb' });
  if (k.horns) { s.as('head', 'load'); for (const x of [-1, 1]) s.loft([{ c: [x * .17, 1.55, .72], r: [.006, .006], b: H }, { c: [x * .22, 1.42, .66], r: [.020, .020], b: H }, { c: [x * .17, 1.31, .64], r: [.028, .028], b: H }, { c: [x * .05, 1.25, .66], r: [.032, .032], b: H }], { n: 5, caps: 'tb' }); }
  /* legs */
  for (const [n, x, z, hind] of [['fr', -1, .34, 0], ['fl', 1, .34, 0], ['hr', -1, -.46, 1], ['hl', 1, -.46, 1]]) {
    const T = I[n + 'Top'], K = I[n + 'Knee'], Hf = I[n + 'Hoof'], up = I[hind ? 'pelvis' : 'chest'], w = k.leg, X = x * .10; s.as(n, 'body');
    const r = (y, q, d, dz, b, more) => ({ c: [X, y, z + dz], r: [q * w, d * w], b, ...more });
    const l = s.loft(hind ? [r(.90, .05, .10, .0, [up]), r(.78, .080, .145, -.005, [up, T, .6]), r(.62, .058, .095, -.02, [T]), r(.48, .034, .052, -.052, [T, K, .25]), r(.42, .028, .040, -.062, [T, K, .75]), r(.24, .021, .026, -.040, [K]), r(.10, .023, .027, -.022, [K, Hf, .5])]
      : [r(.86, .05, .085, .0, [up]), r(.74, .062, .095, 0, [up, T, .5]), r(.58, .044, .058, .002, [T]), r(.40, .030, .034, .005, [T, K, .3]), r(.34, .029, .033, .006, [T, K, .8]), r(.20, .020, .023, .002, [K]), r(.10, .023, .027, 0, [K, Hf, .5])], { n: 7 });
    s.ink(l, [[-.1, .66], [0, .68], [.1, .66]], { y: false, width: .010, dark: .55 }); s.as(n, 'mane'); s.loft([r(.10, .023, .026, hind ? -.022 : 0, [Hf]), r(.055, .026, .032, hind ? -.012 : .008, [Hf]), r(.0, .032, .042, hind ? -.008 : .014, [Hf])], { n: 6, caps: 'b' });
  }
  /* tail */
  s.as('tail', k.tail === 'full' ? 'mane' : 'body'); const tl = k.tail === 'full' ? 1 : .55; s.loft([{ c: [0, .93, -.62], r: [.020, .020], b: [I.tail] }, { c: [0, .84, -.66], r: [.035 * tl, .030 * tl], b: [I.tail] }, { c: [0, .66, -.68], r: [.045 * tl, .035 * tl], b: [I.tail, I.tailEnd, .5] }, { c: [0, .46, -.68], r: [(k.tail === 'thin' ? .012 : .040), .030], b: [I.tailEnd] }, { c: [0, .34, -.68], r: [.006, .006], b: [I.tailEnd] }], { n: 6, caps: 'tb' });
  gearOf(s, dress.loads || [], bw, bh, body); return s;
}
function gearOf(s, loads, bw, bh, body) {
  const L = [I.load], ring = (z, o) => s.ink(body, Array.from({ length: 11 }, (_, i) => [i / 10, z]), { y: false, width: .018, dark: .8, lift: .012, ...o }); void L;
  for (const l of loads) {
    if (l === 'sacks') for (const x of [-1, 1]) {
      s.as('load', 'load'); const X = x * (bw + .10), k = s.loft([[-.40, .03, .04], [-.35, .10, .13], [-.18, .145, .20], [.04, .15, .21], [.20, .11, .14], [.26, .03, .04]].map(([z, w, h]) => ({ c: [X, .90, z], r: [w, h], u: [w, 0, 0], v: [0, h, 0], b: [I.load] })), { n: 9, caps: 'tb' });
      for (let i = 0; i < 6; i++) { const a = i / 6; s.ink(k, [[a, .06], [a + .03, .25], [a + .02, .42]], { y: false, width: .012, dark: .6, taper: .7 }); } for (const t of [.38, .62]) s.ink(k, Array.from({ length: 9 }, (_, i) => [i / 8, t]), { y: false, width: .012, dark: .7 });
    }
    if (l === 'sack-across') { s.as('load', 'load'); const k = s.loft([[-.82, .03, .02], [-.76, .17, .18], [-.48, .26, .28], [0, .24, .27], [.48, .26, .28], [.76, .17, .18], [.82, .03, .02]].map(([x, h, d], i) => { const y = 1.16 - Math.abs(x) * .40; return { c: [x, y, -.06], r: [h, d], u: [0, h, 0], v: [0, 0, d], b: [I.load] }; }), { n: 10, caps: 'tb' }); for (let i = 0; i < 5; i++) { s.ink(k, [[.1 + i * .16, .06], [.12 + i * .16, .2], [.11 + i * .16, .32]], { y: false, width: .013, dark: .6, taper: .7 }); s.ink(k, [[.1 + i * .16, .94], [.12 + i * .16, .8], [.11 + i * .16, .68]], { y: false, width: .013, dark: .6, taper: .7 }); } }
    if (l === 'saddle-cloth' || l === 'saddle') {
      s.as('load', 'cloth'); const z = l === 'saddle' ? [-.20, .12] : [-.30, .22], a = l === 'saddle' ? .13 : .30, A = [-1, -.6, -.25, 0, .25, .6, 1], r = l === 'saddle' ? 1.16 : 1.07, p = q => A.map(t => { const w = t * a * TAU; return [Math.sin(w) * bw * r * 1.04, .775 + Math.cos(w) * bh * r * 1.02 - (Math.abs(t) > .9 && l !== 'saddle' ? .05 : 0), q]; }), P = p(z[0]), Q = p(z[1]), M = p((z[0] + z[1]) / 2);
      const id = [P, M, Q].map(R => R.map(c => s.corner(c, [I.pelvis, I.chest, .5]))); for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) s.tris.push([id[i][j], id[i + 1][j], id[i + 1][j + 1]], [id[i][j], id[i + 1][j + 1], id[i][j + 1]]); s.line([...P, ...Q.reverse(), P[0]], { b: [I.pelvis, I.chest, .5], width: .014, dark: .8, part: 'load' });
      if (l === 'saddle') { s.as('load', 'cloth', .2); for (const q of z) s.loft([{ c: [0, 1.08, q], r: [.05, .02], b: [I.pelvis, I.chest, .5] }, { c: [0, 1.02, q], r: [.10, .035], b: [I.pelvis, I.chest, .5] }, { c: [0, .96, q], r: [.12, .03], b: [I.pelvis, I.chest, .5] }], { n: 7, caps: 't' }); }
    }
    if (l === 'collar') { ring(.80, { width: .034 }); ring(.84, { width: .022 }); ring(.42); }
    if (l === 'breeching') { s.as('load', 'cloth'); for (const x of [-1, 1]) { s.ink(body, [[x * .05, .34], [x * .13, .20], [x * .24, .09]], { y: false, width: .020, dark: .8, lift: .010 }); s.ink(body, [[x * .24, .09], [x * .25, .30], [x * .23, .45]], { y: false, width: .020, dark: .8, lift: .010 }); } s.ink(body, [[-.24, .09], [-.35, .06]], { y: false, width: .02, dark: .8, lift: .01 }); }
  }
}
