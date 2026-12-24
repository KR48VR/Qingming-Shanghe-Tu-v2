/* Those who lean at the painted moment with nothing under the lean: each from the side the lean is seen best and least is in the way: world/shots/leaning/.
   node world/checks/shots_leaning.js [008,013,...]  [seconds, 0]  [folder] */
const path = require('path'), fs = require('fs'), { serve, launch } = require('./look.js'), out = process.argv[4] || path.join(__dirname, '../shots/leaning'), T = +process.argv[3] || 0;
const V = {
 "109": "fly,205.87,1.29,19.15,67.5,-5.36",
 "111": "fly,210.1,4.45,9.46,-112.5,-8.13",
 "112": "fly,210.94,1.23,17.39,-60,-6.58",
 "117": "fly,205.56,1.27,18.2,82.5,-6.58",
 "132": "fly,203.98,3.68,10.03,97.5,-6.58",
 "142": "fly,204.31,2.36,12.03,150,-6.58",
 "145": "fly,205.56,4.22,9.65,-15,-6.58",
 "156": "fly,200.2,1.29,16.68,75,-6.58",
 "164": "fly,200.5,2.03,14.04,67.5,-6.58",
 "175": "fly,197.3,1.21,19.45,142.5,-6.58",
 "205": "fly,193.28,1.25,21.58,-142.5,-6.58",
 "008": "fly,227.29,0.47,5.46,-37.5,-6.58",
 "013": "fly,222.06,2.88,4.2,67.5,-6.58",
 "022": "fly,224.13,0.41,7.57,-75,-6.58",
 "030": "fly,219.5,0.8,9.78,22.5,-5.36",
 "031": "fly,222.09,2.26,8.8,-52.5,-6.58",
 "037": "fly,217.19,2.13,6.09,112.5,-6.58",
 "039": "fly,217.99,1.94,4.8,127.5,-6.58",
 "050": "fly,219.73,1.71,8.12,-22.5,-8.13",
 "055": "fly,219.98,1.12,16.5,-82.5,-6.58",
 "059": "fly,214.25,0.7,7.03,105,-6.58",
 "068": "fly,217.06,1.13,17.33,-90,-6.58",
 "094": "fly,211.26,7.05,5.94,-52.5,-28.3",
 "097": "fly,211.15,6.09,2.47,-120,-6.58"
}, ids = (process.argv[2] || Object.keys(V).sort().join(',')).split(',');
(async () => { const s = await serve(), b = await launch(); fs.mkdirSync(out, { recursive: true }); await Promise.all([0, 1, 2].map(async () => { while (ids.length) { const k = ids.shift(), c = await b.newContext({ viewport: { width: 520, height: 560 } }), p = await c.newPage(); p.on('pageerror', e => console.log(String(e).slice(0, 300)));
  await p.goto(`http://localhost:${s.address().port}/world/?view=${V[k]},${T}`); await p.waitForFunction('window.atlas&&atlas.ready', null, { timeout: 170000 }); await p.addStyleTag({ content: 'body * { visibility: hidden !important } canvas { visibility: visible !important }' }); await p.waitForTimeout(1200); await p.waitForFunction('atlas.ready', null, { timeout: 60000 }); await p.screenshot({ path: path.join(out, `p-${k}${T ? '-' + T + 's' : ''}.jpg`), type: 'jpeg', quality: 74 }); console.log(k); await c.close(); } })); await b.close(); s.close(); })();
