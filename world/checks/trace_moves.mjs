/* Where everybody is, which way they face and what their body does, at 0, 60 and 300 s in the built world: to hold one build against another when only words were to change.
     node --import ./world/checks/three_in_node.mjs world/checks/trace_moves.mjs out.json            writes the trace
     node --import ./world/checks/three_in_node.mjs world/checks/trace_moves.mjs out.json old.json   and holds it against an older one: fails where anyone differs */
import fs from 'node:fs'; import { load } from './life_world.mjs';
const [out, old] = process.argv.slice(2), { world, crowd } = await load({ life: true }), trace = {}; world.clock.paintedMoment();
for (const t of [0, 60, 300]) { while (world.clock.t < t - 1e-6) world.clock.step(); trace[t] = Object.fromEntries(crowd.list.map(f => [f.id, [f.X, f.Y, f.Z, f.heading, f.size, f.doing, [...f.now.Q].reduce((n, q) => n + [...(q.length ? q : [q])].reduce((a, b) => a + +b, 0), 0)]])); }
fs.writeFileSync(out, JSON.stringify(trace)); if (!old) { console.log(`${crowd.list.length} figures and things traced`); process.exit(0); }
const was = JSON.parse(fs.readFileSync(old, 'utf8')); let bad = 0; for (const t of Object.keys(trace)) { const ids = new Set([...Object.keys(trace[t]), ...Object.keys(was[t])]), diff = [...ids].filter(i => JSON.stringify(trace[t][i]) !== JSON.stringify(was[t][i])); bad += diff.length; console.log(`${diff.length ? 'FAIL' : 'pass'}  X8  at ${t} s: ${ids.size} figures and things, place, heading, size, deed and joints; different ${diff.length} ${diff.slice(0, 20).map(i => i.slice(7)).join(', ')}`); }
process.exit(bad ? 1 : 0);
