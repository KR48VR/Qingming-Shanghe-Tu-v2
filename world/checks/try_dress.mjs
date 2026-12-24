/* F1: does any cloth have holes? Every person as painted, at each of the three shapes, looked at level from four sides, 260 dots high.
     node --import ./world/checks/three_in_node.mjs world/checks/try_dress.mjs [id ...]
   see-through   dots of plain background shut in on every side by one and the same garment: a hole in it
   poking        dots where the leg or its cloth shows where a robe, skirt, jacket or hip cloth should cover it: seen from far, a hole too */
import fs from 'node:fs'; import path from 'node:path';
import * as B from '../src/kinds/figure/bones.js'; import { skinned } from '../src/kinds/figure/batch.js'; import { hem } from '../src/kinds/figure/body.js'; import { shapesOf } from '../src/kinds/figure/crowd.js';
const D = path.join(import.meta.dirname, '../data/sections/bridge/'), J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), all = J('figures.json').figures.filter(r => r.kind === 'person'), only = process.argv.slice(2).filter(a => /^p-/.test(a)), list = only.length ? all.filter(r => only.includes(r.id.slice(7))) : all;
const H = 260, W = 420, near = new Float32Array(W * H), who = new Int32Array(W * H); let see = 0, poke = 0; const bad = [];
if (process.env.PART) list.splice(0, list.length, ...list.filter((_, i) => i % 3 === +process.env.PART));      // a third of them, to run three at once
for (const r of list) for (const [level, s] of shapesOf(r).entries()) {
  const pts = skinned(s, B.place(B.person, B.fromRecord(B.person, r.pose)), B.person.rest), cover = hem(r.dress), parts = [...new Set(s.part)], leg = new Set(['legR', 'legL', ...(r.dress.legs === 'skirt' ? [] : ['legs'])]), under = s.tris.map(t => leg.has(s.part[t[0]]) && Math.min(...t.map(i => s.p[i][1])) > cover + .02);
  let lo = 0, hi = 0; for (let v = 0; v < 4; v++) {
    const a = v * Math.PI / 2, C = Math.cos(a), S = Math.sin(a), q = pts.map(p => [(p[0] * C - p[2] * S) * 210 + W / 2, H - 25 - p[1] * 210, p[0] * S + p[2] * C]); near.fill(-1e9); who.fill(-1);
    s.tris.forEach((t, n) => { const [A, E, F] = t.map(i => q[i]), k = (E[0] - A[0]) * (F[1] - A[1]) - (E[1] - A[1]) * (F[0] - A[0]); if (Math.abs(k) < 1e-9) return; for (let y = Math.max(0, Math.floor(Math.min(A[1], E[1], F[1]))); y <= Math.min(H - 1, Math.max(A[1], E[1], F[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(A[0], E[0], F[0]))); x <= Math.min(W - 1, Math.max(A[0], E[0], F[0])); x++) { const u = ((E[0] - x) * (F[1] - y) - (E[1] - y) * (F[0] - x)) / k, w = ((F[0] - x) * (A[1] - y) - (F[1] - y) * (A[0] - x)) / k; if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue; const z = u * A[2] + w * E[2] + (1 - u - w) * F[2], i = y * W + x; if (z > near[i]) { near[i] = z; who[i] = n; } } });
    for (let i = 0; i < who.length; i++) if (who[i] >= 0 && under[who[i]]) hi++;
    const done = new Uint8Array(W * H); for (let i = 0; i < who.length; i++) if (who[i] < 0 && !done[i]) { const st = [i], edge = new Set(); let n = 0, open = false; done[i] = 1; while (st.length) { const j = st.pop(), x = j % W, y = (j / W) | 0; n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) { open = true; continue; } const m = Y * W + X; if (who[m] >= 0) edge.add(s.part[s.tris[who[m]][0]]); else if (!done[m]) { done[m] = 1; st.push(m); } } } if (!open && edge.size === 1 && !/load|hand/.test([...edge][0])) { lo += n; if (process.env.WHERE) console.log(r.id, level, v, n, [...edge][0], [i % W, (i / W) | 0]); } }
  }
  see += lo; poke += hi; if (lo || hi) bad.push([r.id.slice(7), level, lo, hi, `${r.dress.top}/${r.dress.legs}/${r.dress.hips || '-'} ${r.posture}`]); void parts;
}
console.log(`${see + poke ? 'FAIL' : 'pass'}  F1  ${list.length} people, three shapes each, from four sides: see-through dots ${see}, dots of leg poking through the cloth over it ${poke}, on ${new Set(bad.map(b => b[0])).size} people`);
process.exitCode = see + poke ? 1 : 0;
if (process.argv.includes('list') || only.length) for (const b of bad.sort((a, b) => b[3] - a[3])) console.log('          ' + b.join('  '));
