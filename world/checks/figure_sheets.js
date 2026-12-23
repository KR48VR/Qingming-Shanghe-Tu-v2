/* Contact sheets: every figure of the bridge stretch as built, seen from the painter's view, beside its painted self, four
   times its size; and the pictures of F2's measuring.     node world/checks/figure_sheets.js [sheets] [id ...]
   Writes world/shots/figures-bridge/. With ids, writes only those, to the file named by OUT. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'), SITE = path.join(ROOT, 'site'), DIR = path.join(ROOT, 'world/shots/figures-bridge');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' };
(async () => {
  const server = http.createServer((q, a) => fs.readFile(path.join(SITE, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { if (e) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'content-type': TYPES[path.extname(q.url.split('?')[0]) || '.html'] || 'application/octet-stream' }); a.end(d); })).listen(0);
  const browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' }); p.on('pageerror', e => console.log(String(e)));
  await p.goto(`http://localhost:${server.address().port}/world/?at=bridge`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 40000 }); await p.click('#painter'); await p.waitForFunction('!!atlas.paint');
  const ids = process.argv.slice(2).filter(a => /^[pa]-/.test(a)), all = await p.evaluate(() => atlas.world.figures.list.map(f => f.id.slice(7)).sort()), list = ids.length ? ids : all, N = 12; fs.mkdirSync(DIR, { recursive: true });
  await p.evaluate(f => { window.facing = f; }, Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'world/data/sections/bridge/census.json'))).entries.map(e => [e.id.slice(7), e.facing])));
  const make = async some => p.evaluate(async some => {
    const { world, P, renderer } = atlas, c = world.figures, K = 4, cells = [], hidden = world.scene.children.filter(o => !o.userData.figures), keep = c.prepare; hidden.forEach(o => { o.visible = false; });
    const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
    for (const id of some) {
      const f = c.byId.get('bridge-' + id), b = c.census.get('bridge-' + id).box, x0 = Math.min(b[0], f.r.foot[0] - 20) - 12, x1 = Math.max(b[2], f.r.foot[0] + 20) + 12, y0 = b[1] - 14, y1 = Math.max(b[3], f.r.rides ? 0 : f.r.foot[1] + 6) + 8, w = x1 - x0, h = y1 - y0, side = Math.max(w, h);
      c.prepare = function () { this.write(); this.batch.setDetail(this.list.map(q => q === f ? 0 : -1)); }; document.getElementById('stage').style.background = '#c9ae7f'; atlas.setPaint({ cx: 18000, cy: 800, h: 700 }); Object.assign(atlas.paint, { cx: x0 + side / 2, cy: y0 + side / 2, h: side }); hidden.forEach(o => { o.visible = false; }); const pre = world.prepare; world.prepare = function (v) { c.prepare(v); }; atlas.draw(); world.prepare = pre;
      const a = document.createElement('canvas'), B = document.createElement('canvas'); a.width = B.width = w * K; a.height = B.height = h * K; const S = renderer.domElement.height / side; a.getContext('2d').drawImage(renderer.domElement, 0, 0, w * S, h * S, 0, 0, w * K, h * K);
      const g = B.getContext('2d'); g.imageSmoothingQuality = 'high'; for (let i = Math.floor(x0 / 512); i * 512 < x1; i++) for (let j = Math.max(0, Math.floor(y0 / 512)); j * 512 < y1; j++) { const im = await load(`../tiles/painting/0/${i}_${j}.jpg`); if (im) g.drawImage(im, (i * 512 - x0) * K, (j * 512 - y0) * K, im.width * K, im.height * K); }
      for (const q of [a, B]) { const z = q.getContext('2d'); z.strokeStyle = 'rgba(190,30,20,.55)'; z.strokeRect((b[0] - x0) * K, (b[1] - y0) * K, (b[2] - b[0]) * K, (b[3] - b[1]) * K); } cells.push({ id, a, B, w: w * K * 2 + 6, h: h * K + 22, e: c.census.get('bridge-' + id), r: f.r });
    }
    c.prepare = keep; hidden.forEach(o => { o.visible = true; });
    const W = 3400, o = document.createElement('canvas'), rows = []; let row = [], x = 0; for (const q of cells) { if (x + q.w > W && row.length) { rows.push(row); row = []; x = 0; } q.x = x; x += q.w + 14; row.push(q); } rows.push(row); let y = 0; for (const r of rows) { for (const q of r) q.y = y; y += Math.max(...r.map(q => q.h)) + 10; }
    o.width = W; o.height = y; const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, y); g.font = '17px sans-serif'; for (const q of cells) { g.fillStyle = '#000'; g.fillText(`${q.id}  ${(q.r.posture || q.r.animal)}, ${(window.facing ||= {})[q.id] || ''}`.slice(0, Math.floor(q.w / 9)), q.x + 2, q.y + 16); g.drawImage(q.a, q.x, q.y + 22); g.drawImage(q.B, q.x + q.a.width + 6, q.y + 22); }
    const s = document.createElement('canvas'), k = Math.min(1, 2400 / Math.max(W, y)); s.width = W * k; s.height = y * k; const sg = s.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(o, 0, 0, s.width, s.height); return s.toDataURL('image/jpeg', .72);
  }, some);
  const save = (f, d) => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
  if (ids.length) save(process.env.OUT || 'sheet.jpg', await make(list)); else for (let i = 0; i < list.length; i += N) { const n = String(i / N + 1).padStart(2, '0'), s = list.slice(i, i + N); save(path.join(DIR, `sheet-${n}-${s[0]}-to-${s.at(-1)}.jpg`), await make(s)); }
  await browser.close(); server.close(); console.log('sheets written');
})();
