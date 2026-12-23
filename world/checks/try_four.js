/* Round four: no ghosts on the ground (P2), the doubtful entries (P3), speed at phone size (P4).
   node world/checks/try_four.js [P2] [P3] [P4] [JUMP]      P4 last and alone: it measures time */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '../../site'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' };
let bad = 0; const say = (id, ok, text) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${text}`); };
const pick = process.argv.slice(2).filter(a => /^P\d|^JUMP/.test(a)), out = (process.argv.find(a => a.startsWith('--out=')) || '').slice(6), asked = n => !pick.length || pick.includes(n);

(async () => {
  const sv = http.createServer((q, r) => { let p = path.join(SITE, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); r.end(d || ''); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1200, height: 800 }, ...o }), p = await c.newPage(); p.on('pageerror', e => say('page', false, String(e))); p.on('console', m => m.type() === 'error' && say('page', false, m.text().slice(0, 200))); await p.goto(`http://localhost:${sv.address().port}/world/?at=bridge&still=1`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 60000 }); return p; };
  const settle = 'window.settle = async () => { for (let i = 0; i < 500; i++) { atlas.draw(); if (!atlas.world.waiting) return true; await new Promise(q => setTimeout(q, 25)); } return false; };';

  const P2 = async () => {
    const p = await open(); await p.click('#painter'); await p.waitForFunction('!!atlas.paint'); await p.waitForTimeout(400); await p.evaluate(settle);
    const list = await p.evaluate(async out => {
      const A = atlas, w = A.world, st = document.getElementById('stage'); A.clock.paintedMoment(); const things = [...new Map(w.made.entries.filter(e => e.thing).map(e => [e.thing.id, e.thing])).values()].filter(e => !['house', 'building', 'bridge', 'wall'].includes(e.kind)), all = [...w.entries.filter(e => e.kind === 'figure' || e.kind === 'doubtful'), ...things.filter(t => !w.entries.some(e => e.kind === 'figure' && e.id === t.id))]; window.kindsOf = things.map(t => t.id + ' ' + t.kind);
      let s = 3030; const draw = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, some = []; const bag = [...all]; while (some.length < 30) some.push(...bag.splice(Math.floor(draw() * bag.length), 1));
      const lum = q => q[0] * .35 + q[1] * .5 + q[2] * .15, res = [];
      for (const e of some) {
        const sh = e.shape || (b => b && [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]])(e.box), xs = sh.map(q => q[0]), ys = sh.map(q => q[1]), X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys), h = Math.max(260, Y1 - Y0 + 140, (X1 - X0 + 140) * st.clientHeight / st.clientWidth);
        const view = async () => { A.setPaint({ cx: (X0 + X1) / 2, cy: (Y0 + Y1) / 2, h }); await settle(); A.setPaint({ cx: (X0 + X1) / 2, cy: (Y0 + Y1) / 2, h }); await settle(); }; await view(); const W = 700, H = Math.round(W * st.clientHeight / st.clientWidth), k = h / H, x0 = A.paint.cx - W * k / 2, y0 = A.paint.cy - h / 2;
        const was = w.scene.children.map(o => o.visible); const read = show => { const px = w.count(A.renderer, A.camera, W, H, show); return (i, j) => { const o = 4 * ((H - 1 - j) * W + i); return [px[o], px[o + 1], px[o + 2], px[o + 3]]; }; };
        const own = read(2), mine = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = own(i, j), n = q[1] + 256 * q[2]; if (n) { const id = w.entries[n - 1]?.id || ''; if (id === e.id || id.startsWith(e.id + '/')) mine[j * W + i] = 1; } }
        for (const o of w.scene.children) if (o !== w.ground.group) o.visible = false; const pic = read(0); const patch = [], ring = [];
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + (i + .5) * k, y = y0 + (j + .5) * k; if (x < 14 || y < 9 || y > 1748) continue; const q = pic(i, j).slice(0, 3); if (mine[j * W + i] || (x > X0 && x < X1 && y > Y0 && y < Y1)) patch.push(q); else if (x > X0 - 60 && x < X1 + 60 && y > Y0 - 60 && y < Y1 + 60) ring.push(q); }
        w.scene.children.forEach((o, i) => { o.visible = was[i]; }); const mid = [0, 1, 2].map(c => ring.map(q => q[c]).sort((a, b) => a - b)[ring.length >> 1]), L0 = lum(mid);
        res.push({ id: e.id, n: patch.length, mean: [0, 1, 2].map(c => patch.reduce((s, q) => s + Math.abs(q[c] - mid[c]), 0) / patch.length), ink: patch.filter(q => lum(q) < L0 - 40).length, box: [X0, Y0, X1, Y1], ringInk: ring.filter(q => lum(q) < L0 - 40).length / ring.length }); void out;
      } return { res, of: all.length, kinds: things.map(t => t.id + ' ' + t.kind).join(', '), ofThings: things.length };
    }, out);
    if (process.argv.includes('--kinds')) console.log(list.kinds); const off = list.res.filter(o => !(o.n > 0 && Math.max(...o.mean) <= 12 && o.ink === 0)); for (const o of list.res) console.log(`      ${off.includes(o) ? 'FAIL' : 'pass'}  ${o.id.padEnd(16)} ${o.n} dots, off the tone around by ${o.mean.map(v => v.toFixed(1)).join(', ')}; ink ${o.ink}; ink round about ${(100 * o.ringInk).toFixed(1)} in 100`);
    say('P2', !off.length, `30 of ${list.of} built things drawn by seed 3030, every built thing hidden, painter's view: ${30 - off.length} of 30 show bare ground within 12 of 255 of the middle tone around, with no ink${off.length ? '. Not: ' + off.map(o => o.id).join(', ') : ''}`); await p.context().close();
  };

  const P3 = async () => {
    const p = await open(); await p.evaluate(settle); const list = await p.evaluate(async () => {
      const A = atlas, w = A.world, cam = A.camera.clone(), L = A.lens, S = A.painted.shared, out = [], d = w.entries.filter(e => e.kind === 'doubtful'), m = w.doubtful[0], pos = m.geometry.attributes.position, tag = m.geometry.attributes.aTag, was = pos.array.slice(); document.getElementById('painter').click(); await new Promise(q => setTimeout(q, 900));
      for (const e of d) {
        const pts = []; for (let i = 0; i < pos.count; i++) if (tag.getX(i) === e.number) pts.push([pos.getX(i), pos.getY(i), pos.getZ(i)]); const [x0, y0, x1, y1] = e.doubt.box, dots = pts.map(q => A.P.toPainting(...q)); A.setPaint({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: 300 }); await settle(); await settle();
        const stage = document.getElementById('stage'), W = 600, H = Math.round(W * stage.clientHeight / stage.clientWidth), px = w.count(A.renderer, A.camera, W, H, 2).slice(), wear = w.count(A.renderer, A.camera, W, H, 4).slice(); let n = 0, painted = 0, mark = new Set(); for (let i = 0; i < px.length; i += 4) if (px[i + 1] + 256 * px[i + 2] === e.number) { n++; mark.add(px[i]); painted += wear[i + 3] > 0; } const k = 300 / H, whole = (x1 - x0) * (y1 - y0) / k / k;
        const f = A.P.toPainting(e.place.X, e.place.Y, e.place.Z), Z = new Set(pts.map(q => q[2].toFixed(4)));
        out.push({ id: e.id, tris: pts.length / 3, flat: Z.size === 1 && Math.abs(pts[0][2] - e.place.Z) < .001, foot: Math.hypot(f[0] - e.doubt.foot[0], f[1] - Math.max(e.doubt.foot[1], y1)), box: Math.max(Math.abs(Math.min(...dots.map(q => q[0])) - x0), Math.abs(Math.max(...dots.map(q => q[0])) - x1), Math.abs(Math.min(...dots.map(q => q[1])) - y0), Math.abs(Math.max(...dots.map(q => q[1])) - y1)), shows: n / whole, painted: n ? painted / n : 0, mark: [...mark], card: null });
      }
      document.getElementById('painter').click(); await new Promise(q => setTimeout(q, 900)); A.clock.paintedMoment(); for (let i = 0; i < 600; i++) A.clock.step ? A.clock.step(.1) : 0; const still = pos.array.every((v, i) => v === was[i]) && !A.clock.movers?.some?.(q => /doubt/.test(q.name)), run = A.clock.t; A.clock.paintedMoment(); void cam; void L; void S;
      return { out, still, t: run };
    });
    // the taps: real ones, from the painter's view, on a dot where the cut-out shows
    const cards = {}; await p.click('#painter'); await p.waitForFunction('!!atlas.paint'); await p.waitForTimeout(900);
    for (const o of list.out) {
      const at = await p.evaluate(async id => {
        const A = atlas, w = A.world, e = w.byId.get(id), [x0, y0, x1, y1] = e.doubt.box, st = document.getElementById('stage'), r = st.getBoundingClientRect(); document.getElementById('card').hidden = true; A.setPaint({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: 300 }); await settle(); const W = 600, H = Math.round(W * r.height / r.width), px = w.count(A.renderer, A.camera, W, H, 2), is = (i, j) => { const o = 4 * (j * W + i); return px[o + 1] + 256 * px[o + 2] === e.number; }; let best = null;
        for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) if (is(i, j)) { let n = 0; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) n += is(i + a, j + b); const x = r.left + (i + .5) / W * r.width, y = r.top + (1 - (j + .5) / H) * r.height, top = document.elementFromPoint(x, y) === st; if (top && (!best || n > best[2])) best = [x, y, n]; } return best; }, o.id);
      if (at) { await p.mouse.click(at[0], at[1]); await p.waitForTimeout(60); cards[o.id] = await p.evaluate(() => { const c = document.getElementById('card'); return c.hidden ? null : { entry: c.dataset.entry, text: c.innerText, marks: [...c.querySelectorAll('.mark')].map(m => m.textContent) }; }); }
    }
    for (const o of list.out) { const c = cards[o.id], ok = o.flat && o.tris > 0 && o.foot < 3 && o.box < 3 && o.mark.every(m => m === 4) && o.mark.length > 0 && o.painted >= .9 && !!c && c.entry === o.id && /could not tell (whether this is a person|what animal)/.test(c.text); o.ok = ok; console.log(`      ${ok ? 'pass' : 'FAIL'}  ${o.id}  upright and flat: ${o.flat}; foot off by ${o.foot.toFixed(1)} dots, outline by ${o.box.toFixed(1)}; from the painter's side ${(o.shows * 100).toFixed(0)} in 100 of its box shows, ${(o.painted * 100).toFixed(0)} in 100 of that in paint; marked ${o.mark.map(m => m === 4 ? 'uncertain' : m)}; its tap says: ${c ? c.text.split('\n').filter(t => /could not/.test(t))[0]?.slice(0, 90) : 'nothing'}`); }
    say('P3', list.out.length === 22 && list.out.every(o => o.ok) && list.still, `${list.out.length} of 22 doubtful entries stand as flat cut-outs on their foot points, ${list.out.filter(o => o.ok).length} as they should; each was tapped and says that the count could not tell; none moves in ${list.t.toFixed(0)} s on the clock: ${list.still}`); await p.context().close();
  };

  /* After a jump the page draws until it is ready and then rests. What it rests on must be the whole picture. */
  const JUMP = async () => {
    const p = await open(); const r = await p.evaluate(async () => {
      const A = atlas, w = A.world, out = []; A.clock.running = false;
      for (const [x, g, Y, yaw, pitch] of [[18350, 1000, 13, -Math.PI / 2, -.36], [30500, 1200, 9, .4, -.3], [9500, 900, 16, 1.2, -.5], [23800, 1300, 7, 2.6, -.2], [17000, 1500, 11, 0, -.3]]) {
        const at = A.P.toLevel(x, g); A.mover.put('fly', { X: at.X, Z: at.Z, Y, yaw, pitch }); A.redraw(); for (let i = 0; i < 400 && !(i > 4 && A.ready); i++) await new Promise(q => setTimeout(q, 30)); await new Promise(q => setTimeout(q, 400));
        const rested = [A.last.triangles, A.last.calls]; w.paint.refresh({ x0: 0, x1: 36824 }); for (let i = 0; i < 400 && !(i > 4 && A.ready); i++) await new Promise(q => setTimeout(q, 30)); await new Promise(q => setTimeout(q, 400)); const again = [A.last.triangles, A.last.calls]; A.draw(); const now = [A.last.triangles, A.last.calls]; out.push([rested, again, now]);
      } return out;
    });
    say('JUMP', r.every(([a, b, c]) => String(a) === String(c) && String(b) === String(c)), `five jumps across the scroll: the picture the page comes to rest on is the whole one (triangles at rest, after the painter's map is made anew, and drawn once more: ${r.map(q => q.map(v => v[0]).join('/')).join(', ')})`); await p.context().close();
  };

  const P4 = async () => {
    const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    for (const [mode, held] of [['walk', true], ['fly', false], ['soar', false]]) {
      await p.evaluate(m => { atlas.goTo('bridge', m); atlas.clock.running = false; }, mode); await p.waitForTimeout(1200); await p.waitForFunction('atlas.ready', null, { timeout: 60000 });
      const o = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(), f = () => { atlas.redraw(); n++; const t = performance.now() - t0; if (t > 5000) r({ fps: n / t * 1000, ...atlas.last }); else requestAnimationFrame(f); }; f(); }));
      say(held ? 'P4' : 'P4 (told, no mark)', !held || o.fps >= 15 && o.triangles < 150000 && o.calls < 60, `${mode}, bridge stretch, 390 by 844, time held: ${o.fps.toFixed(1)} pictures a second${held ? ' (needs 15)' : ''}, ${o.triangles.toLocaleString('en')} triangles${held ? ' (under 150,000)' : ''}, ${o.calls} draw calls${held ? ' (under 60)' : ''}`);
    }
    console.log('      a test browser without a graphics chip; no real phone has been tried'); await p.context().close();
  };

  await Promise.all([asked('P2') && P2(), asked('P3') && P3(), (!pick.length || process.argv.includes('JUMP')) && JUMP()].filter(Boolean).map(j => j.catch(e => say('try-out', false, 'did not finish: ' + String(e.message).slice(0, 600)))));
  if (asked('P4')) await P4().catch(e => say('P4', false, 'did not finish: ' + String(e.message).slice(0, 300)));
  await b.close(); sv.close(); process.exit(bad ? 1 : 0);
})();
