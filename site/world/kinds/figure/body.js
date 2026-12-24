/* People: the body and its dress, built in the painter's proportions. `person(dress)` gives a Shape (shape.js).

   What the painter does, read off the painting at six times its size, and what is done here:
     about seven heads tall, the head a full round shape, hair and caps one dark mass       head()
     the trunk a sack: wide round shoulders, cloth bagging over the belt                     top()
     sleeves full, the hand coming out small but clear, fingers a few strokes                arm()
     outlines a firm dark line of one weight that thickens at the bends                      the look's outline, not here
     folds few: at the armpit, the elbow, above the belt; pleats as rows of straight strokes strokes()

   dress = { build: { age, bulk, head }, head, beard, top, sleeves, legs, hips, belt, feet, cross, hands: { R, L }, colours, loads }
   The words each may take are in WORDS below, with what a visitor is told. */
import { Shape, ease, clamp } from './shape.js';
import { person as F } from './bones.js';
import { thingsOf } from './things.js';
const I = F.index, { pelvis, spine, chest, neck, head } = I;

/** Every word a dress may use, in both languages, and the rule in the rule book that speaks of it (null: none does). */
export const WORDS = {
  head: {
    hair: ['Dark hair, no cap to be told', '深色头发，看不出是否戴巾', 'dress-hats-stiff'], 'hair-knot': ['Hair tied in a knot', '束发成髻', 'dress-hats-stiff'], tufts: ['Hair in tufts', '头发留成小撮', 'dress-children'], cap: ['Dark cap or head cloth', '深色头巾', 'dress-qing-kerchief'],
    'headcloth-pale': ['Pale head cloth', '浅色头巾', 'dress-labourers'], 'tall-hat': ['Tall dark hat', '高筒深色头巾', 'dress-scholars'], 'round-hat': ['Round hat with a wide brim', '宽檐圆笠', 'dress-rain'], 'pointed-hat': ['Wide pointed hat', '尖顶宽笠', 'dress-rain'], 'wide-hat': ['Hat with a very wide brim', '特宽檐帽', 'dress-rain'], bald: ['Bald or bald in front', '秃顶或前额光秃', null],
  },
  top: {
    short: ['Short jacket', '短上衣', 'dress-labourers'], 'open-short': ['Short jacket, open down the front', '敞怀短上衣', 'dress-labourers'], sleeveless: ['Sleeveless jacket', '无袖短衣', 'dress-porters'], robe: ['Long robe', '长袍', 'dress-scholars'],
    'loose-robe': ['Loose wide robe', '宽松长袍', 'dress-scholars'], bare: ['Bare upper body', '赤膊', null],
  },
  sleeves: { long: ['Long sleeves', '长袖', null], wide: ['Wide sleeves', '宽袖', 'dress-scholars'], 'pushed-up': ['Sleeves pushed up', '袖子挽起', 'dress-tucked-up'], none: ['Bare arms', '光臂', null] },
  legs: { trousers: ['Long trousers', '长裤', 'dress-labourers'], 'short-trousers': ['Trousers to the knee', '及膝短裤', 'dress-labourers'], bare: ['Bare legs', '光腿', 'dress-labourers'], skirt: ['Long pleated skirt', '百褶长裙', 'dress-women'], 'under-robe': ['Trousers under the robe', '袍下长裤', 'dress-shoes'] },
  hips: { cloth: ['Cloth tied round the hips', '腰间系布', 'dress-tucked-up'], apron: ['Apron', '围裙', null], 'short-skirt': ['Short lower garment', '短下裳', 'dress-tucked-up'] },
  feet: { shoes: ['Low shoes', '低帮鞋', 'dress-shoes'], sandals: ['Straw sandals', '草鞋', 'dress-labourers'], bare: ['Bare feet', '赤脚', 'dress-boatmen'], boots: ['Boots', '靴子', 'dress-shoes'] },
};

/* which joints carry a height of the trunk */
const trunk = y => y < .53 ? [pelvis] : y < .64 ? [pelvis, spine, ease(.53, .63, y)] : y < .74 ? [spine, chest, ease(.64, .73, y)] : y < .815 ? [chest] : [chest, neck, ease(.815, .86, y)];
/* cloth below the waist: held at the waist, carried by the legs lower down; the middle hangs between the two legs */
const skirt = (a, [x, y]) => {
  const m = clamp(Math.abs(x) / .03, 0, 1), side = x < 0 ? ['thighR', 'clothR'] : ['thighL', 'clothL'];
  if (m < .5) return y > .40 ? [pelvis, x < 0 ? I.thighR : I.thighL, ease(.53, .40, y) * .5] : y > .27 ? [I.thighR, I.thighL, .5] : [I.clothR, I.clothL, .5];
  return y > .36 ? [pelvis, I[side[0]], ease(.54, .37, y)] : [I[side[0]], I[side[1]], ease(.33, .21, y)];
};
const E_ = Math.PI * 2;

export function person(dress, { id = 'p', fine = true } = {}) {
  const s = new Shape(id, fine), d = dress, B = d.build?.bulk || 1, robe = d.top === 'robe' || d.top === 'loose-robe', loose = d.top === 'loose-robe' || d.sleeves === 'wide';
  headOf(s, d); trunkOf(s, d, B, robe, loose); for (const side of ['R', 'L']) { armOf(s, d, side, B); legOf(s, d, side, B, robe); } hipsOf(s, d, B, robe); thingsOf(s, d.loads); return s;
}

