/* F3: every load that a person or an animal carries: what it is built as, and how thick it is in its thinnest direction.
     node --import ./world/checks/three_in_node.mjs world/checks/try_loads.mjs */
import { load } from './life_world.mjs'; import { Shape } from '../src/kinds/figure/shape.js'; import { thingsOf, THINGS, vehicle } from '../src/kinds/figure/things.js'; import { beast, GEAR } from '../src/kinds/figure/beast.js';
const { crowd } = await load(), DIRS = []; for (let i = 0; i < 400; i++) { const y = 1 - (i + .5) / 200, a = i * 2.39996, r = Math.sqrt(1 - y * y); DIRS.push([r * Math.cos(a), y, r * Math.sin(a)]); }
const thin = pts => Math.min(...DIRS.map(d => { let lo = 1e9, hi = -1e9; for (const p of pts) { const q = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; lo = Math.min(lo, q); hi = Math.max(hi, q); } return hi - lo; }));
/* what is held as a tool or shown thin by the painter: not a load that must have a body */
const FREE = { 'shoulder-pole': 'a pole', 'boat-pole': 'a pole', 'chair-pole': 'a pole', stick: 'a stick', rope: 'a rope', coil: 'a rope, coiled', fan: 'a fan', 'rod-with-strips': 'a rod', bowl: 'a bowl in the hand', bowls: 'bowls in the hand', 'saddle-cloth': 'a cloth', saddle: 'a saddle', collar: 'straps', breeching: 'straps' }, rows = []; let bad = 0;
for (const f of crowd.list) {
  const id = f.id.slice(7); if (f.kind === 'thing') { if (f.r.type === 'barrow') { const s = vehicle('barrow', { id: f.id, r: f.r }), one = s.p.filter((p, i) => s.part[i] === 'load' && p[0] > .02); rows.push([id, 'barrow', 'two rope-bound baskets, one on each side of the wheel', thin(one) * f.size * 100]); } continue; }
  for (const l of f.r.loads || []) {
    const t = l.type || l; if (FREE[t]) continue; let pts, name; if (f.kind === 'beast') { const s = beast({ kind: f.r.animal === 'unclear' ? 'donkey' : f.r.animal, loads: [l] }, { id: f.id }); pts = s.p.filter((p, i) => s.part[i] === 'load' && s.colour[i] === 'load' && (t !== 'sacks' || p[0] > 0)); name = GEAR[t][0]; } else { const s = new Shape(f.id); thingsOf(s, [l]); pts = s.p; name = t === 'bundle' ? l.mid ? 'Roll or pack with bands' : 'Knotted cloth bundle' : THINGS[t][0]; } rows.push([id, f.r.animal || f.r.posture, name, thin(pts) * f.size * 100, t === 'tray' && l.mid]);
  }
}
for (const [id, who, name, cm, board] of rows) { const ok = cm >= 15 || board; if (!ok) bad++; console.log(`${ok ? '    ' : 'THIN'}  ${id} (${who}): ${name}, ${cm.toFixed(0)} cm at its thinnest${board && cm < 15 ? ' (he shows a flat tray)' : ''}`); }
console.log(`${bad ? 'FAIL' : 'pass'}  F3  ${rows.length} loads, thinner than 15 cm: ${bad}`); process.exitCode = bad ? 1 : 0;
