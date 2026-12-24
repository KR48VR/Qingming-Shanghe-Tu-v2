/* V7: no part of an animal, or of what it carries, goes through a rail, a wall, a post, a stall or a tree. The 13 animals at 0, 60 and 300 s, by the drawn surface.
     node --import ./world/checks/three_in_node.mjs world/checks/try_animals.mjs [0,60,300]
   Every edge of an animal's drawn shape is held against every built surface near it: where one passes through the other it is a fault.
   Left out: what it stands on (the deck, the ways up, the ground), ropes and shades. */
import { load } from './life_world.mjs'; import { Holds, through } from './holds.mjs';
const TIMES = (process.argv[2] || '0,60,300').split(',').map(Number), { world } = await load({ life: true }), H = new Holds(world), list = world.figures.list.filter(f => f.kind === 'beast'), F = v => v.toFixed(2);
let bad = 0, looks = 0; const rows = []; world.clock.paintedMoment(); for (const t of TIMES) { while (world.clock.t < t - 1e-6) world.clock.step(); for (const f of list) { looks++; const h = through(world, H, f); if (!h.size) continue; bad++; rows.push(`      ${f.id.slice(7)} at ${t} s: ${[...h].map(([k, v]) => `${[...v.parts].join(' and ')} through ${k} (${v.n} edges, near ${v.at.map(F).join(', ')})`).join('; ')}`); } }
console.log(`${bad ? 'FAIL' : 'pass'}  V7  ${list.length} animals at ${TIMES.join(', ')} s, ${looks} looks: some part through a rail, a wall, a post, a stall or a tree: ${bad}`); for (const r of rows) console.log(r); process.exit(bad ? 1 : 0);
