/* figures.html?show=samples: three people of the second kit (kinds/figure/near.js) beside the painter's own figure and
   the one now in the world, to be judged. Every picture is drawn here, now, by the world's own code; none is stored. */
import * as THREE from 'three';
import * as P from './painter.js';
import * as painted from './looks/painted.js';
import { startLens, lens } from './looks/lens.js';
import { clothed } from './looks/figures-painted.js';
import { Clock } from './clock.js';
import { addFigures } from './kinds/figure.js';

let lang = 'en'; try { lang = localStorage.getItem('river-atlas-lang') || 'en'; } catch { /* storage may be closed off */ }
const say = p => p[lang === 'zh' ? 1 : 0], el = (t, more = {}, ...kids) => { const e = Object.assign(document.createElement(t), more); e.append(...kids); return e; };
const get = f => fetch(f).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const [painter, old, fresh] = await Promise.all([get('data/painter.json'), get('data/figures-bridge.json'), get('data/figures-near.json')]); P.start(painter); startLens(); lens.uLensOn.value = 0; clothed.value = 0;
const was = new Map(old.figures.map(r => [r.id, r])), SILK = '#d6bd94', TILES = '../tiles/painting/0/', SLANT = .45;

/* ---- the three, now and new ---- */
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), shared = painted.shared, camera = new THREE.PerspectiveCamera(26, 1, .05, 200); renderer.setClearColor(SILK, 1); renderer.info.autoReset = false; shared.uMist.value.set(1, 1, 1); shared.uMistFar.value.set(500, 900);
const METRES = { 'bridge-p-043': 1.60, 'bridge-p-025': 1.5481, 'bridge-p-203': 1.6322, 'bridge-p-204': .9267 };
/** kit: 'now' or 'new'. A stage of one sample, on nothing. */
export function stage(key, kit, more = []) {
  const s = fresh.samples[key], list = kit === 'new' ? s.people.map(r => structuredClone(r)) : s.people.map(r => structuredClone(was.get(r.id))), size = r => (kit === 'new' && s.sizes?.[r.id]) || METRES[r.id], place = r => { const [X, Y, Z] = s.off?.[r.id] || [0, 0, 0]; return { X, Y, Z }; };
  const scene = new THREE.Scene(), world = { scene, parts: [], entries: [], byId: new Map(), clock: new Clock(), addObject(o) { this.parts.push(o); scene.add(o); return o; }, standAt: () => ({ Y: 0 }), deckHeight: () => null }, things = [];
  for (const r of list) { r.metres = size(r); r.painted_dots = was.get(r.id).dots; r.dots = r.metres * P.scaleAt(r.foot[0]); if (kit === 'new' && r.fold) r.loads = [...(r.loads || []), { type: 'fold', on: 'heldR' }]; }
  if (s.rail) { const man = list[0]; things.push({ id: 'rail', kind: 'thing', type: 'rail', name: ['The rail', '栏杆'], foot: man.foot, dots: man.dots, facing: man.facing, kit: kit === 'new' ? 2 : 1, rail: s.rail, parts: [{ part: 'body', type: 'wood', rest: { mark: 'reading' }, seen: true }], by: [] }); }
  const crowd = addFigures(world, { figures: [...list, ...more], things, place }, { entries: [...list, ...things, ...more].map(r => ({ id: r.id, box: [0, -1e5, 1e6, 1e5] })) }); crowd.still = true;
  return { key, kit, world, crowd, scene, list, main: crowd.byId.get(list[0].id), close() { crowd.batch.dispose(); } };
}
const stages = new Map(), of = (key, kit) => { const k = key + kit; if (!stages.has(k)) stages.set(k, stage(key, kit)); return stages.get(k); };
const target = { A: { y: .78, tall: 1.72 }, B: { y: .92, tall: 1.75 }, C: { y: .82, x: -.22, tall: 1.78 } };
/** One picture on a canvas w by h dots (of the screen). view: { yaw: degrees round from the front of the first person } or { painter: true, box, times } */
export function shoot(st, w, h, view, dpr = Math.min(2, devicePixelRatio || 1), into) {
  const W = Math.round(w * dpr), H = Math.round(h * dpr); if (renderer.domElement.width !== W || renderer.domElement.height !== H) { renderer.setPixelRatio(1); renderer.setSize(W, H, false); }
  const f = st.main, T = target[st.key]; let cam = camera;
  if (view.painter) {                                      // his slanted view: across is across, up is up, and nearer things sit lower
    const r = st.list[0], k = r.painted_dots / METRES[r.id], [x0, y0, x1, y1] = view.box, sx = 2 * k / (x1 - x0), sy = 2 * k / (y1 - y0), ox = 2 * (r.foot[0] - x0) / (x1 - x0) - 1, oy = 1 - 2 * (r.foot[1] - y0) / (y1 - y0);
    cam = new THREE.Camera(); cam.projectionMatrix.set(sx, 0, 0, ox, 0, sy, -sy * SLANT, oy, 0, -.02, -.05, 0, 0, 0, 0, 1); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); shared.uEye.value.set(0, 41, 91.2);
  } else {
    const a = f.heading + view.yaw * Math.PI / 180, far = view.far || 5, up = view.eye ?? 1.5; camera.fov = view.fov || 2 * Math.atan(T.tall * (view.zoom || 1.06) / 2 * Math.max(1, (T.wide || .62) * h / w) / far) * 180 / Math.PI; camera.aspect = w / h; const X = f.X + (view.x ?? (T.x || 0)), Y = view.y ?? T.y, Z = f.Z; camera.position.set(X + Math.sin(a) * far, up, Z + Math.cos(a) * far); camera.lookAt(X, Y, Z); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); shared.uEye.value.copy(camera.position);
  }
  shared.uSize.value.set(W, H); shared.uMinInk.value = 1.1 * dpr; shared.uShow.value = view.show || 0; st.crowd.write(); st.crowd.batch.setDetail(st.crowd.list.map(() => view.detail || 0)); renderer.setClearColor(view.clear || SILK, 1); renderer.info.reset(); renderer.render(st.scene, cam);
  const c = into || el('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(renderer.domElement, 0, 0); return c;
}
/** The painter's own figure, cut from the atlas's tiles. */
async function cut(box, times) {
  const [x0, y0, x1, y1] = box, c = el('canvas', { width: (x1 - x0) * times, height: (y1 - y0) * times }), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; const jobs = [];
  for (let i = x0 >> 9; i <= (x1 - 1) >> 9; i++) for (let j = y0 >> 9; j <= (y1 - 1) >> 9; j++) jobs.push(new Promise(ok => { const im = new Image(); im.onload = () => { g.drawImage(im, (i * 512 - x0) * times, (j * 512 - y0) * times, im.width * times, im.height * times); ok(); }; im.onerror = ok; im.src = `${TILES}${i}_${j}.jpg`; }));
  await Promise.all(jobs); return c;
}
export const BOX = { A: [18880, 4, 18970, 124], B: [19070, 236, 19170, 356], C: [16680, 1557, 16840, 1757] };
/** Everyone at once on a square, for the try-out of what the kit costs (checks/try_near_page.js). */
function many(list) {
  const scene = new THREE.Scene(), world = { scene, parts: [], entries: [], byId: new Map(), clock: new Clock(), addObject(o) { this.parts.push(o); scene.add(o); return o; }, standAt: () => ({ Y: 0 }), deckHeight: () => null }, at = new Map(list.map((r, i) => [r, { X: (i % 20 - 9.5) * 1.3, Y: 0, Z: -Math.floor(i / 20) * 1.5 }])); list.forEach(r => { r.dots = (r.build.age === 'child' ? 1 : 1.6) * P.scaleAt(r.foot[0]); });
  const crowd = addFigures(world, { figures: list, things: [], place: r => at.get(r) }, { entries: list.map(r => ({ id: r.id, box: [0, -1e5, 1e6, 1e5] })) }), c = new THREE.PerspectiveCamera(60, 1.5, .1, 200); c.position.set(0, 2.2, 6); c.lookAt(0, .6, -6); c.updateMatrixWorld(); crowd.still = true; crowd.write(); return { scene, crowd, camera: c };
}
function crowdView(s, W, H, mode) { if (renderer.domElement.width !== W || renderer.domElement.height !== H) { renderer.setPixelRatio(1); renderer.setSize(W, H, false); } shared.uSize.value.set(W, H); shared.uMinInk.value = 1.1; shared.uShow.value = 0; shared.uEye.value.copy(s.camera.position); const near = s.crowd.list.map((f, i) => [Math.hypot(f.X, f.Z - 6), i]).sort((a, b) => a[0] - b[0]), want = new Int8Array(near.length); near.forEach(([, i], k) => { want[i] = mode === 'fine' ? 0 : k < 6 ? 0 : k < 18 ? 1 : 2; }); s.crowd.batch.setDetail(want); }
/** One person, animal or thing of the count by itself, with those who carry it: for looking at loads and the chair (checks). */
function solo(id) {
  const all = new Map([...old.figures, ...old.things].map(r => [r.id, r])), r0 = structuredClone(all.get(id)), list = [{ ...r0, rides: undefined }], M = r0.kind === 'animal' ? { horse: 1.36, mule: 1.2 }[r0.animal] || 1.05 : 1.65; const scene = new THREE.Scene(), world = { scene, parts: [], entries: [], byId: new Map(), clock: new Clock(), addObject(o) { this.parts.push(o); scene.add(o); return o; }, standAt: () => ({ Y: 0 }), deckHeight: () => null };
  const by = (r0.by || []).map(i => structuredClone(all.get(i))); [...list, ...by].forEach(r => { r.dots = (r.kind === 'animal' ? M : 1.65) * P.scaleAt(r.foot[0]); }); const crowd = addFigures(world, { figures: [...list.filter(r => r.kind !== 'thing'), ...by], things: list.filter(r => r.kind === 'thing'), place: () => ({ X: 0, Y: 0, Z: 0 }) }, { entries: [...list, ...by].map(r => ({ id: r.id, box: [0, -1e5, 1e6, 1e5] })) }); crowd.still = true;
  return { key: 'A', world, crowd, scene, list, main: crowd.byId.get(id) };
}
/** One body in one movement, with the plain things it needs (a rail, a seat, a table): for checks/moves_page.js.
    body: an id, or { sample: 'A' | 'B' | 'C' } for one of the second kit. put: boxes [x0, x1, y0, y1, z0, z1] in body lengths. */
