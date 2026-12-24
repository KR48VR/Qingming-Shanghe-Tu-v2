/* Pass marks that need a browser: G2 (drawn), G5 to G10.  Groups run side by side:
     node world/checks/try_world.js                 every group
     node world/checks/try_world.js move page       only those  (view, people, move, legs, still, facts, page, speed)
   The test browser draws without a real graphics chip, so its speed says little about a real phone. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'), SITE = path.join(ROOT, 'site'), marks = JSON.parse(fs.readFileSync(path.join(__dirname, 'landmarks.json'))).landmarks;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, DESK = { viewport: { width: 1280, height: 800 } };
let bad = 0, browser, port; const say = (id, ok, text) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${text}`); };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function open(where, size, more = {}) {
  const cx = await browser.newContext({ ...size, ...more }), p = await cx.newPage(); p.notes = []; p.refused = [];
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message/.test(m.text())) p.notes.push(m.text().slice(0, 200)); }); p.on('pageerror', e => p.notes.push(String(e).slice(0, 200))); p.on('response', r => { if (r.status() >= 400) p.refused.push(r.url()); }); p.on('requestfailed', r => p.refused.push(r.url()));
  await p.goto(`http://localhost:${port}/world/${where}`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 40000 }); return p;
}
const at = p => p.evaluate(() => atlas.mover.state());

const groups = {
  async view() {
    const p = await open('?at=bridge', DESK); await p.click('#painter'); await p.waitForFunction('!!atlas.paint'); await wait(500);
    for (const st of ['opening', 'river', 'bridge', 'street', 'gate', 'city']) {
      const list = marks.filter(m => m.stretch === st), got = await p.evaluate(async ({ list, st }) => {
        const { P, Q, world, renderer, camera } = atlas, { Pen } = await import('./make.js'), out = [], W = P.STRETCHES[st][1] - P.STRETCHES[st][0];
        for (const m of list) {
          const e = world.byId.get(m.entry); let w; if (m.part.startsWith('footprint')) w = e.footprint[+m.part.split('/')[1]]; else if (m.part === 'at') w = e.at; else if (m.part === 'nearest') w = [...e.outline].sort((a, b) => Math.hypot(a[0] - m.read[0], a[1] - m.read[1]) - Math.hypot(b[0] - m.read[0], b[1] - m.read[1]))[0]; else { const l = e[m.part], i = l.findIndex((q, i) => i && Math.min(l[i - 1][0], q[0]) <= m.read[0] && Math.max(l[i - 1][0], q[0]) >= m.read[0]), a = l[i - 1], b = l[i]; w = [m.read[0], a[1] + (b[1] - a[1]) * (m.read[0] - a[0]) / (b[0] - a[0] || 1)]; }
          const g = P.toGround(...w); [g.X, g.Z] = Q.go(g.X, g.Z); const pen = new Pen(atlas.painted), r = .06; pen.begin(60000, 'disagree'); pen.face([[g.X - r, g.Y + .01, g.Z - r], [g.X + r, g.Y + .01, g.Z - r], [g.X + r, g.Y + .01, g.Z + r], [g.X - r, g.Y + .01, g.Z + r]]); const [mesh] = pen.done(world.washes, world.lines), hidden = world.scene.children.filter(c => c.visible); hidden.forEach(c => { c.visible = false; }); world.scene.add(mesh);
          atlas.setPaint({ cx: w[0], cy: Math.max(260, Math.min(1500, w[1])), h: 500 }); atlas.draw(); world.scene.children.forEach(c => { c.visible = c === mesh; });      // nothing may stand in front of the marker
          const px = world.count(renderer, camera, 1200, 750), h = 500, wide = h * document.getElementById('stage').clientWidth / document.getElementById('stage').clientHeight; let n = 0, sx = 0, sy = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 1] + 256 * px[i + 2] === 60000) { const k = i / 4; n++; sx += k % 1200 + .5; sy += Math.floor(k / 1200) + .5; }
          world.scene.remove(mesh); hidden.forEach(c => { c.visible = true; }); const x = atlas.paint.cx + (sx / n / 1200 - .5) * wide, y = atlas.paint.cy - (sy / n / 750 - .5) * h, t = Q.seenAt(g.X, g.Y + .01, g.Z); out.push({ far: 100 * Math.hypot(x - m.read[0], y - m.read[1]) / W, lens: Math.hypot(x - t[0], y - t[1]) });
        } return out;
      }, { list, st });
      const far = got.map(g => g.far), lens = Math.max(...got.map(g => g.lens)); say('G2', got.length >= 8 && far.every(f => f <= 3) && lens < 1.5, `${st}, found in the drawn picture itself: ${got.length} landmarks, worst ${Math.max(...far).toFixed(2)} parts in 100 of the width; drawing and toPainting differ by at most ${lens.toFixed(2)} dots`);
    }
    await p.context().close();
  },

  async people() {
    const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'world/data/sections/bridge/census.json'))).entries.filter(e => e.kind === 'person' && e.head && e.foot && !e.head_hidden && !e.foot_hidden && e.foot[1] > e.head[1]); let s = 5151; const d = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = []; while (pick.length < 20) pick.push(all.splice(Math.floor(d() * all.length), 1)[0]);
    const p = await open('?at=bridge', DESK); await p.click('#painter'); await p.waitForFunction('!!atlas.paint'); await wait(500);
    const got = await p.evaluate(async pick => { atlas.lens.uLensBack.value = 0;      // H4 is about painter.js alone: markers of the painted size, standing in his layout
      const { P, Q, world, renderer, camera } = atlas, { Pen } = await import('./make.js'), out = [];
      for (const m of pick) {
        const g = P.toLevel(...m.foot), H = P.heightOf(m.foot[0], m.foot[1], m.foot[1] - m.head[1]), r = H * .12, pen = new Pen(atlas.painted); pen.begin(60000, 'disagree'); pen.face([[g.X - r, 0, g.Z], [g.X + r, 0, g.Z], [g.X + r, H, g.Z], [g.X - r, H, g.Z]]); const [mesh] = pen.done(world.washes, world.lines); world.scene.add(mesh);
        atlas.setPaint({ cx: m.foot[0], cy: Math.max(200, Math.min(1550, m.foot[1] - 60)), h: 400 }); atlas.draw(); world.scene.children.forEach(c => { c.visible = c === mesh; });
        const w = 1200, h = 750, px = world.count(renderer, camera, w, h), wide = 400 * document.getElementById('stage').clientWidth / document.getElementById('stage').clientHeight; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let i = 0; i < px.length; i += 4) if (px[i + 1] + 256 * px[i + 2] === 60000) { const k = i / 4, x = k % w, y = Math.floor(k / w); x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
        world.scene.remove(mesh); world.scene.children.forEach(c => { c.visible = true; }); out.push({ id: m.id, posture: m.posture, at: m.foot[1], dx: atlas.paint.cx + ((x0 + x1) / 2 / w - .5) * wide - m.foot[0], leans: m.head[0] - m.foot[0], dy: atlas.paint.cy - (y1 / h - .5) * 400 - m.head[1], shape: (x1 - x0) / w * wide / ((y1 - y0) / h * 400) });
      } return out;
    }, pick);
    const off = got.map(g => Math.hypot(g.dx, g.dy)), up = got.map(g => Math.abs(g.dy)), shape = got.map(g => g.shape), out = got.filter((g, i) => off[i] > 6);
    /* What a visitor needs of the painter's sums: someone stood up where he drew them stands over their painted feet and is as tall as he painted them. An upright marker cannot lean; whoever he drew bending, pulling or leaning has the head to one side, and that is the figure's own pose, held by try_figures.mjs. */
    say('H4', !out.length, `20 people, seed 5151, as upright markers standing on their painted feet: the top within 6 dots of the painted head's height, straight above the foot, for ${20 - out.length} of 20; worst ${Math.max(...off).toFixed(1)} dots, in height alone ${Math.max(...up).toFixed(1)}. (The painted heads themselves lean up to ${Math.max(...got.map(g => Math.abs(g.leans))).toFixed(0)} dots to one side: ${got.filter(g => Math.abs(g.leans) > 6).length} of 20 by more than 6)${out.length ? '; outside: ' + out.map(g => g.id).join(', ') : ''}`);
    say('H4', Math.max(...shape) - Math.min(...shape) < .02, `the marker's width over its height is ${Math.min(...shape).toFixed(3)} to ${Math.max(...shape).toFixed(3)} everywhere (feet from y ${Math.min(...got.map(g => g.at))} to ${Math.max(...got.map(g => g.at))})`); await p.context().close();
  },

  async move() {
    const one = async (label, size) => {
      const p = await open('?at=street', size); await p.evaluate(() => { atlas.clock.running = false; }); const mm = (a, b) => Math.hypot(a.X - b.X, a.Z - b.Z), said = []; let all = true; const need = (ok, t) => { if (!ok) all = false; said.push(t + (ok ? '' : ' NO')); };
      const cdp = await p.context().newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
      /* a visitor holds a key until the picture has answered: so many pictures, not only so many milliseconds, or a busy machine that draws two of them in a second is taken for a dead key */
      const pictures = n => p.evaluate(n => new Promise(r => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n), hold = async (k, ms = 900) => { const a = await at(p); await p.keyboard.down(k); await Promise.all([wait(ms), pictures(9)]); await p.keyboard.up(k); await Promise.all([wait(350), pictures(5)]); return [a, await at(p)]; };
      const ahead = (a, b) => (b.X - a.X) * Math.sin(a.yaw) - (b.Z - a.Z) * Math.cos(a.yaw);
      for (const [way, key] of [['walk', '1'], ['fly', '2'], ['soar', '3']]) {
        await p.keyboard.press(key); await wait(200); await p.waitForFunction('!atlas.gliding', null, { timeout: 45000 }); await wait(200); let [a, b] = await hold('w'); need(b.mode === way && ahead(a, b) > .3, `${way}: W ahead ${ahead(a, b).toFixed(1)} m`);
        [a, b] = await hold('ArrowRight'); if (way === 'soar') need(mm(a, b) > 1, `right slides ${mm(a, b).toFixed(1)} m`); else need(b.yaw - a.yaw > .1, `right turns ${((b.yaw - a.yaw) * 57.3).toFixed(0)}°`);
        [a, b] = await hold('r'); if (way === 'walk') need(b.pitch > a.pitch + .05 && Math.abs(b.Y - b.floor - 1.6 * b.size) < .02 * b.size, `R looks up, eyes stay at 1.6 m times the size of the place (${b.size.toFixed(2)})`); else need(b.Y > a.Y + .4, `R climbs ${(b.Y - a.Y).toFixed(1)} m`);
        if (way !== 'walk') { [a, b] = await hold('g', 500); need(b.pitch < a.pitch, 'G tilts down'); await hold('t', 400); }
        if (size.hasTouch) {
          const box = await p.locator('#pad').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2; a = await at(p); await touch('touchStart', [[cx, cy]]); await touch('touchMove', [[cx, cy - 45]]); await Promise.all([wait(900), pictures(9)]); await touch('touchEnd', []); await Promise.all([wait(300), pictures(4)]); b = await at(p); need(Math.abs(ahead(a, b)) > .3 || mm(a, b) > .3, `thumb pad ${mm(a, b).toFixed(1)} m`);
          a = await at(p); await touch('touchStart', [[200, 300]]); for (let i = 1; i <= 8; i++) await touch('touchMove', [[200 - i * 12, 300 + i * 4]]); await touch('touchEnd', []); await Promise.all([wait(500), pictures(9)]); b = await at(p); need(Math.abs(b.yaw - a.yaw) > .15, `finger drag turns ${((b.yaw - a.yaw) * 57.3).toFixed(0)}°`);
          if (way !== 'walk') { const u = await p.locator('#up').boundingBox(); a = await at(p); await touch('touchStart', [[u.x + 20, u.y + 20]]); await Promise.all([wait(700), pictures(9)]); await touch('touchEnd', []); await Promise.all([wait(300), pictures(4)]); b = await at(p); need(b.Y > a.Y + .2, `up button climbs ${(b.Y - a.Y).toFixed(1)} m`); }
        } else { a = await at(p); await p.mouse.move(700, 300); await p.mouse.down(); await p.mouse.move(620, 330, { steps: 6 }); await p.mouse.up(); await Promise.all([wait(500), pictures(9)]); b = await at(p); need(Math.abs(b.yaw - a.yaw) > .15, `mouse drag turns ${((b.yaw - a.yaw) * 57.3).toFixed(0)}°`); }
      }
      const far = []; for (const s of ['opening', 'river', 'bridge', 'street', 'gate', 'city']) { await p.selectOption('#stretch', s); far.push(await p.waitForFunction(s => atlas.P.stretchAt(atlas.Q.seenAt(atlas.mover.X, 0, atlas.mover.Z)[0]) === s, s, { timeout: 15000 }).then(() => true, () => false)); } need(far.every(Boolean), 'jumps to all six stretches');
      say('G5', all, `${label}: ${said.join('; ')}`); await p.context().close();
    };
    await Promise.all([one('phone 390 by 844', PHONE), one('computer 1280 by 800', DESK)]);
  },

  async legs() {
    const p = await open('?at=opening', DESK), r = await p.evaluate(() => {
      const { world: w, mover: m, P, Q } = atlas; atlas.clock.running = false; let s = 5; const d = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const bad = { water: 0, under: 0, out: 0, wall: 0 }; let steps = 0, metres = 0;
      for (const st of P.ORDER) for (let go = 0; go < 6; go++) { atlas.goTo; const [a] = w.data.starts[st], q = Q.spot(a[0], a[1]); m.put('walk', { X: q.X, Z: q.Z, yaw: d() * 6.28 }); let turn = 0;
        for (let i = 0; i < 1500; i++) { if (i % 40 === 0) turn = d() * 2 - 1; const x = m.X, z = m.Z; m.step(1 / 30, { ahead: 1, side: 0, turn, climb: 0, tilt: 0, fast: true }); steps++; metres += Math.hypot(m.X - x, m.Z - z); const g = w.standAt(m.X, m.Z, m.floor), t = Q.seenAt(m.X, 0, m.Z); if (g.on === 'water') bad.water++; if (m.Y < g.Y + .5 * m.size) bad.under++; const e = t[0] > 15400 && t[0] < 20300 && w.edgeAt ? w.edgeAt(m.X) : null; if (t[0] < 0 || t[0] > 36824 || (t[1] < 0 || t[1] > 1757) && !(e && m.Z > e[0] - 1.55 && m.Z < e[1] + 1.55)) bad.out++; if (!w.canStand(m.X, m.Z, m.floor)) bad.wall++; } }
      const cross = (from, to, n) => { m.put('walk', { X: from[0], Z: from[1], yaw: 0 }); let top = 0; for (let i = 0; i < n; i++) { const dx = to[0] - m.X, dz = to[1] - m.Z; if (Math.hypot(dx, dz) < 1.2) return { ok: true, top }; m.yaw = Math.atan2(dx, -dz); m.step(1 / 30, { ahead: 1, side: 0, turn: 0, climb: 0, tilt: 0 }); top = Math.max(top, m.floor); } return { ok: false, top, left: Math.hypot(to[0] - m.X, to[1] - m.Z) }; };
      const over = w.decks.map(({ e, d }) => { const mid = c => [(c.n[0] + c.f[0]) / 2, (c.n[1] + c.f[1]) / 2], go = (a, b, k) => [a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k], A = mid(d[0]), B = mid(d[d.length - 1]), l = Math.hypot(A[0] - B[0], A[1] - B[1]), out = 1 / l; return { id: e.id, ...cross(go(A, B, out), go(B, A, out), 1800) }; });
      const B = w.decks.find(k => k.e.id === 'bridge-bridge-1').d, mid = c => [(c.n[0] + c.f[0]) / 2, (c.n[1] + c.f[1]) / 2], S = mid(B[0]), T = mid(B[B.length - 1]); m.put('walk', { X: S[0], Z: S[1], yaw: 0 }); let last = 1.6 * m.size, jump = 0, off = 0, low = 9, high = 0; const eyes = [];
      for (let i = 0; i < 1800 && Math.hypot(T[0] - m.X, T[1] - m.Z) > .6; i++) { m.yaw = Math.atan2(T[0] - m.X, m.Z - T[1]); m.step(1 / 30, { ahead: 1, side: 0, turn: 0, climb: 0, tilt: 0 }); const eye = 1.6 * m.size, z = 1; jump = Math.max(jump, Math.abs(eye / last - 1)); last = eye; off = Math.max(off, Math.abs(m.size / z - 1)); low = Math.min(low, eye); high = Math.max(high, eye); }
      const h5 = { jump: jump * 100, off: off * 100, low, high, done: Math.hypot(T[0] - m.X, T[1] - m.Z) <= .6 };
      const g = w.byId.get('gate-wall-9').passage_foot.map(q => Q.spot(...q)), a = [(g[0].X + g[1].X) / 2, (g[0].Z + g[1].Z) / 2], b = [(g[2].X + g[3].X) / 2, (g[2].Z + g[3].Z) / 2], k = 2 / Math.hypot(a[0] - b[0], a[1] - b[1]); const gate = cross([a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k], [b[0] - (a[0] - b[0]) * k, b[1] - (a[1] - b[1]) * k], 900);
      return { bad, steps, metres, over, gate, h5 };
    });
    say('G5', Object.values(r.bad).every(v => !v), `${r.steps} steps of wandering, ${Math.round(r.metres)} m, from all six stretches: in water ${r.bad.water}, under the ground ${r.bad.under}, past the edge of the drawn world (in the bridge stretch that is where the ground thins into silk, elsewhere the edge of the painting) ${r.bad.out}, inside a wall ${r.bad.wall}`);
    say('H5', r.h5.done && r.h5.jump <= 2 && r.h5.off < 6, `near foot to far foot of the rainbow bridge: eye height goes from ${r.h5.high.toFixed(2)} to ${r.h5.low.toFixed(2)} m; largest change between two pictures ${r.h5.jump.toFixed(2)} parts in 100; never further than ${r.h5.off.toFixed(1)} parts in 100 from 1.6 m (this check used to ask for the painter's own sizes; since round five the world is a place, and the eye stays at one height)`);
    say('G5', r.over.every(o => o.ok) && r.gate.ok, `walks across every bridge: ${r.over.map(o => `${o.id} ${o.ok ? `yes, highest ${o.top.toFixed(1)} m` : `NO, stopped ${o.left.toFixed(1)} m short`}`).join('; ')}; and through the city gate: ${r.gate.ok ? 'yes' : 'NO, ' + r.gate.left.toFixed(1) + ' m short'}`); await p.context().close();
  },

  async still() {
    const p = await open('?at=river', DESK, { reducedMotion: 'reduce' }); await wait(1500); const a = await p.screenshot(), s = await p.evaluate(() => [atlas.clock.state(), JSON.stringify(atlas.mover.state())]); await wait(2500); const b = await p.screenshot(), t = await p.evaluate(() => [atlas.clock.state(), JSON.stringify(atlas.mover.state())]);
    const same = a.equals(b) && s[0] === t[0] && s[1] === t[1]; await p.click('#next'); const u = JSON.stringify(await at(p)); await p.keyboard.press('ArrowRight'); const v = JSON.stringify(await at(p));
    say('G6', same && u !== t[1] && v !== u, `asked for less movement: two pictures 2.5 s apart are ${a.equals(b) ? 'the same to the dot' : 'DIFFERENT'}, clock and place unchanged ${s[0] === t[0] && s[1] === t[1]}; the Next button and the arrow keys step to other views: ${u !== t[1] && v !== u}`); await p.context().close();
  },

  async facts() {
    const p = await open('?at=bridge', DESK); await p.evaluate(() => { atlas.clock.running = false; atlas.clock.paintedMoment(); atlas.redraw(); }); await wait(500); const a = await p.screenshot(); await p.click('#evidence'); await wait(900); const b = await p.screenshot(), sums = [];
    const read = () => p.evaluate(() => [...document.querySelectorAll('#shares b')].map(x => [x.dataset.mark, parseInt(x.textContent)]));
    for (const w of ['walk', 'fly', 'soar']) { await p.click(`[data-way=${w}]`); await wait(3000); sums.push([w, await read()]); } await p.click('#painter'); await wait(2500); sums.push(['painter’s view', await read()]);
    say('G7', !a.equals(b) && sums.every(([, s]) => Math.abs(s.reduce((q, x) => q + x[1], 0) - 100) <= 1), `the tint changes the picture: ${!a.equals(b)}; shares in the bridge stretch: ${sums.map(([w, s]) => `${w} ${s.filter(x => x[1]).map(x => x.join(' ')).join(', ')} = ${s.reduce((q, x) => q + x[1], 0)}`).join('; ')}`);
    const r = await p.evaluate(() => { const c = atlas.clock; c.paintedMoment(); const a = c.state(); c.run(60); const b = c.state(); c.paintedMoment(); const d = c.state(); c.run(60); const e = c.state(); return { back: a === d, twice: b === e, moved: a !== b, b }; });
    say('G8', r.back && r.twice && r.moved, `60 seconds run, back to the painted moment: identical ${r.back}; two runs of 60 seconds identical: ${r.twice}; the state did change in between: ${r.moved}. State after 60 s: ${r.b}`); await p.context().close();
  },

  async page() {
    const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
    await Promise.all([['phone', PHONE], ['computer', DESK]].map(async ([label, size]) => {
      const p = await open('?at=gate', size); await wait(1500); const found = []; const look = async what => { await p.evaluate(axe); const r = await p.evaluate(() => axe.run(document, { resultTypes: ['violations'] })); for (const v of r.violations) if (['serious', 'critical'].includes(v.impact)) found.push(`${what}: ${v.id} (${v.nodes[0].target})`); };
      await look('first view'); await p.click('#stage', { position: { x: 195, y: 330 } }); await wait(1500); const card = await p.locator('#card').innerText(); await look('a card'); await p.keyboard.press('Escape'); await p.click('#help'); await look('help'); await p.click('#evidence'); await p.click('#painter'); await wait(2500); await look('painter’s view with evidence');
      const banner = await p.locator('#banner').innerText(), noindex = await p.locator('meta[name=robots]').getAttribute('content'), href = await p.locator('#banner a').getAttribute('href'); await p.click('#lang'); await wait(300);
      const latin = await p.evaluate(() => { const t = []; const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (e.closest('[hidden]') || e.closest('script')) continue; const s = w.currentNode.textContent.trim(); if (/[A-Za-z]{2,}/.test(s.replace(/Shift|WASD|PageUp|\bEsc\b/g, ''))) t.push(s); } for (const e of document.querySelectorAll('main [aria-label]')) if (!e.closest('[hidden]') && /[A-Za-z]{2,}/.test(e.getAttribute('aria-label'))) t.push(e.getAttribute('aria-label')); return t; });
      const both = await p.evaluate(() => { const w = atlas.words, no = Object.keys(w).filter(k => !(w[k].length === 2 && w[k][0] && w[k][1] && /[\u4e00-\u9fff]/.test(w[k][1]))); for (const e of atlas.world.entries) if (e.name && !/[\u4e00-\u9fff]/.test(e.name.zh || '')) no.push(e.id); return no; });
      say('G9', !p.notes.length && !p.refused.length && !found.length && !latin.length && !both.length && noindex === 'noindex' && /reconstruction in progress, not the painting/.test(banner) && /复原/.test(banner) && href === '../#at-gate', `${label}: console errors ${p.notes.length} ${p.notes[0] || ''}; files refused ${p.refused.length} ${p.refused[0] || ''}; serious or critical accessibility findings ${found.length} ${found.join(' | ')}; words missing a language ${both.length}; English left showing in Chinese: ${latin.join(' / ') || 'none'}; noindex ${noindex === 'noindex'}; banner in both languages with the way back ${href}. A tapped card began: “${card.split('\n')[0]}”`); await p.context().close();
    }));
  },

  async speed() {
    const p = await open('?at=bridge', PHONE), out = []; for (const w of ['walk', 'fly', 'soar']) { await p.evaluate(w => { atlas.goTo('bridge', w); }, w); await wait(1500); await p.waitForFunction('atlas.ready', null, { timeout: 40000 }); out.push([w, await p.evaluate(() => new Promise(r => { let n = 0, t0 = performance.now(), most = 0; const f = () => { atlas.redraw(); n++; most = Math.max(most, atlas.last.calls); if (performance.now() - t0 > 4000) r({ fps: n / 4, calls: most, triangles: atlas.last.triangles }); else requestAnimationFrame(f); }; f(); }))]); }
    say('G10', out.every(([, o]) => o.calls < 150), `bridge stretch at a phone's size: ${out.map(([w, o]) => `${w} ${o.calls} draws, ${o.triangles} triangles, ${o.fps.toFixed(0)} pictures a second`).join('; ')}. The speed is this machine drawing without a graphics chip: only a rough guide, not a phone's`); await p.context().close();
  },
};

(async () => {
  const server = http.createServer((q, r) => { let f = path.join(SITE, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d || ''); }); }).listen(0); port = server.address().port;
  browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(groups).filter(n => n !== 'speed'), run = n => groups[n]().catch(e => say(n, false, 'did not finish: ' + String(e.message).slice(0, 400)));
  const line = [...names]; await Promise.all([0, 1].map(async () => { while (line.length) await run(line.shift()); }));      // two at a time: more would starve one another
  if (!process.argv[2]) await run('speed');                                                                               // alone, so that nothing else slows it
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})();
