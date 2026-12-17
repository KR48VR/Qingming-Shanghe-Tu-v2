// Tries the long scroll: the whole painting as one picture that travels, the strip that shows where you are, and the bridge inside it.
// Since the whole scroll came to be written about, "Show me where to tap" lights the places where you already are, and the walk begins at the right-hand end.
const { chromium } = require('playwright');
const url = process.argv[2], shots = process.argv[3];
const settled = p => p.waitForFunction(() => { const s = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('#tiles img')].every(i => { const r = i.getBoundingClientRect(); return r.right < s.left || r.left > s.right || (i.complete && i.naturalWidth > 0); }); }, null, { timeout: 8000 }).catch(() => {});   // a piece that failed to arrive is asked for again a little later: wait for the pieces in view, as a visitor would see them
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1440, height: 900 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    let bytes = 0; p.on('response', async r => { try { bytes += (await r.body()).length; } catch (e) { /* redirects have none */ } });
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
    const o = { firstScreenKB: Math.round(bytes / 1024) };
    const view = () => p.evaluate(() => {
      const s = document.getElementById('stage'), sh = document.getElementById('sheet'), box = document.getElementById('scenebox'), st = document.getElementById('strip').getBoundingClientRect(), h = document.getElementById('here').getBoundingClientRect();
      const l = s.scrollLeft, r = l + s.clientWidth, seen = Math.min(r, box.offsetLeft + box.offsetWidth) - Math.max(l, box.offsetLeft);
      return { centre: (l + s.clientWidth / 2) / sh.offsetWidth, frame: ((h.left + h.right) / 2 - st.left) / st.width, frameWidth: h.width / st.width, viewWidth: s.clientWidth / sh.offsetWidth, atRightEnd: Math.abs(l + s.clientWidth - s.scrollWidth) < 2, atLeftEnd: l < 2,
        bridgeInView: seen / Math.min(s.clientWidth, box.offsetWidth), lit: document.getElementById('veil').classList.contains('on'), dim: sh.classList.contains('dim'), title: (document.querySelector('#panel .title') || {}).innerText || '', words: document.getElementById('panel').innerText.split('\n').filter(Boolean) };
    });
    // 1. it opens at the right-hand end of the whole scroll, with nothing marked
    const v0 = await view(); o.opens = { atRightEnd: v0.atRightEnd, nothingMarked: !v0.lit && !v0.dim, firstWords: v0.words[0], length: await p.evaluate(() => +(document.getElementById('sheet').offsetWidth / document.getElementById('sheet').offsetHeight).toFixed(2)) };
    await p.screenshot({ path: `${shots}/${name}-long-1-opens.png` });
    // 2. travel the whole length: at ten places, every spot of the view is covered by a loaded tile, and the tiles are sharp enough
    const sharp = () => p.evaluate(() => {
      const s = document.getElementById('stage').getBoundingClientRect(); let holes = 0, spots = 0, least = 9;
      for (let i = 0; i < 12; i++) for (let k = 0; k < 6; k++) {
        const x = s.left + (i + 0.5) / 12 * s.width, y = s.top + (k + 0.5) / 6 * s.height; spots++;
        const im = document.elementsFromPoint(x, y).find(e => e.tagName === 'IMG' && e.closest('#tiles'));
        if (!im || !im.complete || !im.naturalWidth) { holes++; continue; }
        least = Math.min(least, im.naturalHeight / im.getBoundingClientRect().height);
      }
      return { holes, spots, least: +least.toFixed(2) };
    });
    o.travel = [];
    for (let i = 0; i <= 9; i++) {
      await p.evaluate(f => { const s = document.getElementById('stage'); s.scrollLeft = (1 - f) * (s.scrollWidth - s.clientWidth); }, i / 9); await p.waitForLoadState('networkidle'); await settled(p); await p.waitForTimeout(350);
      const v = await view(), q = await sharp(); o.travel.push({ place: i, holes: q.holes, sharp: q.least, stripOff: +Math.abs(v.frame - v.centre).toFixed(4) });
      if (i === 4 || i === 9) await p.screenshot({ path: `${shots}/${name}-long-2-place${i}.png` });
    }
    o.reachedLeftEnd = (await view()).atLeftEnd;
    // closest look: still no holes, still sharp
    await p.evaluate(() => { const s = document.getElementById('stage'); s.scrollLeft = 0.3 * s.scrollWidth; }); for (let i = 0; i < 6; i++) { if (await p.evaluate(() => document.getElementById('zin').disabled)) break; await p.click('#zin'); await p.waitForTimeout(250); }
    await p.waitForLoadState('networkidle'); await settled(p); await p.waitForTimeout(400); o.closest = await sharp(); o.closest.stripOff = +Math.abs((await view()).frame - (await view()).centre).toFixed(4);
    for (let i = 0; i < 6; i++) { if (await p.evaluate(() => document.getElementById('zout').disabled)) break; await p.click('#zout'); await p.waitForTimeout(200); }
    // 3. the strip: a tap takes you there; a drag follows; the keyboard works
    const st = await p.evaluate(() => { const r = document.getElementById('strip').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    await p.evaluate(() => window.scrollTo(0, 0)); const st2 = await p.evaluate(() => { const r = document.getElementById('strip').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    o.stripTaps = [];
    for (const f of [0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9]) { const x = st2[0] + f * st2[2], y = st2[1] + 10; if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(200); o.stripTaps.push(+Math.abs((await view()).centre - f).toFixed(4)); }
    await p.mouse.move(st2[0] + 0.2 * st2[2], st2[1] + 10); await p.mouse.down(); await p.mouse.move(st2[0] + 0.45 * st2[2], st2[1] + 10, { steps: 5 }); await p.mouse.move(st2[0] + 0.7 * st2[2], st2[1] + 10, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(200);
    o.stripDrag = +Math.abs((await view()).centre - 0.7).toFixed(4);
    await p.focus('#strip'); await p.keyboard.press('Home'); await p.waitForTimeout(150); const kHome = (await view()).atRightEnd; await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(150); const kLeft = (await view()).centre; await p.keyboard.press('End'); await p.waitForTimeout(150); const kEnd = (await view()).atLeftEnd;
    o.stripKeys = { saysAtTheEnds: [await p.evaluate(() => { const s = document.getElementById('stage'); s.scrollLeft = s.scrollWidth; return new Promise(r => setTimeout(() => r(document.getElementById('strip').getAttribute('aria-valuenow')), 120)); }), await p.evaluate(() => { const s = document.getElementById('stage'); s.scrollLeft = 0; return new Promise(r => setTimeout(() => r(document.getElementById('strip').getAttribute('aria-valuenow')), 120)); })].join(' and '), homeIsTheRightEnd: kHome, arrowLeftTravelsLeft: kLeft < 1 - (await view()).viewWidth / 2 - 0.001, endIsTheLeftEnd: kEnd, says: await p.evaluate(() => document.getElementById('strip').getAttribute('aria-valuetext')) };
    // 4. the bridge inside the scroll
    await p.keyboard.press('Home'); await p.waitForTimeout(150);
    const veilAt = (gx, gy) => p.evaluate(([gx, gy]) => { const sh = document.getElementById('sheet').getBoundingClientRect(); if (!document.getElementById('veils').classList.contains('on')) return -1;
      for (const c of document.querySelectorAll('#veils canvas')) { const r = c.getBoundingClientRect(), f = (sh.left + gx * sh.width - r.left) / r.width; if (f >= 0 && f < 1) return c.getContext('2d').getImageData(Math.min(c.width - 1, Math.floor(f * c.width)), Math.round(gy * (c.height - 1)), 1, 1).data[3]; } return -2; }, [gx, gy]);
    const first = await p.evaluate(() => { const A = window.RIVER_ATLAS, st = A.order[0] === A.scene.tag ? A.scene : A.stretches[A.order[0]], a = st.activities[0], xs = a.areas[0].map(q => 1 - q[0]), ys = a.areas[0].map(q => q[1]); return { name: a.name.en, gx: (Math.min(...xs) + Math.max(...xs)) / 2, gy: (Math.min(...ys) + Math.max(...ys)) / 2 }; });
    const far = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height * 0.04]; }); if (touch) await p.touchscreen.tap(far[0], far[1]); else await p.mouse.click(far[0], far[1]); await p.waitForTimeout(200);   // the sky at the right-hand end: no place is written there
    o.tapElsewhere = (await view()).words.join(' | ');
    const before = (await view()).centre; await p.click('[data-do="show"]'); await p.waitForTimeout(400); let v = await view();
    o.showMeWhere = { stayedPut: Math.abs(v.centre - before) < 0.001, lit: v.lit, firstPlaceClear: await veilAt(first.gx, first.gy), skyStepsBack: await veilAt(0.99, 0.03), farEndStepsBack: await veilAt(0.3, 0.02), words: v.words[1] };
    await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: `${shots}/${name}-long-3-show.png` });
    await p.click('[data-do="hide"]'); await p.evaluate(() => { const s = document.getElementById('stage'); s.scrollLeft = 0; }); await p.waitForTimeout(150);
    await p.click('[data-do="tour"]'); await p.waitForTimeout(400); v = await view(); o.walk = { title: v.title, isTheFirstPlace: v.title === first.name, inView: Math.abs(v.centre - first.gx) <= v.viewWidth / 2 };
    // ink, colour and silk, each along the whole scroll: at ten places no gaps, and sharp enough for the size shown
    await p.click('[data-do="back"]').catch(() => {}); o.layers = {};
    for (const layer of ['ink', 'colour', 'silk']) {
      await p.click(`[data-layer="${layer}"]`); let holes = 0, least = 9;
      for (let i = 0; i <= 9; i++) {
        await p.evaluate(f => { window.scrollTo(0, 0); const s = document.getElementById('stage'); s.scrollLeft = (1 - f) * (s.scrollWidth - s.clientWidth); }, i / 9); await p.waitForLoadState('networkidle'); await settled(p); await p.waitForTimeout(300);   // the page is brought to its top first: a spot that is off the screen cannot be measured
        const q = await sharp(); holes += q.holes; least = Math.min(least, q.least);
        if (layer !== 'silk' && (i === 0 || i === 5)) await p.screenshot({ path: `${shots}/${name}-long-4-${layer}-place${i}.png` });
      }
      o.layers[layer] = { holes, sharp: least, says: await p.evaluate(() => document.getElementById('about').innerText), tiles: await p.evaluate(l => [...document.querySelectorAll('#tiles img[src]')].every(i => i.src.includes('/tiles/' + l + '/')), layer), restStepsBack: await p.evaluate(() => document.getElementById('sheet').classList.contains('dim')) };
    }
    await p.click('[data-layer="painting"]'); await p.evaluate(() => { const s = document.getElementById('stage'); s.scrollLeft = s.scrollWidth; }); await p.waitForTimeout(150);
    await p.click('[data-layer="apart"]'); await p.waitForTimeout(300); o.apartTitle = await p.evaluate(() => document.querySelector('#panel .title').innerText); await p.click('[data-layer="painting"]'); await p.waitForTimeout(300);
    v = await view(); o.backFromApart = { bridgeInView: +v.bridgeInView.toFixed(2), stripShown: await p.evaluate(() => !document.getElementById('strip').hidden) };
    // an address that names a thing opens with that thing in view
    await p.goto(url.replace(/#.*$/, '') + '#wineshop', { waitUntil: 'networkidle' }); await p.waitForTimeout(300); v = await view(); o.address = { title: v.title, bridgeInView: +v.bridgeInView.toFixed(2) };
    await p.click('#lang'); await p.waitForTimeout(150); o.zh = await p.evaluate(() => ({ strip: document.getElementById('strip').getAttribute('aria-label') }));
    o.spill = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    o.errs = errs; out[name] = o; await ctx.close();
  }
  // with movement: "walk through it" from the far, left-hand end arrives at the first stop, at the right-hand end
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle' }); await p.evaluate(() => { document.getElementById('stage').scrollLeft = 0; }); await p.waitForTimeout(300); await p.click('[data-do="tour"]'); await p.waitForTimeout(4500);
  out.walkWithMovement = await p.evaluate(() => { const A = window.RIVER_ATLAS, st = A.order[0] === A.scene.tag ? A.scene : A.stretches[A.order[0]], a = st.activities[0], xs = a.areas[0].map(q => 1 - q[0]), gx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const s = document.getElementById('stage'), w = document.getElementById('sheet').offsetWidth, x = gx * w; return { title: (document.querySelector('#panel .title') || {}).innerText, arrived: x > s.scrollLeft && x < s.scrollLeft + s.clientWidth }; });
  await ctx.close();
  // a piece of the painting that fails to arrive once is asked for again, and arrives
  { const ctx2 = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }); const q = await ctx2.newPage(); let refused = 0;
    await q.route(/tiles\/painting\/\d+\/\d+_0\.jpg$/, route => { if (refused < 2) { refused++; route.abort(); } else route.continue(); });
    await q.goto(url, { waitUntil: 'networkidle' }); await q.waitForTimeout(2600);
    out.askedAgain = await q.evaluate(refused => { const s = document.getElementById('stage').getBoundingClientRect(); let holes = 0; for (let i = 0; i < 12; i++) for (let k = 0; k < 6; k++) { const im = document.elementsFromPoint(s.left + (i + 0.5) / 12 * s.width, s.top + (k + 0.5) / 6 * s.height).find(e => e.tagName === 'IMG' && e.closest('#tiles')); if (!im || !im.complete || !im.naturalWidth) holes++; }
      return { refused, holes, askedAgain: document.querySelectorAll('#tiles img[data-tries]').length }; }, refused);
    await ctx2.close(); }
  await b.close(); console.log(JSON.stringify(out, null, 1));
})();
