/* The try-out page: every dress, load, animal and movement of the kit on plain silk, without the town. */
import * as THREE from 'three';
import * as P from './painter.js';
import * as painted from './looks/painted.js';
import { startLens, lens } from './looks/lens.js';
import { Clock } from './clock.js';
import { addFigures } from './kinds/figure.js';
import { WORDS } from './kinds/figure/body.js';

const $ = id => document.getElementById(id), SIZE = 1.6, less = matchMedia('(prefers-reduced-motion: reduce)');
let lang = 'en'; try { lang = localStorage.getItem('river-atlas-lang') || 'en'; } catch { /* storage may be closed off */ }
const T = { title: ['The figures: dress, loads, animals and movements', '人物：服饰、担负、牲畜与动作'], set: ['Show', '显示'], dress: ['Dress', '服饰'], moves: ['Movements', '动作'], going: ['Going along', '行进'], together: ['Working together', '协作'], animals: ['Animals', '牲畜'], all: ['All do', '全体做'], own: ['their own', '各自的动作'], run: ['Let time run', '让时间流动'], hold: ['Hold still', '让时间停住'], home: ['Back to the painted pose', '回到画中姿势'], turn: ['Turn round', '转到另一侧'],
  still: ['Your device asks for less movement, so the figures hold still.', '您的设备要求减少动态效果，所以人物静止不动。'], stage: ['Figures on plain silk. Drag, or use the arrow keys, to look round them; plus and minus to come nearer or go back.', '素绢上的人物。拖动或用方向键环看，按加减号靠近或退后。'],
  note: ['Each figure is one person of the painting, taken out of the crowd. Movements are additions.', '每个人物都取自画中一人。动作为后加。'] };
const MOVES = { stand: ['Stand', '站立'], lean: ['Lean on a rail', '倚栏'], sit: ['Sit', '坐'], squat: ['Squat', '蹲'], bend: ['Bend to a task', '俯身做事'], pull: ['Pull a rope', '拉绳'], push: ['Push with a pole', '撑篙'], lead: ['Hold a lead', '牵绳'], call: ['Call and wave', '招呼'], point: ['Point', '指点'], ride: ['Ride', '骑乘'], walk: ['Walk', '行走'], 'walk-pole': ['Walk with a shoulder pole', '挑担行走'], 'walk-pack': ['Walk with a pack', '负物行走'], 'walk-chair': ['Carry a chair as a pair', '两人抬轿'], 'walk-barrow': ['Push a barrow', '推车'], 'walk-pull': ['Pull along', '拉车'], 'walk-lead': ['Lead an animal', '牵驴'], 'walk-loaded': ['Walk loaded', '驮物行走'], painted: ['As painted', '画中姿势'] };
const say = k => T[k][lang === 'zh' ? 1 : 0], w2 = p => p[lang === 'zh' ? 1 : 0];

const get = f => fetch(f).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const [painter, data] = await Promise.all([get('data/painter.json'), get('data/figures-bridge.json')]); P.start(painter); startLens();
const rec = new Map([...data.figures, ...data.things].map(r => [r.id.slice(7), r])), clone = (id, more) => ({ ...structuredClone(rec.get(id)), rides: undefined, ...more });
const EASY = { at: [0, .516, 0], turn: { armR: [-6, 0, -12], foreR: [-20, 12, 0], armL: [-6, 0, 12], foreL: [-20, -12, 0], chest: [3, 0, 0], neck: [4, 0, 0], head: [0, 0, 0], thighR: [0, -8, -2], thighL: [0, 8, 2] } };

