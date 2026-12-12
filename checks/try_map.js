// Tries the pieces as a map: pulled apart, but each left where it is in the painting.
// Ten screen widths, from a small phone to a wide monitor. Prints what it finds against the pass marks.
const { chromium } = require('playwright');
const url = process.argv[2], shots = process.argv[3];
const WIDTHS = [[320, 568], [360, 740], [390, 844], [414, 896], [600, 900], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080]];   // ten screens, from a small phone to a wide monitor
const measure = () => {
  const A = window.RIVER_ATLAS.scene, a0 = A.along[0], a1 = A.along[1], d0 = A.down[0], d1 = A.down[1];
  const scene = A.activities.map(a => { const xs = [], ys = []; a.areas.forEach(p => p.forEach(q => { xs.push(1 - (q[0] - a0) / (a1 - a0)); ys.push((q[1] - d0) / (d1 - d0)); })); const y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(1, Math.max(...ys)); return [(Math.min(...xs) + Math.max(...xs)) / 2, (y0 + y1) / 2]; });
  const lis = [...document.querySelectorAll('#cards .map li')], box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const narrow = document.getElementById('cards').classList.contains('narrow');
  const whole = lis.map(li => narrow ? box(li.querySelector('.pic')) : box(li)), pics = lis.map(li => box(li.querySelector('.pic')));
  let touching = 0, kept = 0, clear = 0;
  for (let i = 0; i < lis.length; i++) for (let k = i + 1; k < lis.length; k++) {
    const p = whole[i], q = whole[k];
    if (Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.5 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.5) touching++;
    const ci = [(pics[i][0] + pics[i][2]) / 2, (pics[i][1] + pics[i][3]) / 2], ck = [(pics[k][0] + pics[k][2]) / 2, (pics[k][1] + pics[k][3]) / 2];
    for (const ax of [0, 1]) { const d = scene[k][ax] - scene[i][ax]; if (Math.abs(d) > 0.04) { clear++; if ((ck[ax] - ci[ax]) * d > 0) kept++; } }
  }
  const m = document.querySelector('#cards .map').getBoundingClientRect();
  return { narrow, touching, kept, clear, smallest: Math.round(Math.min(...pics.map(p => Math.min(p[2] - p[0], p[3] - p[1])))), spill: document.documentElement.scrollWidth - window.innerWidth,
    inside: whole.every(p => p[0] >= m.left - 1 && p[2] <= m.right + 1 && p[1] >= m.top - 1 && p[3] <= m.bottom + 1), mapHeight: Math.round(m.height),
    allInView: pics.every(p => p[1] >= 0 && p[3] <= window.innerHeight), namesInView: whole.every(p => p[3] <= window.innerHeight), scrolled: Math.round(window.pageYOffset),
    namesListed: getComputedStyle(document.querySelector('#cards .names')).display !== 'none', namesUnder: !narrow && [...document.querySelectorAll('#cards .cap')].every(c => c.getBoundingClientRect().height > 10) };
};
(async () => {
  const b = await chromium.launch(); const out = { widths: {} };
  for (const [w, h] of WIDTHS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 900, isMobile: w < 900, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(url, { waitUntil: 'networkidle' }); await p.click('[data-layer="apart"]'); await p.waitForTimeout(300); await p.evaluate(() => window.scrollTo(0, 0));
    const btn = await p.evaluate(() => { const r = document.getElementById('pullhere').getBoundingClientRect(), a = document.querySelector('.l-acts').getBoundingClientRect(); return { onFirstScreen: r.top >= 0 && r.bottom <= window.innerHeight && window.pageYOffset === 0, besideTheName: Math.abs((r.top + r.bottom) / 2 - (a.top + a.bottom) / 2) < 14 && r.left > a.right, text: document.getElementById('pullhere').innerText, inPanel: !!document.querySelector('#panel [data-do="pullacts"]') }; });
    await p.click('#pullhere'); await p.waitForTimeout(250);
    const r = await p.evaluate(measure); r.button = btn; r.backOnFirstScreen = await p.evaluate(() => { const q = document.getElementById('backtop').getBoundingClientRect(); return q.top >= 0 && q.bottom <= window.innerHeight; });
    await p.screenshot({ path: `${shots}/map-${w}.png` });
    await p.click('#lang'); await p.waitForTimeout(250); const z = await p.evaluate(measure); r.zh = { touching: z.touching, kept: z.kept, inside: z.inside, spill: z.spill }; await p.click('#lang'); await p.waitForTimeout(150);
    // every piece, and on a narrow screen every name, opens the right activity
    const names = await p.evaluate(() => window.RIVER_ATLAS.scene.activities.map(a => a.name.en));
    let pieces = 0, byName = 0;
    for (const sel of ['#cards .card', '#cards .nameline']) {
      if (sel === '#cards .nameline' && !r.narrow) continue;
      for (let i = 0; i < names.length; i++) {
        await p.click(`${sel} >> nth=${i}`); await p.waitForTimeout(120);
        const got = await p.evaluate(() => (document.querySelector('#panel .title') || {}).innerText);
        if (got === names[i]) { if (sel === '#cards .card') pieces++; else byName++; }
        await p.click('[data-layer="apart"]'); await p.click('#pullhere'); await p.waitForTimeout(120);
      }
    }
    r.piecesOpen = pieces + ' of ' + names.length; r.namesOpen = r.narrow ? byName + ' of ' + names.length : 'not shown';
    await p.click('#backtop'); await p.waitForTimeout(150); r.backWorks = await p.evaluate(() => !document.getElementById('apart').hidden && document.activeElement.id === 'pullhere');
    r.errs = errs; out.widths[w] = r; await ctx.close();
  }
  // and every width in between, 40 dots at a time, in English and in Chinese
  { const ctx = await b.newContext({ viewport: { width: 320, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const sweep = [];
    await p.goto(url, { waitUntil: 'networkidle' }); await p.click('[data-layer="apart"]'); await p.waitForTimeout(300); await p.click('#pullhere');
    for (const zh of [false, true]) { if (zh) await p.click('#lang');
      for (let w = 320; w <= 1920; w += 40) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(260); const m = await p.evaluate(measure); sweep.push([w, zh ? 'zh' : 'en', m.touching, m.kept, m.inside, m.spill, m.smallest]); } }
    out.sweep = { widthsTried: sweep.length, anyTouching: sweep.filter(x => x[2] > 0).map(x => x[0] + x[1]), fewestKept: Math.min(...sweep.map(x => x[3])), weakest: sweep.filter(x => x[3] < 48).map(x => x[0] + x[1] + ':' + x[3]), allInside: sweep.every(x => x[4] && x[5] === 0), smallestPiece: Math.min(...sweep.map(x => x[6])) };
    await ctx.close(); }
  // with movement: on a phone, from the button to the last piece landing, nothing needs scrolling
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle' }); await p.click('[data-layer="apart"]'); await p.waitForTimeout(2400); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(100);
  const before = await p.evaluate(() => { const r = document.getElementById('pullhere').getBoundingClientRect(); return { y: window.pageYOffset, visible: r.top >= 0 && r.bottom <= window.innerHeight, x: r.left + r.width / 2, yy: r.top + r.height / 2 }; });
  await p.screenshot({ path: `${shots}/map-phone-button.png` });
  await p.touchscreen.tap(before.x, before.yy); const ys = [];
  for (let i = 0; i < 9; i++) { await p.waitForTimeout(500); ys.push(await p.evaluate(() => window.pageYOffset)); }
  const after = await p.evaluate(measure);
  out.phoneFlight = { buttonVisibleWithoutScrolling: before.visible && before.y === 0, pageNeverMoved: ys.every(y => y === 0), allEightInView: after.allInView, landed: await p.evaluate(() => [...document.querySelectorAll('#cards .pic')].every(i => getComputedStyle(i).transform === 'none')) };
  await p.screenshot({ path: `${shots}/map-phone-landed.png` });
  await ctx.close(); await b.close(); console.log(JSON.stringify(out, null, 1));
})();
