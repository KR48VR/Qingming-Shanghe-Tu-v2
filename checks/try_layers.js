// Tries King's Activities layer: the button, the fourth sheet, and the second pull-apart into the eight activities.
const { chromium } = require('playwright'); const fs = require('fs');
const url = process.argv[2], shots = process.argv[3];
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1440, height: 900 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url, { waitUntil: 'networkidle' }); const o = {};
    const names = await p.evaluate(() => window.RIVER_ATLAS.scene.activities.map(a => a.name.en));
    const veilAt = (fx, fy) => p.evaluate(([fx, fy]) => { const v = document.getElementById('veil'); return v.classList.contains('on') ? v.getContext('2d').getImageData(Math.round(fx * v.width), Math.round(fy * v.height), 1, 1).data[3] : -1; }, [fx, fy]);
    o.buttons = await p.evaluate(() => [...document.querySelectorAll('#layers button')].map(b => b.innerText));
    // 1. the Activities layer
    await p.click('[data-layer="activities"]'); await p.waitForTimeout(2600);   // the page travels to the bridge first
    o.activities = { water: await veilAt(0.36, 0.3), boat: await veilAt(0.8, 0.25), words: await p.evaluate(() => document.getElementById('panel').innerText.split('\n').filter(Boolean)) };
    await p.evaluate(() => { document.getElementById('stage').scrollLeft = 1e6; }); await p.screenshot({ path: `${shots}/${name}-L1-activities.png` });
    const mids = await p.evaluate(() => window.RIVER_ATLAS.scene.activities.map(a => { const q = a.f[0], xs = q.map(v => v[0]), ys = q.map(v => v[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; }));
    let ok = 0;
    for (let i = 0; i < mids.length; i++) {
      await p.evaluate(m => { window.scrollTo(0, 0); const s = document.getElementById('stage'), sh = document.getElementById('scenebox'); s.scrollLeft = sh.offsetLeft + m[0] * sh.offsetWidth - s.clientWidth / 2; }, mids[i]);
      const r = await p.evaluate(() => { const r = document.getElementById('scenebox').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); const x = r[0] + mids[i][0] * r[2], y = r[1] + mids[i][1] * r[3];
      if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(450);
      if (await p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText) === names[i]) ok++;
      await p.click('[data-do="back"]'); await p.waitForTimeout(150);
    }
    o.tapInActivities = ok + ' of ' + names.length;
    o.afterBack = await veilAt(0.8, 0.25);
    // 2. four sheets
    await p.click('[data-layer="apart"]'); await p.waitForTimeout(2400); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(100);
    o.sheets = await p.evaluate(() => { const a = document.getElementById('apart'); const r = k => { const b = a.querySelector(k).getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
      const s = ['.p-acts', '.p-colour', '.p-ink', '.p-silk'].map(r); const labs = [...a.querySelectorAll('.lab')].map(l => { const b = l.getBoundingClientRect(); return [l.innerText, Math.round(b.top), Math.round(b.bottom)]; });
      return { rects: s, clear: s.every((x, i) => i === 0 || x[1] >= s[i - 1][3]), labels: labs, labelsClear: labs.every((l, i) => l[2] <= s[i][1] + 2 && (i === 0 || l[1] >= s[i - 1][3] - 2)), inside: s.every(x => x[0] >= 0 && x[2] <= window.innerWidth), spill: document.documentElement.scrollWidth - window.innerWidth, loaded: [...a.querySelectorAll('img')].every(i => i.complete && i.naturalWidth > 0), panel: document.getElementById('panel').innerText.split('\n').filter(Boolean).slice(0, 3) }; });
    await p.screenshot({ path: `${shots}/${name}-L2-sheets.png` });
    // 3. tap the Activities sheet -> eight pieces
    const sr = o.sheets.rects[0]; const sx = (sr[0] + sr[2]) / 2, sy = (sr[1] + sr[3]) / 2;
    if (touch) await p.touchscreen.tap(sx, sy); else await p.mouse.click(sx, sy); await p.waitForTimeout(4500);
    o.cards = await p.evaluate(() => ({ shown: !document.getElementById('cards').hidden, names: [...document.querySelectorAll('#cards .cap')].map(c => c.innerText), spill: document.documentElement.scrollWidth - window.innerWidth, pics: [...document.querySelectorAll('#cards .pic')].map(e => Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)), picsLoaded: [...document.querySelectorAll('#cards .pic')].every(i => i.complete && i.naturalWidth > 0), panel: document.getElementById('panel').innerText.split('\n').filter(Boolean) }));
    await p.screenshot({ path: `${shots}/${name}-L3-cards.png`, fullPage: true });
    let ok2 = 0;
    for (let i = 0; i < names.length; i++) {
      await p.click(`#cards [data-card] >> nth=${i}`); await p.waitForTimeout(500);
      const got = await p.evaluate(() => ({ title: (document.querySelector('#panel .title') || {}).innerText, layer: document.querySelector('#layers [aria-pressed="true"]').getAttribute('data-layer'), lit: document.getElementById('veil').classList.contains('on'), stage: !document.getElementById('stage').hidden }));
      if (got.title === names[i] && got.layer === 'painting' && got.lit && got.stage) ok2++;
      if (i === 0) await p.screenshot({ path: `${shots}/${name}-L4-opened.png` });
      await p.click('[data-layer="apart"]'); await p.waitForTimeout(150); await p.click('#pullhere'); await p.waitForTimeout(4500);
    }
    o.cardsOpen = ok2 + ' of ' + names.length;
    await p.click('#backtop'); await p.waitForTimeout(300);
    o.backToSheets = await p.evaluate(() => !document.getElementById('apart').hidden && document.getElementById('cards').hidden);
    // the same from the keyboard
    await p.goto(url, { waitUntil: 'networkidle' });
    const tabTo = async sel => { for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); if (await p.evaluate(s => document.activeElement && document.activeElement.matches(s), sel)) return true; } return false; };
    const backTo = async sel => { for (let i = 0; i < 12; i++) { await p.keyboard.press('Shift+Tab'); if (await p.evaluate(s => document.activeElement && document.activeElement.matches(s), sel)) return true; } return false; };
    const k = []; k.push(await tabTo('[data-layer="apart"]')); await p.keyboard.press('Enter'); await p.waitForTimeout(2200);
    k.push(await backTo('#pullhere')); await p.keyboard.press('Enter'); await p.waitForTimeout(4500);   // the button is above the row of layer buttons now, beside the sheet's name: a few steps back
    k.push(await p.evaluate(() => document.activeElement.id === 'backtop'));                         // after the flight, the keyboard is at the top of the pieces
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); k.push(await p.evaluate(() => document.activeElement.matches('#cards .card') && document.activeElement.getAttribute('data-card') === window.RIVER_ATLAS.scene.activities[2].tag));
    await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    k.push(await p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText)); o.keyboard = k;
    // Chinese and the checker
    await p.click('[data-layer="apart"]'); await p.click('#pullhere'); await p.click('#lang'); await p.waitForTimeout(300);
    o.zh = await p.evaluate(() => ({ title: document.querySelector('#panel .title').innerText, first: document.querySelector('#cards .cap').innerText, buttons: [...document.querySelectorAll('#layers button')].map(b => b.innerText) }));
    await p.click('#lang');
    const prob = {};
    await p.waitForTimeout(1600);
    for (const [state, pre] of [['cards', null], ['sheets', '#backtop'], ['activities', '[data-layer="activities"]']]) {
      if (pre) { await p.click(pre); await p.waitForTimeout(state === 'sheets' ? 300 : 300); }
      await p.addScriptTag({ content: axe });
      prob[state] = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] })).violations.map(v => v.impact + ': ' + v.id + ' ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')));
    }
    o.checker = prob; o.errs = errs; out[name] = o; await ctx.close();
  }
  await b.close(); console.log(JSON.stringify(out, null, 1));
})();
