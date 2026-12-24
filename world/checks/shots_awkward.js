/* The awkward views of the bridge stretch: from where nobody had looked. Each is a link (see the top of src/main.js) and a picture at a phone's size.
   node world/checks/shots_awkward.js <before|after> [i ii iii iv v]      puts them in world/shots/awkward/
   ROUGH=1 takes the seven views of rough.json for world/shots/rough/; SET=<name> those of checks/<name>.json for shots/<name>/; SITE=<folder> takes another build. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SITE = process.env.SITE || path.join(__dirname, '../../site'), SET = process.env.SET || (process.env.ROUGH ? 'rough' : 'awkward'), ROUGH = SET !== 'awkward', OUT = path.join(__dirname, '../shots', SET), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' };
const VIEWS = JSON.parse(fs.readFileSync(path.join(__dirname, SET + '.json')));
if (require.main === module) (async () => {
  const [when, ...want] = process.argv.slice(2), views = VIEWS.filter(v => !want.length || want.includes(v.id)); fs.mkdirSync(OUT, { recursive: true });
  const sv = http.createServer((q, r) => { let p = path.join(SITE, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); r.end(d || ''); }); }).listen(0), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all([0, 1, 2].map(async () => { while (views.length) { const v = views.shift(), c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => console.log(v.id, String(e).slice(0, 300))); await p.goto(`http://localhost:${sv.address().port}/world/?view=${ROUGH ? v.view : v[when] || v.view}`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 110000 }); await p.waitForTimeout(1500); await p.waitForFunction('atlas.ready', null, { timeout: 40000 }); await p.waitForTimeout(500); if (v.evidence) { await p.click('#evidence'); await p.waitForTimeout(700); } await p.screenshot({ path: path.join(OUT, `${v.id}-${when}.jpg`), type: 'jpeg', quality: 72 }); await c.close(); } }));
  await b.close(); sv.close();
})();
module.exports = { VIEWS };
