/* The figures' pass marks that need no browser: F1 to F6.
     node --import ./world/checks/three_in_node.mjs world/checks/try_figures.mjs [F1 F2 F4 F5 F6]
   F3 is judged by the director on world/shots/figures-bridge/; this prints the forty of seed 7373 with what was fitted.
   F7 to F9 need a browser: try_figures_page.js. */
import fs from 'node:fs'; import path from 'node:path';
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({}) }) }) }; globalThis.Image = class {};
const ROOT = path.join(import.meta.dirname, '../..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const { World, P } = await import('../src/world.js'), painted = await import('../src/looks/painted.js'), { addFigures } = await import('../src/kinds/figure.js'), { Figure } = await import('../src/kinds/figure/mover.js'), { skinned } = await import('../src/kinds/figure/batch.js'), { qRot, add, fromRecord } = await import('../src/kinds/figure/bones.js');
const data = J('world/data/sections/bridge/figures.json'), census = J('world/data/sections/bridge/census.json'), sources = new Set(J('content/sources.json').map(s => s.id));
const world = new World({ painter: J('world/data/painter.json'), ground: J('world/data/ground.json'), look: painted, tiles: '', onLoad() {} }), crowd = addFigures(world, data, census), only = process.argv.slice(2), run = id => !only.length || only.includes(id);
let bad = 0; const say = (id, ok, text) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${text}`); }, mid = (l, q = .5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))], F = v => v.toFixed(1);
world.clock.paintedMoment();

if (run('F1')) {
  const all = census.entries.filter(e => e.kind === 'person' || e.kind === 'animal'), here = new Set(crowd.list.map(f => f.id)), out = new Map(data.left_out.map(o => [o.id, o.why])), lost = all.filter(e => !here.has(e.id) && !out.get(e.id)), both = all.filter(e => here.has(e.id) && out.has(e.id)), wrongly = data.left_out.filter(o => all.find(e => e.id === o.id)?.clear !== 'doubtful');
  say('F1', !lost.length && !both.length && !wrongly.length, `${all.length} in the count: ${crowd.list.filter(f => f.r.kind === 'person').length} people and ${crowd.list.filter(f => f.r.kind === 'animal').length} animals stand, ${out.size} left out as doubtful (${[...out.keys()].map(i => i.slice(7)).join(' ')}); unaccounted for: ${lost.length}`);
}
if (run('F2')) {
  const rows = [];
  crowd.list.forEach((f, n) => {
    if (f.kind === 'thing') return; const s = crowd.items[n].shapes[0], b = crowd.census.get(f.id).box, d = skinned(s, f.now, f.f.rest).map(p => P.toPainting(f.X + p[0] * f.size, f.Y + p[1] * f.size, f.Z + p[2] * f.size)), w = b[2] - b[0], h = b[3] - b[1], on = new Uint8Array(w * h); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [i, j, k] of s.tris) { const A = d[i], B = d[j], C = d[k], q = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(q) < 1e-6) continue; for (const e of [A, B, C]) { x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0]); y0 = Math.min(y0, e[1]); y1 = Math.max(y1, e[1]); }
      for (let y = Math.max(b[1], Math.floor(Math.min(A[1], B[1], C[1]))); y < Math.min(b[3], Math.max(A[1], B[1], C[1]) + 1); y++) for (let x = Math.max(b[0], Math.floor(Math.min(A[0], B[0], C[0]))); x < Math.min(b[2], Math.max(A[0], B[0], C[0]) + 1); x++) { const px = x + .5, py = y + .5, u = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / q, v = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / q; if (u >= -.02 && v >= -.02 && u + v <= 1.02) on[(y - b[1]) * w + x - b[0]] = 1; } }
    const spanX = Math.max(0, Math.min(b[2], x1 + 1) - Math.max(b[0], x0 - 1)), spanY = Math.max(0, Math.min(b[3], y1 + 1) - Math.max(b[1], y0 - 1)); let head = null; const e = census.entries.find(e => e.id === f.id);
    if (e.head) { const k = f.r.build.head, H = f.f.index.head, c = add(f.now.P[H], qRot(f.now.Q[H], [0, -.008 + .073 * k, 0])), q = P.toPainting(f.X + c[0] * f.size, f.Y + c[1] * f.size, f.Z + c[2] * f.size); head = Math.hypot(q[0] - e.head[0], q[1] - e.head[1]); }
    rows.push({ id: f.id.slice(7), head, hidden: e.head_hidden, span: 100 * spanX * spanY / (w * h), fill: 100 * on.reduce((a, v) => a + v, 0) / (w * h) });
  });
  const people = rows.filter(r => r.head !== null), ok = r => (r.head === null || r.head <= 8) && r.span >= 70, good = rows.filter(ok), h = people.map(r => r.head), seen = people.filter(r => !r.hidden), sp = rows.map(r => r.span), fi = rows.map(r => r.fill);
  say('F2', good.length >= .9 * rows.length, `both met by ${good.length} of ${rows.length}, outline taken as the frame round what is drawn, within the count's box. Head off: middle ${F(mid(h))}, nine in ten within ${F(mid(h, .9))}, worst ${F(Math.max(...h))} dots; where the count sees the head: ${seen.filter(r => r.head <= 8).length} of ${seen.length} within 8`);
  console.log(`          frame covers: lowest ${F(Math.min(...sp))}, one in ten below ${F(mid(sp, .1))}, middle ${F(mid(sp))}. Filled part of the box itself (a body never fills its box): one in ten below ${F(mid(fi, .1))}, middle ${F(mid(fi))}, at 70 or more: ${fi.filter(v => v >= 70).length} of ${fi.length}`);
  const worst = [...rows].sort((a, b) => Math.max((b.head || 0) / 8, (100 - b.span) / 30) - Math.max((a.head || 0) / 8, (100 - a.span) / 30)).slice(0, 10); console.log('          worst ten: ' + worst.map(r => `${r.id} head ${r.head === null ? '-' : F(r.head)}${r.hidden ? ' (hidden)' : ''} frame ${F(r.span)}`).join('; '));
  const no = rows.filter(r => !ok(r)); console.log('          not met: ' + no.map(r => r.id).join(' '));
  if (process.env.ROWS) console.log(rows.map(r => `${r.id} ${r.head === null ? '-' : F(r.head)} ${F(r.span)} ${F(r.fill)}`).join('\n'));
}
if (run('F3')) {
  const ids = census.entries.filter(e => e.kind === 'person').map(e => e.id).sort(); let s = 7373; const draw = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; void draw;
  const want = { toward: 0, right: 90, left: -90, away: 180, 'away-right': 135, 'away-left': -135 }, off = []; for (const f of crowd.list) { const e = crowd.census.get(f.id); if (f.r.kind !== 'person' || want[e.facing] === undefined) continue; const c = qRot(f.now.Q[f.f.index.head], [0, 0, 1]), h = qRot(f.now.Q[f.f.index.chest], [0, 0, 1]), a = v => Math.abs(((Math.atan2(v[0], v[2]) * 180 / Math.PI - want[e.facing] + 540) % 360) - 180); off.push([f.id.slice(7), Math.min(a(c), a(h))]); }
  const far = off.filter(o => o[1] > 60); console.log(`note  F3  for the director to judge. Of ${off.length} people whose facing the count gives, ${off.length - far.length} turn head or chest within 60 degrees of it; not: ${far.map(o => `${o[0]} (${Math.round(o[1])})`).join(' ') || 'none'} (${ids.length} people in the count)`);
}
if (run('F4')) {
  let parts = 0, none = [], away = 0, faces = 0, seenFaces = 0; for (const r of data.figures) for (const p of r.parts) { parts++; const m = p.rest, fine = m && ['reading', 'uncertain', 'documented'].includes(m.mark) && (m.sources ? m.sources.length && m.sources.every(s => sources.has(s)) : !!m.why) && p.en && p.zh; if (!fine) none.push(r.id + ' ' + p.part); }
  const seenSource = data.seen.sources.every(s => sources.has(s)); crowd.items.forEach(it => it.shapes.forEach(s => { const m = it.marks(s); m.tri.forEach((k, i) => { faces++; if (k === 1) { seenFaces++; if (m.face[i] >= 0) away++; } if (!(k >= 1 && k <= 5)) none.push('face'); }); }));
  say('F4', !none.length && !away && seenSource, `${parts} parts of dress, load and body, each with a mark and a known source or a reason (${none.length} without); ${faces} faces drawn, ${seenFaces} marked seen, ${away} of those turned from the painter`);
}
if (run('F5')) {
  const floor = () => 0, D = 1 / 30, same = (f, r) => { const q = fromRecord(f.f, r.pose), h = f.heading - f.painted.heading; return Math.abs(h) < 1e-12 && f.pose.at.every((v, i) => Math.abs(v - q.at[i]) < 1e-12) && f.pose.q.every((a, i) => a.every((v, k) => Math.abs(v - q.q[i][k]) < 1e-12)); };
  const pick = kind => crowd.list.filter(f => f.r.kind === kind && !f.r.rides).map(f => f.r), P1 = pick('person'), A1 = pick('animal'), some = P1.filter((_, i) => i % 9 === 0).concat(P1.filter(r => r.loads)).slice(0, 34);
  const names = Object.keys((await import('../src/kinds/figure/moves.js')).MOVES), bn = Object.keys((await import('../src/kinds/figure/moves.js')).BEAST_MOVES); let all = true;
  const go = (list, name) => {
    let lost = 0, back = 0, slide = 0, high = 0, walks = 0, begin = 0, n = 0, jump = 0; for (const r of list) {
      const f = new Figure(r, { X: 0, Y: 0, Z: 0 }, 1.6, floor); n++; f.play(name, { over: .7 }); let was = null, contact = new Map(); const sole = f.sole; f.step(D, 0); const first = f.pose.q.reduce((m, q, i) => Math.max(m, 2 * Math.acos(Math.min(1, Math.abs(q[0] * f.painted.pose.q[i][0] + q[1] * f.painted.pose.q[i][1] + q[2] * f.painted.pose.q[i][2] + q[3] * f.painted.pose.q[i][3])))), 0); begin = Math.max(begin, first);
      for (let k = 0; k < 240; k++) { f.step(D, k * D); if (f.mount || name === 'ride') continue; if (k < 45) continue;
        f.limbs.forEach((l, i) => { const ft = f.feet[i]; if (!ft.planted) { contact.delete(i); return; } const Q = f.now.Q[l[2]], A = f.now.P[l[2]], tip = ft.tip || 0, z = tip > 0 ? sole.toe : tip < 0 ? sole.heel : 0, at = p => { const w = add(A, qRot(Q, p)); return [f.X / f.size + w[0], f.Y / f.size + w[1], f.Z / f.size + w[2]]; }, toe = at([0, -sole.up, sole.toe]), heel = at([0, -sole.up, sole.heel]), low = z === sole.toe && tip > 0 ? toe : tip < 0 ? heel : at([0, -sole.up, 0]);
          high = Math.max(high, Math.abs(low[1])); const key = tip > 0 ? 'toe' : tip < 0 ? 'heel' : 'flat', c = contact.get(i) || {}; for (const [kk, p] of [['toe', toe], ['heel', heel]]) { if ((kk === 'toe' && tip < 0) || (kk === 'heel' && tip > 0)) continue; if (c[kk]) slide = Math.max(slide, Math.hypot(p[0] - c[kk][0], p[2] - c[kk][2])); else c[kk] = p; } contact.set(i, c); void key; }); if (name.startsWith('walk')) walks = Math.max(walks, Math.hypot(f.X, f.Z)); }
      f.backToPainted(); let k = 0; while (!f.exact && k++ < 1500) { if (!f.now.P.flat().every(Number.isFinite) || !f.now.Q.flat().every(Number.isFinite)) lost++; const q = f.pose.q.map(v => v.slice()); f.step(D, 0); if (!f.exact) continue; jump = Math.max(jump, ...f.pose.q.map((a, i) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * q[i][0] + a[1] * q[i][1] + a[2] * q[i][2] + a[3] * q[i][3]))) * 57.3)); } if (f.exact && same(f, r)) back++; void was;
    }
    const ok = !lost && back === n && slide < .03 && high < .02; if (!ok) all = false; console.log(`      ${ok ? 'pass' : 'FAIL'}  ${name.padEnd(12)} back exactly ${back} of ${n}; planted foot slides ${F(slide * 100)}, off the ground ${F(high * 100)} parts in 100${walks ? `; goes ${F(walks)} m in 8 s` : ''}; first step turns no joint more than ${F(begin * 57.3)}°, last ${F(jump)}°`);
  };
  console.log(`      people (${some.length} of them, every load among them)`); for (const n of names) go(some, n); console.log(`      animals (${A1.length})`); for (const n of bn) go(A1, n); say('F5', all, 'each movement from the painted pose and back');
}
if (run('F6')) {
  const folk = crowd.list.filter(f => f.kind !== 'thing'), f0 = folk.map(f => JSON.stringify([f.X, f.Y, f.Z, f.pose])); world.clock.paintedMoment(); const same = folk.every((f, i) => JSON.stringify([f.X, f.Y, f.Z, f.pose]) === f0[i]); const at = f => { const k = f.r.build?.head || 1, H = f.f.index.head; return add(f.now.P[H], qRot(f.now.Q[H], [0, -.008 + .073 * k, 0])); };
  const from = folk.map(at), most = folk.map(() => 0), exact = crowd.list.every(f => f.isPainted()); let moved = 0; for (let k = 0; k < 1800; k++) { world.clock.step(); if (k % 3) continue; folk.forEach((f, i) => { const p = at(f); most[i] = Math.max(most[i], Math.hypot(p[0] - from[i][0], p[1] - from[i][1], p[2] - from[i][2]) / (.146 * (f.r.build?.head || 1.6))); }); } moved = most.filter(v => v > .002).length;
  const a = world.clock.state(); world.clock.paintedMoment(); const back = crowd.list.every(f => f.isPainted()); world.clock.run(60); const again = world.clock.state() === a; world.clock.paintedMoment();
  say('F6', same && exact && back && again && Math.max(...most) < .1, `at t = 0 all as painted: ${exact && same}; in a minute at rest ${moved} of ${most.length} heads stir, the most by ${F(Math.max(...most) * 100)} parts in 100 of its own height (allowed 10); back at t = 0 exactly: ${back}; the same minute twice gives the same: ${again}`);
}
process.exit(bad ? 1 : 0);