/* ---- the head ---- */
function headOf(s, d) {
  const fine = s.fine;
  const k = d.build?.head || 1, H = [head], y0 = .864, Y = y => y0 + (y - y0) * k, R = (y, x, z, c = 0, more) => ({ c: [0, Y(y), c * k + .004], r: [x * k * 1.22, z * k * 1.12], b: H, ...more });
  s.as('neck', 'skin'); s.loft([{ c: [0, .885, -.004], r: [.024, .026], b: [head] }, { c: [0, .845, -.008], r: [.026, .027], b: [neck] }, { c: [0, .812, -.008], r: [.036, .034], b: [chest] }], { n: 6 });
  s.as('face', 'skin');
  const skull = s.loft([R(1.0, .012, .014, -.004), R(.988, .034, .042, -.002), R(.962, .0445, .054), R(.934, .0455, .0555), R(.908, .0425, .052, .002), R(.886, .034, .042, .006), R(.868, .017, .022, .018, { shade: .12 })], { n: 10, caps: 'tb' });
  /* nose, ears */
  const nz = .0635 * k + .004, nose = [[0, Y(.944), nz - .002], [-.0085 * k, Y(.917), nz - .004], [0, Y(.914), nz + .0125 * k], [.0085 * k, Y(.917), nz - .004]];
  if (fine) { s.sheet([nose[0], nose[1], nose[2]], H); s.sheet([nose[0], nose[2], nose[3]], H); s.sheet([nose[1], nose[3], nose[2]], H, .3); }
  if (fine) for (const x of [-1, 1]) s.loft([{ c: [x * .050 * k, Y(.948), -.004], r: [.012 * k, .010], b: H }, { c: [x * .054 * k, Y(.93), -.006], r: [.013 * k, .011], b: H }, { c: [x * .047 * k, Y(.910), -.002], r: [.012 * k, .006], b: H }], { n: 4, caps: 'tb' });
  /* the face: a few strokes, as he draws it */
  const f = (a, y) => [a, Y(y)], w = .0062 * k, q = () => s.draw() - .5, eye = q() * .006, tilt = q() * .012, wide = 1 + q() * .5, set = q() * .02;   // no two faces quite alike
  for (const x of [-1, 1]) {
    s.ink(skull, [f(x * (.055 + set), .944 + eye - tilt), f(x * (.10 + set), .949 + eye), f(x * (.15 + set), .943 + eye + tilt)], { width: w * 1.1, dark: .8, taper: .6, far: false });
    s.ink(skull, [f(x * (.06 + set), .9315 + eye - tilt * .4), f(x * (.10 + set), .934 + eye), f(x * (.14 + set), .930 + eye + tilt * .5)], { width: w * 1.35, dark: .95, far: true });
    s.ink(skull, [f(x * .075, .926), f(x * .12, .926)], { width: w * .6, dark: .45 });
  }
  s.line([[0, Y(.940), nz + .002], [-.001, Y(.920), nz + .014 * k], [-.008 * k, Y(.9155), nz + .004]], { b: H, width: w, dark: .75 });
  s.ink(skull, [f(-.065 * wide, .897 + tilt * .3), f(0, .8955), f(.065 * wide, .897 + tilt * .3)], { width: w * 1.1, dark: .8, far: true }); s.ink(skull, [f(-.03, .889), f(.03, .889)], { width: w * .7, dark: .4 });
  if (d.beard && d.beard !== 'none') {
    for (const x of [-1, 1]) s.ink(skull, [f(x * .012, .905), f(x * .06, .901), f(x * .085, .890)], { width: w * 1.8, dark: .8, taper: .7, far: true });
    if (d.beard === 'beard') { s.as('beard', 'hair'); s.loft([{ c: [0, Y(.892), .030 * k], r: [.024 * k, .018 * k], b: H }, { c: [0, Y(.872), .034 * k], r: [.022 * k, .016 * k], b: H }, { c: [0, Y(.838), .034 * k], r: [.005, .005], b: H }], { n: 6, caps: 'tb' }); }
  }
  hatOf(s, d, k, Y, R, skull);
}
function hatOf(s, d, k, Y, R, skull) {
  const H = [head], kind = d.head || 'cap', up = (front, side, back) => a => { const c = Math.cos(a); return [1, k * (c > 0 ? side + (front - side) * c * c : side + (back - side) * c * c)]; };
  const hairShell = (lo, fat = 1, colour = 'hair') => { s.as('hair', colour); return s.loft([R(1.008, .008, .010, -.008), R(1.000, .030, .036, -.008), R(.978, .046 * fat, .055 * fat, -.005), R(.955, .0495 * fat, .0585 * fat, -.005), R(.93, .0485 * fat, .057 * fat, -.007, { wave: up(...lo), shade: .1 })], { n: 10, caps: 't' }); };
  const strands = (h, n = 7) => { for (let i = 0; i < n; i++) { const a = .22 + .56 * i / (n - 1); s.ink(h, [[a, Y(1.0)], [a + .01, Y(.975)], [a + .015, Y(.945)]], { width: .005, dark: .55 }); } };
  if (kind === 'hair' || kind === 'hair-knot') {
    const h = hairShell([.040, .006, -.038]); strands(h);
    if (kind === 'hair-knot') { s.as('hair', 'hair'); s.loft([R(1.045, .010, .010, -.022), R(1.036, .021, .021, -.022), R(1.014, .023, .023, -.022), R(.998, .013, .013, -.020)], { n: 7, caps: 't' }); s.line([[-.018, Y(1.0), -.02], [0, Y(1.003), .001], [.018, Y(1.0), -.02]], { b: H, width: .008, dark: .7 }); }
  } else if (kind === 'tufts') {
    s.as('hair', 'hair'); for (const [x, z] of [[-.030, -.002], [.030, -.002], [0, -.030]]) s.loft([R(1.018, .006, .006, z).c && { c: [x * k, Y(1.018), z], r: [.006, .006], b: H }, { c: [x * k, Y(1.006), z], r: [.017 * k, .017 * k], b: H }, { c: [x * k, Y(.982), z], r: [.019 * k, .019 * k], b: H }], { n: 6, caps: 't' });
  } else if (kind === 'bald') {
    s.as('hair', 'hair'); s.loft([R(.968, .0465, .0565, -.004, { wave: a => [Math.cos(a) > .25 ? .93 : 1, 0] }), R(.945, .048, .058, -.005, { wave: a => [Math.cos(a) > .25 ? .93 : 1, 0] }), R(.92, .047, .056, -.007, { wave: a => [Math.cos(a) > .25 ? .93 : 1, -.012] })], { n: 10 });
  } else if (kind === 'cap' || kind === 'headcloth-pale') {
    /* the soft dark cloth: low over the brow, full at the back, flat on top, tied behind */
    const c = 'hat'; hairShell([.034, .0, -.034], .97); s.as('hat', c);
    const h = s.loft([R(1.008, .026, .032, -.014), R(1.006, .046, .054, -.011), R(.994, .0555, .0655, -.009), R(.974, .0550, .0650, -.007, { wave: up(.006, .002, -.006) }), R(.956, .0495, .0595, -.004, { wave: up(.012, .006, -.022), shade: .1 })], { n: 10, caps: 't' });
    s.loft([{ c: [0, Y(.968), -.061 * k], r: [.017, .012], b: H }, { c: [0, Y(.955), -.068 * k], r: [.020, .016], b: H }, { c: [0, Y(.940), -.060 * k], r: [.012, .013], b: H }], { n: 5, caps: 'tb' });
    for (const x of [-1, 1]) s.line([[x * .006, Y(.952), -.074 * k], [x * .016, Y(.935), -.078 * k], [x * .020, Y(.915), -.070 * k]], { b: H, width: .010, dark: .85, taper: .5 });
    s.ink(h, [[-.25, Y(.965)], [-.12, Y(.972)], [0, Y(.974)], [.12, Y(.972)], [.25, Y(.965)]], { width: .006, dark: .6 });
  } else if (kind === 'tall-hat') {
    hairShell([.034, .0, -.034], .97); s.as('hat', 'hat');
    const h = s.loft([R(1.036, .026, .030, -.012), R(1.040, .050, .046, -.012, { wave: a => [1, .020 * Math.sin(a) ** 2 - .006] }), R(1.015, .0535, .056, -.010), R(.985, .0535, .061, -.006), R(.960, .050, .060, -.003, { wave: up(.010, .004, -.014) })], { n: 10, caps: 't' });
    s.ink(h, [[-.25, Y(.985)], [0, Y(.992)], [.25, Y(.985)]], { width: .008, dark: .6 }); s.ink(h, [[0, Y(1.03)], [0, Y(.995)]], { width: .006, dark: .5 });
    for (const x of [-1, 1]) s.line([[x * .02, Y(.965), -.066 * k], [x * .035, Y(.94), -.075 * k], [x * .035, Y(.90), -.065 * k]], { b: H, width: .012, dark: .85, taper: .4 });
  } else {                                                // brims
    hairShell([.034, .0, -.034], .97); s.as('hat', 'hat'); const r = { 'round-hat': .125, 'pointed-hat': .125, 'wide-hat': .175 }[kind], cone = kind === 'pointed-hat';
    const h = s.loft(cone ? [R(1.075, .006, .006), R(1.02, .062, .062), R(.972, r, r), R(.966, r * .97, r * .97, 0, { shade: .4 }), R(.985, .05, .05, 0, { shade: .5 })] : [R(1.035, .020, .024), R(1.028, .044, .050), R(.996, .054, .060), R(.978, r, r * .98), R(.971, r * .97, r * .95, 0, { shade: .4 }), R(.978, .05, .055, 0, { shade: .5 })], { n: 14, caps: 't' });
    for (let i = 0; i < 16; i++) { const a = i / 16; s.ink(h, cone ? [[a, .04], [a, .24], [a, .49]] : [[a, .42], [a, .59]], { y: false, width: .005, dark: .5 }); }
    s.ink(h, Array.from({ length: 13 }, (_, i) => [i / 12, cone ? .36 : .5]), { y: false, width: .005, dark: .45 });
  }
}

