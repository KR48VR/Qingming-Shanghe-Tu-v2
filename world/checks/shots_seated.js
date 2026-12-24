/* Do they sit on their seats? The twelve with a seat of their own, and p-189 on his stool, at 0, 60 and 300 s, from a walker's eye height and the side that shows the seat: world/shots/seated/.
   node world/checks/shots_seated.js [017,024,...]      each first picture is the page's own ?view=; then the clock is run on */
const path = require('path'), fs = require('fs'), { serve, launch } = require('./look.js'), out = path.join(__dirname, '../shots/seated');
const V = {
  "189": "fly,198.00,1.5,16.35,-70.6,-27.8",
  "017": "fly,222.21,1.5,-9.67,-135,-24.11",
  "024": "fly,221.63,1.5,32.04,-15,-27.35",
  "100": "fly,211.59,1.5,19.8,-75,-29.67",
  "129": "fly,206.63,3.35,14.66,-7.5,-22.95",
  "144": "fly,205.47,1.5,24.97,-172.5,-24.92",
  "155": "fly,204.06,3.48,10.11,-30,-11.16",
  "159": "fly,204.25,4.3,7.59,-90,-41.41",
  "169": "fly,202.78,4.21,6.5,-142.5,-45.21",
  "170": "fly,201.49,2.84,9.79,-7.5,-10.4",
  "177": "fly,200.41,1.5,17.44,-97.5,-29.47",
  "183": "fly,191.84,2.24,-13.1,-97.5,-23.01",
  "213": "fly,188.85,1.5,23.62,37.5,-22.38"
};
(async () => { const only = (process.argv[2] || Object.keys(V).sort().join(',')).split(','), s = await serve(), b = await launch(); fs.mkdirSync(out, { recursive: true }); await Promise.all([0, 1, 2].map(async () => { while (only.length) { const k = only.shift(), c = await b.newContext({ viewport: { width: 700, height: 560 } }), p = await c.newPage(); p.on('pageerror', e => console.log(k, String(e).slice(0, 300)));
  await p.goto(`http://localhost:${s.address().port}/world/?view=${V[k]},0`); await p.waitForFunction('window.atlas&&atlas.ready', null, { timeout: 170000 }); await p.addStyleTag({ content: 'body * { visibility: hidden !important } canvas { visibility: visible !important }' }); await p.waitForTimeout(900);
  for (const t of [0, 60, 300]) { await p.evaluate(async t => { const c = atlas.clock; while (c.t < t - 1e-6) { const a = performance.now(); while (c.t < t - 1e-6 && performance.now() - a < 200) c.step(); await new Promise(r => setTimeout(r)); } atlas.redraw(); }, t); await p.waitForTimeout(900); await p.waitForFunction('atlas.ready', null, { timeout: 60000 }); await p.screenshot({ path: path.join(out, `p-${k}-${String(t).padStart(3, '0')}s.jpg`), type: 'jpeg', quality: 72 }); } console.log(k); await c.close(); } })); await b.close(); s.close(); })();
