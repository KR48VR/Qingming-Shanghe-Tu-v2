/* Pass marks S1, S2, S3 and S7 of the second kit of people, worked out from its shapes: no browser.
     node --import ./world/checks/three_in_node.mjs world/checks/try_near.mjs            (S4, S5, S6: try_near_page.js) */
import fs from 'node:fs'; import path from 'node:path';
import * as B from '../src/kinds/figure/bones.js';
import { near, HEAD, standing, faceOf } from '../src/kinds/figure/near.js'; import { Shape } from '../src/kinds/figure/shape.js';
import { skinned } from '../src/kinds/figure/batch.js'; import { Figure } from '../src/kinds/figure/mover.js'; import { CORD } from '../src/kinds/figure/things.js';
const { samples } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../data/sections/bridge/figures-near.json'), 'utf8')), F = B.person, I = F.index, { sub, add, mul, dot, len, unit, qRot, qInv } = B, all = Object.values(samples).flatMap(s => s.people), by = Object.fromEntries(all.map(r => [r.id.slice(7), r]));
let bad = 0; const say = (ok, m, t) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${m}  ${t}`); }, f3 = v => v.toFixed(3);
const shape = r => near({ ...r.dress, build: r.build, loads: r.loads }, { id: r.id });

/* S1: from the shape itself: chin to the top of the skull under the hat, over sole to skull on the standing body */
for (const r of all) { const s = shape(r), y = s.p.filter((_, i) => s.part[i] === 'face').map(p => p[1]), top = Math.max(...y), chin = Math.min(...y), h = (top - chin) / top, child = r.build.age === 'child', [lo, hi] = child ? [1 / 6, 1 / 5] : [1 / 8, 1 / 7]; say(h >= lo && h <= hi, 'S1', `${r.id}: head ${f3(h)} of standing height, 1 part in ${(1 / h).toFixed(2)} (${child ? '1 in 6 to 1 in 5' : '1 in 8 to 1 in 7'}); painter's own measure kept: ${r.build.painted_head} times`); }

/* S2 */
const METRES = { 'p-043': 1.6, 'p-025': 1.5481, 'p-203': samples.C.sizes['bridge-p-203'], 'p-204': samples.C.sizes['bridge-p-204'] };
const segment = (p, a, b) => { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / dot(d, d))); return len(sub(p, add(a, mul(d, t)))); };
/* every corner, the middle of every edge and of every face of the hand */
const fineOf = (s, pts, part) => { const o = []; for (const t of s.tris) if (s.part[t[0]] === part) { const [a, b, c] = t.map(i => pts[i]); o.push(a, b, c, B.mix(a, b, .5), B.mix(b, c, .5), B.mix(c, a, .5), mul(add(add(a, b), c), 1 / 3)); } return o; };
for (const [id, side] of [['p-043', 'R'], ['p-043', 'L'], ['p-025', 'R'], ['p-025', 'L'], ['p-203', 'R'], ['p-203', 'L'], ['p-204', 'R'], ['p-204', 'L']]) {
  const r = by[id], s = shape(r), part = 'hand' + side, n = s.tris.filter(t => s.part[t[0]] === part).length, tips = parts(s, part); say(tips.length === 6, 'S2', `${id} ${side === 'R' ? 'right' : 'left'} hand, ${r.dress.hands[side]}: a palm, four fingers and a thumb (${tips.length} pieces, ${n} faces)`);
}
function parts(s, part) { const up = new Map(), find = i => { while (up.get(i) !== i) i = up.get(i); return i; }; for (const t of s.tris) if (s.part[t[0]] === part) { for (const i of t) if (!up.has(i)) up.set(i, i); up.set(find(t[0]), find(t[1])); up.set(find(t[1]), find(t[2])); } return [...new Set([...up.keys()].map(find))]; }
function gripOn(r, now, joint, drop, radius, k, what, m) {
  const s = shape(r), pts = skinned(s, now, F.rest), hand = fineOf(s, pts, 'handR'), c = now.P[I[joint]], q = now.Q[I[joint]], a = add(c, qRot(q, drop[0])), b = add(c, qRot(q, drop[1])), ax = unit(sub(b, a)), held = now.P[I.heldR], mid = add(held, qRot(now.Q[I.handR], [0, 0, 0]));
  const d = hand.map(p => segment(p, a, b) - radius), u = unit(sub(hand[0], add(a, mul(ax, dot(sub(hand[0], a), ax))))), v = B.cross(ax, u), seen = new Set(); hand.forEach((p, i) => { if (d[i] > .012) return; const w = sub(p, a); seen.add(Math.floor((Math.atan2(dot(w, v), dot(w, u)) / Math.PI * 180 + 180) / 15)); });
  const gap = Math.max(0, Math.min(...d)) * m * 100, into = Math.max(0, -Math.min(...d)) * m * 100; void k; void mid; return { gap, into, round: seen.size * 15, what };
}
{ const r = by['p-043'], fig = new Figure(r, { X: 0, Y: 0, Z: 0 }, 1.6, () => 0), y = Math.min(.125, r.loads.find(l => l.on === 'loadA').drop * .42), ends = [[0, -.012, 0], [0, -y, 0]], out = []; const t = () => out.push(gripOn(r, fig.now, 'loadA', ends, CORD, 1, 'cord', 1.6)); t();
  fig.walkTo({ X: 60, Z: 0 }); for (let i = 0; i < 240; i++) { fig.step(1 / 60, i / 60, true); if (i % 8 === 0) t(); }
  const g = Math.max(...out.map(o => o.gap)), n = Math.max(...out.map(o => o.into)), w = Math.min(...out.map(o => o.round)); say(g < 1 && n < .1 && w >= 270, 'S2', `the porter's right hand round the cords of the front basket: gap ${out[0].gap.toFixed(2)} cm as painted, at most ${g.toFixed(2)} in 4 s of walking; goes into the cord at most ${n.toFixed(2)} cm; closes round ${w} of 360 degrees`); }
{ const r = by['p-204'], now = B.place(F, B.fromRecord(F, r.pose)), o = gripOn(r, now, 'heldR', [[0, 0, -.019], [0, 0, .019]], .0066, .86, 'fold', METRES['p-204']); say(o.gap < 1 && o.into < .1 && o.round >= 270, 'S2', `the child's right hand round a fold of the robe: gap ${o.gap.toFixed(2)} cm, into it ${o.into.toFixed(2)} cm, round ${o.round} of 360 degrees`); }
{ const r = by['p-025'], R = samples.B.rail, now = B.place(F, B.fromRecord(F, r.pose)), s = shape(r), pts = skinned(s, now, F.rest), u = R.along, h = Math.hypot(u[0], u[2]), n = [u[2] / h, 0, -u[0] / h], up = unit(sub([0, 1, 0], mul(u, u[1])));
  const to = p => { const w = sub(p, R.at), a = Math.abs(dot(w, n)) - R.wide / 2, y = dot(w, up), b = Math.max(y, -y - R.tall * up[1]); return Math.max(a, b) <= 0 ? Math.max(a, b) : Math.hypot(Math.max(a, 0), Math.max(b, 0)); };
  const d = fineOf(s, pts, 'handL').map(to), gap = Math.max(0, Math.min(...d)) * 1.5481 * 100, into = Math.max(0, -Math.min(...d)) * 154.81; say(gap < 1 && into < .1, 'S2', `the leaning man's left hand on the rail: gap ${gap.toFixed(2)} cm, into it ${into.toFixed(2)} cm`);
  for (const part of ['armL', 'armR', 'top', 'chest', 'beard', 'face', 'handR']) { const q = fineOf(s, pts, part).map(to); if (q.length) console.log(`          ${part}: ${(Math.min(...q) * 154.81).toFixed(1)} cm from the rail`); }
  const skull = s.p.map((_, i) => i).filter(i => s.part[i] === 'face').map(i => pts[i]), g = Math.min(...fineOf(s, pts, 'handR').map(p => Math.min(...fineOf(s, pts, 'face').map(q => len(sub(p, q)))))) * 154.81; void skull; say(g < 1, 'S2', `his right hand at his cheek: gap ${g.toFixed(2)} cm`); }