/* ---- the trunk ---- */
export function trunkOf(s, d, B, robe, loose) {
  const bare = d.top === 'bare', R = (y, x, z, c = 0, more) => ({ c: [0, y, c], r: [x * B * (bare ? 1 : 1.10), z * (B * .7 + .3 * B * B) * (bare ? 1 : 1.12)], b: y < .53 ? skirt : trunk(y), ...more }), belt = d.belt || d.hips === 'cloth';
  s.as('top', bare ? 'skin' : 'top');
  let t;
  if (bare) t = s.loft([R(.846, .030, .030, -.006), R(.826, .062, .040, -.008), R(.800, .097, .052, -.006), R(.755, .094, .060, .000), R(.70, .084, .058, .002), R(.63, .074, .056, .004), R(.575, .074, .056, .004), R(.52, .080, .062)], { n: 10 });
  else {
    const f = loose ? 1.12 : 1, hem = robe ? null : d.hips === 'cloth' ? .50 : .435;
    const rings = [...(s.near ? [R(.852, .0315, .033, -.013, { wave: a => [1, -.018 * (1 + Math.cos(a)) / 2] }), R(.832, .050, .040, -.012, { wave: a => [1, -.006 * (1 + Math.cos(a)) / 2] }), R(.806, .094, .055, -.009)] : [R(.848, .036, .036, -.006), R(.830, .066, .044, -.009), R(.804, .102, .058, -.009)]), R(.76, .102 * f, .066 * f, -.002, { hang: .006 }), R(.70, .094 * f, .067 * f, .001, { hang: .01 }), R(.635, .090 * f, .068 * f, .003, { hang: .012 })];
    if (belt) rings.push(R(.600, .092 * f, .070 * f, .003, { hang: .012, shade: .1 }), R(.580, .076, .056, .001, { shade: .22 }), R(.545, .084, .064)); else rings.push(R(.58, .088 * f, .068 * f, .002));
    if (robe) rings.push(R(.47, .100 * f, .082 * f), R(.36, .104 * f, .088 * f), R(.24, .104 * f, .088 * f), R(.13, .110 * f, .094 * f, 0, { shade: .05 }), R(.055, .114 * f, .098 * f, 0, { shade: .14, wave: a => [1 + .035 * Math.sin(a * 5), .006 * Math.sin(a * 3)] }));
    else rings.push(R(.50, s.near ? .101 : .092, s.near ? .077 : .072), R(hem, s.near ? .106 : .097, s.near ? .083 : .078, 0, { shade: .1, wave: a => [1 + .03 * Math.sin(a * 5 + 1), .006 * Math.sin(a * 4)] }));
    t = s.loft(rings, { n: 12 }); close(s, rings, 8);
  }
  const lo = t.rings[t.rings.length - 1].c[1], ring = (y, o) => s.ink(t, Array.from({ length: 9 }, (_, i) => [i / 8, y]), o), r = s.draw;
  /* the line down the middle of the back that the painter gives many coats */
  if (!bare) { s.ink(t, [[.5, .835], [.497, .76], [.503, .68], [.5, belt ? .605 : .56]], { width: .007, dark: .62 }); if (robe || !belt) s.ink(t, [[.5, .55], [.505, (lo + .55) / 2], [.5, lo + .01]], { width: .007, dark: .55 }); }
  /* collar */
  if (bare) { s.ink(t, [[-.17, .80], [-.06, .79], [0, .775], [.06, .79], [.17, .80]], { width: .006, dark: .4 }); s.ink(t, [[-.14, .735], [-.07, .72], [-.01, .735]], { width: .006, dark: .5 }); s.ink(t, [[.14, .735], [.07, .72], [.01, .735]], { width: .006, dark: .5 }); s.ink(t, [[.5, .82], [.5, .70], [.5, .60]], { width: .006, dark: .5 }); for (const x of [-1, 1]) s.ink(t, [[.5 + x * .07, .79], [.5 + x * .11, .75], [.5 + x * .08, .72]], { width: .006, dark: .45 }); s.ink(t, [[0, .70], [0, .62]], { width: .005, dark: .35 }); }
  else if (d.top === 'open-short' || d.cross === 'open') {
    s.as('chest', 'skin', .05); const o = [[-.045, .838], [-.075, .79], [-.07, .72], [-.04, .65], [-.012, .60], [.012, .60], [.04, .65], [.07, .72], [.075, .79], [.045, .838]], q = o.map(([a, y]) => { const e = t.on(a, t.byY(y)); return [e.p.map((v, m) => v + e.n[m] * .003), e.b]; }), ids = q.map(([p, b]) => s.corner(p, b, .02));
    for (let i = 0; i < 4; i++) s.tris.push([ids[i], ids[i + 1], ids[8 - i]], [ids[i], ids[8 - i], ids[9 - i]]);
    s.ink(t, o.slice(0, 5), { width: .0105, dark: .85, far: true, lift: .006 }); s.ink(t, o.slice(5), { width: .0105, dark: .85, far: true, lift: .006 }); s.ink(t, o.slice(0, 5).map(([a, y]) => [a * 1.5 - .012, y]), { width: .006, dark: .6 }); s.ink(t, o.slice(5).map(([a, y]) => [a * 1.5 + .012, y]), { width: .006, dark: .6 }); s.ink(t, [[-.03, .73], [0, .715], [.03, .73]], { width: .005, dark: .4, lift: .006 });
  } else if (d.cross === 'round') { s.ink(t, [[-.3, .838], [-.15, .829], [0, .822], [.15, .829], [.3, .838]], { width: .010, dark: .8, far: true }); s.ink(t, [[-.10, .818], [-.13, .74], [-.14, .62]], { width: .007, dark: .55 }); }
  else {                                                   // left over right, as the living wear it
    s.ink(t, [[.08, .842], [.035, .80], [-.03, .745], [-.10, .69], [-.15, .64]], { width: .0105, dark: .85, far: true }); s.ink(t, [[.115, .838], [.065, .79], [0, .735], [-.07, .68], [-.13, .625]], { width: .006, dark: .6 }); s.ink(t, [[-.08, .842], [-.035, .80], [-.005, .775]], { width: .0095, dark: .8, far: true });
  }
  /* folds: armpit, above the belt, across the back */
  if (!bare) {
    for (const x of [-1, 1]) for (const back of [0, .5]) { const c = back + x * (back ? -.15 : .15), j = () => (r() - .5) * .02; s.ink(t, [[c + j(), .775 + j()], [c - x * (back ? -.045 : .045) + j(), .745 + j()], [c - x * (back ? -.07 : .07), .70 + j()]], { width: .008, dark: .7, taper: .8 }); if (r() > .35) s.ink(t, [[c + j(), .74 + j()], [c - x * (back ? -.03 : .03), .70 + j()]], { width: .007, dark: .6, taper: .8 }); }
    if (belt) { for (let i = 0; i < 9; i++) { const a = i / 9 + r() * .05; s.ink(t, [[a, .588], [a + (r() - .5) * .03, .60 + r() * .03]], { width: .007, dark: .6, taper: .8 }); s.ink(t, [[a, .572], [a + (r() - .5) * .02, .545 - r() * .03]], { width: .007, dark: .6, taper: .8 }); } }
    ring(lo + .003, { width: .0105, dark: .85, far: true });
    if (robe) for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 + (r() - .5) * .06, h = .30 + r() * .14; s.ink(t, [[a, lo + .01], [a + .01, (lo + h) / 2], [a, h]], { width: .0085, dark: .7, taper: .85 }); }
    else if (!belt) for (let i = 0; i < 5; i++) { const a = r(); s.ink(t, [[a, lo + .01], [a + .015, lo + .07]], { width: .008, dark: .6, taper: .8 }); }
  }
  if (belt && !bare) { ring(.586, { width: .009, dark: .8, far: true }); ring(.573, { width: .009, dark: .75 }); if (d.hips !== 'cloth') { const k = t.on(.03, t.byY(.578)); s.line([k.p, [k.p[0] + .012, .54, k.p[2] + .012], [k.p[0] + .008, .495, k.p[2] + .010]], { b: [pelvis], width: .012, dark: .7 }); } }
  s.trunk = t;
}

