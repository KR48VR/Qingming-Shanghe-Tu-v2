// Tries the one part of the painting that can be set moving: the long oar and its men.
// The pass marks were set before it was built: with the movement off the page is the painting, unchanged; the movement starts and ends on the
// painted pose; one tap stops it; a device that asks for less movement never sees it; what is said about it names its source or is marked as a reading;
// and the first screen fetches none of it.
const { chromium } = require('playwright'); const fs = require('fs');
const url = process.argv[2].replace(/#.*$/, ''), shots = process.argv[3], TAG = 'many-men-on-one-oar';
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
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
    const o = {};
    // the first screen: how heavy it is, and that nothing of the movement is fetched before it is asked for
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
    o.first = await p.evaluate(() => { const r = performance.getEntriesByType('resource'); return { weightKB: Math.round(r.reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0) / 1024), movingFetched: r.filter(e => /\/moving\//.test(e.name)).length }; });
    await p.evaluate(t => { location.hash = t; }, TAG); await p.waitForTimeout(1800);
    o.fetchedOnChoosing = await p.evaluate(() => performance.getEntriesByType('resource').filter(e => /\/moving\//.test(e.name)).length);
    const title = () => p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText || '');
    const want = await title(); o.button = await p.evaluate(() => (document.querySelector('[data-do="move"]') || {}).innerText || '');
    const overlay = () => p.evaluate(() => !!document.querySelector('#sheet .moving'));
    const anim = (what, at) => p.evaluate(([what, at]) => { const an = document.getAnimations().find(a => a.effect && a.effect.target && a.effect.target.classList.contains('piece')); if (!an) return null;
      if (what === 'hold') { an.pause(); an.currentTime = at; } if (what === 'run') { an.currentTime = at; an.play(); }
      const m = getComputedStyle(an.effect.target).transform.match(/matrix\(([^)]+)\)/), v = m ? m[1].split(',').map(Number) : [1, 0]; return { total: an.effect.getComputedTiming().duration, degrees: +(Math.atan2(v[1], v[0]) * 180 / Math.PI).toFixed(3) }; }, [what, at]);
    const stageShot = async () => { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(120); const c = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) - 16 }; }); return [await p.screenshot({ clip: c }), c]; };
    const boxIn = (c, scale) => p.evaluate(([c, tag]) => { const A = window.RIVER_ATLAS, a = A.stretches.river.activities.find(x => x.tag === tag), bx = a.moving.box, s = document.getElementById('sheet').getBoundingClientRect(), w = (bx[2] - bx[0]) * s.width, h = (bx[3] - bx[1]) * s.height;
      return [s.left + bx[0] * s.width + w * 0.08 - c.x, s.top + bx[1] * s.height + h * 0.08 - c.y, s.left + bx[2] * s.width - w * 0.08 - c.x, s.top + bx[3] * s.height - h * 0.08 - c.y]; }, [c, TAG]).then(v => v.map(n => n * scale));
    const scale = touch ? 3 : 1, swing = await p.evaluate(tag => window.RIVER_ATLAS.stretches.river.activities.find(x => x.tag === tag).moving.swing, TAG);

    o.sizes = [];
    for (const size of ['as it opens', 'closer']) {
      if (size === 'closer') { await p.click('#zin'); await p.click('#zin'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500); await p.evaluate(() => { const s = document.getElementById('stage'), A = window.RIVER_ATLAS.stretches.river.activities.find(x => x.tag === 'many-men-on-one-oar').moving.box, sh = document.getElementById('sheet'); s.scrollLeft = (A[0] + A[2]) / 2 * sh.offsetWidth - s.clientWidth / 2; s.scrollTop = (A[1] + A[3]) / 2 * sh.offsetHeight - s.clientHeight / 2; }); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500); }
      const r = { size };
      // 1. with the movement off, the page is the painting
      r.offNoOverlay = !(await overlay()); const [before, clip] = await stageShot(); const box = await boxIn(clip, scale);
      // 2. it starts on the painted pose, swings, and ends on it
      await p.click('[data-do="move"]'); await p.waitForSelector('#sheet .moving.on', { timeout: 8000 }); const a0 = await anim('hold', 0); await p.waitForTimeout(420);
      r.total = a0.total; r.startDegrees = a0.degrees; const [rest] = await stageShot(); r.rest = await compare(before, rest, box);
      const mid = await anim('hold', a0.total * 2.5 / 6); await p.waitForTimeout(120); const [swung] = await stageShot(); r.swingDegrees = mid.degrees; r.swung = (await compare(before, swung, box)).inBox;
      r.otherWayDegrees = (await anim('hold', a0.total * 3.5 / 6)).degrees; r.endDegrees = (await anim('hold', a0.total - 1)).degrees;
      if (name === 'phone' && size === 'as it opens') { await p.screenshot({ path: `${shots}/${name}-moving-swung.png` }); }
      await anim('run', a0.total - 120); await p.waitForTimeout(800);
      r.endsByItself = !(await overlay()); r.buttonBack = await p.evaluate(() => { const bt = document.querySelector('[data-do="move"]'); return bt.innerText + ' / ' + bt.getAttribute('aria-pressed'); });
      const [after] = await stageShot(); r.after = await compare(before, after, box);
      o.sizes.push(r);
    }
    for (let i = 0; i < 4; i++) { if (await p.evaluate(() => document.getElementById('zout').disabled)) break; await p.click('#zout'); await p.waitForTimeout(150); }
    await p.evaluate(t => { location.hash = ''; location.hash = t; }, TAG); await p.waitForTimeout(600);

    // 4. one tap stops it, and does nothing else
    await p.evaluate(() => window.scrollTo(0, 0)); await p.click('[data-do="move"]'); await p.waitForSelector('#sheet .moving.on', { timeout: 8000 }); await p.waitForTimeout(700);
    const mid = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height * 0.1]; }); if (touch) await p.touchscreen.tap(mid[0], mid[1]); else await p.mouse.click(mid[0], mid[1]);
    await p.waitForTimeout(60); const label = await p.evaluate(() => document.querySelector('[data-do="move"]').innerText); await p.waitForTimeout(450);
    o.tap = { stopped: !(await overlay()), buttonAtOnce: label, samePlace: (await title()) === want };
    // the keyboard alone: Enter starts it and Enter stops it, and the button keeps its place
    await p.focus('[data-do="move"]'); await p.keyboard.press('Enter'); await p.waitForSelector('#sheet .moving.on', { timeout: 8000 }); const k1 = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-do'));
    await p.keyboard.press('Enter'); await p.waitForTimeout(450); o.keyboard = { started: true, focusKept: k1 === 'move', stopped: !(await overlay()), focusAfter: await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-do')) };
    // choosing another place while it moves takes it away at once
    await p.click('[data-do="move"]'); await p.waitForSelector('#sheet .moving.on', { timeout: 8000 }); await p.click('[data-do="next"]'); await p.waitForTimeout(100); o.leaving = { gone: !(await overlay()), movedOn: (await title()) !== want };
    await p.click('[data-do="prev"]'); await p.waitForTimeout(touch ? 1500 : 1200);

    // 5. what is said about the movement
    await p.click('[data-do="move"]'); await p.waitForSelector('#sheet .moving.on', { timeout: 8000 }); await p.click('[data-do="move"]'); await p.waitForTimeout(400);
    const said = () => p.evaluate(() => { const h = [...document.querySelectorAll('#panel h3.kind')].map(x => x.innerText), notes = [...document.querySelectorAll('#panel .notes .note')];
      return { heading: h[0], notes: notes.length, unsourcedAndUnmarked: notes.filter(n => !n.querySelector('.src a') && !n.querySelector('.mark')).length, sources: notes.reduce((s, n) => s + n.querySelectorAll('.src a').length, 0), saysEstimate: /not painting|不是画/.test(document.getElementById('panel').innerText), small: [...document.querySelectorAll('#panel *')].filter(e => e.children.length === 0 && e.innerText && parseFloat(getComputedStyle(e).fontSize) < 13).length }; });
    o.said = await said();
    await p.addScriptTag({ content: axe }); const check = () => p.evaluate(async () => { const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }); return res.violations.map(v => v.impact + ': ' + v.id + ' (' + v.nodes.length + ') ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
    o.checker = { english: await check() }; await p.click('#lang'); await p.waitForTimeout(200); o.zh = await said(); o.zh.button = await p.evaluate(() => document.querySelector('[data-do="move"]').innerText); o.checker.chinese = await check(); await p.click('#lang');
    o.spill = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); o.errs = errs; out[name] = o; await ctx.close();
  }
  // a device that asks for less movement never sees it move
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(url + '#' + TAG, { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
    out.lessMovement = await p.evaluate(() => ({ noButton: !document.querySelector('[data-do="move"]'), saysWhy: /less movement/.test(document.getElementById('panel').innerText), notesStillShown: document.querySelectorAll('#panel .notes .note').length, noOverlay: !document.querySelector('#sheet .moving'), nothingFetched: performance.getEntriesByType('resource').filter(e => /\/moving\//.test(e.name)).length === 0 }));
    await ctx.close(); }
  await b.close(); console.log(JSON.stringify(out, null, 1));
})();