function moving(body, move, o, put = []) {
  const all = new Map([...old.figures].map(r => [r.id, r])), kit2 = body.sample && fresh.samples[body.sample].people[body.n || 0], r = { ...structuredClone(kit2 || all.get(body)), rides: undefined, facing: 0, loads: all.get(body)?.kind === 'animal' ? all.get(body).loads : [], grips: undefined, aboard: undefined }; delete r.pose.carry; const M = kit2 ? METRES[r.id] : r.kind === 'animal' ? { horse: 1.36, mule: 1.2 }[r.animal] || 1.05 : 1.6;
  const scene = new THREE.Scene(), world = { scene, parts: [], entries: [], byId: new Map(), clock: new Clock(), addObject(e) { this.parts.push(e); scene.add(e); return e; }, standAt: () => ({ Y: 0 }), deckHeight: () => null }; r.dots = M * P.scaleAt(r.foot[0]); const crowd = addFigures(world, { figures: [r], things: [], place: () => ({ X: 0, Y: 0, Z: 0 }) }, { entries: [{ id: r.id, box: [0, -1e5, 1e6, 1e5] }] }), f = crowd.list[0], list = [r]; crowd.still = true;
  for (const [x0, x1, y0, y1, z0, z1] of put) { const g = new THREE.BoxGeometry((x1 - x0) * M, (y1 - y0) * M, (z1 - z0) * M), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#9c8055', transparent: true, opacity: .55 })), e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: '#3a2f22' })); for (const q of [m, e]) { q.position.set((x0 + x1) / 2 * M, (y0 + y1) / 2 * M, (z0 + z1) / 2 * M); scene.add(q); } }
  return { key: 'A', world, crowd, scene, list, main: f, start() { f.play('stand'); for (let i = 0; i < 60; i++) f.step(1 / 30, i / 30); f.play(move, o); }, run(secs) { for (let i = 0; i < secs * 30; i++) f.step(1 / 30, i / 30); f.changed = true; } };
}
window.samples = { moving, solo, many, crowdView, stage, of, shoot, cut, BOX, renderer, fresh, was, THREE };

/* ---- the page ---- */
const T = {
  title: ['Three sample people, for judging', '三个人物样品，供评看'], lead: ['A new way of building the people, tried on three of them. The people in the 3D world are still built the old way. Each is shown as painted, as built now, and as newly built.', '这是人物的一种新做法，先在三人身上试做；立体长卷里的人物仍是原来的做法。每人都列出画中原样、现有的做法和新的做法。'],
  strokes: ['What strokes the painter uses', '画家用了哪些笔画'], looked: ['From twenty faces and twenty hands, looked at eight times their size.', '看了二十张脸、二十只手，放大八倍。'],
  painted: ['As painted, four times its size', '画中原样，放大四倍'], now: ['As built now, from the painter’s side', '现有做法，从画家一侧看'], fresh: ['Newly built, from the painter’s side', '新做法，从画家一侧看'], nowNear: ['As built now', '现有做法'], turn: ['Turn round', '转动'], round: ['The new one, standing as painted', '新做法，按画中姿势站立'], front: ['Front', '正面'], three: ['Three-quarter', '斜侧面'], side: ['Side', '侧面'], back: ['Back', '背面'], walk: ['A walk, in eight pictures', '行走，分八图'], dress: ['What each part rests on', '每一部分的依据'], none: ['no rule in our book speaks of it', '我们的规则书里没有相关条目'],
  others: ['To the other try-outs of the kit', '查看人物的其他试做'], check: ['The Chinese on this page was written by an AI assistant. No reader of Chinese has checked it.', '本页中文由人工智能助手撰写，尚未经中文读者核对。'], new2: ['Newly built. Drag it, or use the slider, to turn it.', '新做法。拖动图或滑块可以转动。'] };
const WHO = { A: [['A. The porter with a shoulder pole', '甲：挑担的脚夫'], ['An awning hides his head and one arm in the painting. Both are our reading.', '画中棚檐遮住了他的头和一只手臂，这两处是我们的解读。']], B: [['B. The man leaning on the bridge rail', '乙：倚着桥栏的人'], ['His legs are hidden in the painting. The rail is a short piece of the one built in the 3D world.', '画中看不到他的腿。栏杆取自立体长卷里桥栏的一小段。']], C: [['C. The long-robed adult with a small child', '丙：穿长袍的大人和小孩'], ['Both turn their backs to us in the painting. The child’s face, and most of the adult’s, are our reading.', '画中两人都背对着我们。小孩的脸和大人的大半张脸是我们的解读。']] };
const MARK = { seen: ['seen in the painting', '画中可见'], documented: ['documented', '有文献依据'], reading: ['our reading', '我们的解读'], uncertain: ['uncertain', '不确定'], disagree: ['sources disagree', '说法不一'] };
const fig = (c, cap) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', say(cap)); return el('figure', {}, c, el('figcaption', { textContent: say(cap) })); };
async function page() {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'; document.title = say(T.title); document.body.classList.add('samples'); const button = document.getElementById('lang'); button.textContent = lang === 'zh' ? 'English' : '中文'; button.lang = lang === 'zh' ? 'en' : 'zh-Hans'; button.onclick = () => { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('river-atlas-lang', lang); } catch { /* as above */ } page(); };
  const main = document.querySelector('main'); main.replaceChildren(el('h1', { textContent: say(T.title) }), el('p', { textContent: say(T.lead) }), el('p', {}, el('a', { href: 'figures.html', textContent: say(T.others) })));
  const list = el('ol'); for (const l of [...fresh.strokes.lines, fresh.strokes.ours]) list.append(el('li', {}, `${l[lang === 'zh' ? 'zh' : 'en']} `, el('i', { textContent: `(${say(MARK[l.mark])})` }))); main.append(el('h2', { textContent: say(T.strokes) }), el('p', { textContent: say(T.looked) }), list);
  const wide = Math.min(760, main.clientWidth - 4), half = Math.floor((wide - 10) / 2);
  for (const key of ['A', 'B', 'C']) {
    const box = BOX[key], w = (box[2] - box[0]) * 4, h = (box[3] - box[1]) * 4, S = el('section', { id: key }), v = { painter: true, box }; S.append(el('h2', { textContent: say(WHO[key][0]) }), el('p', { textContent: say(WHO[key][1]) })); main.append(S);
    S.append(el('div', { className: 'three' }, fig(await cut(box, 4), T.painted), fig(shoot(of(key, 'now'), w, h, v, 1), T.now), fig(shoot(of(key, 'new'), w, h, v, 1), T.fresh)));
    const big = Math.min(wide, 460), tall = Math.round(big * 1.18), c = shoot(of(key, 'new'), big, tall, { yaw: 35 }), slide = el('input', { type: 'range', min: -180, max: 180, value: 35 }), again = () => shoot(of(key, 'new'), big, tall, { yaw: +slide.value }, undefined, c); slide.oninput = again; slide.setAttribute('aria-label', say(T.turn));
    let from = null; c.onpointerdown = e => { from = [e.clientX, +slide.value]; c.setPointerCapture(e.pointerId); }; c.onpointerup = c.onpointercancel = () => { from = null; }; c.onpointermove = e => { if (!from) return; slide.value = (from[1] - (e.clientX - from[0]) * .6 + 540) % 360 - 180; again(); }; const one = fig(c, T.new2); one.append(slide); one.className = 'big'; S.append(one);
    S.append(el('h3', { textContent: say(T.round) }), el('div', { className: 'two' }, ...[['front', 0], ['three', 42], ['side', 90], ['back', 180]].map(([n, yaw]) => fig(shoot(of(key, 'new'), half, Math.round(half * 1.25), { yaw }), T[n]))), el('h3', { textContent: say(T.nowNear) }), el('div', { className: 'two' }, ...[['front', 0], ['three', 42], ['side', 90], ['back', 180]].map(([n, yaw]) => fig(shoot(of(key, 'now'), half, Math.round(half * 1.25), { yaw }), T[n]))));
    if (key === 'A') { const st = stage('A', 'new'), f = st.main, at = Math.floor((wide - 18) / 4), row = el('div', { className: 'eight' }); f.walkTo({ X: 60, Z: 0 }); for (let i = 0; i < 90; i++) st.crowd.step(1 / 30, 1 / 30, () => .5); const p0 = f.phase; let n = 0, last = 0; for (let i = 0; i < 400 && n < 8; i++) { const gone = ((f.phase - p0) % 1 + 1) % 1; if (gone >= n / 8 - 1e-6 && (n === 0 || gone >= last)) { row.append(fig(shoot(st, at, Math.round(at * 1.5), { yaw: 62, zoom: 1.0 }), [String(n + 1), String(n + 1)])); n++; last = gone; } st.crowd.step(1 / 60, 1 / 60, () => .5); } S.append(el('h3', { textContent: say(T.walk) }), row); st.close(); }
    const t = el('ul', { className: 'parts' }); for (const r of fresh.samples[key].people) for (const p of r.parts) { const rule = fresh.rules[p.rest.rule], why = p.rest[lang === 'zh' ? 'why_zh' : 'why']; t.append(el('li', {}, el('b', { textContent: p[lang === 'zh' ? 'zh' : 'en'] }), `: ${say(MARK[p.seen ? 'seen' : p.rest.mark])}${p.seen ? (lang === 'zh' ? '；看不到的部分：' : '; what he does not show: ') + say(MARK[p.rest.mark]) : ''}. `, rule ? `${rule[lang === 'zh' ? 'zh' : 'en']} (${p.rest.rule})` : `${why ? why + ' ' : ''}(${say(T.none)})`)); }
    S.append(el('details', {}, el('summary', { textContent: say(T.dress) }), t)); await new Promise(ok => setTimeout(ok));
  }
  main.append(el('p', { className: 'small', textContent: say(T.check) })); window.samples.ready = true;
}
await page();
