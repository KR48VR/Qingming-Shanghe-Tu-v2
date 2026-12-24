/* People for close by: a second kit, chosen for a record that says `kit: 2`. The trunk, legs and what is worn round the
   hips are those of body.js; the head, neck, hair, caps and hands are made here, at natural size.

   What strokes the painter uses, from twenty faces and twenty hands looked at eight times their size:
     1. FACE. One thin unbroken line from ear to chin. A brow is one short dark dash; an eye is one short dash, flat or
        falling a little, with a darker dab in it, never a white; the mouth is one short dash.                  (seen)
     2. NOSE AND BEARD. The nose is one hooked stroke, down the ridge and back under the tip. A beard is a soft dark
        patch round the mouth, with a few hairs pulled out of it at the chin.                                   (seen)
     3. HAND. An outline, two to four short level strokes for the fingers, the thumb a separate stroke where the hand
        is open or lies on something; a closed hand is a knot of three or four strokes.                         (seen)
   What is ours: the skull under the hair, the neck below the collar, the cheek he does not show, how fingers go round a
   pole, and which face a hidden person has.                                                                  (reading)

   Head: y0 is the chin, H one head's height: .136 of the standing body for a grown person, 1 part in 7.4. */
import { Shape, clamp, ease } from './shape.js';
import { person as F } from './bones.js';
import { trunkOf, armOf, legOf, hipsOf } from './body.js';
import { thingsOf } from './things.js';
const I = F.index, HB = [I.head], Y0 = .864, TAU = Math.PI * 2;
/** Head's height, in body lengths: grown people and children. The painter's own measure stays in the record as `painted_head`. */
export const HEAD = { grown: .136, child: .192 };
/** Standing height with that head, in body lengths. */
export const standing = age => Y0 + (HEAD[age] || HEAD.grown);

export function near(dress, { id = 'p', fine = true } = {}) {
  const s = new Shape(id, fine), d = dress, B = d.build?.bulk || 1, robe = d.top === 'robe' || d.top === 'loose-robe', loose = d.top === 'loose-robe' || d.sleeves === 'wide'; s.near = true;
  headOf(s, d); trunkOf(s, d, B, robe, loose);
  for (const side of ['R', 'L']) { armOf(s, { ...d, hands: { R: 'sleeve', L: 'sleeve' } }, side, B); handOf(s, d, side); legOf(s, d, side, B, robe); } hipsOf(s, d, B, robe); thingsOf(s, d.loads); return s;
}

/* ---- which face ---- */
/** No two alike: worked out from the person's id, their age and beard; `dress.face` in the record goes before it. */
export function faceOf(s, d) {
  const q = () => s.draw() * 2 - 1, child = d.build?.age === 'child', old = d.build?.age === 'old' || (d.beard === 'beard' && s.draw() > .45);
  return { wide: 1 + .06 * q(), jaw: 1 + .16 * q(), nose: 1 + .3 * q(), brow: .020 * q(), eye: 1 + .16 * q(), set: 1 + .10 * q(), fall: .5 * q(), mouth: 1 + .22 * q(), smile: .012 * q(), cheek: .5 + .5 * q(), old, child, ...(child ? { wide: 1.08, jaw: 1.12, nose: .6, eye: 1.15, mouth: .8, cheek: 1 } : {}), ...d.face };
}

/* ---- the skull: half width, front and back at heights from the chin (0) to the crown (1), in head heights ---- */
const SKULL = [[1, .05, .04, .10], [.975, .17, .17, .24], [.91, .275, .305, .35], [.80, .335, .385, .425], [.68, .352, .412, .445], [.585, .350, .422, .435], [.505, .338, .398, .415], [.40, .330, .404, .36], [.30, .305, .408, .27], [.19, .262, .405, .17], [.085, .195, .385, .04], [.015, .115, .335, -.10]];
const lerp = (y, k) => { let i = 0; while (i < SKULL.length - 2 && SKULL[i + 1][0] > y) i++; const a = SKULL[i], b = SKULL[i + 1], t = clamp((a[0] - y) / (a[0] - b[0]), 0, 1); return a[k] + (b[k] - a[k]) * t; };