/* ---- the sets: who stands where, and what each does ---- */
const row = (list, gap, z = 0) => list.map((o, i) => ({ ...o, X: (i - (list.length - 1) / 2) * gap, Z: z }));
const SETS = {
  dress: () => { const ids = ['p-164', 'p-153', 'p-207', 'p-160', 'p-052', 'p-172', 'p-122', 'p-203', 'p-037', 'p-086', 'p-182', 'p-194', 'p-111', 'p-165', 'p-161', 'p-204'], half = 8; return ids.map((id, i) => { const r = clone(id, { pose: structuredClone(EASY), facing: 0, loads: [] }), d = r.dress; r.pose.carry = undefined; return { r, name: [WORDS.top[d.top][0] + '; ' + WORDS.head[d.head][0].toLowerCase(), WORDS.top[d.top][1] + '，' + WORDS.head[d.head][1]], X: (i % half - 3.5) * 1.25 + (i < half ? 0 : .6), Z: i < half ? 0 : -4.2, high: i >= half }; }); },
  moves: () => row([['stand', 'p-153'], ['lean', 'p-048'], ['sit', 'p-196'], ['squat', 'p-001'], ['bend', 'p-195'], ['pull', 'p-028'], ['push', 'p-036'], ['lead', 'p-190'], ['call', 'p-109'], ['point', 'p-104']].map(([move, id]) => ({ r: clone(id, { facing: move === 'lean' || move === 'sit' ? 10 : 55, loads: move === 'push' ? rec.get(id).loads : [] }), move, name: MOVES[move] })), 1.45),
  going: () => [['walk', 'p-207', -.2], ['walk-pole', 'p-160', -2.2], ['walk-pack', 'p-072', -4.0], ['walk-pull', 'p-176', -5.6]].map(([move, id, Z], i) => ({ r: clone(id, { facing: 90, id: 'bridge-' + id }), move, lap: 5, name: MOVES[move], X: -3 + i * 1.6, Z }))
    .concat([{ r: clone('p-118', { facing: 90, loads: [] }), move: 'walk-chair', lap: 5, name: MOVES['walk-chair'], X: 1.15, Z: -7.6 }, { r: clone('p-138', { facing: 90, loads: [] }), move: 'walk-chair', behind: ['p-118', 2.05 * SIZE * .82], X: 1.15 - 2.05 * SIZE * .82, Z: -7.6 }, { r: clone('v-02', { facing: 90, by: ['bridge-p-118', 'bridge-p-138'] }), thing: true, X: 1.15 - 1.025 * SIZE * .82, Z: -7.6 },
      { r: clone('p-165', { facing: 90, loads: [] }), move: 'walk-barrow', lap: 5, name: MOVES['walk-barrow'], X: -2, Z: -9.8 }, { r: clone('v-03', { facing: 90, by: ['bridge-p-165'] }), thing: true, X: -2 + 1.16 * SIZE, Z: -9.8 }]),
  /* each of these is told what to do in the words of kinds/figure.js, and round again when done */
  together: () => [
    { r: clone('p-153', { facing: 90, loads: [] }), name: ['Takes up a load, sets it down, comes back for it', '挑担、放下、再回来挑起'], X: -3, Z: 0, tell(f) { f.hold({ type: 'shoulder-pole', with: 'basket' }); const round = () => f.walkTo({ X: 1.5, Z: 0 }, { then: () => f.setDown({ then: () => f.walkTo({ X: 3.6, Z: 1.2 }, { then: () => f.pickUp({ then: () => f.walkTo({ X: -3, Z: 0 }, { then: round }) }) }) }) }); round(); } },
    { r: clone('a-04', { animal: 'horse', facing: 90, loads: ['saddle-cloth', 'saddle'] }), move: 'stand', X: -4, Z: -3.4 },
    { r: clone('p-104', { facing: 150, loads: [] }), name: ['Mounts, rides ten metres, gets down', '上马、骑行十米、下马'], X: -4, Z: -2.5, tell(f) { const h = crowd.byId.get('bridge-a-04'); let far = 1; const round = () => f.ride(h, { then: () => h.walkTo({ X: far ? 6 : -4, Z: -3.4 }, { then: () => { far = 1 - far; f.dismount({ side: h.heading > 0 ? -1 : 1, then: () => { f.play('stand'); f.job = [{ wait: 1.5, do: round }]; } }); } }) }); round(); } },
    { r: clone('p-118', { facing: 90, loads: [] }), name: ['Carry a chair ten metres and turn', '抬轿行十米后转弯'], X: -1.5, Z: -8, tell(f) { const at = [[6, -8], [6, -14], [-6, -14], [-6, -8]]; let i = 0; const round = () => { const [X, Z] = at[i++ % 4]; f.walkTo({ X, Z }, { move: 'walk-chair', radius: 3, after: 'walk-chair', then: round }); }; round(); } },
    { r: clone('p-138', { facing: 90, loads: [] }), X: -4.2, Z: -8, tell(f) { f.follow(crowd.byId.get('bridge-p-118'), { behind: 2.7, move: 'walk-chair' }); } },
    { r: clone('v-02', { facing: 90, by: ['bridge-p-118', 'bridge-p-138'] }), thing: true, X: -2.85, Z: -8 },
  ],
  animals: () => { const a = (id, kind, name, more) => ({ r: clone(id, { animal: kind || rec.get(id).animal, facing: 78, ...more }), move: 'walk', lap: 2.2, name }), l = [a('a-04', 'donkey', ['Donkey', '驴'], { loads: [] }), a('a-07', 0, ['Donkey with sacks', '驮袋的驴']), a('a-09', 0, ['Donkey, long sack', '横驮长袋的驴']), a('a-12', 'horse', ['Horse', '马'], { loads: ['saddle-cloth', 'saddle'] }), a('a-02', 'mule', ['Mule', '骡'], { loads: ['collar'] }), a('a-14', 'ox', ['Ox: a try-out', '牛（试做）'], { loads: [], colours: { body: '#6e5a42', mane: '#3f362c' } }), a('a-13', 'pig', ['Pig: a try-out', '猪（试做）'], { loads: [], colours: { body: '#4e443a', mane: '#3a332b' } }), a('a-10', 'dog', ['Dog: a try-out', '狗（试做）'], { loads: [], colours: { body: '#8d7350', mane: '#5b4a35' } })]; return l.map((o, i) => ({ ...o, X: (i % 4 - 1.5) * 3.1, Z: i < 4 ? 0 : -4.4 })); },
};
const TALL = { animals: r => ({ horse: 1.36, mule: 1.2, ox: 1.3, pig: .72, dog: .62 }[r.animal] || 1.05) };

