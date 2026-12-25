/* What a tap finds in the painter's view: what he painted at that spot.   node world/checks/try_tap_page.js      SITE=folder: another build
   P1  on the painting itself, at 390 by 844, in both languages, by real taps: sixty on open water in six rows, every one the river; forty on painted things of ten kinds, at least 38 the thing tapped.
       Every dot was chosen by eye on the painting at full size, not from what is built. SEED=number: besides, sixty other dots of open water by that seed (river-mask.bin), three dots off anything
   P3  the old willow over the near bank: forty taps on open water beside its branches and between them, within 120 dots, at least 36 the river; twenty on the branches, at least 17 the branches
   P2  the four spots behind which a stool of ours lies hidden: on both sides of the view a tap there gives the roof or the umbrella */
const fs = require('fs'), path = require('path'), http = require('http'), { launch } = require('./look.js'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' }, SITE = process.env.SITE || path.join(__dirname, '../../site'); let bad = 0; const say = (id, ok, t) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${t}`); };
const WATER = [
  ['far above the bridge', [[17340, 420], [17420, 440], [17320, 480], [17450, 480], [17360, 530], [17440, 520], [17330, 590], [17400, 610], [17470, 600], [17360, 650]]],
  ['under the bridge', [[18380, 570], [18450, 575], [18330, 620], [18400, 620], [18470, 610], [18290, 690], [18350, 680], [18440, 670], [18320, 650], [18540, 590]]],
  ['between the boats', [[19690, 480], [19720, 440], [19700, 520], [19780, 480], [19660, 610], [19720, 580], [19800, 560], [19620, 640], [19700, 650], [19580, 680]]],
  ['left of the boat in trouble', [[18620, 640], [18660, 700], [18560, 720], [18620, 780], [18700, 820], [18800, 810], [18900, 815], [18540, 650], [18480, 740], [18400, 760]]],
  ['below the boat in trouble', [[18300, 850], [18400, 860], [18500, 850], [18600, 860], [18700, 870], [18800, 880], [18900, 870], [19000, 850], [19100, 870], [19200, 860]]],
  ['along the near bank', [[18550, 930], [18600, 960], [18700, 950], [18800, 930], [18900, 950], [19000, 930], [19060, 980], [19230, 930], [19320, 950], [19370, 900]]],
];
const THINGS = [[17950, 900, "umbrella", "bridge-s-21"],
  [17370, 900, "umbrella", "bridge-s-32"],
  [17700, 460, "umbrella", "bridge-s-26"],
  [18060, 650, "awning", "bridge-s-20"],
  [17650, 540, "awning", "bridge-s-27"],
  [17430, 790, "awning", "bridge-s-34"],
  [17960, 430, "chair", "bridge-v-02"],
  [17950, 520, "chair", "bridge-v-02"],
  [18350, 570, "bridge", "bridge-bridge"],
  [18460, 440, "bridge", "bridge-bridge"],
  [18330, 470, "bridge", "bridge-bridge"],
  [19150, 740, "boat", "bridge-b-03"],
  [19440, 560, "boat", "bridge-b-03"],
  [18850, 745, "boat", "bridge-b-03"],
  [18330, 965, "boat", "bridge-b-04"],
  [18350, 1060, "roof", "bridge-s-15"],
  [18220, 820, "post", "bridge-s-19"],
  [19049, 109, "person", "bridge-p-034"],
  [18779, 166, "person", "bridge-p-058"],
  [18396, 288, "person", "bridge-p-081"],
  [18128, 547, "person", "bridge-p-106"],
  [17958, 608, "person", "bridge-p-132"],
  [17786, 824, "person", "bridge-p-149"],
  [17391, 1545, "person", "bridge-p-172"],
  [16717, 1664, "person", "bridge-p-204"],
  [17960, 360, "animal", "bridge-a-07"],
  [17822, 755, "animal", "bridge-a-10"],
  [17821, 1251, "animal", "bridge-a-09"],
  [16465, 1660, "animal", "bridge-a-14"],
  [18150, 1540, "roof", "bridge-s-14"],
  [17950, 1600, "roof", "bridge-s-23"],
  [16800, 1400, "cart", "bridge-v-04"],
  [19130, 160, "cart", "bridge-v-01"],
  [16950, 240, "boat", "bridge-b-05"],
  [16100, 330, "boat", "bridge-b-07"],
  [17430, 1330, "cart", "bridge-v-03"],
  [17065, 880, "boat", "bridge-b-06"],
  [18250, 680, "bridge", "bridge-bridge"],
  [18720, 280, "bridge", "bridge-bridge"],
  [18900, 1400, "roof", "bridge-s-06"]];
const HIDDEN = [[19128, 1658, 'roof', /^bridge-s-06\//], [18180, 1280, 'roof edge', /^bridge-s-(23|14)\//], [17940, 910, 'umbrella', /^bridge-s-21\//], [17815, 1590, 'roof', /^bridge-s-23\//]];
const BESIDE = [[19715, 870], [19725, 900], [19730, 925], [19735, 880], [19785, 900], [19800, 915], [19780, 930], [19785, 960], [19800, 1005], [19815, 1030], [19680, 970], [19640, 960], [19600, 950], [19560, 960], [19700, 990], [19720, 1010], [19740, 1030], [19650, 1000], [19600, 1000], [19550, 1020], [19500, 970],
  [19380, 850], [19370, 900], [19400, 820], [19420, 800], [19390, 950], [19430, 970], [19420, 740], [19460, 730], [19500, 720], [19540, 700], [19560, 670], [19640, 660], [19700, 670], [19760, 680], [19820, 690], [19860, 720], [19900, 700], [19920, 900], [19940, 720]];
const BRANCHES = [[19740, 975], [19760, 1000], [19780, 1030], [19700, 915], [19680, 885], [19650, 855], [19620, 830], [19590, 790], [19570, 770], [19755, 900], [19755, 940], [19660, 915], [19620, 903], [19580, 885], [19545, 850], [19500, 895], [19770, 790], [19882, 820], [19905, 860], [19845, 1100]];
(async () => {
  const sv = http.createServer((q, r) => { let p = path.join(SITE, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); r.end(d || ''); }); }).listen(0), b = await launch();
  for (const lang of ['en', 'zh']) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage(); await p.addInitScript(l => localStorage.setItem('river-atlas-lang', l), lang); await p.goto(`http://localhost:${sv.address().port}/world/?at=bridge`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 90000 }); await p.click('#painter'); await p.waitForFunction('!!atlas.paint');
    /* a real tap: the dot is brought near the top third of the screen, where no card or button lies, and the finger goes there */
    const tap = async ([X, Y], h = 700) => { const at = await p.evaluate(async ([X, Y, h]) => { document.getElementById('card').hidden = true; atlas.setPaint({ cx: X, cy: Y + h * .12, h }); await new Promise(f => setTimeout(f, 120)); const st = document.getElementById('stage'), r = st.getBoundingClientRect(), q = atlas.paint, k = st.clientHeight / q.h; return [r.left + r.width / 2 + (X - q.cx) * k, r.top + r.height / 2 + (Y - q.cy) * k]; }, [X, Y, h]); await p.touchscreen.tap(...at); await p.waitForTimeout(120); return p.evaluate(() => { const c = document.getElementById('card'), e = atlas.world.byId.get(c.dataset.entry); return c.hidden ? { id: 'no card' } : { id: c.dataset.entry, kind: e?.kind, title: c.querySelector('h2')?.innerText }; }); };
    const river = async rows => { const out = []; let n = 0; for (const [name, l] of rows) for (const d of l) { const g = await tap(d); n++; if (g.kind !== 'water') out.push(`${d} ${name}: ${g.id}`); } return [n, out]; };
    const [n, off] = await river(WATER); let right = 0; const miss = []; for (const [x, y, kind, id] of THINGS) { const g = await tap([x, y]); if (g.id === id || g.id?.startsWith(id + '/')) right++; else miss.push(`${kind} ${id} at ${x},${y}: ${g.id}`); }
    say('P1', !off.length && right >= 38, `${lang}: ${n - off.length} of ${n} taps on open water in ${WATER.length} rows gave the river${off.length ? ' (not: ' + off.join('; ') + ')' : ''}; ${right} of ${THINGS.length} taps on painted things of ${new Set(THINGS.map(q => q[2])).size} kinds gave the thing tapped (38 wanted)${miss.length ? ' (not: ' + miss.join('; ') + ')' : ''}`);
    const [bn, dry] = await river([['beside the willow', BESIDE]]), bough = []; for (const d of BRANCHES) { const g = await tap(d); if (!/^bridge-tree-[34]$/.test(g.id)) bough.push(`${d}: ${g.id}`); }
    say('P3', bn - dry.length >= 36 && BRANCHES.length - bough.length >= 17, `${lang}: ${bn - dry.length} of ${bn} taps on open water beside and between the willow's branches gave the river${dry.length ? ' (not: ' + dry.join('; ') + ')' : ''}; ${BRANCHES.length - bough.length} of ${BRANCHES.length} on the branches gave the branches${bough.length ? ' (not: ' + bough.join('; ') + ')' : ''}`);
    if (process.env.SEED) { const m = fs.readFileSync(path.join(__dirname, 'river-mask.bin')); let s = +process.env.SEED; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, l = []; while (l.length < 60) { const i = 480 + Math.floor(rnd() * 640), j = 90 + Math.floor(rnd() * 160); let ok = true; for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) if (m[(j + c) * 1375 + i + a] !== 1) ok = false; if (ok) l.push([15400 + i * 4 + 2, j * 4 + 2]); } const [k, o] = await river([['by the seed', l]]); say('P1', !o.length, `${lang}: ${k - o.length} of ${k} other dots of open water, by seed ${process.env.SEED}${o.length ? ' (not: ' + o.join('; ') + ')' : ''}`); }
    const four = []; for (const side of ['painting', 'world']) { await p.evaluate(s => { atlas.setSide(s); }, side); await p.waitForTimeout(500); for (const [x, y, what, re] of HIDDEN) { const g = await tap([x, y]); if (!re.test(g.id || '')) four.push(`${side}, ${what} at ${x},${y}: ${g.id}`); } } say('P2', !four.length, `${lang}: ${8 - four.length} of 8 taps on the four spots over our hidden stools, on both sides of the view, gave the roof or the umbrella${four.length ? ' (not: ' + four.join('; ') + ')' : ''}`); await p.context().close();
  }
  await b.close(); sv.close(); process.exit(bad ? 1 : 0);
})();
