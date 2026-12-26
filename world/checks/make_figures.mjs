/* Writes world/data/sections/bridge/figures.json: every person and animal of the count that is not doubtful, with its
   fitted pose, build, dress, loads, place and marks.   node world/checks/make_figures.mjs [id ...]
   Run it again whenever painter.json, the marks or the fit change. */
import fs from 'node:fs'; import path from 'node:path';
import { fitOne, fitBeast, carried, startView, readJson, ROOT, toRecord } from './fit_figures.mjs';
import { person as F, beast as FB, qTurn } from '../src/kinds/figure/bones.js';
import { WORDS } from '../src/kinds/figure/body.js'; import { THINGS, VEHICLES } from '../src/kinds/figure/things.js'; import { BEASTS, GEAR } from '../src/kinds/figure/beast.js';
startView();
const DIR = 'world/data/sections/bridge/', census = readJson(DIR + 'census.json'), marks = readJson(DIR + 'figure-marks.json').marks, sources = new Set(readJson('content/sources.json').map(s => s.id));
const rules = Object.fromEntries(['dress', 'street', 'carts-and-animals', 'boats'].flatMap(b => readJson(`world/data/rules/${b}.json`).rules.map(r => [r.id, { book: b, ids: [...new Set(r.sources.map(s => s.id))].filter(i => sources.has(i)) }])));
/* where a figure is built facing more than 60 degrees from what the count says: what was read in the painting instead */
const DIFFERS = {
  "bridge-p-001": "The count says facing away-left with the back mostly turned; brow and eye marks show, so the face is built turned to us and down to the left.",
  "bridge-p-003": "The count gives left, for the body. The body is built going left and the face turned part of the way to us, as it is painted.",
  "bridge-p-020": "The count gives right, for the feet and the front knee. Hips and legs are built going right; the head is tipped over and, with the chest, turned part of the way to us, as it is painted.",
  "bridge-p-114": "The count gives left, for the walk. Hips and legs are built walking left; the face is turned part of the way to us, as it is painted."
};
const only = process.argv.slice(2), figures = [], left = [], NONE = 'Nothing read so far tells it; the plainest form that joins what is seen.';

