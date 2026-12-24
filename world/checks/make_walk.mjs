/* Makes world/data/sections/bridge/walk.json: where a person can walk in the bridge stretch and some way beyond, along the roads.
     node --import ./world/checks/three_in_node.mjs world/checks/make_walk.mjs [picture.ppm]
   Run it again whenever a building, a stall, the bridge or the ground changes; try_life.mjs B2 says so if it is out of date.

   Two layers of small squares: 0 the ground, raised floors and the walkway under the bridge; 1 the bridge's deck. A square is open
   when world.canStand says so there and nothing built stands in it between shin and shoulder: a wall, a table, a rail, a post. (On the bridge the count starts at the knee: its planks are drawn
   up to a hand higher than the surface that world.standAt gives.) */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
import { load, ROOT } from './life_world.mjs';
const { isCarried } = await import('../src/kinds/figure/carried.js'), { world, P } = await load({ people: false }), CELL = .2, X0 = 124, X1 = 290, Z0 = -24.2, Z1 = 36.2, W = Math.round((X1 - X0) / CELL), H = Math.round((Z1 - Z0) / CELL), LOW = [.22, .42], HIGH = 1.25;
const open = [new Uint8Array(W * H), new Uint8Array(W * H)], Y = [new Float32Array(W * H).fill(NaN), new Float32Array(W * H).fill(NaN)], deckOf = k => k.e.id === 'bridge-bridge-1', bridge = world.decks.filter(deckOf);
const whole = (X, Z, Y) => [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => world.canStand(X + a * CELL * .55, Z + b * CELL * .55, Y));      // the whole square, not its middle only
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const X = X0 + (i + .5) * CELL, Z = Z0 + (j + .5) * CELL, n = j * W + i, d = world.onDeck(bridge, X, Z);
  if (d) { Y[1][n] = d.Y; if (whole(X, Z, d.Y) && (d.Y < .1 || [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => world.onDeck(bridge, X + a * CELL * .55, Z + b * CELL * .55)))) open[1][n] = 1; }      // and all of it on the planks: beside a low way up there is ground, a step down
  const near = d && d.Y < .9 ? null : world.standAt(X, Z, 0); if (near && near.on !== 'water' && Math.abs(near.Y) < .9 && !(d && d.Y > .9 && d.Y < 1.9)) { Y[0][n] = near.Y; if (whole(X, Z, near.Y)) open[0][n] = 1; }
}
/* a thin post can stand between the five places looked at: whatever the outline of a wall or post runs through is shut too */
for (const k of world.blocks) if (!k.e.thing?.boat) k.b.forEach((q, i) => { const r = k.b[(i + 1) % k.b.length], n = Math.ceil(Math.hypot(r[0] - q[0], r[1] - q[1]) / .04) || 1; for (let u = 0; u <= n; u++) { const c = Math.floor((q[0] + (r[0] - q[0]) * u / n - X0) / CELL), d = Math.floor((q[1] + (r[1] - q[1]) * u / n - Z0) / CELL); if (c >= 0 && d >= 0 && c < W && d < H) open[0][d * W + c] = 0; } });
/* what is built, square by square: each face is walked over finely, and shuts the squares it stands in */
const shut = (x, y, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); if (i < 0 || j < 0 || i >= W || j >= H) return; const n = j * W + i; for (const l of [0, 1]) { const up = y - Y[l][n]; if (up > LOW[l] && up < HIGH) open[l][n] = 0; } };
const skip = new Set(['bridge-o-37']);                  // small tools laid flat on a cloth: people walk round them, so its squares are shut whole, below
for (const t of world.made.things) { if (t.boat || skip.has(t.id)) continue; const put = t.placed ? null : world.places.built(t); /* where it stands in the place, not in the painter's layout */ for (const p of t.parts) { if (p.move || isCarried(p.id)) continue; for (const f of p.faces) for (let k = 1; k + 1 < f.p.length; k++) {
  const [a, b, c] = [f.p[0], f.p[k], f.p[k + 1]].map(q => put ? put.point(q) : q), ys = [a[1], b[1], c[1]]; if (Math.min(...ys) > 7 || Math.max(...ys) < -.5) continue; const L = Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))), n = Math.min(120, Math.ceil(L / (CELL * .45)) || 1);
  for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) { const w = n - u - v; shut((a[0] * u + b[0] * v + c[0] * w) / n, (a[1] * u + b[1] * v + c[1] * w) / n, (a[2] * u + b[2] * v + c[2] * w) / n); } } } }
{ const e = world.made.things.find(t => t.id === 'bridge-o-37'); if (e) for (const p of e.parts) for (const f of p.faces) for (const q of e.placed ? f.p : f.p.map(q => world.places.built(e).point(q))) { const i = Math.floor((q[0] - X0) / CELL), j = Math.floor((q[2] - Z0) / CELL); if (open[0][j * W + i] !== undefined) open[0][j * W + i] = 0; } }
/* a stool with someone on it, however low: its squares and a hand's breadth round them are shut whole */
for (const t of world.made.things) { if (!t.sitter) continue; const put = t.placed ? null : world.places.built(t); for (const p of t.parts) { const v = p.faces.flatMap(f => put ? f.p.map(q => put.point(q)) : f.p), at = k => v.map(q => q[k]), up = Math.max(...at(1)); for (let x = Math.min(...at(0)) - .1; x <= Math.max(...at(0)) + .1; x += .05) for (let z = Math.min(...at(2)) - .1; z <= Math.max(...at(2)) + .1; z += .05) { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL), n = j * W + i; for (const l of [0, 1]) if (Math.abs(Y[l][n] - up) < 1) open[l][n] = 0; } } }
const bits = a => { const o = new Uint8Array(Math.ceil(a.length / 8)); a.forEach((v, i) => { if (v) o[i >> 3] |= 1 << (i & 7); }); return Buffer.from(o).toString('base64'); };
const stamp = createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'world/data/sections/bridge/built.json'))).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(ROOT, 'world/data/sections/bridge/walk.json'), JSON.stringify({ about: 'Where a person can walk in the bridge stretch and a little beyond. Made by world/checks/make_walk.mjs; not written by hand. Squares row by row, one bit each, lowest bit first. Heights come from the world itself.', mark: 'reading', why: 'Worked out from the ground and the built shapes, which carry their own marks.', from: stamp, cell: CELL, x0: X0, z0: Z0, wide: W, deep: H, ground: bits(open[0]), deck: bits(open[1]), raised: bits(Array.from(Y[0], v => v > .2 ? 1 : 0)), low: bits(Array.from(Y[0], v => v < -.1 ? 1 : 0)) }));
console.log(`walk.json: ${W} by ${H} squares of ${CELL} m; open on the ground ${open[0].reduce((a, v) => a + v, 0)}, on the bridge ${open[1].reduce((a, v) => a + v, 0)}`);
