/* Pictures of the doubtful shapes: the first view, on a computer and a phone, and three others.   node world/checks/shots_clouds.js before|after      SITE=folder: another build */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright'), SITE = process.env.SITE || path.join(__dirname, '../../site'), OUT = path.join(__dirname, '../shots/ground'), when = process.argv[2] || 'after', T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
const VIEWS = [['first-computer', 1280, 800], ['first-phone', 390, 844], ['by-the-table', 1280, 800, 'bridge-p-053', 150, 3.4], ['under-the-umbrella', 1280, 800, 'bridge-p-062', 40, 3.6], ['two-bent-legs', 1280, 800, 'bridge-a-01', 20, 4]];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const sv = http.createServer((q, r) => { let p = path.join(SITE, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); r.end(d || ''); }); }).listen(0), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, width, height, id, turn, far] of VIEWS) {
    const p = await (await b.newContext({ viewport: { width, height } })).newPage(); await p.goto(`http://localhost:${sv.address().port}/world/`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 90000 }); await p.evaluate(([id, turn, far]) => { atlas.clock.running = false; if (!id) return; const f = atlas.world.byId.get(id).place, a = turn * Math.PI / 180, d = [Math.sin(a), Math.cos(a)]; atlas.mover.put('fly', { X: f.X + d[0] * far, Y: f.Y + 1.6, Z: f.Z + d[1] * far, yaw: Math.atan2(-d[0], d[1]), pitch: -.2 }); atlas.redraw(); }, [id, turn, far]);
    await p.waitForTimeout(2500); await p.screenshot({ path: path.join(OUT, `${name}-${when}.jpg`), type: 'jpeg', quality: 80 }); await p.context().close();
  }
  await b.close(); sv.close();
})();
