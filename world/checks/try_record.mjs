/* V7: does the record of places (data/sections/bridge/place.json) say what is so, and is every counted tree a built tree?
   node --import ./world/checks/three_in_node.mjs world/checks/try_record.mjs
   Read from the record and the world as built; nothing is taken from the program that writes the record. */
import { load, J } from './life_world.mjs';
const { world, P, crowd } = await load(), W = world.places, S = 'world/data/sections/bridge/', rec = J(S + 'place.json'), T = rec.things, count = J(S + 'census.json').entries, ground = J('world/data/ground.json').entries; let bad = 0;
const say = (ok, s) => { console.log((ok ? 'pass' : 'FAIL') + '  V7  ' + s); if (!ok) bad++; }, list = a => a.length ? ': ' + a.slice(0, 12).join('; ') : '';
/* the eight trees */
const trees = count.filter(e => e.kind === 'tree'), lone = [], told = [];
for (const c of trees) { const g = ground.filter(e => e.kind === 'tree' && e.counted === c.id), main = g.filter(e => !e.part_of); if (!main.length) { lone.push(c.id); continue; } const near = Math.min(...main.map(e => Math.hypot(e.at[0] - c.foot[0], e.at[1] - c.foot[1]))), cut = (c.crown[1] <= 0 || c.foot[1] > 1740); if (cut && !main.every(e => e.whole?.why && e.whole.why_zh)) lone.push(c.id + ' is cut off by the edge and not completed, or not marked so'); told.push(`      ${c.id} = ${g.map(e => e.id + (e.part_of ? ' (the same tree, traced apart)' : '')).join(' + ')}; feet ${Math.round(near)} dots apart; ${cut ? 'cut off by the painting’s edge, completed as our reading' : main.some(e => e.mark === 'reading') ? 'foot hidden or beyond the stretch, a reading' : 'whole in the painting'}`); }
say(!lone.length, `${trees.length - lone.length} of ${trees.length} counted trees are matched to a built tree by name${list(lone)}`); told.forEach(t => console.log(t));
/* the record */
const none = count.filter(e => !T[e.id]).map(e => e.id), noWay = Object.keys(T).filter(k => !(T[k].moved >= 0)), noWhy = Object.keys(T).filter(k => !T[k].why?.length);
say(!none.length && !noWay.length && !noWhy.length, `${count.length} counted entries and ${Object.keys(T).length} in the record: without a line ${none.length}, without a distance ${noWay.length}, without a reason ${noWhy.length}${list([...none, ...noWay])}`);
const wrong = [];
for (const [k, v] of Object.entries(T)) {
  const d = Math.hypot(v.place[0] - v.layout[0], v.place[1] - v.layout[1]); if (Math.abs(d - v.moved) > .003) wrong.push(`${k}: ${v.moved} m written, ${d.toFixed(3)} from its own two places`);
  for (const w of v.why) {
    if (/^the near bank stays/.test(w) && v.moved > .05) wrong.push(`${k} "stays" but moved ${v.moved}`);
    if (/only this was moved/.test(w) && !(v.pushed > .05)) wrong.push(`${k} "only this was moved" but pushed ${v.pushed}`);
    if (/opens outward|comes nearer with/.test(w) && v.moved <= .05) wrong.push(`${k} "${w.slice(0, 30)}" but moved ${v.moved}`);
    if (/^(would stand in|at true size too close|keeps |the way |a boat of true size)/.test(w) && !(v.pushed > 0) ) wrong.push(`${k} "${w}" but pushed ${v.pushed}`);
    const m = w.match(/^(?:goes with|sits on) (bridge-[a-z]+-\d+)/); if (m && !T[m[1]]) wrong.push(`${k} goes with ${m[1]}, which is not there`); if (/^sits on/.test(w) && Math.hypot(v.place[0] - T[m[1]].place[0], v.place[1] - T[m[1]].place[1]) > .5) wrong.push(`${k} is not where ${m[1]} is`);
  }
  if (v.pushed > .05 && !v.why.some(w => /^(would stand|at true size|keeps|the way|the walkway|a boat of|the count sees|goes with|built as|sits on|is seated on|leans on|reaches down)/.test(w))) wrong.push(`${k} pushed ${v.pushed} without a reason`);
}
say(!wrong.length, `reasons that contradict the distance beside them: ${wrong.length}${list(wrong)}`);
/* against the world as built */
const off = []; for (const f of crowd.list) { const v = T[f.id]; if (Math.hypot(f.X - v.place[0], f.Z - v.place[1]) > .02) off.push(`${f.id} stands ${Math.hypot(f.X - v.place[0], f.Z - v.place[1]).toFixed(2)} m off`); const eased = /eased/.test(v.on), foot = W.footing(f.X, f.Z), low = f.r.on === 'bank-walkway'; if (/walkway/.test(v.on) !== low || eased && (low || Math.abs(f.Y - foot) > .05)) off.push(`${f.id} is not on ${v.on}: it stands at ${f.Y.toFixed(2)}`); }
for (const t of world.made.things) { const l = W.built(t), v = T[t.id]; if (l && Math.hypot(l.to[0] - v.place[0], l.to[2] - v.place[1]) > .02) off.push(t.id); } for (const e of world.entries) if (e.kind === 'tree' && T[e.id]) { const l = W.entry(e); if (l && Math.hypot(l.to[0] - T[e.id].place[0], l.to[2] - T[e.id].place[1]) > .02) off.push(e.id); }
say(!off.length, `${crowd.list.length} people, animals and loads and ${world.made.things.length} things stand in the world where the record says, and on what it says: ${off.length} do not${list(off)}`);
process.exit(bad ? 1 : 0);