function headOf(s, d) {
  const child = d.build?.age === 'child', H = child ? HEAD.child : HEAD.grown, f = faceOf(s, d), Y = y => Y0 + y * H, z0 = .006;
  const low = y => 1 - ease(.52, .20, y), side = y => lerp(y, 1) * f.wide * (low(y) + (1 - low(y)) * f.jaw);
  /* a place on the head: a from the front to the left, y in head heights, fat: how far out */
  const at = (a, y, fat = 1, out = 0) => { const S = Math.sin(a), C = Math.cos(a), w = side(y), fr = lerp(y, 2) + (y > .24 && y < .46 ? f.cheek * .008 : 0), bk = lerp(y, 3), sq = C > 0 ? 1 + .07 * Math.sin(2 * a) ** 2 : 1; return [S * w * H * sq * fat + S * out * H, Y(y), (C > 0 ? C * fr * sq : C * bk) * H * fat + C * out * H + z0]; };
  /* the neck: from inside the collar up under the jaw */
  s.as('neck', 'skin'); const nk = s.loft([{ c: [0, Y(.34), -.007], r: [.027, .024], b: HB }, { c: [0, .864, -.011], r: [.0275, .029], b: [I.neck, I.head, .6] }, { c: [0, .842, -.010], r: [.030, .032], b: [I.neck] }, { c: [0, .815, -.010], r: [.040, .036], b: [I.chest] }], { n: 8 });
  if (!child) for (const x of [-1, 1]) s.ink(nk, [[x * .22, .862], [x * .12, .842], [x * .05, .828]], { width: .005, dark: .4, taper: .6 });
  s.as('face', 'skin');
  const rows = SKULL.map(r => r[0]), skull = s.loft(rows.map(y => ({ f: a => at(a, y), c: [0, Y(y), z0], b: HB, shade: y < .1 ? .13 : y < .03 ? .2 : 0, keep: [.91, .68, .40, .19].includes(y) })), { n: s.fine ? 14 : 10, caps: 'tb' });
  const P = (a, y, out = .012) => at(a, y, 1, out), n = a => [Math.sin(a), 0, Math.cos(a)], ink = (pts, o) => s.line(pts.map(([a, y, out]) => ({ p: P(a, y, out), b: HB, n: n(a), hang: 0 })), { part: 'face', ...o });
  /* nose */
  const nl = (.075 + .035 * f.nose) * H, fz = y => at(0, y)[2], nr = (y, w, out, back) => { const z = fz(y); return { c: [0, Y(y), z + (out - back) / 2], r: [w * H, (out + back) / 2], b: HB, keep: true }; }, tip = [0, Y(.375), fz(.375) + nl], base = [0, Y(.325), fz(.325) + nl * .55];
  if (!s.far) s.loft([nr(.56, .012, .001, .006), nr(.47, .026, nl * .42, .006), { ...nr(.385, .044 + .010 * f.nose, nl, .006) }, nr(.340, .056 + .010 * f.nose, nl * .82, .006), { ...nr(.322, .034, nl * .45, .004), shade: .2 }], { n: s.fine ? 7 : 4, caps: 'b' });
  /* ears */
  if (s.fine) for (const x of [-1, 1]) { const e = (y, z, w, r) => ({ c: [x * (side(y) * H + w * .5), Y(y), z0 - .012 * H + z], r: [w, r], b: HB }); s.loft([e(.60, -.004, .0035, .006), e(.56, -.004, .0050, .0105), e(.46, -.002, .0045, .0095), e(.37, .002, .0030, .0045)], { n: 6, caps: 'tb' }); const X = x * (side(.5) * H + .0072); s.line([[X, Y(.44), z0 + .0055], [X + x * .001, Y(.56), z0 + .0045], [X + x * .001, Y(.585), z0 - .0055], [X, Y(.50), z0 - .0125]], { b: HB, width: .0055, dark: .6, n: [x, 0, 0], part: 'face' }); }
  /* brows, eyes, mouth: turns from the front, as angles */
  const E = .40 * f.set, w = .27 * f.eye, ey = .488, fall = .018 * f.fall;
  for (const x of [-1, 1]) {
    const c = x * E, i = c - x * w * .5, o = c + x * w * .5;
    ink([[i - x * .02, .585 + f.brow - (f.child ? 0 : fall)], [c, .612 + (f.child ? .012 : 0)], [o + x * .05, .590 - f.brow * .4 + fall]], { width: f.child ? .0055 : .0095, dark: f.child ? .5 : .85, taper: .55, far: true });
    ink([[i, ey - .004], [c - x * .015, ey + .030 * f.eye], [o, ey + .004 - fall * .6]], { width: .0088, dark: .95, far: true });        // the lid
    s.line([[c - x * .040, ey + .009], [c + x * .034, ey + .009]].map(([a, y]) => ({ p: P(a, y, .014), b: HB, n: n(a), hang: 0 })), { width: .0056 * f.eye * (f.child ? 1.4 : 1) * H / .136, dark: 1, dab: true, part: 'face' });      // the dab of the eye itself
    ink([[i + x * .035, ey - .020], [c + x * .03, ey - .029], [o - x * .02, ey - .014]], { width: .0045, dark: .42 });
    if (f.old) { ink([[o + x * .05, ey + .02], [o + x * .16, ey + .045]], { width: .004, dark: .4, taper: .6 }); ink([[o + x * .05, ey - .005], [o + x * .16, ey - .02]], { width: .004, dark: .4, taper: .6 }); ink([[c - x * .06, .43], [c + x * .08, .415]], { width: .004, dark: .38, taper: .5 }); }
    if (f.old || f.lined) ink([[x * .17, .345], [x * .25, .27], [x * .27, .215]], { width: .005, dark: .5, taper: .5 });
  }
  if (f.old || f.lined) for (const y of [.70, .745]) ink([[-.20, y], [0, y + .010], [.20, y]], { width: .004, dark: .35 });
  const side_ = f.nose > 1 ? 1 : -1, line = (pts, o) => s.line(pts, { b: HB, part: 'face', n: [0, 0, 1], ...o }), nw = (.056 + .010 * f.nose) * H;
  line([[side_ * nw * .45, Y(.50), fz(.5) + nl * .3], [side_ * nw * .72, Y(.42), fz(.42) + nl * .52], [side_ * nw * 1.02, Y(.355), fz(.35) + nl * .40], [side_ * nw * .55, Y(.322), base[2] + .001], [0, Y(.330), base[2] + nl * .28 + .001]], { width: .0070, dark: .78 }); line([[-side_ * nw * 1.02, Y(.365), fz(.35) + nl * .35], [-side_ * nw * .9, Y(.332), base[2] - nl * .1]], { width: .006, dark: .6 }); void tip;
  const m = .19 * f.mouth, my = .213; ink([[-m, my + f.smile], [-m * .4, my - .002], [0, my + .004], [m * .4, my - .002], [m, my + f.smile]], { width: .0085, dark: .85, far: true }); ink([[-m * .45, my - .040], [m * .45, my - .040]], { width: .005, dark: .38 });
  /* moustache and beard: a soft patch of hair on the skin, with hairs drawn out of it */
  if (d.beard && d.beard !== 'none') {
    for (const x of [-1, 1]) { ink([[x * .03, .285], [x * .15, .262], [x * .27, .19], [x * .29, .13]], { width: .010, dark: .82, taper: .8, far: true }); ink([[x * .04, .270], [x * .15, .243], [x * .22, .19]], { width: .007, dark: .6, taper: .8 }); }
    if (d.beard === 'beard') {
      const long = f.beard ?? .22 + .16 * s.draw(), full = f.full ?? .75; s.as('beard', 'beard');
      const edge = a => .05 + .30 * ease(.35, 1.25, Math.abs(a)), A = full * 1.22, N = s.fine ? 8 : 4, up = [], mid = [], low_ = [];
      for (let i = 0; i <= N; i++) { const a = (i / N * 2 - 1) * A, k = 1 - Math.abs(i / N * 2 - 1), q_ = Math.abs(a) / A, hi = .165 + .17 * Math.sin(Math.PI * Math.min(1, q_ * 1.05)) * (q_ > .15 ? 1 : q_ / .15) - .05 * ease(.7, 1, q_); up.push(at(a, hi, 1, .008)); mid.push(at(a, Math.max(.05, hi - .13), 1, .026)); const e = at(a * .8, .03, 1, .01); low_.push([e[0] * (.78 + .15 * (1 - k)), Y(-long * (.35 + .65 * k) * Math.min(1, k * 3) + .05 * (1 - Math.min(1, k * 3))), e[2] * (.98 - .06 * k)]); }
      const rowsB = [up, mid, low_].map(r => r.map((p, i) => s.corner(p, HB, .05 + .1 * Math.abs(i / N - .5)))); for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) s.tris.push([rowsB[r][i], rowsB[r + 1][i], rowsB[r + 1][i + 1]], [rowsB[r][i], rowsB[r + 1][i + 1], rowsB[r][i + 1]]);
      for (let i = 0; i < 9; i++) { const t = (i + .5) / 9 * N, j = Math.min(N - 1, Math.floor(t)), g = t - j, q = r => r[j].map((v, m) => v + (r[j + 1][m] - v) * g), a = q(up), b = q(mid), c = q(low_), o = p => [p[0], p[1], p[2] + .0025]; line([o(a), o(b), o([c[0] * 1.02, c[1] - .010 * H - .004 * s.draw(), c[2]])], { width: .006, dark: .6, taper: .7, part: 'beard' }); }
    }
  }
  hatOf(s, d, { H, Y, at, f, child });
}

