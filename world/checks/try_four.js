/* Round four: no ghosts on the ground (P2), the doubtful entries (P3), speed at phone size (P4).
   node world/checks/try_four.js [P2] [P3] [P4] [JUMP] [DECK] [SMOOTH] [OPEN]      P4 last and alone: it measures time */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '../../site'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' };
let bad = 0; const say = (id, ok, text) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${text}`); };
const pick = process.argv.slice(2).filter(a => /^P\d|^(JUMP|DECK|SMOOTH|OPEN)$/.test(a)), out = (process.argv.find(a => a.startsWith('--out=')) || '').slice(6), asked = n => !pick.length || pick.includes(n);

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
        const pts = [], rest = [], r4 = m.geometry.attributes.aRest; for (let i = 0; i < pos.count; i++) if (tag.getX(i) === e.number) { pts.push([pos.getX(i), pos.getY(i), pos.getZ(i)]); rest.push([0, 1, 2].map(k => r4.array[4 * i + k])); } const [x0, y0, x1, y1] = e.doubt.box, dots = rest.map(q => A.P.toPainting(...q)); A.setPaint({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: 300 }); await settle(); await settle();
        const stage = document.getElementById('stage'), W = 600, H = Math.round(W * stage.clientHeight / stage.clientWidth), px = w.count(A.renderer, A.camera, W, H, 2).slice(), wear = w.count(A.renderer, A.camera, W, H, 4).slice(); let n = 0, painted = 0, mark = new Set(); for (let i = 0; i < px.length; i += 4) if (px[i + 1] + 256 * px[i + 2] === e.number) { n++; mark.add(px[i]); painted += wear[i + 3] > 0; } const k = 300 / H, whole = (x1 - x0) * (y1 - y0) / k / k;
        const f = A.P.toPainting(e.layout.X, e.layout.Y, e.layout.Z), Z = new Set(pts.map(q => q[2].toFixed(4)));
        out.push({ id: e.id, tris: pts.length / 3, flat: Z.size === 1 && Math.abs(pts[0][2] - e.place.Z) < .001, foot: Math.hypot(f[0] - e.doubt.foot[0], f[1] - Math.max(e.doubt.foot[1], y1)), box: Math.max(Math.abs(Math.min(...dots.map(q => q[0])) - x0), Math.abs(Math.max(...dots.map(q => q[0])) - x1), Math.abs(Math.min(...dots.map(q => q[1])) - y0), Math.abs(Math.max(...dots.map(q => q[1])) - y1)), shows: n / whole, painted: n ? painted / n : 0, mark: [...mark], card: null });
      }
      document.getElementById('painter').click(); await new Promise(q => setTimeout(q, 900)); A.clock.paintedMoment(); for (let i = 0; i < 600; i++) A.clock.step ? A.clock.step(.1) : 0; const still = pos.array.every((v, i) => v === was[i]) && !A.clock.movers?.some?.(q => /doubt/.test(q.name)), run = A.clock.t; A.clock.paintedMoment(); void cam; void L; void S;
      return { out, still, t: run };
    });
    // the taps: real ones, from the painter's view, on a dot where the cut-out shows
    const cards = {}; await p.click('#painter'); await p.waitForFunction('!!atlas.paint'); await p.evaluate(() => atlas.setSide('world'));      // the button opens the painting itself; the cut-outs stand in our world beside it
    await p.waitForTimeout(900);
    for (const o of list.out) {
      const at = await p.evaluate(async id => {
        const A = atlas, w = A.world, e = w.byId.get(id), [x0, y0, x1, y1] = e.doubt.box, st = document.getElementById('stage'), r = st.getBoundingClientRect(); document.getElementById('card').hidden = true; A.setPaint({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: 300 }); await settle(); const W = 600, H = Math.round(W * r.height / r.width), px = w.count(A.renderer, A.camera, W, H, 2), is = (i, j) => { const o = 4 * (j * W + i); return px[o + 1] + 256 * px[o + 2] === e.number; }; let best = null;
        for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) if (is(i, j)) { let n = 0; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) n += is(i + a, j + b); const x = r.left + (i + .5) / W * r.width, y = r.top + (1 - (j + .5) / H) * r.height, top = document.elementFromPoint(x, y) === st; if (top && (!best || n > best[2])) best = [x, y, n]; } return best; }, o.id);
      if (at) { await p.mouse.click(at[0], at[1]); await p.waitForTimeout(60); cards[o.id] = await p.evaluate(() => { const c = document.getElementById('card'); return c.hidden ? null : { entry: c.dataset.entry, text: c.innerText, marks: [...c.querySelectorAll('.mark')].map(m => m.textContent) }; }); }
    }
    for (const o of list.out) { const c = cards[o.id], ok = o.flat && o.tris > 0 && o.foot < 3 && o.box < 3 && o.mark.every(m => m === 4) && o.mark.length > 0 && o.painted >= .9 && !!c && c.entry === o.id && /could not tell|perhaps an? (person|animal)/i.test(c.text); o.ok = ok; console.log(`      ${ok ? 'pass' : 'FAIL'}  ${o.id}  upright and flat: ${o.flat}; foot off by ${o.foot.toFixed(1)} dots, outline by ${o.box.toFixed(1)}; from the painter's side ${(o.shows * 100).toFixed(0)} in 100 of its box shows, ${(o.painted * 100).toFixed(0)} in 100 of that in paint; marked ${o.mark.map(m => m === 4 ? 'uncertain' : m)}; its tap says: ${c ? c.text.split('\n').filter(t => /could not|perhaps/i.test(t))[0]?.slice(0, 90) : 'nothing'}`); }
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

  /* The walking surface of the bridge from the painter's seat: what we added beside what he painted, and the planks across it. */
  const DECK = async () => {
    const p = await open(); await p.click('#painter'); await p.waitForFunction('!!atlas.paint'); await p.waitForTimeout(900); await p.evaluate(settle);
    const r = await p.evaluate(async () => {
      const A = atlas, w = A.world, W = 960, H = 600, ids = ['bridge-bridge/deck', 'bridge-bridge/ramp', 'bridge-bridge/far-ramp', 'bridge-bridge/deck-seen'], nums = new Set(ids.map(i => w.byId.get(i)?.number).filter(Boolean)), out = [], line = { n: 0, dark: 0 }, aside = [], tops = ids.flatMap(i => (w.byId.get(i)?.part.faces || []).filter(f => { const [a, b, c] = f.p, u = [0, 1, 2].map(k => b[k] - a[k]), v = [0, 1, 2].map(k => c[k] - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return Math.abs(n[1]) > .6 * Math.hypot(...n); }).map(f => f.p.map(q => A.P.toPainting(...q)))), inPoly = (l, x, y) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [d, e] = l[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; }; A.clock.running = false; A.clock.paintedMoment(); const st = document.getElementById('stage'), h = 600;
      const lum = (d, i) => d[i] * .35 + d[i + 1] * .5 + d[i + 2] * .15;
      for (const [cx, cy] of [[17700, 1000], [17900, 700], [18200, 420], [18900, 420], [19350, 420]]) {
        A.setPaint({ cx, cy, h }); await settle(); A.setPaint({ cx, cy, h }); await settle(); const wide = h * st.clientWidth / st.clientHeight, k = wide / W, Hh = Math.round(h / k), X0 = A.paint.cx - wide / 2, Y0 = A.paint.cy - h / 2, own = w.count(A.renderer, A.camera, W, Hh, 2).slice(), flag = w.count(A.renderer, A.camera, W, Hh, 4).slice();
        const L = w.pools.find(q => q.saw), all = L.list; L.list = all.filter(c => nums.has(L.data[c.lines[0] * 16 + 10])); L.sign = null; A.draw(); const pic = w.count(A.renderer, A.camera, W, Hh, 0).slice(); L.list = all; L.sign = null; A.draw();      // of the ink, only the deck's own: a fence drawn before a patch is not the patch
        const kind = new Uint8Array(W * Hh); for (let i = 0; i < kind.length; i++) if (nums.has(own[4 * i + 1] + 256 * own[4 * i + 2])) kind[i] = flag[4 * i + 3] ? 2 : 1;
        const R = Math.round(12 / k), bare = new Uint8Array(kind.length); { const row = new Uint8Array(kind.length); for (let y = 0; y < Hh; y++) { let last = -99; for (let x = 0; x < W; x++) { if (!kind[y * W + x]) last = x; if (x - last <= R) row[y * W + x] = 1; } last = 1e9; for (let x = W - 1; x >= 0; x--) { if (!kind[y * W + x]) last = x; if (last - x <= R) row[y * W + x] = 1; } } for (let x = 0; x < W; x++) { let last = -99; for (let y = 0; y < Hh; y++) { if (row[y * W + x]) last = y; bare[y * W + x] = y - last > R ? 1 : 0; } last = 1e9; for (let y = Hh - 1; y >= 0; y--) { if (row[y * W + x]) last = y; if (last - y <= R) bare[y * W + x] = 0; } } }      // painted deck, and not the rim of a painted person that shows round our shape
        const edge = w.byId.get('bridge-bridge/deck-seen')?.number ?? -1, strip = m => own[4 * m + 1] + 256 * own[4 * m + 2] === edge; const seen = new Uint8Array(kind.length); for (let i = 0; i < kind.length; i++) if (kind[i] === 1 && !seen[i]) {
          const q = [i]; seen[i] = 1; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let a = 0; a < q.length; a++) { const x = q[a] % W, y = Math.floor(q[a] / W); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = (y + v) * W + x + u; if (x + u >= 0 && x + u < W && y + v >= 0 && y + v < Hh && kind[m] === 1 && !seen[m] && strip(m) === strip(i)) { seen[m] = 1; q.push(m); } } }
          if (q.length < 400) continue; const some = q.filter((_, j) => j % Math.ceil(q.length / 60) === 0), on = some.filter(m => { const x = X0 + (m % W + .5) * k, y = Y0 + (Hh - .5 - Math.floor(m / W)) * k; return tops.some(l => inPoly(l, x, y)); }).length / some.length; if (on < .5) { aside.push([Math.round(X0 + (x0 + x1) / 2 * k), Math.round(Y0 + (Hh - 1 - (y0 + y1) / 2) * k), q.length].join()); continue; }      // the upright side of a beam is not the walking surface
          let near = []; for (const reach of [60, 120, 240, 480]) { near = []; for (let y = Math.max(0, y0 - reach); y <= Math.min(Hh - 1, y1 + reach); y++) for (let x = Math.max(0, x0 - reach); x <= Math.min(W - 1, x1 + reach); x++) if (kind[y * W + x] === 2 && (bare[y * W + x] || strip(i)) && strip(y * W + x) === strip(i)) near.push(4 * (y * W + x)); if (near.length > 600) break; }      // like with like: the strip along the fence, painted full of planks, with itself; the walk between the people, left bare, with the nearest painted walk
          const mid = [0, 1, 2].map(c => near.map(j => pic[j + c]).sort((a, b) => a - b)[near.length >> 1]), mean = [0, 1, 2].map(c => q.reduce((s, m) => s + Math.abs(pic[4 * m + c] - mid[c]), 0) / q.length); out.push({ at: [Math.round(X0 + (x0 + x1) / 2 * k), Math.round(Y0 + (Hh - 1 - (y0 + y1) / 2) * k)], n: q.length, near: near.length, mean, lean: q.reduce((s, m) => s + lum(pic, 4 * m), 0) / q.length - lum(mid, 0), id: w.entries[own[4 * i + 1] + 256 * own[4 * i + 2] - 1].id.slice(14) });
        }
        for (const id of ids.slice(0, 2)) { const l = w.byId.get(id).part.inks.filter(q => q.p.length === 2).map(q => [A.P.toPainting(...q.p[0]), A.P.toPainting(...q.p.at(-1))]); for (let i = 0; i + 1 < l.length; i++) for (let u = .04; u < 1; u += .04) {
          const at = (m, v) => [l[m][0][0] + (l[m][1][0] - l[m][0][0]) * v, l[m][0][1] + (l[m][1][1] - l[m][0][1]) * v], a = at(i, u), b = at(i + 1, u), px = q => { const x = Math.round((q[0] - X0) / k), y = Hh - 1 - Math.round((q[1] - Y0) / k); return x > 3 && y > 3 && x < W - 4 && y < Hh - 4 ? y * W + x : -1; }, m = px(a), c = px([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); if (m < 0 || c < 0) continue; let all = true; for (let v = -3; v < 4; v++) if (kind[m + v * W] !== 1) all = false; if (!all || kind[c] !== 1) continue;
          let dark = 1e9; for (let v = -2; v < 3; v++) dark = Math.min(dark, lum(pic, 4 * (m + v * W))); let open = 0; for (let v = -1; v < 2; v++) open += lum(pic, 4 * (c + v)) / 3; line.n++; if (dark < open - 12) line.dark++; else (line.miss ||= []).push(id.slice(14) + i + '@' + a.map(Math.round) + ' ' + Math.round(dark) + '/' + Math.round(open)); } }
      } return { out, line, aside, gone: !w.byId.get('bridge-bridge/deck-seen') };
    });
    if (process.argv.includes('--miss')) console.log((r.line.miss || []).join('; ')); const top = o => Math.max(...o.mean), off = r.out.filter(o => !(top(o) <= 15) || !o.near); r.out.sort((a, b) => b.n - a.n).slice(0, 8).forEach(o => console.log(`      patch at ${o.at}, ${o.n} dots: ${o.mean.map(v => v.toFixed(1)).join(', ')} off the painted deck beside it (${o.near} dots)`));
    if (r.gone) console.log('      DECK  not asked any more: it set our added planks beside the strip of the deck that wore his paint, and since the bridge was rebuilt as a place in round five there is no such strip; the deck is one drawn surface'); else say('DECK', r.out.length > 0 && !off.length && r.line.dark >= .9 * r.line.n, `${r.out.length} added patches of 400 dots or more on the bridge's walking surface, painter's seat, nothing laid over: worst ${Math.max(...r.out.map(top)).toFixed(1)} of 255 off the middle tone of the painted deck beside (allowed 15)${off.length ? '; over: ' + off.map(o => o.id + ' ' + o.at + ' ' + o.n + 'd/' + o.near + ' ' + o.mean.map(Math.round) + ' ' + top(o).toFixed(1) + (o.lean > 0 ? ' lighter' : ' darker')).join(', ') : ''}; plank lines run across them at ${r.line.dark} of ${r.line.n} places looked at (set aside, as the upright side of the ramp's outer beam: ${[...new Set(r.aside)].join(' and ') || 'none'})`); await p.context().close();
  };

  /* Smooth edges: on at the start everywhere; off once, and for good, where the device cannot hold about 30 pictures a second. */
  const SMOOTH = async () => {
    const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: 'no-preference' }); const r = await p.evaluate(async () => {
      const { Smooth } = await import('./smooth.js'), run = f => { const s = new Smooth(), on = []; for (let i = 0; i < 4000; i++) { s.note(f(i)); on.push(s.on); } return { start: on[0], end: on.at(-1), changes: s.changes, turns: on.filter((v, i) => i && v !== on[i - 1]).length }; };
      const fake = { fast: run(() => 1 / 60), thirty: run(() => 1 / 30), slow: run(() => 1 / 15), late: run(i => i < 300 ? 1 / 60 : 1 / 10), early: run(i => i < 60 ? 1 / 10 : 1 / 60) }, first = atlas.smooth.on || atlas.smooth.changes === 1; atlas.clock.running = true; const seen = [atlas.smooth.on], t0 = performance.now(); while (performance.now() - t0 < 9000) { await new Promise(requestAnimationFrame); if (seen.at(-1) !== atlas.smooth.on) seen.push(atlas.smooth.on); }
      return { fake, first, seen, here: { on: atlas.smooth.on, n: atlas.smooth.n, time: atlas.smooth.time, changes: atlas.smooth.changes } };
    }), f = r.fake, ok = f.fast.end && f.thirty.end && !f.slow.end && f.late.end && !f.early.end && Object.values(f).every(v => v.start && v.turns <= 1 && v.changes <= 1) && r.first && r.here.changes <= 1 && r.seen.length <= 2;
    say('SMOOTH', ok, `told 60 a second: stays on ${f.fast.end}; 30: on ${f.thirty.end}; 15: goes off ${!f.slow.end}; slow only later: on ${f.late.end}; slow only at first: off, and stays off ${!f.early.end}. On this machine, itself drawing: ${(r.here.n / r.here.time).toFixed(1)} a second over ${r.here.time.toFixed(1)} s, so it is ${r.here.on ? 'on' : 'off'} after ${r.here.changes} change`); await p.context().close();
  };

  /* The opening place at the bridge, at a phone's size: in the first ten seconds nothing stands within four body lengths in front.
     The picture is drawn only as deep as that; whatever shows in it besides the ground, the water and the line between them is too near. */
  const OPEN = async () => {
    const near = async (viewport, touch) => {
      const p = await open({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }); await p.evaluate(settle); const r = await p.evaluate(async () => {
        const A = atlas, w = A.world, out = []; A.goTo('bridge', 'walk'); await new Promise(q => setTimeout(q, 1200)); A.clock.running = false; A.clock.paintedMoment(); let t = 0; const L = 4 * 1.6 * A.mover.size;
        const g = w.data.starts.bridge[0], at = A.P.toLevel(...g), put = Math.hypot(at.X - A.mover.X, at.Z - A.mover.Z) < .3;
        for (const s of [0, 3, 10]) {
          while (t < s * 30) { A.clock.step(); t++; } await settle(); A.draw(); const cam = A.camera, far = cam.far, st = document.getElementById('stage'), W = 300, H = Math.round(W * st.clientHeight / st.clientWidth), all = w.count(A.renderer, cam, W, H, 2); let bridge = 0; const who = {}; for (let i = 0; i < all.length; i += 4) { const e = w.entries[all[i + 1] + 256 * all[i + 2] - 1]; if (e && e.id.startsWith('bridge-bridge/')) bridge++; }
          cam.far = L; cam.updateProjectionMatrix(); const px = w.count(A.renderer, cam, W, H, 2); let n = 0; for (let i = 0; i < px.length; i += 4) { const e = w.entries[px[i + 1] + 256 * px[i + 2] - 1]; if (e && e.kind !== 'bank' && e.kind !== 'shade') {      /* a shade lies on the ground, and the ground is not in the way */  n++; who[e.id] = (who[e.id] || 0) + 1; } } cam.far = far; cam.updateProjectionMatrix(); out.push({ s, n: n / W / H * 100, who: Object.keys(who).sort((a, b) => who[b] - who[a]).slice(0, 4), bridge: bridge / W / H * 100 });
        } return { out, L, put };
      }); await p.context().close(); return r;
    };
    const [ph, pc] = await Promise.all([near({ width: 390, height: 844 }, true), near({ width: 1280, height: 800 }, false)]), tell = r => r.out.map(o => `${o.s} s: ${o.n.toFixed(1)}${o.who.length ? ' (' + o.who.join(', ') + ')' : ''}`).join('; ');
    say('OPEN', ph.put && ph.out.every(o => o.n === 0 && o.bridge > 5), `opening place at the bridge, 390 by 844: parts in 100 of the picture taken by anything nearer than four body lengths (${ph.L.toFixed(1)} m): ${tell(ph)}; the bridge itself fills ${ph.out.map(o => o.bridge.toFixed(0)).join(', ')}. At 1280 by 800, told and not marked: ${tell(pc)}`);
  };

  const P4 = async () => {
    const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    for (const [mode, held, on] of [['walk', true, false], ['fly', false, false], ['soar', false, false], ['walk', false, true], ['fly', false, true], ['soar', false, true]]) {
      await p.evaluate(on => { atlas.smooth.done = true; atlas.smooth.on = on; }, on);
      await p.evaluate(m => { atlas.goTo('bridge', m); atlas.clock.running = false; }, mode); await p.waitForTimeout(1200); if (mode === 'walk') await p.evaluate(() => { const a = atlas.P.toLevel(17650, 1500), b = atlas.P.toLevel(18230, 600); atlas.mover.put('walk', { X: a.X, Z: a.Z, yaw: Math.atan2(b.X - a.X, a.Z - b.Z) }); atlas.redraw(); });      // the foot of the bridge, facing the crowd
      await p.waitForTimeout(200); await p.waitForFunction('atlas.ready', null, { timeout: 60000 });
      const o = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(), f = () => { atlas.redraw(); n++; const t = performance.now() - t0; if (t > 4000) r({ fps: n / t * 1000, ...atlas.last }); else requestAnimationFrame(f); }; f(); }));
      say(held ? 'P4' : 'P4 (told, no mark)', !held || o.fps >= 15 && o.triangles < 150000 && o.calls < 60, `${mode}, smooth edges ${on ? 'on' : 'off, as this machine would choose'}, bridge stretch, 390 by 844, time held: ${o.fps.toFixed(1)} pictures a second${held ? ' (needs 15)' : ''}, ${o.triangles.toLocaleString('en')} triangles${held ? ' (under 150,000)' : ''}, ${o.calls} draw calls${held ? ' (under 60)' : ''}`);
    }
    console.log('      a test browser without a graphics chip; no real phone has been tried'); await p.context().close();
  };

  await Promise.all([asked('P2') && P2(), asked('P3') && P3(), (!pick.length || process.argv.includes('JUMP')) && JUMP(), (!pick.length || pick.includes('DECK')) && DECK()].filter(Boolean).map(j => j.catch(e => say('try-out', false, 'did not finish: ' + String(e.message).slice(0, 600)))));
  if (asked('OPEN')) await OPEN().catch(e => say('OPEN', false, 'did not finish: ' + String(e.message).slice(0, 300)));
  if (asked('SMOOTH')) await SMOOTH().catch(e => say('SMOOTH', false, 'did not finish: ' + String(e.message).slice(0, 300)));
  if (asked('P4')) await P4().catch(e => say('P4', false, 'did not finish: ' + String(e.message).slice(0, 300)));
  await b.close(); sv.close(); process.exit(bad ? 1 : 0);
})();
