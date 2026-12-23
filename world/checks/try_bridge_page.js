/* R4, the walk: a walker crosses the great bridge both ways on five tracks, from the ground before one way up to the ground past
   the other, and walks the walkway beneath it both ways, in short steps of a sixtieth of a second at an easy pace.
     node world/checks/try_bridge_page.js
   Each step is held against the walls, the water and the deck by sums of this file's own. */
const { serve, launch } = require('./look.js'), fs = require('fs'), path = require('path');
const F = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/sections/bridge/bridge-frame.json')));
(async () => {
  const s = await serve(), b = await launch(), p = await (await b.newContext({ viewport: { width: 640, height: 480 } })).newPage(); const notes = []; p.on('pageerror', e => notes.push(String(e).slice(0, 200)));
  await p.goto(`http://localhost:${s.address().port}/world/?at=bridge`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 60000 });
  const r = await p.evaluate(F => {
    const { world, mover } = atlas; atlas.clock.running = false; const at = (s, u) => [F.near_foot.centre[0] + F.along[0] * s + F.across[0] * u, F.near_foot.centre[1] + F.along[1] * s + F.across[1] * u], inside = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
    const frameOf = (x, z) => { const a = x - F.near_foot.centre[0], c = z - F.near_foot.centre[1]; return [a * F.along[0] + c * F.along[1], a * F.across[0] + c * F.across[1]]; }, L = F.length;
    const go = (name, from, to, y) => { const [x, z] = at(...from), [X, Z] = at(...to), yaw = Math.atan2(X - x, -(Z - z)); mover.put('walk', { X: x, Z: z, yaw }); mover.floor = y ?? mover.floor; let bad = [], high = -9, steps = 0, jump = 0, n = 0; const need = Math.hypot(X - x, Z - z); while (steps < 9000 && Math.hypot(mover.X - x, mover.Z - z) < need - .1) { const a = [mover.X, mover.floor, mover.Z]; mover.step(1 / 60, { ahead: 1, side: 0, turn: 0, climb: 0, tilt: 0 }); steps++; const [s, u] = frameOf(mover.X, mover.Z); high = Math.max(high, mover.floor); jump = Math.max(jump, Math.abs(mover.floor - a[1])); const on = world.standAt(mover.X, mover.Z, mover.floor);
        if (on.on === 'water') bad.push('in the water at ' + s.toFixed(1)); if (on.on !== 'bridge') for (const k of world.blocks) if (inside(k.b, mover.X, mover.Z)) bad.push('in a wall of ' + (k.e?.id) + ' at ' + s.toFixed(1)); if (Math.hypot(mover.X - a[0], mover.Z - a[2]) < 1e-4) n++; else n = 0; if (n > 90) { bad.push('stopped at ' + s.toFixed(1) + ' ' + u.toFixed(1) + ' height ' + mover.floor.toFixed(2)); break; } } return { name, steps, high: +high.toFixed(2), jump: +jump.toFixed(3), bad: [...new Set(bad)].slice(0, 3), n: bad.length }; };
    const out = []; for (const u of [-3.8, -1.9, 0, 1.9, 3.8]) { out.push(go('across at ' + u, [-6.6, u], [L + 6.6, u])); out.push(go('back at ' + u, [L + 6.6, u], [-6.6, u])); }
    const d = L - 2.9; out.push(go('walkway, one way', [d, -7], [d, 7], -.32)); out.push(go('walkway, back', [d, 7], [d, -7], -.32)); out.push(go('down to the walkway, upstream side', [L + 3, 6.2], [d, 6.2])); out.push(go('up from the walkway, downstream side', [d, -6.2], [L + 3, -6.2], -.32)); return out;
  }, F);
  const bad = r.filter(q => q.n), over = r.filter(q => /across|back at/.test(q.name)), climbed = over.every(q => q.high > F.rise - .1);
  console.log(`${!bad.length && climbed && !notes.length ? 'pass' : 'FAIL'}  R4  the walk: ${over.length} crossings, ${over.filter(q => !q.n).length} from ground to ground without a breach, highest ${Math.max(...over.map(q => q.high))} m, most rise in one step ${Math.max(...r.map(q => q.jump))} m; ${r.length - over.length} walks on and off the walkway beneath, ${r.filter(q => !/across|back at/.test(q.name) && !q.n).length} without a breach; ${r.reduce((a, q) => a + q.steps, 0)} short steps${bad.map(q => '; ' + q.name + ': ' + q.bad.join(', ')).join('')} ${notes.join(' | ')}`);
  await b.close(); s.close(); process.exit(bad.length || !climbed ? 1 : 0);
})();