/* ---- hair and what is worn on the head: all of it laid on the skull ---- */
function hatOf(s, d, { H, Y, at, child }) {
  const kind = d.head || 'cap', bend = (front, side, back) => a => { const c = Math.cos(a), k = c * c * Math.abs(c) ** .2; return side + ((c > 0 ? front : back) - side) * k; };
  /* a shell from the crown to a line that runs round the head: rows of [share of the way down, how far out] */
  const shell = (edge, rows, { n = 16, up = 1, caps = 't', shade = 0, wob } = {}) => s.loft(rows.map(([t, out, lift = 0, back = 0], i) => ({ f: a => { const y = up + (edge(a) - up) * t, p = at(a, Math.min(y, .985), 1, out + (wob ? wob(a, t) : 0)); return [p[0], p[1] + (Math.max(0, y - .985) + lift) * H, p[2] - back * H]; }, c: [0, Y(.8), 0], b: HB, shade: i === rows.length - 1 ? shade + .1 : shade, keep: i % 2 === 0 })), { n, caps });
  const under = (...a) => s.far ? null : shell(...a);      // hair under a hat: far off, nobody sees it
  const strand = (k, list, o) => list.forEach(q => s.ink(k, q, { y: false, width: .0055, dark: .55, taper: .4, ...o })), ends = (y, z, long, wide = .02) => { if (!s.far) for (const x of [-1, 1]) { const b = HB, p = [[x * .004, Y(y), z], [x * wide * .7, Y(y - long * .5), z - .008], [x * wide, Y(y - long), z - .001]]; s.loft(p.map((c, i) => ({ c, r: [[.004, .0035], [.0065, .003], [.0075, .002]][i], b })), { n: 5, caps: 'tb' }); } };
  const crown = [[0, .045, .035], [.12, .050, .012], [.35, .050], [.62, .045], [.85, .040], [1, .018]];
  if (kind === 'hair' || kind === 'hair-knot') {
    s.as('hair', 'hair'); const w = kind === 'hair' && d.build?.woman, k = shell(bend(.79, .50, .24), crown.map(([t, o, l]) => [t, o * (w ? 1.5 : 1), l]));
    strand(k, Array.from({ length: s.fine ? 12 : 4 }, (_, i) => { const a = .16 + .68 * i / 11; return [[a * .55 + .225, .15], [a, .5], [a + .005, .93]]; }));
    if (kind === 'hair-knot') { s.as('hair', 'hair'); const c = [0, 0, -.018]; s.loft([[1.27, .02], [1.24, .10], [1.15, .135], [1.05, .115], [.98, .075]].map(([y, r]) => ({ c: [0, Y(y), c[2]], r: [r * H, r * H], b: HB })), { n: 9, caps: 't' }); s.as('hair', 'hat'); s.loft([[1.035, .10], [1.01, .108], [.985, .098]].map(([y, r]) => ({ c: [0, Y(y), c[2]], r: [r * H, r * H], b: HB })), { n: 9 }); }
    else { /* dressed low: a broad flat coil at the back of the head */
      s.as('hair', 'hair'); const z = at(Math.PI, .55)[2], c = (y, r, back, sh) => ({ c: [0, Y(y), z - back * H], r: [r * H, r * .55 * H], b: HB, shade: sh || 0 }), q = s.loft([c(.80, .10, -.05), c(.74, .22, .0), c(.60, .275, .035), c(.46, .25, .035), c(.36, .14, .0, .1)], { n: 10, caps: 'tb' });
      strand(q, [[[.32, .3], [.42, .42], [.58, .42], [.68, .3]], [[.30, .55], [.42, .68], [.58, .68], [.70, .55]], [[.40, .15], [.5, .22], [.60, .15]]], { taper: 0 });
    }
  } else if (kind === 'tufts') {
    /* short hair on the crown and back, shaved below it, and three tied tufts */
    const patch = (cx, cy, cz, r, tall, lean) => { s.as('hair', 'hair'); const c = (y, q, l = 0) => ({ c: [cx + lean[0] * l, cy + y, cz + lean[1] * l], r: [q, q], b: HB }); s.loft([c(tall, r * .16, 1), c(tall * .86, r * .46, .9), c(tall * .55, r * .52, .55), c(tall * .32, r * .34, .3), c(tall * .16, r * .80, .1), c(-.003, r * 1.06), c(-.013, r * 1.0)], { n: 8, caps: 't' }); if (s.fine) { s.line([[cx - r * .36 + lean[0] * .3, cy + tall * .32, cz + r * .2], [cx + lean[0] * .3, cy + tall * .32, cz + r * .40], [cx + r * .36 + lean[0] * .3, cy + tall * .32, cz + r * .2]], { b: HB, width: .006, dark: .8, part: 'hair' }); } };
    s.as('hair', 'hair'); const k = shell(bend(.80, .74, .46), [[0, .055, .035], [.18, .055, .010], [.45, .048], [.75, .036], [1, .014]]); strand(k, [.3, .4, .5, .6, .7].map(a => [[a, .35], [a, .9]])); for (const x of [-1, 1]) { const e = at(x * 1.75, .80, 1, .02); patch(e[0] * .95, e[1], e[2], .027, .036, [x * .022, -.004]); } patch(0, Y(1.0), -.012, .026, .034, [0, -.008]);
  } else if (kind === 'bald') {
    s.as('hair', 'hair'); const k = s.loft([[.66, .012], [.55, .035], [.38, .035], [.24, .012]].map(([y, o]) => ({ f: a => { const c = Math.cos(a); return at(a, c > .15 ? .5 + (y - .45) * .1 : y, 1, c > .15 ? -.03 : o); }, c: [0, Y(.5), 0], b: HB, keep: true })), { n: 14 }); strand(k, [.32, .4, .5, .6, .68].map(a => [[a, .2], [a, .9]]));
  } else if (kind === 'cap' || kind === 'headcloth-pale') {
    /* the soft cloth: a band low on the brow and down to the nape, above it the cloth stands full and sinks back, tied behind */
    s.as('hair', 'hair'); under(bend(.76, .45, .20), [[.55, .012], [.80, .020], [1, .012]], { caps: '' });
    s.as('hat', 'hat'); const edge = bend(.705, .60, .40), fold = a => .012 * Math.sin(a * 3 + 1) + .008 * Math.sin(a * 5), k = shell(edge, [[0, .02, .115, .10], [.06, .05, .13, .10], [.22, .085, .12, .075], [.45, .100, .075, .04], [.64, .080, .02, .01], [.72, .052, 0], [.86, .058, 0], [1, .044, 0]], { wob: fold });
    s.ink(k, Array.from({ length: 15 }, (_, i) => [i / 14, .715]), { y: false, width: .0075, dark: .75, far: true }); strand(k, [[.06, .66, .10, .40], [.94, .66, .90, .42], [.19, .67, .24, .40], [.80, .67, .76, .42], [.42, .68, .45, .30], [.57, .68, .56, .34]].map(([a, t, b, u]) => [[a, t], [(a + b) / 2, (t + u) / 2 + .02], [b, u]]), { width: .006, dark: .6, taper: .8 });
    s.as('hat', 'hat'); const z = at(Math.PI, .52, 1, .07)[2]; if (!s.far) s.loft([{ c: [0, Y(.60), z + .002], r: [.006, .004], b: HB }, { c: [0, Y(.55), z - .004], r: [.0115, .008], b: HB }, { c: [0, Y(.49), z + .001], r: [.006, .005], b: HB }], { n: 6, caps: 'tb' }); ends(.53, z - .003, .26);
  } else if (kind === 'tall-hat') {
    s.as('hair', 'hair'); under(bend(.77, .45, .20), [[.55, .012], [.80, .020], [1, .012]], { caps: '' });
    s.as('hat', 'hat'); const top = 1.42, c = (y, w, z, more) => ({ c: [0, Y(y), -.004 - (y - .7) * .008], r: [w * H, z * H], b: HB, ...more, wave: a => [1 + .05 * Math.cos(4 * a), 0] }), k = s.loft([c(top - .02, .20, .22), c(top, .335, .36), c(top - .03, .355, .385), c(1.1, .372, .42), c(.84, .380, .452), c(.72, .372, .455, { shade: .1, wave: a => [1, -.10 * H * (1 - Math.cos(a)) / 2] })], { n: 14, caps: 't' });
    strand(k, [[[.125, .42], [.125, .75]], [[-.125, .42], [-.125, .75]], [[.375, .42], [.375, .75]], [[.625, .42], [.625, .75]]], { taper: 0, width: .0065 }); s.ink(k, Array.from({ length: 13 }, (_, i) => [i / 12, .80]), { y: false, width: .007, dark: .65 }); s.as('hat', 'hat'); ends(.60, at(Math.PI, .5, 1, .07)[2], .46, .026);
  } else {
    /* brims: a shallow crown on the head, straw laid from the middle out */
    s.as('hair', 'hair'); under(bend(.77, .45, .20), crown.map(([t, o, l]) => [t, o * .5, l])); s.as('hat', 'hat'); const r = { 'round-hat': .118, 'pointed-hat': .125, 'wide-hat': .165 }[kind], cone = kind === 'pointed-hat', y = v => Y(v);
    const c = (v, q, more) => ({ c: [0, y(v), -.002], r: [q, q], b: HB, ...more }), k = s.loft(cone ? [c(1.36, .004), c(1.22, .034), c(1.02, .078), c(.84, r), c(.815, r * .985, { shade: .3 }), c(.93, .062, { shade: .45 })] : [c(1.20, .020), c(1.17, .046), c(1.02, .062), c(.93, .070), c(.86, r), c(.835, r * .985, { shade: .3 }), c(.90, .060, { shade: .45 })], { n: 18, caps: 't' });
    for (let i = 0; i < 18; i++) s.ink(k, cone ? [[i / 18, .06], [i / 18 + .01, .30], [i / 18, .59]] : [[i / 18, .50], [i / 18 + .008, .66]], { y: false, width: .0055, dark: .5 }); for (const t of cone ? [.25, .42] : [.33, .58]) s.ink(k, Array.from({ length: 13 }, (_, i) => [i / 12, t]), { y: false, width: .0055, dark: .45 });
    for (const x of [-1, 1]) s.line([at(x * 1.3, .72, 1, .02), at(x * 1.15, .3, 1, .02), at(x * .5, .02, 1, .02)], { b: HB, width: .0055, dark: .6, part: 'hat' });
  }
  void child;
}

