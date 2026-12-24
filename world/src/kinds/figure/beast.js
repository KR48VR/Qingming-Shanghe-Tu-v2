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
/** Rings square to the way a full sack lies: each row is [out to the side, up, half thickness, half length along the animal]; `side` turns it over. */
function hung(rows, side, z, b, keep) {
  return rows.map(([q, y, th, long], i, L) => { const A = L[Math.max(0, i - 1)], B = L[Math.min(L.length - 1, i + 1)], d = [B[0] - A[0], B[1] - A[1]], n = Math.hypot(...d); return { c: [side * q, y, z(i)], r: [th, long], u: [-side * d[1] / n * th, d[0] / n * th, 0], v: [0, 0, side * long], b, keep: keep(i) }; });      // turned over it would be inside out, dark and without its outline: so the ring runs the other way too
}
function gearOf(s, loads, bw, bh, body) {
  const L = [I.load], ring = (z, o) => s.ink(body, Array.from({ length: 11 }, (_, i) => [i / 10, z]), { y: false, width: .018, dark: .8, lift: .012, ...o }); void L;
  for (const l of loads) {
    /* two full sacks of pale cloth, their gathered necks tied together over the spine (bridge-a-07): each hangs down the flank from its neck, slack
       at the top, heavy at the bottom, one a little ahead of the other; the folds run out from the tie */
    if (l === 'sacks') {
      const b = [I.load], tie = 1.075;
      for (const x of [-1, 1]) {
        s.as('load', 'load'); const z = -.09 + x * .035, w = bw - .185, k = s.loft(hung([[.026, tie, .026, .030], [.066, tie + .018, .038, .054], [.132 + w, tie - .018, .074, .118], [.206 + w, tie - .110, .112, .196], [.252 + w, tie - .230, .140, .254], [.264 + w, tie - .355, .144, .268], [.248 + w, tie - .460, .110, .220], [.222 + w, tie - .515, .052, .124]], x, i => z + x * .012 * i, b, i => [2, 3, 5, 6].includes(i)), { n: 12, caps: 'tb', full: true });
        for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 + (s.draw() - .5) * .04, e = .56 + s.draw() * .22; s.ink(k, [[a, .13], [a + .010, .34], [a + .026, e]], { y: false, width: .015, dark: .80, taper: .6, far: i % 3 === 0 }); }
        for (const [a, q, d] of [[.06, .80, .05], [.24, .86, .04], [.44, .78, .05], [.62, .85, .04], [.82, .80, .05]]) s.ink(k, [[a, q], [a + .06, q + d], [a + .13, q + d * .3]], { y: false, width: .012, dark: .6, taper: .7 });      // it sags into the bottom
      }
      s.as('load', 'cloth'); s.loft([{ c: [-.044, tie + .004, -.09], r: [.036, .042] }, { c: [0, tie + .012, -.09], r: [.027, .031] }, { c: [.044, tie + .004, -.09], r: [.036, .042] }].map(r => ({ ...r, u: [0, r.r[0], 0], v: [0, 0, r.r[1]], b })), { n: 7, caps: 'tb' });
      for (const z of [-.105, -.075]) s.line([[-.012, tie - .02, z], [0, tie + .046, z], [.012, tie - .02, z]], { b, width: .013, dark: .85, part: 'load' });
    }
    /* one long full sack laid across, so heavy that both ends bend down the flanks; each end is gathered, tied, and its loose cloth stands out below the cord (bridge-a-09) */
    if (l === 'sack-across') {
      const b = [I.load], half = [[.75, .605, .062, .070], [.742, .640, .034, .038], [.728, .690, .070, .080], [.692, .775, .150, .170], [.610, .900, .208, .238], [.470, 1.030, .242, .274], [.250, 1.125, .256, .286]], whole = [...half.map(([q, ...r]) => [-q, ...r]), [0, 1.150, .256, .286], ...half.slice().reverse()]; s.as('load', 'load');
      const k = s.loft(hung(whole, 1, () => -.06, b, i => [1, 3, 4, 5, 7, 9, 10, 11, 13].includes(i)), { n: 13, caps: 'tb', full: true });
      for (const e of [0, 1]) for (let i = 0; i < 11; i++) { const a = (i + .5) / 11, t = v => e ? 1 - v : v; s.ink(k, [[a, t(.075)], [a + .012, t(.15)], [a + .018, t(.22 + s.draw() * .10)]], { y: false, width: .014, dark: .74, taper: .75, far: i % 3 === 0 }); }
      for (const a of [.12, .40, .62, .88]) s.ink(k, [[a, .40], [a + .015, .5], [a, .60]], { y: false, width: .010, dark: .45, taper: .7 });
      for (const x of [-1, 1]) { s.as('load', 'cloth'); for (const d of [0, .014]) s.line(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * TAU; return [x * (.742 + .040 * Math.cos(a)), .640 + d + .010 * Math.cos(a) * -1, -.06 + .044 * Math.sin(a)]; }), { b, width: .015, dark: .88, part: 'load' }); for (const z of [-.040, -.014, .014, .040]) s.line([[x * .780, .632, -.06 + z * .7], [x * .806, .585, -.06 + z * 1.4]], { b, width: .013, dark: .78, taper: .4, part: 'load' }); }
    }
    if (l === 'saddle-cloth' || l === 'saddle') {
      s.as('load', 'cloth'); const z = l === 'saddle' ? [-.20, .12] : [-.30, .22], a = l === 'saddle' ? .13 : .30, A = [-1, -.6, -.25, 0, .25, .6, 1], r = l === 'saddle' ? 1.16 : 1.07, p = q => A.map(t => { const w = t * a * TAU; return [Math.sin(w) * bw * r * 1.04, .775 + Math.cos(w) * bh * r * 1.02 - (Math.abs(t) > .9 && l !== 'saddle' ? .05 : 0), q]; }), P = p(z[0]), Q = p(z[1]), M = p((z[0] + z[1]) / 2);
      const id = [P, M, Q].map(R => R.map(c => s.corner(c, [I.pelvis, I.chest, .5]))); for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) s.tris.push([id[i][j], id[i + 1][j], id[i + 1][j + 1]], [id[i][j], id[i + 1][j + 1], id[i][j + 1]]); s.line([...P, ...Q.reverse(), P[0]], { b: [I.pelvis, I.chest, .5], width: .014, dark: .8, part: 'load' });
      if (l === 'saddle') { s.as('load', 'cloth', .2); for (const q of z) s.loft([{ c: [0, 1.08, q], r: [.05, .02], b: [I.pelvis, I.chest, .5] }, { c: [0, 1.02, q], r: [.10, .035], b: [I.pelvis, I.chest, .5] }, { c: [0, .96, q], r: [.12, .03], b: [I.pelvis, I.chest, .5] }], { n: 7, caps: 't' }); }
    }
    if (l === 'collar') { ring(.80, { width: .034 }); ring(.84, { width: .022 }); ring(.42); }
    if (l === 'breeching') { s.as('load', 'cloth'); for (const x of [-1, 1]) { s.ink(body, [[x * .05, .34], [x * .13, .20], [x * .24, .09]], { y: false, width: .020, dark: .8, lift: .010 }); s.ink(body, [[x * .24, .09], [x * .25, .30], [x * .23, .45]], { y: false, width: .020, dark: .8, lift: .010 }); } s.ink(body, [[-.24, .09], [-.35, .06]], { y: false, width: .02, dark: .8, lift: .01 }); }
  }
}
