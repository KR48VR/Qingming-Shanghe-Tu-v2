// Tries every place of the painting that can be set moving.
// The pass marks were set before the first one was built: with the movement off the page is the painting, unchanged; the movement starts and ends on
// the painted pose; one tap stops it; a device that asks for less movement never sees it; what is said about it names its source or is marked as a
// reading; and the first screen fetches none of it.
// Added on 18 December, before it was built: where a moving piece would travel less than 1.8 dots of the screen, the painting comes closer by itself,
// by a glide and not a jump, until it can be seen with every moving part in view, and goes back to the size and the place it had when the movement is
// over; where the movement can be seen already the size is left alone; and a visitor who moves or sizes the painting meanwhile is not taken back.
const { chromium } = require('playwright'); const fs = require('fs');
const url = process.argv[2].replace(/#.*$/, ''), shots = process.argv[3];
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const settled = p => p.waitForFunction(() => { const s = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('#tiles img')].every(i => { const r = i.getBoundingClientRect(); return r.right < s.left || r.left > s.right || (i.complete && i.naturalWidth > 0); }); }, null, { timeout: 8000 }).catch(() => {});
const places = () => { const A = window.RIVER_ATLAS, list = []; A.order.forEach(t => (t === A.scene.tag ? A.scene : A.stretches[t]).activities.forEach(a => { if (a.moving) list.push(a); })); return list; };
(async () => {
  const b = await chromium.launch(); const out = {};
  const helper = await (await b.newContext()).newPage();        // a blank page, used only to compare two screenshots
  // how far apart two pictures are inside a box, and the small shift (up to two screen dots each way) that brings them closest
  const compare = (a, bb, box) => helper.evaluate(async ([a, bb, box]) => {
    const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; }); const [ia, ib] = await Promise.all([load(a), load(bb)]);
    const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height; const x = c.getContext('2d', { willReadFrequently: true });
    const grey = im => { x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, g = new Float32Array(c.width * c.height); for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3; return g; };
    const A = grey(ia), B = grey(ib); let most = 0; for (let i = 0; i < A.length; i++) most = Math.max(most, Math.abs(A[i] - B[i]));
    const [x0, y0, x1, y1] = box.map(Math.round), err = (dx, dy) => { let s = 0, n = 0; for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { s += Math.abs(A[yy * c.width + xx] - B[(yy + dy) * c.width + xx + dx]); n++; } return s / n; };
    let best = { e: 1e9 }; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const e = err(dx, dy); if (e < best.e) best = { e, dx, dy }; }
    return { largestAnywhere: Math.round(most), inBox: +err(0, 0).toFixed(2), closest: +best.e.toFixed(2), shift: [best.dx, best.dy] };
  }, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + bb.toString('base64'), box]);

  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: touch ? 3 : 1, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const o = { places: {} }, scale = touch ? 3 : 1;
    // the first screen: how heavy it is, and that nothing of any movement is fetched before it is asked for
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
    o.first = await p.evaluate(() => { const r = performance.getEntriesByType('resource'); return { weightKB: Math.round(r.reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0) / 1024), movingFetched: r.filter(e => /\/moving\//.test(e.name)).length }; });
    const list = await p.evaluate(`(${places})().map(a => ({ tag: a.tag, box: a.moving.box, span: a.moving.span, pieces: a.moving.pieces.map(q => ({ swing: q.swing, stroke: q.stroke, travel: q.travel })) }))`);
    const FULL = await p.evaluate(() => window.RIVER_ATLAS.tiles.full[1]);
    // the sheet's size and place, and whether everything that moves is inside the view
    const where = sp => p.evaluate(sp => { const sh = document.getElementById('sheet'), st = document.getElementById('stage'), r = sh.getBoundingClientRect(), v = st.getBoundingClientRect();
      return { h: sh.offsetHeight, left: Math.round(st.scrollLeft), top: Math.round(st.scrollTop), inView: !sp || (r.left + sp[0] * r.width >= v.left - 1 && r.left + sp[2] * r.width <= v.right + 1 && r.top + sp[1] * r.height >= v.top - 1 && r.top + sp[3] * r.height <= v.bottom + 1) }; }, sp);
    // press the button and follow the sheet's size on the screen, frame by frame, until the pieces are in
    const startFollowing = () => p.evaluate(() => new Promise(done => { const sh = document.getElementById('sheet'), o = [], t0 = performance.now(); document.querySelector('[data-do="move"]').click();
      const tick = () => { o.push([performance.now() - t0, sh.getBoundingClientRect().height]); if (document.querySelector('#sheet .moving.on') || performance.now() - t0 > 9000) done(o); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }));
    const glideOf = track => { const moved = track.filter((t, i) => i && Math.abs(t[1] - track[i - 1][1]) > 0.01); if (!moved.length) return { frames: 0, ms: 0, largest: 1 };
      const first = track.findIndex((t, i) => i && Math.abs(t[1] - track[i - 1][1]) > 0.01), last = track.length - 1 - [...track].reverse().findIndex((t, i, a) => i < a.length - 1 && Math.abs(t[1] - a[i + 1][1]) > 0.01);
      let largest = 1; for (let i = first; i <= last; i++) largest = Math.max(largest, track[i][1] / track[i - 1][1], track[i - 1][1] / track[i][1]);
      return { frames: last - first + 1, ms: Math.round(track[last][0] - track[first - 1][0]), largest: +largest.toFixed(3) }; };
    const unhide = on => p.evaluate(on => { const m = document.querySelector('#sheet .moving'); if (m) m.style.visibility = on ? '' : 'hidden'; }, on);
    const title = () => p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText || '');
    const overlay = () => p.evaluate(() => !!document.querySelector('#sheet .moving'));
    const fetched = () => p.evaluate(() => performance.getEntriesByType('resource').filter(e => /\/moving\//.test(e.name)).length);
    // hold every moving piece at one moment, and read how far each is turned
    const hold = at => p.evaluate(at => { const ans = document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.classList.contains('piece'));
      const deg = a => { const m = getComputedStyle(a.effect.target).transform.match(/matrix\(([^)]+)\)/), v = m ? m[1].split(',').map(Number) : [1, 0]; return +(Math.atan2(v[1], v[0]) * 180 / Math.PI).toFixed(3); };
      ans.forEach(a => { a.pause(); if (at !== null) a.currentTime = at; }); return { total: ans.length ? ans[0].effect.getComputedTiming().duration : 0, degrees: ans.map(deg) }; }, at);
    // follow the whole movement in 240 steps: the most and the least each piece is turned, and when the first is turned most
    const follow = () => p.evaluate(() => { const ans = document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.classList.contains('piece')), total = ans[0].effect.getComputedTiming().duration;
      const deg = a => { const m = getComputedStyle(a.effect.target).transform.match(/matrix\(([^)]+)\)/), v = m ? m[1].split(',').map(Number) : [1, 0]; return Math.atan2(v[1], v[0]) * 180 / Math.PI; };
      const track = ans.map(() => []); for (let i = 0; i <= 240; i++) ans.forEach((a, k) => { a.pause(); a.currentTime = Math.min(total - 0.01, i / 240 * total); track[k].push(deg(a)); });
      return { most: track.map(t => +Math.max(...t).toFixed(2)), least: track.map(t => +Math.min(...t).toFixed(2)), whenMost: track[0].indexOf(Math.max(...track[0])) / 240 * total }; });
    const run = at => p.evaluate(at => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.classList.contains('piece')).forEach(a => { a.currentTime = at; a.play(); }), at);
    const stageShot = async () => { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(120); const c = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) - 16 }; }); return [await p.screenshot({ clip: c }), c]; };
    const boxIn = (c, bx) => p.evaluate(([c, bx]) => { const s = document.getElementById('sheet').getBoundingClientRect(), w = (bx[2] - bx[0]) * s.width, h = (bx[3] - bx[1]) * s.height;
      return [Math.max(3, s.left + bx[0] * s.width + w * 0.08 - c.x), Math.max(3, s.top + bx[1] * s.height + h * 0.08 - c.y), Math.min(c.width - 3, s.left + bx[2] * s.width - w * 0.08 - c.x), Math.min(c.height - 3, s.top + bx[3] * s.height - h * 0.08 - c.y)]; }, [c, bx]).then(v => v.map(n => n * scale));
    const centre = bx => p.evaluate(bx => { const s = document.getElementById('stage'), sh = document.getElementById('sheet'); s.scrollLeft = (bx[0] + bx[2]) / 2 * sh.offsetWidth - s.clientWidth / 2; s.scrollTop = (bx[1] + bx[3]) / 2 * sh.offsetHeight - s.clientHeight / 2; }, bx);
    const start = async () => { await p.click('[data-do="move"]'); await p.waitForSelector('#sheet .moving.on', { timeout: 8000 }); };

    for (const pl of list) {
      const q = { pieces: pl.pieces }; const before0 = await fetched();
      await p.evaluate(t => { location.hash = ''; location.hash = t; }, pl.tag); await p.waitForTimeout(1800); await settled(p);
      const want = await title(); q.button = await p.evaluate(() => (document.querySelector('[data-do="move"]') || {}).innerText || ''); q.fetchedOnChoosing = (await fetched()) - before0;
      q.sizes = [];
      for (const size of ['as it opens', 'closer']) {
        if (size === 'closer') { await p.click('#zin'); await p.click('#zin'); await p.waitForLoadState('networkidle'); await centre(pl.box); await p.waitForLoadState('networkidle'); await settled(p); await p.waitForTimeout(400); }
        const r = { size };
        // with the movement off, the page is the painting
        r.offNoOverlay = !(await overlay()); const [before, clip] = await stageShot(); const box0 = await boxIn(clip, pl.box), w0 = await where();
        r.would = +(Math.min(...pl.pieces.map(q => q.travel)) * w0.h / FULL).toFixed(2);                  // how far the piece that moves least would travel on the screen, at this size
        // the button is pressed: if the movement would be too small to see, the painting comes closer first, by a glide
        const track = await startFollowing(); await p.waitForSelector('#sheet .moving.on', { timeout: 8000 });
        // it starts on the painted pose, moves as the lists say, and ends on it
        const a0 = await hold(0); await p.waitForTimeout(420); r.total = a0.total; r.start = a0.degrees;
        const w1 = await where(pl.span); r.came = +(w1.h / w0.h).toFixed(3); r.glide = glideOf(track); r.seen = +(Math.min(...pl.pieces.map(q => q.travel)) * w1.h / FULL).toFixed(2); r.inView = w1.inView;
        const box = await boxIn(clip, pl.box); const [rest] = await stageShot(); await unhide(false); const [plain] = await stageShot(); await unhide(true); r.rest = await compare(plain, rest, box);      // the pieces at rest against the painting itself, at the size it is now
        const f = await follow(); r.most = f.most; r.least = f.least; await hold(f.whenMost); await p.waitForTimeout(120); const [swung] = await stageShot(); r.changed = (await compare(rest, swung, box)).largestAnywhere;
        if (size === 'closer') await p.screenshot({ path: `${shots}/${name}-moving-${pl.tag}.png` }); else if (r.came > 1.01) await p.screenshot({ path: `${shots}/${name}-came-closer-${pl.tag}.png` });
        r.end = (await hold(a0.total - 1)).degrees;
        await run(a0.total - 120); await p.waitForTimeout(800);
        r.endsByItself = !(await overlay()); r.buttonBack = await p.evaluate(() => { const bt = document.querySelector('[data-do="move"]'); return bt.innerText + ' / ' + bt.getAttribute('aria-pressed'); });
        if (r.came > 1.01) { await p.waitForTimeout(1300); await settled(p); await p.waitForTimeout(300); }      // it glides back to the size and the place it had
        const w2 = await where(); r.backWhereItWas = w2.h === w0.h && Math.abs(w2.left - w0.left) <= 1 && Math.abs(w2.top - w0.top) <= 1;
        const [after] = await stageShot(); r.after = await compare(before, after, box0);
        q.sizes.push(r);
      }
      for (let i = 0; i < 4; i++) { if (await p.evaluate(() => document.getElementById('zout').disabled)) break; await p.click('#zout'); await p.waitForTimeout(150); }
      await p.evaluate(t => { location.hash = ''; location.hash = t; }, pl.tag); await p.waitForTimeout(700); await p.evaluate(() => window.scrollTo(0, 0));
      // one tap stops it, and does nothing else
      const openH = (await where()).h; await start(); await p.waitForTimeout(700);
      const mid = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height * 0.06]; }); if (touch) await p.touchscreen.tap(mid[0], mid[1]); else await p.mouse.click(mid[0], mid[1]);
      await p.waitForTimeout(60); const label = await p.evaluate(() => document.querySelector('[data-do="move"]').innerText); await p.waitForTimeout(450);
      q.tap = { stopped: !(await overlay()), buttonAtOnce: label, samePlace: (await title()) === want }; await p.waitForTimeout(1100); q.tap.sizeBack = (await where()).h === openH;
      // the keyboard alone: Enter starts it and Enter stops it, and the button keeps its place
      await p.focus('[data-do="move"]'); await p.keyboard.press('Enter'); await p.waitForSelector('#sheet .moving.on', { timeout: 8000 }); const k1 = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-do'));
      await p.keyboard.press('Enter'); await p.waitForTimeout(450); q.keyboard = { focusKept: k1 === 'move', stopped: !(await overlay()), focusAfter: await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-do')) };
      // choosing another place while it moves takes it away at once
      await start(); await p.click('[data-do="next"]'); await p.waitForTimeout(100); q.leaving = { gone: !(await overlay()), movedOn: (await title()) !== want };
      await p.click('[data-do="prev"]'); await p.waitForTimeout(1500);
      // where the painting came closer by itself: a visitor who moves or sizes it meanwhile is not taken back; another button puts it back at once
      if (q.sizes[0].came > 1.01) {
        const reopen = async () => { for (let i = 0; i < 5; i++) { if (await p.evaluate(() => document.getElementById('zout').disabled)) break; await p.click('#zout'); await p.waitForTimeout(150); } await p.evaluate(t => { location.hash = ''; location.hash = t; }, pl.tag); await p.waitForTimeout(1500); await settled(p); await p.evaluate(() => window.scrollTo(0, 0)); };
        await reopen(); const h0 = (await where()).h; q.hand = {};
        await start(); await p.waitForTimeout(500); const near = await where(); await p.evaluate(() => { document.getElementById('stage').scrollLeft += 60; }); await p.waitForTimeout(200);      // moved by hand while it moves
        await run((await hold(null)).total - 120); await p.waitForTimeout(2300); const kept = await where(); q.hand.movedStays = !(await overlay()) && kept.h === near.h && Math.abs(kept.left - (near.left + 60)) <= 2;
        await reopen(); await start(); await p.waitForTimeout(500); const near2 = await where(); await p.click('#zin'); await p.waitForTimeout(1200); const sized = await where();      // sized by hand while it moves: it stops, and steps closer from where it was
        q.hand.sizedStays = !(await overlay()) && sized.h > near2.h * 1.15; q.hand.sizes = [h0, near2.h, sized.h];
        await reopen(); await start(); await p.waitForTimeout(500); await p.click('[data-do="known"]'); await p.waitForTimeout(120); const put = await where(); q.hand.otherButtonPutsBackAtOnce = put.h === h0 && !(await p.evaluate(() => !!document.querySelector('#sheet .moving.on')));
        await p.click('[data-do="known"]'); await reopen();
      }
      // what is said about the movement
      await start(); await p.click('[data-do="move"]'); await p.waitForTimeout(q.sizes[0].came > 1.01 ? 1400 : 400);
      const said = () => p.evaluate(() => { const h = [...document.querySelectorAll('#panel h3.kind')].map(x => x.textContent), notes = [...document.querySelectorAll('#panel .notes .note')];
        return { heading: h[0], notes: notes.length, unsourcedAndUnmarked: notes.filter(n => !n.querySelector('.src a') && !n.querySelector('.mark')).length, sources: notes.reduce((s, n) => s + n.querySelectorAll('.src a').length, 0), saysEstimate: /not painting|不是画/.test(document.getElementById('panel').innerText), small: [...document.querySelectorAll('#panel *')].filter(e => e.children.length === 0 && e.innerText && parseFloat(getComputedStyle(e).fontSize) < 13).length, button: (document.querySelector('[data-do="move"]') || {}).innerText }; });
      q.said = await said();
      await p.addScriptTag({ content: axe }); const check = () => p.evaluate(async () => { const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }); return res.violations.map(v => v.impact + ': ' + v.id + ' (' + v.nodes.length + ') ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
      q.checker = { english: await check() }; await p.click('#lang'); await p.waitForTimeout(200); q.zh = await said(); q.checker.chinese = await check(); await p.click('#lang'); await p.waitForTimeout(150);
      o.places[pl.tag] = q;
    }
    o.spill = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); o.errs = errs; out[name] = o; await ctx.close();
  }
  // a device that asks for less movement never sees any of them move
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }); const p = await ctx.newPage(); out.lessMovement = {};
    await p.goto(url, { waitUntil: 'networkidle' }); const tags = await p.evaluate(`(${places})().map(a => a.tag)`);
    for (const tag of tags) { await p.evaluate(t => { location.hash = ''; location.hash = t; }, tag); await p.waitForTimeout(500);
      out.lessMovement[tag] = await p.evaluate(() => ({ noButton: !document.querySelector('[data-do="move"]'), saysWhy: /less movement/.test(document.getElementById('panel').innerText), notesStillShown: document.querySelectorAll('#panel .notes .note').length, noOverlay: !document.querySelector('#sheet .moving'), nothingFetched: performance.getEntriesByType('resource').filter(e => /\/moving\//.test(e.name)).length === 0 })); }
    await ctx.close(); }
  await b.close(); console.log(JSON.stringify(out, null, 1));
})();
