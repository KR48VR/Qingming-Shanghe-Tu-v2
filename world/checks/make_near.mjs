/* The three samples of the second kit of people (src/kinds/figure/near.js): writes data/sections/bridge/figures-near.json.

     node --import ./world/checks/three_in_node.mjs world/checks/make_near.mjs

   Each sample is the person's own record from figures.json with natural head, `painted_head` kept, a face, and hands put
   to what they hold. What is changed and why stands beside each. figures.json itself is not touched. */
import fs from 'node:fs'; import path from 'node:path';
import * as B from '../src/kinds/figure/bones.js';
import { grasp, rest } from '../src/kinds/figure/grasp.js';
import { near, HEAD, standing } from '../src/kinds/figure/near.js';
import { skinned } from '../src/kinds/figure/batch.js';
import { CORD } from '../src/kinds/figure/things.js';
const DIR = path.join(import.meta.dirname, '../data/sections/bridge/'), J = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), all = new Map(J('figures.json').figures.map(r => [r.id, r])), F = B.person, I = F.index, { add, sub, mul, qRot, qTurn, unit, dot, len } = B;
const r3 = v => v.map(q => +q.toFixed(4));
function take(id, dress, build = {}) {
  const r = structuredClone(all.get('bridge-' + id)); delete r.fit; delete r.differs_from_count; delete r.pose_note; const age = r.build.age;
  r.kit = 2; r.build = { ...r.build, painted_head: r.build.head, head: +(HEAD[age] || HEAD.grown).toFixed(4), ...build }; Object.assign(r.dress, dress); return r;
}
const poseOf = r => { const p = B.fromRecord(F, r.pose); return { p, now: B.place(F, p) }; };
/* hands need finer turns than a tenth of a degree: kept to a thousandth */
const keep = (r, p) => { const t = B.toRecord(F, p, 3); r.pose = { ...r.pose, at: t.at, turn: t.turn }; };


/* ---- A: the porter ---- */
const a = take('p-043', { hands: { R: 'grip', L: 'loose' }, hold: { R: CORD }, face: { wide: 1.05, jaw: 1.12, nose: 1.15, brow: -.012, fall: .2, lined: true, smile: -.010, set: 1.02 } });
/* He draws the front end of the pole higher than the back one. The first kit made all of that by running the pole across him
   (26 degrees); here it is half that and a tilt, and the right shoulder comes forward under it, so that the painted hand on
   the cords of the front basket can be there: before, it fell 9 cm short. */
{ const [bk, fw] = [.493, .345], yaw = 15, tilt = 7, at = [-.190, .8270, .010], S = Math.sin(yaw * B.RAD) * Math.cos(tilt * B.RAD), C = Math.cos(yaw * B.RAD) * Math.cos(tilt * B.RAD), U = Math.sin(tilt * B.RAD), end = t => r3([at[0] + S * t, at[1] + U * t, at[2] + C * t]); a.loads.find(l => l.on === 'pole').len = [bk, fw];
  a.pose.carry = { pole: { at, turn: [-tilt, yaw, 0] }, loadB: { at: end(-bk), turn: [0, 0, 0] }, loadA: { at: end(fw), turn: [0, 0, 0] } }; Object.assign(a.pose.turn, { spine: [7, 11, 0], chest: [8, 13, 0], neck: [-6, -12, 0], head: [-3, -14, 1] });
  const { p, now } = poseOf(a); a.grips = { R: { on: 'loadA', drop: .088, elbow: [-.35, -.9, -.2] } }; console.log('porter: hand falls short by', grasp(F, p, now, 'R', { at: add(end(fw), [0, -.088, 0]), along: [0, 1, 0], elbow: a.grips.R.elbow }).toFixed(4));
  p.q[I.armL] = qTurn([14, 0, 11]); p.q[I.foreL] = qTurn([-22, -8, 0]); keep(a, p); }

