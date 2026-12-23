/* The bridge from where nobody had looked: five pictures at a phone's size (390 by 844), into world/shots/bridge-place/.
     node world/checks/make_bridge_shots.js [above upstream behind deck quay]
   Eye and what it looks at are given on the bridge's own frame: metres along from the near foot, metres across from the middle (plus: away from the boat in trouble), metres up. */
const { serve, launch } = require('./look.js'), fs = require('fs'), path = require('path'), F = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/sections/bridge/bridge-frame.json'))), OUT = path.join(__dirname, '../shots/bridge-place');
const VIEWS = { above: ['soar', [-1.4, 0, 46], [9.25, 0, 0]], upstream: ['fly', [2, 24, 17], [9.25, 0, 1.5]], behind: ['fly', [31, 8, 8], [9.25, 0, 2.2]], deck: ['walk', [22.5, .6, 0], [9.25, 0, 2.5]], quay: ['walk', [-1.5, -7.5, 0], [11, -1, 3]] };
const at = (s, u) => [0, 1].map(i => F.near_foot.centre[i] + F.along[i] * s + F.across[i] * u);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const want = process.argv.slice(2), list = Object.keys(VIEWS).filter(k => !want.length || want.includes(k)), s = await serve(), b = await launch();
  await Promise.all([0, 1].map(async () => { while (list.length) {
    const k = list.shift(), [mode, [s0, u0, h], [s1, u1, h1]] = VIEWS[k], e = at(s0, u0), t = at(s1, u1), dx = t[0] - e[0], dz = t[1] - e[1], link = [mode, e[0].toFixed(2), h, e[1].toFixed(2), (Math.atan2(dx, -dz) * 180 / Math.PI).toFixed(1), (Math.atan2(h1 - h - (mode === 'walk' ? 1.5 : 0), Math.hypot(dx, dz)) * 180 / Math.PI).toFixed(1), 0].join();
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', q => console.log(k, String(q).slice(0, 200))); await p.goto(`http://localhost:${s.address().port}/world/?view=${link}`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 90000 }); await p.waitForTimeout(1200); await p.waitForFunction('atlas.ready', null, { timeout: 40000 }); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, k + '.jpg'), type: 'jpeg', quality: 74 }); console.log(k, '?view=' + link, await p.evaluate(() => JSON.stringify(atlas.last))); await c.close(); } }));
  await b.close(); s.close();
})();