/* ---- drawing ---- */
const stage = $('stage'), renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: true }), camera = new THREE.PerspectiveCamera(30, 1, .1, 120), shared = painted.shared, SILK = '#ceb286'; renderer.info.autoReset = false; renderer.setClearColor(SILK, 1); shared.uMist.value.set(...[1, 3, 5].map(i => parseInt(SILK.slice(i, i + 2), 16) / 255)); lens.uLensOn.value = 0;
let world, crowd, list, running = false, dirty = 3, view = { yaw: .25, pitch: .16, far: 9, x: 0, y: .75, z: -.6 };
function show(set) {
  if (crowd) crowd.batch.dispose(); const scene = new THREE.Scene(); list = SETS[set](); const at = new Map(list.map(o => [o.r, o]));
  world = { scene, parts: [], entries: [], byId: new Map(), clock: new Clock(), addObject(o) { this.parts.push(o); scene.add(o); return o; }, standAt: () => ({ Y: 0 }), deckHeight: () => null };
  const figures = [], things = []; list.forEach(o => { o.r.dots = (o.r.kind === 'animal' ? TALL.animals(o.r) : o.r.dress && o.r.build.age === 'child' ? 1.0 : SIZE) * P.scaleAt(o.r.foot[0]); (o.thing ? things : figures).push(o.r); });
  const boxes = { entries: list.map(o => ({ id: o.r.id, box: [0, -1e5, 1e6, 1e5] })) }; crowd = addFigures(world, { figures, things, place: r => { const o = at.get(r); return { X: o.X, Y: 0, Z: o.Z }; } }, boxes); crowd.still = true;
  for (const o of list) o.f = crowd.byId.get(o.r.id); begin(); view = { yaw: .25, pitch: .14, ...{ dress: { far: 15, x: .3, y: .7, z: -2, yaw: .06, pitch: .27 }, moves: { far: 15, x: .5, y: .7, z: 0, yaw: .1 }, together: { far: 19, x: 0, y: .5, z: -5, pitch: .38, yaw: .1 }, going: { far: 14, x: 0, y: .6, z: -5, pitch: .42, yaw: .12 }, animals: { far: 16.5, x: .7, y: .6, z: -2, pitch: .33, yaw: .08 } }[set] };
  $('tags').replaceChildren(...list.filter(o => o.name).map(o => { const t = o.tag = document.createElement('span'); t.className = 'tag'; t.textContent = w2(o.name); return t; })); dirty = 3;
}
/* everyone starts their own movement; those who go along walk up and down */
function begin() {
  const all = $('all').value; for (const o of list) if (!o.thing) {
    const f = o.f; if (o.tell && !less.matches && (!all || all === 'own')) { o.tell(f); continue; } const move = all && all !== 'own' ? all : o.move; if (!move || !f.moves[move]) { f.play('rest'); continue; }
    if (o.behind) { f.follow(crowd.byId.get('bridge-' + o.behind[0]), { behind: o.behind[1], move }); continue; }
    if (o.lap && move.startsWith('walk')) { f.play(move, {}); continue; } f.play(move, move.startsWith('walk') ? { spot: true } : {});
  }
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - (frame.was || now)) / 1000); frame.was = now;
  if (running) { world.clock.running = true; world.clock.tick(dt); keep(); dirty = 2; } if (dirty <= 0) return; dirty--; draw();
}
/* those who go along come round again from the other side of the silk */
function keep() { for (const o of list) if (o.lap && !o.behind && !o.thing) { const f = o.f, edge = o.lap * 1.05; if (f.X > edge && !o.back) { o.back = true; f.faceTo = -Math.PI / 2; } else if (f.X < -edge && o.back) { o.back = false; f.faceTo = Math.PI / 2; } } }
function draw() {
  const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (renderer.domElement.width !== Math.round(w * r) || renderer.domElement.height !== Math.round(h * r)) { renderer.setPixelRatio(r); renderer.setSize(w, h, false); }
  const wide = w / h, far = view.far * Math.max(1, 1.45 / wide); camera.aspect = wide; camera.position.set(view.x + Math.sin(view.yaw) * Math.cos(view.pitch) * far, view.y + Math.sin(view.pitch) * far, view.z + Math.cos(view.yaw) * Math.cos(view.pitch) * far); camera.lookAt(view.x, view.y, view.z); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  shared.uSize.value.set(w * r, h * r); shared.uEye.value.copy(camera.position); shared.uMinInk.value = 1.1 * r; shared.uMistFar.value.set(60, 120); shared.uShow.value = 0; crowd.write(); crowd.batch.setDetail(crowd.list.map(() => 0));
  renderer.info.reset(); renderer.render(world.scene, camera);
  const v = new THREE.Vector3(); for (const o of list) if (o.tag) { v.set(o.f.X, o.high ? 1.95 : -.04, o.f.Z).project(camera); const x = (v.x * .5 + .5) * w, y = (.5 - v.y * .5) * h; o.tag.style.left = `${x}px`; o.tag.style.top = `${y}px`; o.tag.style.transform = `translate(-50%, ${o.high ? -100 : 0}%)`; o.tag.hidden = x < 30 || x > w - 30 || y > h - 110; }
}

