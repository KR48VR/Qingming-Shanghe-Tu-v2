const { chromium } = require('playwright');
const url = process.argv[2], shots = process.argv[3];
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1440, height: 900 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url, { waitUntil: 'networkidle' });
    await p.click('[data-layer="apart"]'); await p.waitForTimeout(2600);
    const o = await p.evaluate(() => { const a = document.getElementById('apart'); const r = k => { const b = a.querySelector(k).getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
      return { open: getComputedStyle(a).getPropertyValue('--open'), stageHidden: document.getElementById('stage').hidden, box: r('.apartstack'), colour: r('.p-colour'), ink: r('.p-ink'), silk: r('.p-silk'), labels: [...a.querySelectorAll('.lab')].map(l => l.innerText + '@' + Math.round(l.getBoundingClientRect().top)), panel: document.getElementById('panel').innerText.split('\n').filter(Boolean).slice(0, 3), spill: document.documentElement.scrollWidth - window.innerWidth,
        loaded: [...a.querySelectorAll('img')].map(i => i.complete && i.naturalWidth > 0) }; });
    await p.screenshot({ path: `${shots}/${name}-apart-1.png` });
    await p.evaluate(() => { const i = document.getElementById('pull'); i.value = 45; i.dispatchEvent(new Event('input')); }); await p.waitForTimeout(200);
    await p.screenshot({ path: `${shots}/${name}-apart-mid.png` });
    await p.evaluate(() => { const i = document.getElementById('pull'); i.value = 0; i.dispatchEvent(new Event('input')); }); await p.waitForTimeout(200);
    await p.screenshot({ path: `${shots}/${name}-apart-0.png` });
    await p.click('[data-layer="painting"]'); await p.waitForTimeout(400);
    o.back = await p.evaluate(() => ({ apartHidden: document.getElementById('apart').hidden, stageShown: !document.getElementById('stage').hidden, words: document.getElementById('panel').innerText.split('\n')[0] }));
    o.errs = errs; out[name] = o; await ctx.close();
  }
  await b.close(); console.log(JSON.stringify(out));
})();