/* ---- B: at the rail. The rail as built (kinds/bridge.js, near fence), measured from where the man stands, in his lengths ---- */
const b = take('p-025', { hands: { R: 'rest', L: 'rest' }, face: { wide: 1.07, jaw: 1.05, nose: .85, smile: .030, brow: .014, eye: .95, beard: .30, full: .8, cheek: 1 }, beard: 'beard' }, { age: 'old' });
const rail = { at: [-.3008, .8820, .4965], along: r3(unit([.302, -.203, -.376])), wide: .064, tall: .054, long: [-.62, .95], posts: [-.52, .02, .56], bars: [-.13, -.205, -.28, -.355] };
rail.foot = rail.posts.map(t => +(rail.at[1] + rail.along[1] * t - .60).toFixed(4));
{ const u = rail.along, h = Math.hypot(u[0], u[2]), inn = [u[2] / h, 0, -u[0] / h], top = t => add(rail.at, mul(u, t)), up = unit(sub([0, 1, 0], mul(u, u[1])));       // inn: from the rail toward the man
  b.pose.at = r3([-.128, .500, -.086]); b.parts.find(p => p.part === 'head').colour = '#54483f'; b.set_back = 'He stands about 15 cm further from the rail than in the first kit, where his chest went through it.';
  b.pose.turn = { ...b.pose.turn, pelvis: [15, 8, 0], spine: [15, 6, 0], chest: [14, 7, -3], neck: [0, -12, 0], head: [-20, -24, 6], thighR: [-24, -8, -2], shinR: [14, 0, 0], footR: [-5, 0, 0], thighL: [-19, 8, 4], shinL: [10, 0, 0], footL: [-6, 0, 0] };
  const { p, now } = poseOf(b), S = s => now.P[I['arm' + s]], reachTo = (s, lift, far) => { let best = null; for (let t = -.4; t < .95; t += .002) { const e = add(add(top(t), mul(up, lift)), mul(inn, far)), d = Math.abs(len(sub(e, S(s))) - len(F.step[I['fore' + s]])); if (!best || d < best.d - 1e-4) best = { d, t, e }; } return best; };
  b.debug = { S: [S('R'), S('L')], head: now.P[I.head], R: reachTo('R', .035, .0) };
  /* the right elbow stands on the rail, the fingers at the cheek, as painted; the left hand lies over the rail, further down it */
  const cheek = add(now.P[I.head], qRot(now.Q[I.head], [-.044, .030, .036])), out = unit(qRot(now.Q[I.head], [-.85, 0, .5]));
  const e = reachTo('R', .036, 0); rest(F, p, now, 'R', { at: add(cheek, mul(out, -.0030)), up: out, fingers: qRot(now.Q[I.head], [0, 1, -.15]), elbow: sub(e.e, S('R')), on: .075 });
  const t = .45, at = add(top(t), mul(inn, .012)); b.lay = { t, at: r3(at), up: r3(up) }; rest(F, p, now, 'L', { at, up, fingers: add(mul(inn, -1), mul(u, -.75)), elbow: [.95, .30, -.4], on: .034 }); keep(b, p);
}
b.rail = rail;

/* ---- C: the long-robed adult, and the child with a hand in the robe ---- */
const c = take('p-203', { hands: { R: 'open', L: 'loose' }, face: { wide: .97, jaw: .90, nose: .95, eye: 1.05, mouth: .85, brow: .004, fall: .35, smile: .004, cheek: .7 } }, { woman: true }), d = take('p-204', { hands: { R: 'grip', L: 'loose' }, hold: { R: .0068 }, face: { smile: .01 } });
const size = { c: 1.6322, d: .9267 / (standing('child')) }, off = [-.4185, 0, .0620];                // metres, from the painting: where the child stands beside the robe
{ const { p, now } = poseOf(c); p.q[I.foreR] = qTurn([-96, 10, 0]); p.q[I.handR] = qTurn([-18, 0, 0]); keep(c, p); void now; }
{ const { now: big } = poseOf(c), H = B.qYaw(c.facing * B.RAD), h = B.qYaw(d.facing * B.RAD), s = near({ ...c.dress, build: c.build }, { id: c.id }), pts = skinned(s, big, F.rest).map(v => mul(qRot(H, v), size.c)), toChild = v => qRot(B.qInv(h), mul(sub(v, off), 1 / size.d));
  const robe = s.tris.filter(t => s.part[t[0]] === 'top').map(t => t.map(i => toChild(pts[i]))), { p, now } = poseOf(d), S = now.P[I.armR]; let best = null;
  for (const t of robe) { for (const [u, v] of [[.33, .33], [.2, .6], [.6, .2], [.2, .2]]) { const m = add(add(mul(t[0], 1 - u - v), mul(t[1], u)), mul(t[2], v)), q = len(sub(m, S)) + Math.abs(m[1] - (S[1] - .05)) * 1.5 + Math.max(0, -m[2]) * 1.5; if (!best || q < best.q) best = { q, m, t }; } }
  const n0 = unit(B.cross(sub(best.t[1], best.t[0]), sub(best.t[2], best.t[0]))), n = dot(n0, sub(S, best.m)) < 0 ? mul(n0, -1) : n0, at = add(best.m, mul(n, .016)); const short = grasp(F, p, now, 'R', { at, along: unit(sub([0, 1, 0], mul(n, n[1]))), elbow: [-.4, -.9, 0] });
  d.fold = { at: r3(at), out: r3(n) }; console.log('child: reaches the robe', { far: len(sub(best.m, S)).toFixed(3), short: short.toFixed(4) }); keep(d, p); }
