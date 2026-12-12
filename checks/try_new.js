// Tries the three changes King asked for: the option that shows where to tap, the help inside Look closer, and the clearer layers.
const { chromium } = require('playwright');
const url = process.argv[2], shots = process.argv[3];
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1440, height: 900 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(url, { waitUntil: 'networkidle' });
    const veilAt = (fx, fy) => p.evaluate(([fx, fy]) => { const v = document.getElementById('veil'); return v.classList.contains('on') ? v.getContext('2d').getImageData(Math.round(fx * v.width), Math.round(fy * v.height), 1, 1).data[3] : -1; }, [fx, fy]);
    const tapAt = async (fx, fy) => { await p.evaluate(([fx, fy]) => { window.scrollTo(0, 0); const s = document.getElementById('stage'), sh = document.getElementById('scenebox'); s.scrollLeft = sh.offsetLeft + fx * sh.offsetWidth - s.clientWidth / 2; }, [fx, fy]);
      const r = await p.evaluate(() => { const r = document.getElementById('scenebox').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); const x = r[0] + fx * r[2], y = r[1] + fy * r[3];
      if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(350); };
    const o = {};
    o.startsUnmarked = (await veilAt(0.5, 0.5)) === -1;
    // 1. a tap on plain water: nothing is there, and the option is offered
    await tapAt(0.36, 0.3);
    o.afterMiss = await p.evaluate(() => document.getElementById('panel').innerText.split('\n').filter(Boolean));
    await p.click('[data-do="show"]'); await p.waitForTimeout(2600);   // the page travels to the bridge first
    o.shown = { water: await veilAt(0.36, 0.3), boat: await veilAt(0.8, 0.25), wineshop: await veilAt(0.1, 0.7), words: await p.evaluate(() => document.getElementById('panel').innerText.split('\n').filter(Boolean)) };
    await p.evaluate(() => { document.getElementById('stage').scrollLeft = 1e6; }); await p.screenshot({ path: `${shots}/${name}-show.png` });
    await tapAt(0.8, 0.25); o.afterShowTap = await p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText);
    // 2. look closer: a tap that hits no part says so
    await p.click('[data-do="closer"]'); await p.waitForTimeout(200);
    o.hint = await p.evaluate(() => [...document.querySelectorAll('#panel .parts .minor')].map(e => e.innerText));
    await tapAt(0.66, 0.34);   // water under the bridge: inside the activity, on no part
    o.missInside = await p.evaluate(() => [...document.querySelectorAll('#panel .parts .minor')].map(e => e.innerText));
    await p.screenshot({ path: `${shots}/${name}-closer.png` });
    await p.click('[data-do="back"]');
    o.showKept = (await veilAt(0.36, 0.3)) > 0;
    await p.click('[data-do="hide"]'); await p.waitForTimeout(200); o.hiddenAgain = (await veilAt(0.5, 0.5)) === -1;   // the button has been "Hide them again" since Activities became a layer
    // 3. the layers
    for (const layer of ['ink', 'colour', 'silk']) {
      await p.click(`[data-layer="${layer}"]`); await p.waitForTimeout(900);
      o[layer] = { says: await p.evaluate(() => document.getElementById('about').innerText), veil: await veilAt(0.5, 0.5) };
      await p.screenshot({ path: `${shots}/${name}-layer-${layer}.png` });
    }
    await p.click('[data-layer="painting"]'); await tapAt(0.8, 0.25); await p.click('[data-layer="colour"]'); await p.waitForTimeout(300);
    o.colourWhileChosen = await veilAt(0.3, 0.3);
    o.errs = errs; out[name] = o; await ctx.close();
  }
  await b.close(); console.log(JSON.stringify(out, null, 1));
})();