/** The mark for what the painting does not show of a part: from a rule where one speaks, else a plain reason. */
function rest(rule, why) { const r = rule && rules[rule]; if (rule && !r) throw new Error('no rule ' + rule); return r && r.ids.length ? { mark: 'reading', rule, sources: r.ids } : { mark: 'uncertain', why: why || NONE }; }
const SEEN = { mark: 'seen', sources: ['dpm-record'] };
const SPREAD = { 'bridge-p-052': 'R' };      // whose fingers he draws spread: the hand of the arm flung out
/* Whose back is to us while the head is turned, so that some of the face shows after all: each looked at in the painting, and named by what shows. */
const SIDE_FACE = {
  'bridge-p-028': ['An ear and a cheek; the eyes and mouth are turned away', '一只耳朵和一边脸颊；眉眼和嘴都背着我们'], 'bridge-p-105': ['Side of the face, turned to the left', '转向左边的侧脸'], 'bridge-p-107': ['Side of the face, turned to the right', '转向右边的侧脸'], 'bridge-p-112': ['Side of the face, turned to the right', '转向右边的侧脸'],
  'bridge-p-122': ['Side of the face, turned to the right, with a beard', '转向右边的侧脸，有须'], 'bridge-p-130': ['Side of the face, turned to the left, with a beard', '转向左边的侧脸，有须'],
  'bridge-p-140': ['Side of the face, turned to the right', '转向右边的侧脸'], 'bridge-p-155': ['Side of the face, turned to the right, with a beard', '转向右边的侧脸，有须'], 'bridge-p-191': ['An ear and the side of the face, turned to the right', '一只耳朵和转向右边的侧脸'], 'bridge-p-203': ['One cheek; the eyes and mouth are turned away', '一边脸颊；眉眼和嘴都背着我们'],
};
/* Of whom something pale shows where a face would be, and no more can be told. */
const PATCH = 'A pale patch shows where the face would be, and nothing of a face can be told in it; this one is a plain one, made in the painter’s manner.';
const NO_FACE = { 'bridge-p-017': PATCH, 'bridge-p-024': PATCH, 'bridge-p-129': 'Whether a face shows beside the hair cannot be told; this one is a plain one, made in the painter’s manner.' };
/* What someone holds that is only guessed from a stroke or two: not listed as seen. */
const MAYBE = { 'bridge-p-150': { stick: ['Short stick', '短棍', 'Only a short dark stroke shows at the hand; whether it is a stick cannot be told.'] }, 'bridge-p-158': { basket: ["Basket", '筐', 'The end of the pole is hidden there; whose basket it is cannot be told.'] }, 'bridge-p-208': { fan: ["Round fan", '团扇', 'A round ribbed thing with a tassel shows at the hand; whether it is a fan cannot be told.'] }, 'bridge-p-072': { pack: ["Load on the back", '背负之物', 'A tall brown shape stands up behind the shoulders; whether it is a load cannot be told.'] }, 'bridge-p-082': { bundle: ["Bundle", '包裹', 'A slatted or striped thing slopes down there; how it is carried, and by whom, cannot be told.'] } };
const SECOND = 'Left of the big wheel, under the shafts, a smaller curved line shows; whether it is a second wheel cannot be told.';
function dressOf(m, e) {
  const d = m.dress, S = new Set(m.seen_parts), parts = [], put = (part, type, seen, words, rule, colour, why) => parts.push({ part, type, seen: !!seen, ...(colour && { colour }), en: words[0], zh: words[1], rest: rest(rule, why) });
  const c = m.colours, w = (k, t) => WORDS[k][t] || (() => { throw new Error(`${e.id}: no word for ${k} ${t}`); })(), headSeen = S.has('head');
  put('head', d.head, headSeen, w('head', d.head), w('head', d.head)[2], c.head, headSeen ? 'Its far side is carried round from the side that is painted.' : NONE);
  put('face', d.beard && d.beard !== 'none' ? d.beard : 'plain', S.has('face'), SIDE_FACE[e.id] || (d.beard === 'beard' ? ['Face, with a beard', '面部，有须'] : d.beard === 'moustache' ? ['Face, with a moustache', '面部，有髭'] : ['Face', '面部']), null, c.skin, S.has('face') ? 'What the painter does not show of the face is made to match what he shows.' : NO_FACE[e.id] || 'The painter shows this person from behind or hidden; the face is a plain one, made in his manner.');
  put('top', d.top, S.has('torso'), w('top', d.top), w('top', d.top)[2], d.top === 'bare' ? c.skin : c.top); if (d.top !== 'bare') parts.at(-1).seam = rest('dress-back-seam');
  const arms = d.top === 'bare' || d.top === 'sleeveless' ? 'none' : d.sleeves; put('armR', arms, S.has('armR'), w('sleeves', arms), w('sleeves', arms)[2], c.top); put('armL', arms, S.has('armL'), w('sleeves', arms), w('sleeves', arms)[2], c.top);
  put('hands', m.hands.R + '/' + m.hands.L, S.has('handR') || S.has('handL'), ['Hands', '双手'], null, c.skin, 'A hidden hand is made like a seen one.');
  const legs = d.legs === 'under-robe' && d.top !== 'robe' && d.top !== 'loose-robe' ? 'trousers' : d.legs; put('legs', legs, S.has('legR') || S.has('legL'), w('legs', legs), w('legs', legs)[2], c.legs || (legs === 'under-robe' ? null : c.top));
  if (d.hips && d.hips !== 'none') put('hips', d.hips, S.has('hips'), w('hips', d.hips), w('hips', d.hips)[2], c.hips || c.legs || c.top);
  put('feet', d.feet, S.has('footR') || S.has('footL'), w('feet', d.feet), w('feet', d.feet)[2]);
  return { parts, legs, arms };
}
/* Two sitters of whom he shows only the head and the back, over an awning or a stall: the free fit made their unseen legs too straight for a seat. The head, trunk and arms stay as
   fitted; the thighs lie along the seat they have, `thigh` degrees forward of hanging, the shins hang `back` degrees behind upright: p-155's feet on the rung of the high stool, p-170's just off the ground,
   as both sit when time runs. A reading. */
