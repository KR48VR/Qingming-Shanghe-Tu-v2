// Tries the places written about along the whole scroll, on a phone-sized and a computer-sized screen:
// every place can be tapped and opens its own notes; the lighting follows a place into any stretch; the veils of neighbouring
// stretches meet without a line showing; and the walk visits every place in the order the scroll is read.
const { chromium } = require('playwright'); const fs = require('fs');
const url = process.argv[2].replace(/#.*$/, ''), shots = process.argv[3];
const settled = p => p.waitForFunction(() => { const s = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('#tiles img')].every(i => { const r = i.getBoundingClientRect(); return r.right < s.left || r.left > s.right || (i.complete && i.naturalWidth > 0); }); }, null, { timeout: 8000 }).catch(() => {});   // a piece that failed to arrive is asked for again a little later: wait for the pieces in view, as a visitor would see them
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const out = {};
  const helper = await (await b.newContext()).newPage();        // a blank page, used only to compare two screenshots
  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1440, height: 900 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(200);
    const o = {};
    // the places in the order the scroll is read, each with a spot that belongs to it alone (where two overlap, a tap means the smaller)
    const { places, ranges } = await p.evaluate(() => {
      const A = window.RIVER_ATLAS, list = [], ranges = [];
      A.order.forEach(tag => { const st = tag === A.scene.tag ? A.scene : A.stretches[tag]; ranges.push({ tag, x0: 1 - st.along[1], x1: 1 - st.along[0] });
        st.activities.forEach(a => list.push({ tag: a.tag, stretch: tag, en: a.name.en, zh: a.name.zh, parts: a.parts.length, notes: a.notes.length, moves: a.moving ? a.moving.notes.length : 0, g: a.areas.map(poly => poly.map(q => [1 - q[0], q[1]])) })); });
      const inside = (polys, x, y) => polys.some(p => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; });
      const area = polys => polys.reduce((s, p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return s + Math.abs(a) / 2; }, 0);
      list.forEach(a => { a.size = area(a.g); const xs = a.g.flat().map(q => q[0]), ys = a.g.flat().map(q => q[1]); a.box = [Math.min(...xs), Math.max(0.01, Math.min(...ys)), Math.max(...xs), Math.min(0.99, Math.max(...ys))]; });
      list.forEach(a => {
        const [x0, y0, x1, y1] = a.box; let best = null;
        const own = (x, y) => inside(a.g, x, y) && !list.some(o => o !== a && o.size <= a.size && inside(o.g, x, y));
        for (const poly of a.g) {                        // the middle of one of its own pieces is best: a place in two pieces has nothing at its overall middle
          const xs = poly.map(q => q[0]), ys = poly.map(q => q[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.max(0.01, Math.min(...ys)) + Math.min(0.99, Math.max(...ys))) / 2;
          if (!best && own(x, y)) best = { d: 0, x, y };
        }
        if (!best) for (let i = 1; i < 24; i++) for (let k = 1; k < 24; k++) {
          const x = x0 + (x1 - x0) * i / 24, y = y0 + (y1 - y0) * k / 24; if (!inside(a.g, x, y)) continue;
          if (list.some(o => o !== a && o.size <= a.size && inside(o.g, x, y))) continue;
          const d = Math.abs(i - 12) + Math.abs(k - 12); if (!best || d < best.d) best = { d, x, y };
        }
        a.spot = best && [best.x, best.y]; a.mid = [(x0 + x1) / 2, (y0 + y1) / 2];
      });
      return { places: list, ranges };
    });
    const free = (x, y) => !places.some(a => x > a.box[0] - 0.004 && x < a.box[2] + 0.004 && y > a.box[1] - 0.08 && y < a.box[3] + 0.08);   // well clear of every place
    const freeIn = (x0, x1) => { for (let i = 1; i < 60; i++) for (const y of [0.03, 0.97, 0.5, 0.25, 0.75]) { const x = x0 + (x1 - x0) * i / 60; if (free(x, y)) return [x, y]; } return null; };
    const title = () => p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText || '');
    const veilAt = (gx, gy) => p.evaluate(([gx, gy]) => { const sh = document.getElementById('sheet').getBoundingClientRect(); if (!document.getElementById('veils').classList.contains('on')) return -1;
      for (const c of document.querySelectorAll('#veils canvas')) { const r = c.getBoundingClientRect(), f = (sh.left + gx * sh.width - r.left) / r.width; if (f >= 0 && f < 1) return c.getContext('2d').getImageData(Math.min(c.width - 1, Math.floor(f * c.width)), Math.round(gy * (c.height - 1)), 1, 1).data[3]; } return -2; }, [gx, gy]);
    const bring = gx => p.evaluate(gx => { window.scrollTo(0, 0); const s = document.getElementById('stage'); s.scrollLeft = gx * document.getElementById('sheet').offsetWidth - s.clientWidth / 2; }, gx);
    const tapG = async (gx, gy) => { await bring(gx); await p.waitForTimeout(touch ? 360 : 40);     // on a touch screen two taps close together in time and place count as a double tap, which brings the painting closer: leave a pause, as a finger would
      const r = await p.evaluate(() => { const r = document.getElementById('sheet').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height, s.top, s.bottom]; }); const x = r[0] + gx * r[2], y = r[1] + gy * r[3];
      if (y < r[4] || y > r[5]) throw new Error('the spot to tap is outside the painting\'s frame: the painting is not at the size it opens at');
      if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(70); };
    const inView = gx => p.evaluate(gx => { const s = document.getElementById('stage'), x = gx * document.getElementById('sheet').offsetWidth; return x >= s.scrollLeft && x <= s.scrollLeft + s.clientWidth; }, gx);

    // 1. a tap on each place opens that place
    let right = 0; const wrong = [];
    for (const a of places) { if (!a.spot) { wrong.push(a.tag + ': no spot of its own'); continue; } await tapG(a.spot[0], a.spot[1]); const got = await title(); if (got === a.en) right++; else wrong.push(`${a.tag}: got "${got}"`); }
    o.tapped = right + ' of ' + places.length; o.wrong = wrong;

    // 2. the lighting follows the chosen place into every stretch: it is left clear, and the rest steps back, near and far
    o.lighting = [];
    for (const r of ranges) {
      const a = places.find(x => x.stretch === r.tag && x.spot), far = places.find(x => x.stretch !== r.tag && Math.abs(x.mid[0] - a.mid[0]) > 0.15), near = freeIn(r.x0, r.x1);
      await tapG(a.spot[0], a.spot[1]);
      o.lighting.push({ stretch: r.tag, place: a.tag, opened: (await title()) === a.en, chosen: await veilAt(a.spot[0], a.spot[1]), sameStretch: near ? await veilAt(near[0], near[1]) : null, farPlace: await veilAt(far.mid[0], far.mid[1]) });
      if (r.tag === 'gate' || r.tag === 'opening') { await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: `${shots}/${name}-places-lit-${r.tag}.png` }); }
    }
    await p.click('[data-do="back"]'); await p.waitForTimeout(100);

    // 3. the Activities layer lights every place at once, and nothing else
    await bring(0.99); o.lightAllMs = await p.evaluate(() => { const t = performance.now(); document.querySelector('[data-layer="activities"]').click(); return Math.round(performance.now() - t); }); await p.waitForTimeout(200);
    let clear = 0; for (const a of places) if ((await veilAt(a.spot[0], a.spot[1])) <= 40) clear++;     // a spot inside the place: a place in two pieces has nothing at its middle
    const frees = ranges.map(r => freeIn(r.x0, r.x1)).filter(Boolean); o.allLit = { clear: clear + ' of ' + places.length, elsewhere: [] };
    for (const f of frees) o.allLit.elsewhere.push(await veilAt(f[0], f[1]));
    o.allLit.says = await p.evaluate(() => document.getElementById('panel').innerText.split('\n').filter(Boolean)[1]);
    await p.click('[data-layer="painting"]'); await p.waitForTimeout(100);

    // 4. no line shows where the veils of two stretches meet. One far place is chosen, so every join lies under an even veil;
    //    the same view is taken with the veil and without it, and the veil's effect is worked out column by column.
    await p.evaluate(t => { location.hash = t; }, places[0].tag); await p.waitForTimeout(200);
    const tone = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--veil').split(',').map(Number));
    o.joins = [];
    for (const size of ['as it opens', 'closer', 'closest']) {
      if (size === 'closer') for (let i = 0; i < 2; i++) await p.click('#zin');
      if (size === 'closest') for (let i = 0; i < 6; i++) { if (await p.evaluate(() => document.getElementById('zin').disabled)) break; await p.click('#zin'); }
      for (const r of ranges.slice(0, -1)) {
        await bring(r.x0); await p.waitForLoadState('networkidle'); await settled(p); await p.waitForTimeout(350);
        const clip = await p.evaluate(gx => { const s = document.getElementById('stage').getBoundingClientRect(), sh = document.getElementById('sheet').getBoundingClientRect(), x = sh.left + gx * sh.width; return { x: Math.round(x - 30), y: Math.round(s.top + 4), width: 60, height: Math.round(s.height * 0.8) }; }, r.x0);
        const on = await p.screenshot({ clip }); await p.evaluate(() => { const v = document.getElementById('veils'); v.style.transition = 'none'; v.style.opacity = '0'; }); await p.waitForTimeout(60);
        const off = await p.screenshot({ clip }); await p.evaluate(() => { const v = document.getElementById('veils'); v.style.opacity = ''; v.style.transition = ''; });
        const worst = await helper.evaluate(async ([a, bb, V]) => {
          const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; }); const [ia, ib] = await Promise.all([load(a), load(bb)]);
          const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height; const x = c.getContext('2d', { willReadFrequently: true });
          x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data; x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data; const k = 194 / 255; let worst = 0, veiled = 0;
          for (let col = 0; col < c.width; col++) { let s = 0, v = 0; for (let row = 0; row < c.height; row++) { const i = (row * c.width + col) * 4; for (let ch = 0; ch < 3; ch++) { s += Math.abs(da[i + ch] - ((1 - k) * db[i + ch] + k * V[ch])); v += Math.abs(da[i + ch] - db[i + ch]); } } worst = Math.max(worst, s / (c.height * 3)); veiled += v / (c.height * 3); }
          return { worst: +worst.toFixed(2), veilEffect: +(veiled / c.width).toFixed(1) };
        }, ['data:image/png;base64,' + on.toString('base64'), 'data:image/png;base64,' + off.toString('base64'), tone]);
        o.joins.push({ size, join: r.tag + ' | next', worstColumn: worst.worst, veilEffect: worst.veilEffect });
      }
    }
    for (let i = 0; i < 6; i++) { if (await p.evaluate(() => document.getElementById('zout').disabled)) break; await p.click('#zout'); await p.waitForTimeout(120); }

    // 5. the walk: every place, in the order the scroll is read, each brought into view; then round to the first again
    await p.goto(url, { waitUntil: 'networkidle' }); await p.click('[data-do="tour"]'); await p.waitForTimeout(60);
    const seq = [await title()]; let seen = (await inView(places[0].mid[0])) ? 1 : 0;
    for (let i = 1; i < places.length; i++) { await p.click('[data-do="next"]'); await p.waitForTimeout(30); seq.push(await title()); if (await inView(places[i].mid[0])) seen++; }
    await p.click('[data-do="next"]'); await p.waitForTimeout(30);
    o.walk = { stops: seq.length, inOrder: seq.every((t, i) => t === places[i].en), inView: seen + ' of ' + places.length, comesRound: (await title()) === places[0].en, count: await p.evaluate(() => document.querySelector('#panel .count').innerText) };
    await p.click('[data-do="known"]'); await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.click('[data-do="next"]'); await p.waitForTimeout(150);
    o.walk.paintingBackInView = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return r.top >= 0 && r.top < window.innerHeight * 0.4; });

    // 6. every place shows its notes; each note that is not simply seen names its source; "Look closer" is offered only where there is something written to look at
    // This try-out asks for less movement, so a place that can be set moving stays still and shows what is said about its movement straight away, under a heading of its own.
    const noteCheck = async () => p.evaluate(() => { let kind = '', notes = 0, unsourced = 0; const kinds = [];
      for (const el of document.querySelectorAll('#panel .notes > *')) { if (el.matches('h3.kind')) { kind = el.textContent; kinds.push(kind); } else if (el.matches('.note')) { notes++; const seen = /^(Seen in|画中所见)/.test(kind), moves = /^(How it moves|它怎样动)/.test(kind); if (!seen && !el.querySelector('.src a') && !(moves && el.querySelector('.mark'))) unsourced++; } }
      return { kinds: kinds.length, notes, unsourced, closer: !!document.querySelector('#panel [data-do="closer"]'), small: [...document.querySelectorAll('#panel *')].filter(e => e.children.length === 0 && e.innerText && parseFloat(getComputedStyle(e).fontSize) < 13).length, src: [...document.querySelectorAll('#panel .src')].map(s => s.innerText) }; });
    let shown = 0, expected = 0, unsourced = 0, small = 0, closerWrong = [], left = [];
    for (const a of places) {
      await p.evaluate(t => { location.hash = t; }, a.tag); await p.waitForTimeout(25); await p.click('[data-do="known"]'); const n = await noteCheck();
      shown += n.notes; expected += a.notes + a.moves; unsourced += n.unsourced; small += n.small; if (n.closer !== (a.parts > 0)) closerWrong.push(a.tag); if (n.kinds !== 3 + (a.moves ? 1 : 0)) left.push(a.tag + ': ' + n.kinds + ' kinds');
    }
    o.notes = { shown, expected, unsourced, tooSmall: small, lookCloserWrong: closerWrong, kindsWrong: left };
    await p.click('#lang'); await p.waitForTimeout(100); let english = 0, zhTitles = 0;
    for (const a of places) { await p.evaluate(t => { location.hash = t; }, a.tag); await p.waitForTimeout(25); if ((await title()) === a.zh) zhTitles++; await p.click('[data-do="known"]'); const n = await noteCheck(); english += n.src.filter(s => /section|page| and /i.test(s)).length; }
    o.zh = { titles: zhTitles + ' of ' + places.length, sourcesLeftInEnglish: english, where: await p.evaluate(() => document.querySelector('#panel .where').innerText) };
    await p.click('#lang'); await p.waitForTimeout(100);

    // 7. an address that names a place far along the scroll opens with it lit and in view
    const camel = places.find(a => a.tag === 'camels') || places[places.length - 1];
    await p.goto(url + '#' + camel.tag, { waitUntil: 'networkidle' }); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(250);
    o.address = { title: await title(), right: (await title()) === camel.en, inView: await inView(camel.mid[0]), lit: (await veilAt(camel.spot[0], camel.spot[1])) <= 30 };

    // 8. the standard accessibility checker, with a new place's notes open in each language, and with every place lit
    o.checker = {};
    for (const [state, prep] of [['notes', async () => { await p.click('[data-do="known"]'); }], ['notes in Chinese', async () => { await p.click('#lang'); }], ['every place lit', async () => { await p.click('#lang'); await p.click('[data-do="back"]'); await p.click('[data-layer="activities"]'); }]]) {
      await prep(); await p.waitForTimeout(450); await p.addScriptTag({ content: axe });
      o.checker[state] = await p.evaluate(async () => { const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }); return res.violations.map(v => v.impact + ': ' + v.id + ' (' + v.nodes.length + ') ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
    }
    o.spill = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    o.errs = errs; out[name] = o; await ctx.close();
  }
  await b.close(); console.log(JSON.stringify(out, null, 1));
})();