/* S3 */
const face = r => { const s = new Shape(r.id); return faceOf(s, { ...r.dress, build: r.build }); }, A = ['p-043', 'p-025', 'p-203'].map(i => [i, face(by[i])]), keys = ['wide', 'jaw', 'nose', 'brow', 'eye', 'mouth', 'smile'];
for (const [i, a] of A.entries()) for (const b of A.slice(i + 1)) { const n = keys.filter(k => Math.abs(a[1][k] - b[1][k]) > (['brow', 'smile'].includes(k) ? .008 : .05)).length; say(n >= 4, 'S3', `${a[0]} and ${b[0]}: ${n} of ${keys.length} measures of the face differ; beard ${by[a[0]].dress.beard} and ${by[b[0]].dress.beard}; old ${!!a[1].old} and ${!!b[1].old}`); }
say(all.every(r => shape(r).strokes.filter(k => k.dab).length === 2), 'S3', 'every sample has both eyes open: a lid with the dark of the eye under it');

/* S7 */
{ let n = 0, rule = 0, ours = [], open = [], quiet = []; const OURS = /^Ours: no rule of the rule book speaks of it\./, OURS_ZH = /^这是我们自己的做法，规则书里没有谈到。/;
  for (const r of all) for (const p of r.parts) { n++; const q = p.rest, id = `${r.id.slice(7)} ${p.part}`; if (!q?.mark) open.push(id); else if (q.rule) rule++; else if (q.mark === 'uncertain' && !q.sources && OURS.test(q.why || '') && OURS_ZH.test(q.why_zh || '')) ours.push(id); else quiet.push(id); }
  say(!open.length, 'S7', `${n} parts of dress and body, unmarked: ${open.length}`);
  say(!quiet.length, 'S7', `with a rule of the rule book behind them: ${rule} of ${n}. No rule in the book speaks of the other ${n - rule}: marked uncertain and saying in both languages that they are ours ${ours.length} (${ours.join(', ') || 'none'}); not saying so: ${quiet.join(', ') || 'none'}`); }
console.log(bad ? `${bad} not passed` : 'all passed'); process.exitCode = bad ? 1 : 0; void standing; void HEAD; void qInv;
