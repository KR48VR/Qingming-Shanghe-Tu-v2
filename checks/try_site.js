// Tries the built site as a visitor would, on a phone-sized and a computer-sized screen, and prints what it finds against the pass marks.
const { chromium } = require('playwright'); const fs = require('fs');
const url = process.argv[2], shots = process.argv[3];
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const report = [];
  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: touch ? 3 : 1, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = [], refused = [];
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e))); p.on('response', r => { if (r.status() >= 400) refused.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });      // which file the server refused, if any: a refusal otherwise shows only as a bare error
    await p.goto(url, { waitUntil: 'networkidle' });
    const first = await p.evaluate(() => { const s = document.getElementById('stage'); return {
      veil: document.getElementById('veil').classList.contains('on'), words: document.getElementById('panel').innerText.trim().split('\n'),
      atRight: Math.abs(s.scrollLeft + s.clientWidth - s.scrollWidth) < 2, canTravel: s.scrollWidth > s.clientWidth + 2,
      spill: document.documentElement.scrollWidth - window.innerWidth, smallText: [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && e.innerText && e.innerText.trim() && parseFloat(getComputedStyle(e).fontSize) < 13 && e.offsetParent).length,
      tilesLoaded: [...document.querySelectorAll('#tiles img')].filter(i => i.complete && i.naturalWidth).length, tilesAll: document.querySelectorAll('#tiles img').length }; });
    await p.screenshot({ path: `${shots}/${name}-1-open.png` });
    const weight = await p.evaluate(() => performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0));
    // tap each activity at the middle of its first area
    const acts = await p.evaluate(() => window.RIVER_ATLAS.scene.activities.map(a => ({ tag: a.tag, name: a.name.en, mid: (() => { const q = a.f[0]; const xs = q.map(v => v[0]), ys = q.map(v => v[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; })() })));
    let right = 0; const wrong = [];
    for (const a of acts) {
      await p.evaluate(m => { const s = document.getElementById('stage'), sh = document.getElementById('scenebox'); s.scrollLeft = sh.offsetLeft + m[0] * sh.offsetWidth - s.clientWidth / 2; s.scrollTop = sh.offsetTop + m[1] * sh.offsetHeight - s.clientHeight / 2; }, a.mid);
      // nudge the tap a little toward the shape's inside for L-shaped areas
      const box = await p.evaluate(() => { const r = document.getElementById('scenebox').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
      const x = box.x + a.mid[0] * box.w, y = box.y + a.mid[1] * box.h;
      if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
      await p.waitForTimeout(120);
      const got = await p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText || '');
      if (got === a.name) right++; else wrong.push(a.tag + ' -> ' + (got || 'nothing'));
    }
    // the flow on the first activity
    await p.evaluate(() => { location.hash = '#boat-in-trouble'; }); await p.waitForTimeout(200);
    await p.screenshot({ path: `${shots}/${name}-2-lit.png` });
    await p.click('[data-do="known"]'); await p.waitForTimeout(100);
    const notes = await p.evaluate(() => ({ kinds: [...document.querySelectorAll('#panel .kind')].map(e => e.innerText), notes: document.querySelectorAll('#panel .note').length, clash: !!document.querySelector('#panel .clash') }));
    await p.screenshot({ path: `${shots}/${name}-3-known.png`, fullPage: true });
    await p.click('[data-do="closer"]'); await p.waitForTimeout(100);
    const parts = await p.evaluate(() => [...document.querySelectorAll('#panel .chip')].map(e => e.innerText));
    await p.click('[data-part="the-boat"]'); await p.waitForTimeout(500);
    const part = await p.evaluate(() => ({ title: (document.querySelector('#panel .part h3') || {}).innerText, address: location.hash }));
    await p.screenshot({ path: `${shots}/${name}-4-closer.png`, fullPage: true });
    // language, layers, zoom
    await p.click('#lang'); await p.waitForTimeout(100);
    const zh = await p.evaluate(() => ({ lang: document.documentElement.lang, title: document.querySelector('#panel .title').innerText, button: document.getElementById('lang').innerText }));
    await p.screenshot({ path: `${shots}/${name}-5-chinese.png`, fullPage: true });
    await p.click('#lang');
    await p.click('[data-layer="ink"]'); await p.waitForTimeout(700);
    const ink = await p.evaluate(() => ({ pressed: document.querySelector('[data-layer="ink"]').getAttribute('aria-pressed'), src: (document.querySelector('#tiles img[src]') || {}).src || '' }));
    await p.click('[data-do="back"]'); await p.waitForTimeout(400);
    await p.screenshot({ path: `${shots}/${name}-6-ink.png` });
    await p.click('[data-layer="painting"]');
    const z0 = await p.evaluate(() => document.getElementById('sheet').offsetHeight); await p.click('#zin'); await p.waitForTimeout(600);
    const z1 = await p.evaluate(() => ({ h: document.getElementById('sheet').offsetHeight, level: (document.querySelector('#tiles img[src]') || {}).src }));
    await p.screenshot({ path: `${shots}/${name}-7-closer-in.png` });
    // without a mouse: tab to the first stop and walk on with the keyboard
    await p.goto(url, { waitUntil: 'networkidle' });
    let reached = false; for (let i = 0; i < 16 && !reached; i++) {      // the walk is one link further on since "Let it unroll" was added before it
      await p.keyboard.press('Tab'); reached = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-do') === 'tour'); }
    await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    const k1 = await p.evaluate(() => ({ title: (document.querySelector('#panel .title') || {}).innerText, focus: document.activeElement.getAttribute('data-do') }));
    await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    const k2 = await p.evaluate(() => document.querySelectorAll('#panel .note').length);
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    const k3 = await p.evaluate(() => !document.querySelector('#panel .title') && !document.getElementById('veil').classList.contains('on'));
    // the standard accessibility checker, in three states
    const problems = {};
    for (const [state, hash, extra] of [['open', '', null], ['notes', '#wineshop', '[data-do="known"]'], ['parts', '#peddler', '[data-do="closer"]']]) {
      await p.goto(url + hash, { waitUntil: 'networkidle' }); if (extra) await p.click(extra);
      await p.addScriptTag({ content: axe });
      const r = await p.evaluate(async () => { const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }); return res.violations.map(v => v.impact + ': ' + v.id + ' (' + v.nodes.length + ') ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
      problems[state] = r;
    }
    report.push({ name, first, weightKB: Math.round(weight / 1024), tapped: right + ' of ' + acts.length, wrong, notes, parts, part, zh, ink, zoom: [z0, z1], keyboard: { reached, k1, k2, k3 }, problems, errs , refused });
    await ctx.close();
  }
  await b.close(); console.log(JSON.stringify(report, null, 1));
})();
