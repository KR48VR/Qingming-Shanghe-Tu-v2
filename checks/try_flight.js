// Watches the flight from the activities to their pieces, frame by frame, and measures it against the pass marks.
const { chromium } = require('playwright');
const url = process.argv[2], shots = process.argv[3];
const recorder = () => {
  window.__log = []; window.__t0 = performance.now();
  const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  const tick = (now) => {
    const apart = document.getElementById('apart'), cards = document.getElementById('cards'), pl = document.querySelector('.p-acts'), gh = document.querySelector('.flight img'), fl = document.querySelector('.flight');
    const e = { t: (now || performance.now()) - window.__t0 };   // the time of the frame itself, so speed is measured against what was drawn
    if (!apart.hidden) { e.plane = box(pl); e.matrix = getComputedStyle(pl).transform; e.others = [...document.querySelectorAll('.plane:not(.p-acts)')].map(x => +getComputedStyle(x).opacity); }
    if (gh) { e.ghost = box(gh); e.ghostOpacity = +getComputedStyle(gh).opacity; e.cover = getComputedStyle(fl).backgroundColor; }
    if (!document.getElementById('stage').hidden) e.sheet = box(document.getElementById('scenebox'));   // the bridge as it lies on the scroll
    if (!cards.hidden) { e.pics = [...cards.querySelectorAll('.pic')].map(box); e.picOpacity = [...cards.querySelectorAll('.pic')].map(x => +getComputedStyle(x).opacity); e.caps = [...cards.querySelectorAll('.cap')].map(x => +getComputedStyle(x).opacity); }
    window.__log.push(e); window.__raf = requestAnimationFrame(tick);
  };
  tick();
};
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1440, height: 900 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    const o = {};
    const acts = async () => p.evaluate(() => window.RIVER_ATLAS.scene.activities.map(a => a.tag));
    for (const route of ['sheets', 'layer']) {
      await p.goto(url, { waitUntil: 'networkidle' });
      if (route === 'sheets') { await p.click('[data-layer="apart"]'); await p.waitForTimeout(2400); }
      else { await p.click('[data-layer="activities"]'); await p.waitForTimeout(2600); }
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(150);
      await p.evaluate(recorder);
      const t0 = await p.evaluate(() => performance.now() - window.__t0);
      if (route === 'sheets') { const r = await p.evaluate(() => { const r = document.querySelector('.p-acts').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (touch) await p.touchscreen.tap(r[0], r[1]); else await p.mouse.click(r[0], r[1]); }
      else await p.click('[data-do="pullacts"]');
      for (const [i, ms] of [[1, 500], [2, 600], [3, 500], [4, 350], [5, 350], [6, 500], [7, 600], [8, 1600]]) { await p.waitForTimeout(ms); await p.screenshot({ path: `${shots}/${name}-flight-${route}-${i}.png` }); }
      const log = await p.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__log; });
      const L = log.filter(e => e.t >= t0), first = L.findIndex(e => e.pics), before = L[first - 1], F = L[first];
      const r = {};
      if (route === 'sheets') {
        const m = before.matrix; r.planeFlatBeforePiecesMove = m === 'none' || /^matrix\(/.test(m) ? true : (m.match(/matrix3d\((.*)\)/)[1].split(',').map(Number).filter((v, i) => [2, 6, 8, 9].includes(i)).every(v => Math.abs(v) < 0.001));
        r.otherSheetsGone = Math.max(...before.others) <= 0.02;
        const hs = L.slice(0, first).map(e => [e.t, e.plane[3], e.plane[1]]), dh = Math.abs(hs[hs.length - 1][1] - hs[0][1]) + Math.abs(hs[hs.length - 1][2] - hs[0][2]);
        r.planeBiggestStep = +Math.max(...hs.slice(1).map((x, i) => (Math.abs(x[1] - hs[i][1]) + Math.abs(x[2] - hs[i][2])) / Math.max(1, x[0] - hs[i][0]) * 33 / dh)).toFixed(3);
        r.flatSheet = before.plane.map(Math.round);
      } else {
        const g = L.filter(e => e.ghost && !e.pics), s0 = g[0].sheet;   // the painting at the same moment (the page may have moved to bring it into view)
        r.layerStartsOnThePainting = +Math.max(...g[0].ghost.map((v, i) => Math.abs(v - s0[i]))).toFixed(1);
        r.restOfPaintingCleared = g[g.length - 1].cover;
        const ws = g.map(e => [e.t, e.ghost[2], e.ghost[0], e.ghost[1]]), dw = Math.abs(ws[ws.length - 1][1] - ws[0][1]) + Math.abs(ws[ws.length - 1][2] - ws[0][2]) + Math.abs(ws[ws.length - 1][3] - ws[0][3]);
        r.layerBiggestStep = dw < 2 ? 0 : +Math.max(...ws.slice(1).map((x, i) => (Math.abs(x[1] - ws[i][1]) + Math.abs(x[2] - ws[i][2]) + Math.abs(x[3] - ws[i][3])) / Math.max(1, x[0] - ws[i][0]) * 33 / dw)).toFixed(3);
        r.flatSheet = g[g.length - 1].ghost.map(Math.round);
      }
      // the hand-over: every piece begins where it sat on the flat layer
      const R = route === 'sheets' ? before.plane : L.filter(e => e.ghost && !e.pics).pop().ghost;
      const want = await p.evaluate(R => { const A = window.RIVER_ATLAS, asp = A.tiles.full[0] / A.tiles.full[1]; return [...document.querySelectorAll('#cards .card')].map(c => c.getAttribute('data-card')); }, R);
      r.order = want.length;
      const boxes = await p.evaluate(() => window.__boxes || null);
      const end = L[L.length - 1];
      const path = F.pics.map((q, i) => Math.hypot(q[0] - end.pics[i][0], q[1] - end.pics[i][1]) + Math.abs(q[2] - end.pics[i][2]));
      const P = L.slice(first);
      r.pieceBiggestStep = +Math.max(...P.slice(1).map((e, k) => Math.max(...e.pics.map((q, i) => (Math.hypot(q[0] - P[k].pics[i][0], q[1] - P[k].pics[i][1]) + Math.abs(q[2] - P[k].pics[i][2])) / Math.max(1, e.t - P[k].t) * 33 / Math.max(1, path[i]))))).toFixed(3);
      r.piecesStartInsideLayer = F.pics.every(q => q[0] >= R[0] - 3 && q[1] >= R[1] - 3 && q[0] + q[2] <= R[0] + R[2] + 3 && q[1] + q[3] <= R[1] + R[3] + 3);
      r.firstPieceAtStart = F.pics[0].map(Math.round); r.firstPieceAtEnd = end.pics[0].map(Math.round);
      const lastMove = P.findIndex((e, k) => k > 0 && P.slice(k).every(x => x.pics.every((q, i) => Math.abs(q[0] - end.pics[i][0]) + Math.abs(q[1] - end.pics[i][1]) < 0.5)));
      r.secondsToLand = +((P[lastMove].t - t0) / 1000).toFixed(2);
      r.secondsOfTurn = +((F.t - t0) / 1000).toFixed(2);
      r.travelled = F.pics.filter((q, i) => Math.hypot(q[0] - end.pics[i][0], q[1] - end.pics[i][1]) > 8 || end.pics[i][2] > q[2] * 1.08).length + ' of 8';   // every piece takes part: one that keeps its place on the map may hardly move, but it still grows
      r.namesShown = end.caps.every(v => v === 1); r.frames = L.length; r.longestFrameMs = Math.round(Math.max(...L.slice(1).map((e, i) => e.t - L[i].t)));
      r.settled = await p.evaluate(() => [...document.querySelectorAll('#cards .pic')].every(i => getComputedStyle(i).transform === 'none') && !document.querySelector('.flight'));
      await p.click('#cards [data-card] >> nth=7'); await p.waitForTimeout(500); r.opens = await p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText);
      r.paintingInView = await p.evaluate(() => { const q = document.getElementById('stage').getBoundingClientRect(); return q.top >= 0 && q.top < window.innerHeight * 0.4; });
      o[route] = r;
      // a tap during the flight ends it at once: once while rising, once while the pieces drift
      for (const [label, wait] of [['tapWhileRising', 700], ['tapWhileDrifting', 2700]]) {
        await p.goto(url, { waitUntil: 'networkidle' });
        if (route === 'sheets') { await p.click('[data-layer="apart"]'); await p.waitForTimeout(2400); } else { await p.click('[data-layer="activities"]'); await p.waitForTimeout(2600); }
        await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(150);
        if (route === 'sheets') { const c = await p.evaluate(() => { const r = document.querySelector('.p-acts').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (touch) await p.touchscreen.tap(c[0], c[1]); else await p.mouse.click(c[0], c[1]); }
        else await p.click('[data-do="pullacts"]');
        await p.waitForTimeout(wait);
        const x = vp.width / 2, y = 300; if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
        await p.waitForTimeout(120);
        o[route][label] = await p.evaluate(() => ({ piecesShown: !document.getElementById('cards').hidden, inPlace: [...document.querySelectorAll('#cards .pic')].every(i => getComputedStyle(i).transform === 'none' && getComputedStyle(i).opacity === '1'), names: [...document.querySelectorAll('#cards .cap')].every(c => getComputedStyle(c).opacity === '1'), nothingLeftOver: !document.querySelector('.flight') && !document.getElementById('apart').classList.contains('leaving'), didNothingElse: /eight activities/.test((document.querySelector('#panel .title') || {}).innerText || '') }));
        await p.screenshot({ path: `${shots}/${name}-flight-${route}-${label}.png` });
        if (label === 'tapWhileRising' && route === 'sheets') {   // and back to the sheets: they stand as before
          await p.click('#backtop'); await p.waitForTimeout(400);
          o[route].backToSheets = await p.evaluate(() => { const pl = document.querySelector('.p-acts'), o = [...document.querySelectorAll('.plane:not(.p-acts):not(.p-whole)')].map(x => +getComputedStyle(x).opacity); return { sheetsShown: !document.getElementById('apart').hidden, tilted: /matrix3d/.test(getComputedStyle(pl).transform), othersBack: o.every(v => v === 1) }; });
        }
      }
    }
    // those who ask for less movement get none
    const calmCtx = await b.newContext({ viewport: vp, reducedMotion: 'reduce' }); const c = await calmCtx.newPage();
    await c.goto(url, { waitUntil: 'networkidle' }); await c.click('[data-layer="activities"]'); await c.waitForTimeout(300); await c.click('[data-do="pullacts"]'); await c.waitForTimeout(60);
    o.lessMovement = await c.evaluate(() => ({ piecesShownAtOnce: !document.getElementById('cards').hidden && [...document.querySelectorAll('#cards .pic')].every(i => getComputedStyle(i).transform === 'none'), noFlight: !document.querySelector('.flight') }));
    await calmCtx.close();
    o.errs = errs; out[name] = o; await ctx.close();
  }
  await b.close(); console.log(JSON.stringify(out, null, 1));
})();