const SAT = { 'bridge-p-155': { thigh: 76, back: 4 }, 'bridge-p-170': { thigh: 76, back: 6 } };
/* Set back a little on their own feet, in body lengths: upright, p-133 would have a shin in the stool of p-129 (.045 is 6 cm; the legs are hidden in the painting). */
const BACK = { 'bridge-p-133': .045 };
const round = v => +v.toFixed(2);
for (const e of census.entries) {
  if (e.kind !== 'person' && e.kind !== 'animal') continue; if (only.length && !only.includes(e.id.slice(7))) continue;
  if (e.clear === 'doubtful') { left.push({ id: e.id, why: 'Marked doubtful in the count: not built until someone decides.', zh: '清点中标为存疑，未定之前不做。' }); continue; }
  const m = marks[e.id]; if (['bridge-p-065', 'bridge-p-067'].includes(e.id)) m.withBridge = true; if (e.id === 'bridge-p-161') m.setDown = true; if (!m) throw new Error('no marks for ' + e.id);
  if (e.kind === 'person') {
    const child = e.size === 'child' || e.id === 'bridge-p-057', f = fitOne(m, e, { child }), c = carried(m, f), { parts, legs, arms } = dressOf(m, e), rec = toRecord(F, { at: f.pose.at, q: f.pose.q });
    const home = [f.pose.at[0], f.pose.at[2]], a = -f.facing * Math.PI / 180, x = Math.cos(a) * home[0] + Math.sin(a) * home[1], z = -Math.sin(a) * home[0] + Math.cos(a) * home[1]; rec.at = [x, f.pose.at[1], z].map(v => +v.toFixed(4)); { const t = f.v, q = [t[4], 0, t[5]]; if (q.some(v => Math.abs(v) > .05)) rec.turn.pelvis = q.map(v => +v.toFixed(1)); else delete rec.turn.pelvis; }
    if (BACK[e.id]) rec.at[2] = +(rec.at[2] - BACK[e.id]).toFixed(4);
    if (SAT[e.id]) { const { thigh: t, back: u } = SAT[e.id], w = rec.turn.pelvis?.[0] || 0; for (const [k, x] of [['R', -1], ['L', 1]]) { rec.turn['thigh' + k] = [+(-t - w).toFixed(1), x * 5, x * 3]; rec.turn['shin' + k] = [t + u, 0, 0]; rec.turn['foot' + k] = [-u, 0, 0]; } }
    Object.assign(rec.turn, c.turn); if (Object.keys(c.carry).length) rec.carry = c.carry;
    const seat = /^animal:/.test(e.on);
    figures.push({ id: e.id, kind: 'person', on: e.on, foot: f.ground.map(round), dots: round(f.H), facing: +f.facing.toFixed(1), posture: e.posture, build: { age: child ? 'child' : 'grown', bulk: m.bulk || 1, head: +f.head.toFixed(3) }, pose: rec,
      dress: { head: m.dress.head, beard: m.dress.beard || 'none', top: m.dress.top, sleeves: arms, legs, hips: m.dress.hips === 'none' ? null : m.dress.hips, belt: !!m.dress.belt, feet: m.dress.feet, cross: m.dress.cross, hands: m.hands, ...(SPREAD[e.id] && { spread: SPREAD[e.id] }) },
      parts: [...parts, ...c.loads.map(l => { const q = MAYBE[e.id]?.[l.type]; return q ? { part: 'load', type: l.type, seen: false, en: q[0], zh: q[1], rest: rest(null, q[2]) } : { part: 'load', type: l.type, seen: true, en: THINGS[l.type][0], zh: THINGS[l.type][1], rest: rest(THINGS[l.type][2]) }; })], ...(c.loads.length && { loads: c.loads }), ...(c.left.length && { not_drawn: c.left }), with: e.with, ...(seat && { rides: e.on.slice(7) }), ...(DIFFERS[e.id] && { differs_from_count: DIFFERS[e.id] }), sure: m.sure, pose_note: m.note, fit: { head_off: round(f.miss), cost: Math.round(f.cost) } });
  } else {
    const f = fitBeast(m, e), rec = toRecord(FB, f.pose), t = f.v, a = -f.facing * Math.PI / 180, [px, , pz] = f.pose.at; rec.at = [Math.cos(a) * px + Math.sin(a) * pz, f.pose.at[1], -Math.sin(a) * px + Math.cos(a) * pz].map(v => +v.toFixed(4)); if (Math.abs(t[4]) > .05) rec.turn.pelvis = [+t[4].toFixed(1), 0, 0]; else delete rec.turn.pelvis;
    const S = new Set(m.seen_parts), P = (part, en, zh, seen, why) => ({ part, seen, en, zh, rest: { mark: 'reading', why } }), like = 'Carried over from the side the painter shows, on the ordinary build of the animal.';
    figures.push({ id: e.id, kind: 'animal', animal: e.animal, told: { use: e.use, use_zh: e.use_zh, seen: e.seen, seen_zh: e.seen_zh, ...(e.kind_doubt && { doubt: e.kind_doubt }) }, on: /^bridge-a-0[2-8]$/.test(e.id) && !['bridge-a-02', 'bridge-a-04'].includes(e.id) || e.id === 'bridge-a-10' ? 'bridge' : 'ground', foot: f.ground.map(round), dots: round(f.H), facing: +f.facing.toFixed(1), pose: rec, loads: [...new Set(m.loads.map(l => l.type))],
      parts: [P('body', 'Body', '身体', S.has('body'), like), P('neck', 'Neck and mane', '颈与鬃', S.has('neck'), like), P('head', 'Head', '头', S.has('head'), like), P('legs', 'Legs', '腿', ['fr', 'fl', 'hr', 'hl'].some(n => S.has(n)), like), P('tail', 'Tail', '尾', S.has('tail'), like), ...[...new Set(m.loads.map(l => l.type))].map(l => ({ part: 'load', type: l, seen: true, en: GEAR[l][0], zh: GEAR[l][1], rest: rest(GEAR[l][2]) }))], colours: m.colours, seen_legs: ['fr', 'fl', 'hr', 'hl'].filter(n => S.has(n)), name: BEASTS[e.animal], with: e.with, sure: m.sure, pose_note: m.note, fit: { cost: Math.round(f.cost) } });
  }
}
if (only.length) { console.log(JSON.stringify(figures, null, 1)); process.exit(); }
/* the chair and the barrows, which their people hold; size from those people */
const size = ids => figures.filter(f => ids.includes(f.id)).reduce((s, f, _, a) => s + f.dots / a.length, 0), things = [['bridge-v-02', 'chair', 152, ['bridge-p-118', 'bridge-p-138']], ['bridge-v-01', 'barrow', -86, ['bridge-p-027']], ['bridge-v-03', 'barrow', -48, ['bridge-p-165']]].map(([id, type, facing, by]) => {
  const e = census.entries.find(c => c.id === id), w = VEHICLES[type]; return { id, kind: 'thing', type, on: type === 'chair' ? 'bridge' : 'ground', foot: e.foot, dots: round(size(by)), facing, by, name: w, parts: [{ part: 'body', seen: true, en: w[0], zh: w[1], rest: rest(w[2]) }, ...(type === 'barrow' ? [{ part: 'wheel', seen: true, en: 'Big wheel', zh: '大轮子', rest: rest(w[2]) }, { part: 'load', seen: true, en: 'Load beside the wheel', zh: '轮旁的货物', rest: rest(w[2]) }] : []), ...(id === 'bridge-v-01' ? [{ part: 'wheel-2', seen: false, en: 'A second wheel', zh: '第二只轮子', rest: rest(null, SECOND) }] : [])] };
});
const out = { about: 'Every person and animal of the bridge stretch at the painted moment. foot: the painting dot of the ground under the figure (a rider: the seat). dots: how many painting dots one body length covers there. facing: degrees, 0 toward the painter, 90 to the right of the picture, -90 left, 180 away. pose: joint angles, see world/src/kinds/figure/bones.js. parts: what is worn and carried; `seen` parts are marked seen where they face the painter inside the box of the count, and everything else of them carries `rest`.', seen: SEEN, made_by: 'world/checks/make_figures.mjs from figure-marks.json', left_out: left, figures, things };
{ const c = path.join(ROOT, DIR, 'figure-crew.json'); if (fs.existsSync(c)) { const crew = JSON.parse(fs.readFileSync(c, 'utf8')).crew; for (const r of out.figures) if (crew[r.id]) r.aboard = crew[r.id]; } }      // what bears the crew of the boat in trouble: make_crew.mjs
{ const { putChinese } = await import('./figure_words_zh.mjs'); putChinese(out, JSON.parse(fs.readFileSync(path.join(ROOT, DIR, 'census.json'), 'utf8'))); }
fs.writeFileSync(path.join(ROOT, DIR, 'figures.json'), JSON.stringify(out).replace(/\{"id"/g, '\n{"id"') + '\n');
const r = figures.filter(f => f.kind === 'person').map(f => f.fit.head_off).sort((a, b) => a - b); console.log(`${figures.length} figures, ${left.length} left out; head off by ${r[r.length >> 1]} dots in the middle, ${r.at(-1)} at worst`); void qTurn;