/* ---- arms and hands ---- */
export function armOf(s, d, side, B) {
  const x = side === 'L' ? 1 : -1, A = I['arm' + side], F_ = I['fore' + side], Hn = I['hand' + side], X = x * .098, bk = (.75 + .25 * B) * 1.17, kind = d.top === 'bare' || d.top === 'sleeveless' ? 'none' : d.sleeves || 'long', hand = d.hands?.[side] || 'open';
  const carry = y => y > .76 ? [chest, A, ease(.835, .78, y)] : y > .585 ? [A, F_, ease(.665, .60, y)] : y > .47 ? [F_] : [Hn], R = (y, a, z, c = 0, more) => ({ c: [X + x * (more?.out || 0), y, c - .004], r: [a * bk, z * bk], b: carry(y), ...more });
  const skin = kind === 'none', half = kind === 'pushed-up', wide = kind === 'wide', part = 'arm' + side;
  if (skin || half) {
    s.as(part, 'skin'); const from = skin ? [R(.832, .014, .016, 0, { out: -.016 }), R(.815, .030, .032, 0, { out: -.006 }), R(.775, .031, .034), R(.72, .028, .030), R(.655, .024, .025)] : [R(.66, .022, .023)];
    const a = s.loft([...from, R(.615, .024, .026), R(.575, .025, .027), R(.52, .0185, .020), R(.488, .0145, .0165)], { n: 7 }); s.ink(a, [[.5, .64], [.55, .625], [.6, .635]], { width: .006, dark: .55 });
    if (skin && d.top === 'sleeveless') { s.as(part, 'top'); const v = s.loft([R(.838, .014, .018, 0, { out: -.02 }), R(.818, .036, .040, 0, { out: -.006 }), R(.782, .040, .043)], { n: 7 }); s.ink(v, Array.from({ length: 8 }, (_, i) => [i / 7, .784]), { width: .010, dark: .85, far: true }); }
  }
  if (!skin) {
    s.as(part, 'sleeve'); const e = half ? .605 : .497, w = wide ? 1 : 0, rings = [R(.836, .014, .018, 0, { out: -.020 }), R(.818, .036, .042, 0, { out: -.006 }), R(.772, .042 + w * .004, .047 + w * .006, 0, { hang: .004 }), R(.70, .040 + w * .006, .044 + w * .010, 0, { hang: .008 })];
    if (half) rings.push(R(.645, .041, .045, 0, { hang: .008 }), R(.622, .037, .041, 0, { shade: .1 }), R(e, .039, .042, 0, { shade: .12 }));
    else rings.push(R(.635, .042 + w * .008, .045 + w * .016, 0, { hang: .008 + w * .02 }), R(.57, .035 + w * .012, .038 + w * .026, 0, { hang: .006 + w * .05 }), R(e, .031 + w * .014, .034 + w * .034, 0, { hang: .004 + w * .085, shade: .08 }));
    const a = s.loft(rings, s.near ? { n: wide ? 12 : 9, caps: 't' } : { n: 8 }), r = s.draw; s.sleeve = a;
    if (!s.near || !wide) s.ink(a, Array.from({ length: 8 }, (_, i) => [i / 7, 1]), { y: false, width: .0105, dark: .85, far: true });
    if (!half && !(s.near && wide)) { s.ink(a, Array.from({ length: 8 }, (_, i) => [i / 7, .955]), { y: false, width: .006, dark: .5 }); }
    for (const c of [.25, .75, .5]) { const j = () => (r() - .5) * .03; s.ink(a, [[c + j(), .665 + j()], [c + .07, .645 + j()], [c + .12, .655 + j()]], { width: .0075, dark: .68, taper: .7 }); if (r() > .4) s.ink(a, [[c + j(), .635 + j() * .5], [c + .08, .622]], { width: .007, dark: .6, taper: .7 }); }
    s.ink(a, [[.02, .775], [.06, .74], [.05, .70]], { width: .0075, dark: .6, taper: .8 }); if (wide) for (const c of [.42, .5, .58]) s.ink(a, [[c, .51], [c + .01, .56], [c, .60]], { width: .0075, dark: .6, taper: .8 });
    if (half) for (let i = 0; i < 5; i++) s.ink(a, [[i / 5, .612], [i / 5 + .03, .632]], { width: .007, dark: .6, taper: .7 });
  }
  /* the hand: a flat palm, thumb to the front, fingers as he draws them */
  if (hand === 'sleeve') return;
  s.as('hand' + side, 'skin'); const h = (y, a, z, c, more) => ({ c: [X + (more?.x || 0) * x, y, c], r: [a, z], b: [Hn], ...more }), g = hand === 'grip';
  if (g) {
    s.loft([h(.50, .013, .016, -.004), h(.478, .015, .021, 0), h(.455, .021, .025, .001), h(.437, .021, .022, .002), h(.426, .012, .014, .002)], { n: 6, caps: 'tb' });
    for (let i = 0; i < 3; i++) s.line([[X + x * .021, .462 - i * .009, -.010], [X + x * .012, .459 - i * .009, .024]], { b: [Hn], width: .005, dark: .6 });
  } else {
    s.loft([h(.50, .013, .016, -.004), h(.476, .013, .021, 0), h(.452, .012, .025, .001), h(.438, .010, .024, .001)], { n: 6, caps: 'tb' });
    const open = hand === 'open', fan = d.spread === side ? 1 : open ? .45 : .30, bend = open ? .006 : .010;
    for (let i = 0; i < 4; i++) { const z = -.016 + i * .0115, dz = (i - 1.5) * .010 * fan, l = [.046, .052, .054, .046][i], b = [Hn]; if (s.fine) s.loft([{ c: [X, .442, z], r: [.0062, .0062], b }, { c: [X - x * bend * .8, .442 - l * .58, z + dz * .7], r: [.0052, .0052], b }, { c: [X - x * bend * 2.6, .442 - l * .95, z + dz], r: [.0025, .0025], b }], { n: 4, caps: 'b' }); }
    if (!s.fine) s.loft([h(.445, .008, .022, .001), h(.39, .004, .018 + .008 * fan, .002)], { n: 4, caps: 'b' });
  }
  if (s.fine) s.loft([{ c: [X, .474, .016], r: [.007, .007], b: [Hn] }, { c: [X - x * .003, .455, .030], r: [.006, .006], b: [Hn] }, { c: [X - x * .006, .437, .036], r: [.003, .003], b: [Hn] }], { n: 4, caps: 'b' });
}