/* ---- hands ---- */
/** The middle of what a hand holds, on the standing body: the joints heldR and heldL. */
const GRIP = .047, FINGERS = [[.0175, .92], [.0060, 1], [-.0056, .95], [-.0168, .78]];
/** hands: { R, L }: 'open', 'rest' (laid flat on something), 'grip' (closed round something `hold` thick: its half width), 'sleeve' (hanging, hidden in the cloth). */
function handOf(s, d, side) {
  const x = side === 'L' ? 1 : -1, W = F.rest[I['hand' + side]], b = [I['hand' + side]], kind = d.hands?.[side] || 'open', k = 1, part = 'hand' + side, o = d.hold?.[side] ?? .008, grip = kind === 'grip';
  /* p(out, down, front): out is the back of the hand */
  const p = (u, v, w) => [W[0] + x * u * k, W[1] - v * k, W[2] + w * k], ring = (u, v, w, a, c, more) => ({ c: p(u, v, w), r: [a * k, c * k], b, ...more }); s.as(part, 'skin');
  const tube = (pts, r0, r1, n = 5) => { const q = pts.map((c, i) => { const A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)], t = c.map((_, m) => B[m] - A[m]), l = Math.hypot(...t) || 1, T = t.map(v => v / l), side_ = [0, 0, 1], dot = T[2], u = side_.map((v, m) => v - T[m] * dot), ul = Math.hypot(...u) || 1, U = u.map(v => v / ul), V = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]], r = (r0 + (r1 - r0) * i / (pts.length - 1)) * k; return { c, r: [r, r], u: U.map(v => v * r), v: V.map(v => v * r), b, keep: true }; }); return s.loft(q, { n, caps: 'tb' }); };
  if (grip) {
    const sh = o + .0088, R = o + .0056, on = (th, z, r = R) => p(Math.cos(th) * r, GRIP + Math.sin(th) * r, z);
    s.loft([ring(0, -.012, 0, .0125, .0155), ring(sh * .25, .006, 0, .0125, .0170), ring(sh * .75, .022, .001, .0105, .0215), ring(sh, .038, .001, .0088, .0235), ring(sh, GRIP + .004, .001, .0080, .0235)], { n: 9, caps: 'tb' });
    const long = th => Math.min(4.0, .058 / R * th);
    if (s.fine) for (const [z, l] of FINGERS) tube([0, .25, .5, .75, 1].map(t => on(.05 + long(l) * t, z)), .0058, .0050); else if (!s.far) tube([0, .5, 1].map(t => on(.05 + long(.95) * t, 0)), .0056, .005);
    if (!s.far) { const T = [[.35, .0205, .011 + o], [-.55, .0255, R + .004], [-1.55, .0275, R + .002], [-2.35, .0265, R + .0015]]; tube(s.fine ? T.map(([a, z, r]) => on(a, z, r)) : T.filter((_, i) => i !== 1).map(([a, z, r]) => on(a, z, r)), .0072, .0052); }
    if (s.fine) for (let i = 0; i < 3; i++) { const z = (FINGERS[i][0] + FINGERS[i + 1][0]) / 2; s.line([.1, .8, 1.5, 2.2].map(a => ({ p: on(Math.min(a, long(.9)), z, R + .0035), b, n: [x * Math.cos(a), -Math.sin(a), 0], hang: 0 })), { width: .006, dark: .72, part }); }
  } else {
    const rest = kind === 'rest', curl = rest ? .01 : kind === 'sleeve' ? .55 : .34, fan = d.spread === side ? 1 : kind === 'open' ? .5 : .35;
    s.loft([ring(0, -.012, 0, .0125, .0155), ring(0, .006, 0, .0118, .0170), ring(0, .022, .001, .0095, .0220), ring(0, .040, .001, .0085, .0240), ring(-.001, .055, .000, .0070, .0225)], { n: 9, caps: 'tb' });
    if (s.fine) FINGERS.forEach(([z, l], i) => { const L = .047 * l, sp = (1.5 - i) * .0045 * fan; let u = -.001, v = .051, a = curl * (.6 + .12 * i); const pts = [p(u, v, z)]; for (const seg of [.42, .33, .25]) { u -= Math.sin(a) * L * seg; v += Math.cos(a) * L * seg; a += curl * .9; pts.push(p(u, v, z + sp * pts.length)); } tube(pts, .0058, .0043); if (i < 3) { const zz = (z + FINGERS[i + 1][0]) / 2; for (const back of [1, -1]) s.line([p(back * .0068 - .001, .046, zz), p(back * .0060 - curl * .012, .072, zz + sp * .6)], { b, width: .0055, dark: .65, taper: .5, part, n: [x * back, 0, 0] }); } });
    else if (!s.far) s.loft([ring(-.001, .053, 0, .0068, .0220), ring(-.006 * curl * 3, .078, .001, .0052, .0200), ring(-.018 * curl * 3, .098, .001, .0030, .0140)], { n: 5, caps: 'b' });
    if (!s.far) tube(rest ? [p(-.001, .016, .017), p(-.002, .032, .031), p(-.002, .050, .038), p(-.002, .061, .040)] : [p(-.002, .014, .016), p(-.007, .030, .030), p(-.011, .047, .034), p(-.013, .059, .034)], .0076, .0050);
  }
  if (s.fine) s.line([p(.0128, -.002, -.012), p(.0135, -.001, 0), p(.0128, -.002, .012)], { b, width: .005, dark: .4, part, n: [x, 0, 0] });
}
void TAU;
