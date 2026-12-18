// Tries the whole scroll unrolling by itself. The pass marks were set before it was built: it travels left at a steady pace; nothing is laid on the
// painting but the parts that move; a tap, a key or the visitor's own hand stops it where it is; each moving part stirs once as it reaches the middle and
// the travel waits for it; no gaps on the way; at the left-hand end it stops, says so and offers the way back; a device that asks for less movement never sees it.
// Added on 18 December, before it was built: where a part is too small to be seen moving at the size of the travel, the travel comes to rest, the painting
// glides closer until the movement can be seen with every moving part in view, the part stirs once, the painting glides back, and the travel goes on from
// where it rested; a tap or a key meanwhile stops the unrolling, and the painting goes back to the size and the place where the travel rested.
const { chromium } = require('playwright'); const fs = require('fs');
const url = process.argv[2].replace(/#.*$/, ''), shots = process.argv[3], PACE = 30;
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const settled = p => p.waitForFunction(() => { const s = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('#tiles img')].every(i => { const r = i.getBoundingClientRect(); return r.right < s.left || r.left > s.right || (i.complete && i.naturalWidth > 0); }); }, null, { timeout: 8000 }).catch(() => {});
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [name, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(300); const o = {};
    // where the view truly is: the scroll, less whatever part of a dot the sheet is slid by
    await p.evaluate(() => { window.__where = () => { const s = document.getElementById('stage'), sh = document.getElementById('sheet'), t = getComputedStyle(sh).transform; return s.scrollLeft - (t && t !== 'none' ? new DOMMatrix(t).m41 : 0); };
      window.__holes = () => { const s = document.getElementById('stage').getBoundingClientRect(); let h = 0; for (let i = 0; i < 12; i++) for (let k = 0; k < 6; k++) { const im = document.elementsFromPoint(s.left + (i + 0.5) / 12 * s.width, s.top + (k + 0.5) / 6 * s.height).find(e => e.tagName === 'IMG' && e.closest('#tiles')); if (!im || !im.complete || !im.naturalWidth) h++; } return h; }; });
    const where = () => p.evaluate(() => window.__where()), rolling = () => p.evaluate(() => !!document.querySelector('[data-do="stopunroll"]')), stirring = () => p.evaluate(() => !!document.querySelector('#sheet .moving'));
    const title = () => p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText || '');
    const tapStage = async () => { const m = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height * 0.5]; }); if (touch) await p.touchscreen.tap(m[0], m[1]); else await p.mouse.click(m[0], m[1]); };
    const begin = async () => { await p.evaluate(() => window.scrollTo(0, 0)); await p.click('[data-do="unroll"]'); await p.waitForSelector('[data-do="stopunroll"]', { timeout: 4000 }); };
    const stays = async () => { const a = await where(); await p.waitForTimeout(600); return Math.abs((await where()) - a) < 0.6; };
    o.link = await p.evaluate(() => (document.querySelector('[data-do="unroll"]') || {}).innerText || '');
    // 1. the pace, and no jumps: followed frame by frame for four seconds from the right-hand end
    await begin();
    const log = await p.evaluate(() => new Promise(done => { const t0 = performance.now(), rows = []; (function f() { rows.push([performance.now() - t0, window.__where()]); if (performance.now() - t0 < 4000) requestAnimationFrame(f); else done(rows); })(); }));
    const late = log.filter(r => r[0] >= 1500), speed = (late[0][1] - late[late.length - 1][1]) / ((late[late.length - 1][0] - late[0][0]) / 1000); let step = 0; for (let i = 1; i < log.length; i++) step = Math.max(step, Math.abs(log[i][1] - log[i - 1][1]));
    o.pace = { dotsASecond: +speed.toFixed(2), largestStep: +step.toFixed(2), frames: log.length };
    o.travelling = await p.evaluate(() => ({ says: document.getElementById('panel').innerText.split('\n').filter(Boolean), veil: document.getElementById('veils').classList.contains('on'), pieces: !!document.querySelector('#sheet .moving'), holes: window.__holes() }));
    await p.screenshot({ path: `${shots}/${name}-unroll-travelling.png` });
    await p.addScriptTag({ content: axe }); o.checker = await p.evaluate(async () => { const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }); return res.violations.map(v => v.impact + ': ' + v.id + ' (' + v.nodes.length + ') ' + v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')); });
    // 3. a tap stops it where it is, and chooses nothing
    await tapStage(); await p.waitForTimeout(150); o.tap = { stopped: !(await rolling()), stays: await stays(), choseNothing: (await title()) === '', linkBack: await p.evaluate(() => !!document.querySelector('[data-do="unroll"]')) };
    // 2. stopped, the page is the painting, dot for dot: the same place on a page that has never unrolled looks the same
    await settled(p); await p.waitForTimeout(300); const at = await p.evaluate(() => document.getElementById('stage').scrollLeft);
    const clip = await p.evaluate(() => { window.scrollTo(0, 0); const r = document.getElementById('stage').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) - 16 }; });
    const stopped = await p.screenshot({ clip }); const q = await ctx.newPage(); await q.goto(url, { waitUntil: 'networkidle' }); await q.evaluate(x => { document.getElementById('stage').scrollLeft = x; }, at); await q.waitForLoadState('networkidle'); await settled(q); await q.waitForTimeout(300); await q.evaluate(() => window.scrollTo(0, 0));
    const fresh = await q.screenshot({ clip }); await q.close(); o.stoppedIsThePainting = { same: Buffer.compare(stopped, fresh) === 0, sheetSlid: await p.evaluate(() => getComputedStyle(document.getElementById('sheet')).transform) };
    // a key stops it; the strip stops it and takes you where you point; on a computer, so does the wheel
    await begin(); await p.waitForTimeout(500); await p.keyboard.press('a'); await p.waitForTimeout(150); o.key = { stopped: !(await rolling()), stays: await stays() };
    await begin(); await p.waitForTimeout(500); const st = await p.evaluate(() => { const r = document.getElementById('strip').getBoundingClientRect(); return [r.left, r.top, r.width]; }); if (touch) await p.touchscreen.tap(st[0] + st[2] * 0.5, st[1] + 10); else await p.mouse.click(st[0] + st[2] * 0.5, st[1] + 10); await p.waitForTimeout(200);
    o.strip = { stopped: !(await rolling()), wentThere: Math.abs(await p.evaluate(() => { const s = document.getElementById('stage'); return (s.scrollLeft + s.clientWidth / 2) / document.getElementById('sheet').offsetWidth; }) - 0.5) < 0.01 };
    if (!touch) { await begin(); await p.waitForTimeout(500); const m = await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.move(m[0], m[1]); await p.mouse.wheel(0, 40); await p.waitForTimeout(200); o.wheel = { stopped: !(await rolling()) }; }
    // 4. each part that can move stirs once as it reaches the middle of the view, and the travel waits for it; 5. no gaps on the way
    const movers = await p.evaluate(() => { const A = window.RIVER_ATLAS, l = []; A.order.forEach(t => (t === A.scene.tag ? A.scene : A.stretches[t]).activities.forEach(a => { if (a.moving) l.push({ tag: a.tag, x: (a.moving.box[0] + a.moving.box[2]) / 2, span: a.moving.span, least: Math.min.apply(null, a.moving.pieces.map(q => q.travel)) }); })); return l; });
    const FULL = await p.evaluate(() => window.RIVER_ATLAS.tiles.full[1]);
    const size = sp => p.evaluate(sp => { const sh = document.getElementById('sheet'), st = document.getElementById('stage'), r = sh.getBoundingClientRect(), v = st.getBoundingClientRect();
      return { h: sh.offsetHeight, seen: r.height, inView: !sp || (r.left + sp[0] * r.width >= v.left - 1 && r.left + sp[2] * r.width <= v.right + 1 && r.top + sp[1] * r.height >= v.top - 1 && r.top + sp[3] * r.height <= v.bottom + 1) }; }, sp);
    const toBefore = async m => { await p.evaluate(x => { const s = document.getElementById('stage'); s.scrollLeft = x * document.getElementById('sheet').offsetWidth - s.clientWidth / 2 + 75; }, m.x); await p.waitForLoadState('networkidle'); await settled(p); };
    // from the start of the travel until the part's pieces are in: where the travel came to rest, at the size of the travel
    // The place is read only at the size of the travel and only while the sheet is not gliding, all in one look inside the page: a look that falls in the first instants of the glide would otherwise give a place some dots off.
    const untilItStirs = async h0 => { let t = 0, restAt = await where(); while (!(await stirring()) && t < 90) { const z = await p.evaluate(h0 => { const sh = document.getElementById('sheet'), tf = getComputedStyle(sh).transform; return { still: sh.offsetHeight === h0 && (!tf || tf === 'none' || new DOMMatrix(tf).a === 1), x: window.__where() }; }, h0); if (z.still) restAt = z.x; await p.waitForTimeout(100); t++; } return { began: t < 90, restAt }; };
    o.stirs = []; let holes = 0;
    for (const m of movers) {
      await toBefore(m); const h0 = (await size()).h, w0 = await p.evaluate(() => document.getElementById('sheet').offsetWidth), cw = await p.evaluate(() => document.getElementById('stage').clientWidth);
      await begin(); const r = { tag: m.tag, would: +(m.least * h0 / FULL).toFixed(2) }; const u = await untilItStirs(h0); r.began = u.began; holes += await p.evaluate(() => window.__holes());
      r.restsNearTheMiddle = Math.abs(u.restAt + cw / 2 - m.x * w0) < 14;                                    // where the travel came to rest, before any coming closer
      const z1 = await size(m.span); r.came = +(z1.h / h0).toFixed(3); r.seen = +(m.least * z1.h / FULL).toFixed(2); r.inView = z1.inView;
      if (r.came > 1.01) await p.screenshot({ path: `${shots}/${name}-unroll-closer-${m.tag}.png` });
      await p.waitForTimeout(700); const p1 = await where(); await p.waitForTimeout(2000); r.waits = (await stirring()) && Math.abs((await where()) - p1) < 3;
      let t = 0; while ((await stirring()) && t < 90) { await p.waitForTimeout(100); t++; } r.ended = t < 90; await p.waitForTimeout(r.came > 1.01 ? 3000 : 2000);
      const z2 = await size(); r.sizeBack = z2.h === h0 && Math.abs(z2.seen - h0) < 0.5; r.goesOn = (await rolling()) && (await where()) < u.restAt - 30; holes += await p.evaluate(() => window.__holes());
      await p.waitForTimeout(1500); r.once = !(await stirring()); o.stirs.push(r); await tapStage(); await p.waitForTimeout(200);
    }
    // at a part brought closer: a tap stops the unrolling, and so does a key; the painting goes back to the size and the place where the travel rested, and nothing is chosen
    o.closerStops = [];
    for (const m of movers.filter((m, i) => o.stirs[i].came > 1.01)) {
      for (const way of ['a tap', 'a key']) {
        await toBefore(m); const h0 = (await size()).h; await begin(); const u = await untilItStirs(h0); await p.waitForTimeout(600);
        if (way === 'a tap') await tapStage(); else await p.keyboard.press('a');
        await p.waitForTimeout(80); const stoppedAtOnce = !(await rolling()) && !(await p.evaluate(() => !!document.querySelector('#sheet .moving.on'))); await p.waitForTimeout(1300); const z = await size();
        o.closerStops.push({ tag: m.tag, way, began: u.began, stoppedAtOnce, sizeBack: z.h === h0 && Math.abs(z.seen - h0) < 0.5, whereItRested: Math.abs((await where()) - u.restAt) <= 3, stays: await stays(), choseNothing: (await title()) === '', linkBack: await p.evaluate(() => !!document.querySelector('[data-do="unroll"]')) });
      }
    }
    o.holesOnTheWay = holes;
    // 6. at the left-hand end it stops, says so, and offers the way back
    await p.evaluate(() => { document.getElementById('stage').scrollLeft = 60; }); await p.waitForTimeout(200); await begin(); await p.waitForTimeout(4500);
    o.end = { atTheEnd: (await where()) === 0, stopped: !(await rolling()), says: /at its end/.test(await p.innerText('#panel')), offersBack: await p.evaluate(() => !!document.querySelector('[data-do="tostart"]')) };
    await p.click('[data-do="tostart"]'); await p.waitForTimeout(300); o.end.backAtTheStart = await p.evaluate(() => { const s = document.getElementById('stage'); return Math.abs(s.scrollLeft + s.clientWidth - s.scrollWidth) < 2; });
    await p.click('[data-do="unroll"]').catch(() => {}); await p.waitForTimeout(300); await tapStage(); await p.waitForTimeout(200);
    await p.evaluate(() => { document.getElementById('stage').scrollLeft = 0; }); await p.waitForTimeout(200); await p.click('[data-do="unroll"]'); await p.waitForTimeout(300); o.end.askedAtTheEnd = { travels: await rolling(), says: /at its end/.test(await p.innerText('#panel')) };
    // the keyboard alone; Chinese
    await p.click('[data-do="tostart"]'); await p.waitForTimeout(200); await p.focus('[data-do="unroll"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const k1 = { travels: await rolling(), focus: await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-do')) }; await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    o.keyboard = { started: k1.travels, focusOnStop: k1.focus === 'stopunroll', stopped: !(await rolling()), focusBack: await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-do')) === 'unroll' };
    await p.click('#lang'); await p.waitForTimeout(200); o.zh = { link: await p.evaluate(() => document.querySelector('[data-do="unroll"]').innerText) }; await begin(); o.zh.says = await p.evaluate(() => document.querySelector('#panel .invite').innerText); await tapStage(); await p.waitForTimeout(200); await p.click('#lang');
    o.spill = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); o.errs = errs; out[name] = o; await ctx.close();
  }
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(300); const a = await p.evaluate(() => document.getElementById('stage').scrollLeft); await p.waitForTimeout(1200);
    out.lessMovement = { noLink: await p.evaluate(() => !document.querySelector('[data-do="unroll"]')), stays: (await p.evaluate(() => document.getElementById('stage').scrollLeft)) === a }; await ctx.close(); }
  await b.close(); console.log(JSON.stringify(out, null, 1));
})();