/** How far down the cloth over the legs reaches, on the standing body. */
export const hem = d => d.top === 'robe' || d.top === 'loose-robe' || d.legs === 'skirt' ? .055 : d.hips === 'short-skirt' ? .33 : d.hips === 'cloth' ? .415 : d.top === 'bare' ? .555 : .435;
/* Cloth that hangs is closed a little above its hem, from inside: whoever sits on the ground with the knees apart shows cloth there, not the ink of an open tube. */
const close = (s, rings, n) => { if (s.far) return; const r = rings[rings.length - 1], a = rings[rings.length - 2], t = .22, m = (u, v) => u.map((q, i) => q + (v[i] - q) * t), c = m(r.c, a.c), R = m(r.r, a.r).map(v => v * .93), b = r.b, N = s.fine ? n : 6, ids = Array.from({ length: N }, (_, i) => { const g = i / N * E_, p = [c[0] + R[0] * Math.sin(g), c[1], c[2] + R[1] * Math.cos(g)]; return s.corner(p, typeof b === 'function' ? b(g, p) : b, .34); }), p = [c[0], c[1] + .012, c[2]], mid = s.corner(p, typeof b === 'function' ? b(0, p) : b, .42); for (let i = 0; i < N; i++) s.tris.push([ids[i], mid, ids[(i + 1) % N]]); };
/* A leg is built only from a little above that hem downward, and narrower there: what cloth hides is not made, and so cannot
   come through the cloth when the leg bends (a pale knee through a dark robe looks like a hole in it). */