const out = { about: 'Three samples of the second kit of people (src/kinds/figure/near.js), for judging on figures.html?show=samples; made by checks/make_near.mjs from figures.json. build.head is the height of the head as built, in body lengths; build.painted_head is the painter’s own measure, kept and not built. The live world does not use this file yet.',
  strokes: { looked_at: { faces: ['p-164', 'p-136', 'p-172', 'p-161', 'p-176', 'p-207', 'p-194', 'p-153', 'p-190', 'p-104', 'p-113', 'p-093', 'p-058', 'p-045', 'p-086', 'p-182', 'p-037', 'p-174', 'p-149', 'p-196'], hands: ['p-160', 'p-172', 'p-164', 'p-207', 'p-194', 'p-190', 'p-026', 'p-136', 'p-161', 'p-153', 'p-150', 'p-143', 'p-203', 'p-058', 'p-065', 'p-176', 'p-184', 'p-109', 'p-052', 'p-018'], at: 'eight times their size' },
    lines: [{ mark: 'seen', en: 'Face: one thin unbroken line from ear to chin. A brow is one short dark dash. An eye is one short dash with a darker dab in it, never a white. The mouth is one short dash.', zh: '脸：从耳到颏一条细而不断的线。眉是一笔短而深的横画；眼是一笔短横，中间一点更浓，从不画眼白；口是一笔短横。' }, { mark: 'seen', en: 'Nose and beard: the nose is one hooked stroke, down the ridge and back under the tip. A beard is a soft dark patch round the mouth, with a few hairs drawn out of it at the chin.', zh: '鼻与须：鼻是一笔带钩的线，沿鼻梁而下，回到鼻尖之下；须是口周一片淡墨，颏下抽出几根须丝。' }, { mark: 'seen', en: 'Hands: an outline, with two to four short level strokes for the fingers. The thumb is a stroke of its own where the hand is open or lies on something. A closed hand is a knot of three or four strokes.', zh: '手：一圈轮廓，里面两到四笔短横为手指；手张开或搭在物上时，拇指另作一笔；握拳则是三四笔攒在一处。' }],
    ours: { mark: 'reading', en: 'The skull under the hair, the neck below the collar, the cheek he does not show, how fingers go round a pole, and the face of anyone he hides.', zh: '发下的头骨、领口里的颈、画中看不到的半边脸、手指如何握住担子，以及被遮住的人长什么样，都是我们的解读。' } },
  samples: { A: { people: [a] }, B: { people: [b], rail }, C: { people: [c, d], sizes: { [c.id]: size.c, [d.id]: +size.d.toFixed(4) }, off: { [d.id]: off } } } };
/* where the rule book is silent, the part says so itself: ours, and no rule behind it */
for (const q of Object.values(out.samples)) for (const r of q.people) for (const { rest: w } of r.parts) if (!w.rule && !w.sources) { w.mark = 'uncertain'; w.why = `Ours: no rule of the rule book speaks of it. ${w.why}`; w.why_zh = `这是我们自己的做法，规则书里没有谈到。${w.why_zh}`; }
delete b.debug; for (const q of Object.values(out.samples)) for (const r of q.people) delete r.rail;
fs.writeFileSync(DIR + 'figures-near.json', JSON.stringify(out, null, 1) + '\n'); console.log('figures-near.json written');
