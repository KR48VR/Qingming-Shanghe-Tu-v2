/* V9: the world put by and set back (life/keep.js), as for a visitor who goes into the painter's view and comes back out.
     node --import ./world/checks/three_in_node.mjs world/checks/try_keep.mjs [seconds, 420]
   The same mark as B1 (every place, turn and joint, the boat, the cards' steps), and the clock's own account with every list of numbers; and then both worlds go on for a minute, the one that went in and one that never did. */
import { createHash } from 'node:crypto'; import { load } from './life_world.mjs';
const T = +process.argv[2] || 420, F = v => v.toFixed(3); let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  V9  ${s}`); };
const mark = q => createHash('sha256').update(JSON.stringify([q.crowd.list.map(f => [f.id, f.X, f.Y, f.Z, f.heading, f.size, f.doing, f.pose.at, f.pose.q, f.now.P, f.now.Q]), q.world.moving.state(), q.life.boat.state(), q.life.people.state(), q.world.clock.state()])).digest('hex').slice(0, 16);
const a = await load({ life: true }), b = await load({ life: true }), run = (q, s) => { for (let i = Math.round(s * 30); i > 0; i--) q.world.clock.step(); };
for (const at of [45, 85, T]) {      // the mast coming down, the boat under the bridge, and long after
  for (const q of [a, b]) run(q, at - q.world.clock.t); const same = mark(a) === mark(b), was = mark(a); let s = performance.now(); const kept = a.life.keep(), t0 = performance.now() - s; a.world.clock.paintedMoment(); const zero = a.crowd.list.every(f => f.isPainted()); run(a, 20); a.world.clock.paintedMoment();
  s = performance.now(); a.life.back(kept); const t1 = performance.now() - s, now = mark(a); run(a, 60); run(b, 60); const later = [mark(a), mark(b)];
  say(same && zero && was === now && later[0] === later[1], `at ${at} s: before ${was}, back again ${now}; put by in ${F(t0 / 1000)} s, set back in ${F(t1 / 1000)} s (${kept.all.size} things); a minute on, ${later[0]} and, never having gone in, ${later[1]}; all as painted in between: ${zero}`);
}
const s = performance.now(); a.world.clock.paintedMoment(); run(a, T); console.log(`note      run again step by step, as the page does it now: ${F((performance.now() - s) / 1000)} s`);
process.exit(bad ? 1 : 0);