const fromHem = (rings, d) => {
  const cut = hem(d) + (d.top === 'bare' && !d.hips && d.legs !== 'skirt' ? 1 : .03), k = rings.findIndex(r => r.c[1] <= cut); if (k < 0) return null; if (!k) return rings; const a = rings[k - 1], b = rings[k], t = (a.c[1] - cut) / (a.c[1] - b.c[1]), m = (u, v) => u.map((q, i) => q + (v[i] - q) * t), w = m(a.r, b.r);
  return [{ ...b, c: m(a.c, b.c), r: w.map(q => q * .66), hang: 0, shade: .2, b: legAt(cut, b.side) }, ...rings.slice(k)];
};
const legAt = (y, L) => y > .33 ? [pelvis, I['thigh' + L], ease(.54, .46, y)] : y > .20 ? [I['thigh' + L], I['shin' + L], ease(.32, .225, y)] : [I['shin' + L]];

/* ---- legs and feet ---- */
export function legOf(s, d, side, B, robe) {
  const x = side === 'L' ? 1 : -1, T = I['thigh' + side], S = I['shin' + side], Ft = I['foot' + side], X = x * .052, k = (.8 + .2 * B) * 1.08, kind = d.legs || 'trousers', boots = d.feet === 'boots', part = 'leg' + side;
  const carry = y => y > .33 ? [pelvis, T, ease(.54, .46, y)] : y > .20 ? [T, S, ease(.32, .225, y)] : y > .06 ? [S] : [S, Ft, .5], R = (y, a, z, c = 0, more) => ({ c: [X + x * (more?.out || 0), y, c], r: [a * k, z * k], b: carry(y), side, ...more });
  const ink = (l, at, o) => at.every(([, y]) => y <= l.rings[0].c[1]) && s.ink(l, at, o);      // no stroke on what the cloth hides
  const cloth = kind === 'trousers' || kind === 'under-robe', short = kind === 'short-trousers', bare = kind === 'bare' || kind === 'skirt', calf = [R(.27, .0265, .029, .002), R(.215, .027, .032, -.006), R(.14, .021, .024, -.006), R(.075, .0145, .017, -.006), R(.03, .016, .019, -.004)];
  if (bare || short) { s.as(part, 'skin'); const l = s.loft(fromHem([...(bare ? [R(.53, .040, .050, 0, { out: -.010 }), R(.43, .043, .050), R(.33, .034, .037, .002)] : [R(.31, .030, .032, .002)]), ...calf], d), { n: 7 }); ink(l, [[-.10, .285], [0, .275], [.10, .285]], { width: .006, dark: .5 }); ink(l, [[.42, .24], [.40, .19], [.45, .15]], { width: .006, dark: .45, taper: .7 }); }
  if (cloth || short) {
    s.as(part, 'legs'); const rings = [...(kind === 'under-robe' ? [] : [R(.555, .040, .054, 0, { out: -.014 }), R(.48, .049, .060, 0, { out: -.002 })]), R(.38, .049, .056, .001, { hang: .004 }), R(.29, .048, .056, .002, { hang: .004 })];
    if (short) rings.push(R(.245, .047, .051, .001, { shade: .1 })); else rings.push(R(.20, .044, .049, -.002), R(.12, .043, .048, -.004), R(.062, .043, .049, -.004, { shade: .1, b: [S] }));
    const own = fromHem(rings, d), l = own && s.loft(own, { n: 8 }), r = s.draw, e = short ? .247 : .064; if (l) { s.ink(l, Array.from({ length: 8 }, (_, i) => [i / 7, e]), { width: .0105, dark: .85, far: true });
    ink(l, [[.0, .46], [.02, .38], [0, .31]], { width: .008, dark: .55, taper: .8 }); for (const c of [.35, .6]) { const j = (r() - .5) * .04; ink(l, [[c + j, .30], [c + .08, .285], [c + .13, .295]], { width: .007, dark: .6, taper: .7 }); } if (!short) { ink(l, [[.25 * x, .25], [.25 * x + .02, .16], [.25 * x, .08]], { width: .007, dark: .5, taper: .7 }); ink(l, [[.5, .10], [.6, .085], [.7, .092]], { width: .007, dark: .55 }); if (s.fine) { s.as(part, 'skin'); s.loft([R(.075, .0155, .018, -.006), R(.03, .016, .019, -.004)], { n: 6 }); } } }
  }
  /* the foot */
  const f = d.feet || 'shoes', Fz = (z, w, h, y) => ({ c: [X + x * z * .10, y, z], r: [w, h], u: [w, 0, 0], v: [0, h, 0], b: [Ft] }); s.as('foot' + side, f === 'bare' || f === 'sandals' ? 'skin' : 'shoe');
  const o = s.loft([Fz(-.040, .012, .016, .018), Fz(-.030, .020, .026, .026), Fz(.005, .022, .030, .030), Fz(.045, .026, .020, .021), Fz(.080, .027, .013, .014), Fz(.105, .013, .007, .009)], { n: 7, caps: 'tb' });
  if (boots) { s.as('foot' + side, 'shoe'); s.loft([R(.25, .036, .040, 0, { b: [S] }), R(.15, .031, .036, -.004), R(.06, .026, .031, -.004), R(.02, .024, .030, -.002, { b: [Ft] })], { n: 7 }); }
  if (f === 'shoes') { s.ink(o, [[-.22, .30], [-.12, .52], [0, .60], [.12, .52], [.22, .30]], { y: false, width: .008, dark: .8 }); s.ink(o, [[0, .60], [0, .82]], { y: false, width: .005, dark: .5 }); }
  if (f === 'sandals') { for (const t of [.42, .62]) s.ink(o, [[-.25, t], [-.1, t + .04], [.1, t + .04], [.25, t]], { y: false, width: .008, dark: .75 }); s.ink(o, [[0, .64], [0, .82]], { y: false, width: .006, dark: .65 }); }
  if (f === 'sandals' || f === 'bare') for (const a of [-.12, -.04, .04, .12]) s.ink(o, [[a, .86], [a, .97]], { y: false, width: .005, dark: .6 });
}