/* ---- hands, keys, words ---- */
let held = null; stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); held = [e.offsetX, e.offsetY]; }); stage.addEventListener('pointerup', () => { held = null; });
stage.addEventListener('pointermove', e => { if (!held) return; view.yaw -= (e.offsetX - held[0]) * .007; view.pitch = Math.min(1.3, Math.max(-.02, view.pitch + (e.offsetY - held[1]) * .005)); held = [e.offsetX, e.offsetY]; dirty = 2; });
stage.addEventListener('wheel', e => { e.preventDefault(); near(Math.exp(e.deltaY * .001)); }, { passive: false }); const near = k => { view.far = Math.min(40, Math.max(2, view.far * k)); dirty = 2; };
stage.addEventListener('keydown', e => { const k = { ArrowLeft: () => { view.yaw -= .15; }, ArrowRight: () => { view.yaw += .15; }, ArrowUp: () => { view.pitch = Math.min(1.3, view.pitch + .08); }, ArrowDown: () => { view.pitch = Math.max(-.02, view.pitch - .08); }, '+': () => near(.88), '=': () => near(.88), '-': () => near(1.14) }[e.key]; if (k) { e.preventDefault(); k(); dirty = 2; } });
addEventListener('resize', () => { dirty = 3; });
function words() {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'; document.title = say('title'); $('h1').textContent = say('title'); $('lang').textContent = lang === 'zh' ? 'English' : '中文'; $('lang').lang = lang === 'zh' ? 'en' : 'zh-Hans'; stage.setAttribute('aria-label', say('stage'));
  const keepSet = $('set').value || 'dress', keepAll = $('all').value || 'own'; $('setname').textContent = say('set'); $('set').replaceChildren(...['dress', 'moves', 'going', 'together', 'animals'].map(k => new Option(say(k), k))); $('set').value = keepSet; $('allname').textContent = say('all'); $('all').replaceChildren(new Option(say('own'), 'own'), ...Object.keys(MOVES).filter(k => k !== 'painted').map(k => new Option(w2(MOVES[k]), k))); $('all').value = keepAll;
  $('home').textContent = say('home'); $('turn').textContent = say('turn'); $('say').textContent = say(less.matches ? 'still' : 'note'); state(); for (const o of list || []) if (o.tag) o.tag.textContent = w2(o.name);
}
function state() { $('run').textContent = say(running ? 'hold' : 'run'); $('run').setAttribute('aria-pressed', String(running)); $('run').hidden = less.matches; $('all').parentElement.hidden = less.matches; $('home').hidden = less.matches; dirty = 2; }
$('lang').onclick = () => { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('river-atlas-lang', lang); } catch { /* as above */ } words(); };
$('set').onchange = () => show($('set').value); $('all').onchange = () => { begin(); dirty = 2; }; $('run').onclick = () => { running = !running; state(); }; $('turn').onclick = () => { view.yaw += Math.PI; dirty = 2; };
$('home').onclick = () => { for (const o of list) o.f.backToPainted?.(); dirty = 2; }; less.addEventListener('change', () => { if (less.matches) { running = false; world.clock.paintedMoment(); } words(); });
words(); show('dress'); running = !less.matches; words(); requestAnimationFrame(frame);
window.tryout = { show, get crowd() { return crowd; }, get clock() { return world.clock; }, view: v => { Object.assign(view, v); dirty = 2; }, begin, draw, hold: () => { running = false; state(); }, renderer };