/* ---- what is worn round the hips ---- */
export function hipsOf(s, d, B, robe) {
  const r = s.draw, k = robe ? 1.12 : 1, R = (y, x, z, more) => ({ c: [0, y, 0], r: [x * B * k * 1.07, z * B * k * 1.09], b: skirt, ...more });
  s.as('legs', d.legs === 'bare' ? 'legs' : d.legs === 'skirt' ? 'legs' : 'legs'); if (d.top === 'bare' && !d.hips && d.legs !== 'skirt') s.loft([{ c: [0, .575, 0], r: [.064 * B, .050 * B], b: [pelvis] }, { c: [0, .50, -.004], r: [.080 * B, .060 * B], b: [pelvis] }, { c: [0, .452, -.002], r: [.060 * B, .058 * B], b: [pelvis] }, { c: [0, .43, 0], r: [.02, .03], b: [pelvis] }], { n: 8, caps: 'b' });
  if (d.legs === 'skirt') {
    s.as('legs', 'legs'); const q = s.loft([R(.595, .072, .056, { b: [pelvis] }), R(.54, .094, .076), R(.42, .108, .092), R(.28, .108, .094), R(.14, .114, .100), R(.05, .118, .104, { shade: .1, wave: a => [1 + .04 * Math.sin(a * 9), 0] })], { n: 14 });
    for (let i = 0; i < 26; i++) { const a = (i + r() * .4) / 26; s.ink(q, [[a, .575 - r() * .02], [a + (r() - .5) * .012, .32], [a + (r() - .5) * .01, .055]], { width: .008, dark: .72, far: i % 3 === 0 }); } s.ink(q, Array.from({ length: 13 }, (_, i) => [i / 12, .053]), { width: .0105, dark: .85, far: true });
  }
  if (d.hips === 'short-skirt') {
    s.as('hips', 'hips'); const own = [R(.590, .080, .062, { b: [pelvis] }), R(.52, .096, .078), R(.43, .102, .086), R(.33, .106, .090, { shade: .12, wave: a => [1 + .03 * Math.sin(a * 7), .01 * Math.sin(a * 2 + 1)] })], q = s.loft(own, { n: 12 }); close(s, own, 8);
    for (let i = 0; i < 13; i++) { const a = (i + r() * .5) / 13; s.ink(q, [[a, .56], [a + (r() - .5) * .02, .44], [a, .345 + r() * .05]], { width: .008, dark: .68, taper: .4 }); } s.ink(q, Array.from({ length: 11 }, (_, i) => [i / 10, .334]), { width: .0105, dark: .85, far: true });
  }
  if (d.hips === 'apron') {
    s.as('hips', 'hips'); const y = [.70, .60, .50, .38, .30], a = [-.17, -.09, 0, .09, .17], q = y.map((h, i) => ({ c: [0, h, .006], r: [(.098 + i * .002) * B, (.080 + i * .004) * B], b: h > .53 ? trunk(h) : skirt })), sk = { on: null };
    const ids = q.map(g => a.map(t => { const A = t * E_, p = [g.r[0] * Math.sin(A), g.c[1], g.c[2] + g.r[1] * Math.cos(A)]; return { p, b: typeof g.b === 'function' ? g.b(A, p) : g.b, n: [Math.sin(A), 0, Math.cos(A)], hang: 0 }; })), num = ids.map(l => l.map(o => s.corner(o.p, o.b)));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) s.tris.push([num[i][j], num[i + 1][j], num[i + 1][j + 1]], [num[i][j], num[i + 1][j + 1], num[i][j + 1]]);
    const up = o => ({ ...o, p: o.p.map((v, m) => v + o.n[m] * .004) }); s.line([...ids.map(l => l[0]), ...ids[4].slice(1), ...ids.map(l => l[4]).reverse(), ...ids[0].slice(1, 4).reverse(), ids[0][0]].map(up), { width: .010, dark: .85 }); s.line(ids[1].map(up), { width: .009, dark: .8 }); void sk;
  }
  if (d.hips === 'cloth') {
    /* a cloth wound and bundled: a thick uneven roll, its end hanging */
    s.as('hips', 'hips'); const a0 = r() * 6, lump = (n, m) => a => [1 + m * Math.sin(a * n + a0) + m * .6 * Math.sin(a * (n + 2) + 1.7 * a0), m * .10 * Math.sin(a * 2 + a0)];
    const q = s.loft([R(.605, .078, .060, { b: [pelvis] }), R(.590, .094, .077, { b: [pelvis], wave: lump(3, .05) }), R(.550, .110, .094, { b: [pelvis], wave: lump(3, .07) }), R(.500, .118, .102, { wave: lump(2, .08), shade: .06 }), R(.445, .118, .102, { wave: lump(3, .08), shade: .12 }), R(.415, .112, .096, { shade: .2, wave: a => [1, .025 * Math.sin(a * 2 + a0)] })], { n: 12 });
    for (let i = 0; i < 11; i++) { const a = i / 11 + r() * .05, y = .585 - r() * .03, z = .06 + r() * .10; s.ink(q, [[a, y], [a + z * .5, y - .035 - r() * .02], [a + z, y - .05 - r() * .05]], { width: .0085, dark: .75, taper: .5, far: i % 4 === 0 }); }
    s.ink(q, Array.from({ length: 11 }, (_, i) => [i / 10, .418]), { width: .0105, dark: .85, far: true }); s.ink(q, Array.from({ length: 11 }, (_, i) => [i / 10, .59]), { width: .009, dark: .8, far: true });
    const g = d.build?.knot ?? (r() > .5 ? .30 : -.30), e = q.on(g, q.byY(.56)).p, o = [e[0] * .12, 0, e[2] * .12], b = [pelvis, g > 0 ? I.thighL : I.thighR, .4];
    s.loft([{ c: [e[0], .575, e[2]], r: [.020, .016], b: [pelvis] }, { c: [e[0] + o[0], .545, e[2] + o[2]], r: [.026, .020], b: [pelvis] }, { c: [e[0] + o[0], .48, e[2] + o[2]], r: [.020, .011], b }, { c: [e[0] + o[0] * 1.3, .40, e[2] + o[2] * 1.2], r: [.027, .009], b, shade: .1 }], { n: 6, caps: 'tb' });
    s.line([[e[0] + o[0] * 1.6, .55, e[2] + o[2] + .012], [e[0] + o[0] * 1.8, .48, e[2] + o[2] + .011], [e[0] + o[0] * 1.8, .41, e[2] + o[2] * 1.2 + .010]], { b, width: .008, dark: .7 });
  }
}
