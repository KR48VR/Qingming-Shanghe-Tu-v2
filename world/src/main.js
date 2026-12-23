/* The page: the picture on the screen, the visitor's hands and keys, and the panels. The world itself is world.js.

   ANY VIEW BY LINK.  ?view=fly,196.5,34,18,20,-62,71      way, X, height, Z, heading, tilt, seconds
     way      walk, fly or soar
     X, Z     the place in world metres (X along the scroll, Z toward the painter); height in metres above the ground
              (a walker's own height is used when walking, whatever is written)
     heading  degrees: 0 looks into the picture, -90 along it to the left, 180 back toward the painter
     tilt     degrees: 0 level, -90 straight down
     seconds  after the painted moment. The world is run there step by step and then held still.
   `atlas.link()` in the page's console gives the link to what is on the screen. */
import * as THREE from 'three';
import { World, P, Q, lens, inside } from './world.js';
import { Mover } from './move.js';
import { kinds } from './kinds/index.js';
import * as painted from './looks/painted.js';
import { addFigures } from './kinds/figure.js';
import { Smooth } from './smooth.js';
import { addLife } from './life/life.js';
import { addDoubtful } from './kinds/doubtful.js';
import { words, t, setLang, lang } from './words.js';

const $ = id => document.getElementById(id), stage = $('stage'), over = $('over'), TILES = '../tiles/painting/';
const asked = new URLSearchParams(location.search), less = matchMedia('(prefers-reduced-motion: reduce)');
let still = less.matches, world, mover, renderer, camera, dirty = 3, evidence = false, paint = null, glide = null, here = 'opening', spot = 0, ready = false, ratio = Math.min(devicePixelRatio || 1, 2), pace = 1;
const want = { ahead: 0, side: 0, turn: 0, climb: 0, tilt: 0, fast: false }, keys = new Set(), pad = { x: 0, y: 0 }, lift = { v: 0 };
const MISTS = { walk: [45, 190], fly: [70, 280], soar: [190, 560] };
const redraw = () => { dirty = Math.max(dirty, 2); };

/* ---------- language ---------- */
try { setLang(localStorage.getItem('river-atlas-lang') || 'en'); } catch { /* storage may be closed off */ }
function sayAll() {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'; document.title = t('title');
  $('h1').textContent = t('title'); $('lang').textContent = lang === 'zh' ? 'English' : '中文'; $('lang').lang = lang === 'zh' ? 'en' : 'zh-Hans';
  stage.setAttribute('aria-label', t('stage'));
  $('ways').setAttribute('aria-label', t('ways')); $('ways').replaceChildren(...['walk', 'fly', 'soar'].map(m => { const b = document.createElement('button'); b.type = 'button'; b.dataset.way = m; b.textContent = t(m); b.onclick = () => setWay(m); return b; }));
  $('stretch').setAttribute('aria-label', t('stretch')); $('stretch').replaceChildren(...P.ORDER.map(s => new Option(t(s), s))); $('stretch').value = here;
  $('help').setAttribute('aria-label', t('help')); $('evidence').textContent = t('evidence'); $('moment').textContent = t('moment'); $('strengthname').textContent = t('strength');
  $('up').setAttribute('aria-label', t('up')); $('down').setAttribute('aria-label', t('down')); $('prev').textContent = t('prev'); $('next').textContent = t('next'); $('stillnote').textContent = t('still');
  $('pace').setAttribute('aria-label', t('pace')); $('pace').replaceChildren(...[1, 3, 10].map(n => new Option(t('pace' + n), n))); $('pace').value = pace;
  if (!ready) $('wait').textContent = t('loading');
  $('card').hidden = true; if (!$('helpbox').hidden) showHelp(); state(); if (evidence) showShares();
}
$('lang').onclick = () => { setLang(lang === 'zh' ? 'en' : 'zh'); try { localStorage.setItem('river-atlas-lang', lang); } catch { /* fine */ } sayAll(); };

/** Buttons and labels follow what is so. */
function state() {
  for (const b of $('ways').children) b.setAttribute('aria-pressed', String(!paint && mover && b.dataset.way === mover.mode));
  $('painter').textContent = t(paint ? 'painterOff' : 'painter'); $('painter').setAttribute('aria-pressed', String(!!paint)); $('strengthbox').hidden = !paint;
  $('evidence').setAttribute('aria-pressed', String(evidence)); $('time').hidden = $('pace').hidden = still; const on = world && world.clock.running; $('time').textContent = t(on ? 'pause' : 'time'); $('time').setAttribute('aria-pressed', String(!!on));
  $('prevnext').hidden = !still || !!paint; $('stillnote').hidden = !still || !ready || !!paint || evidence || !$('card').hidden || !$('helpbox').hidden; document.body.classList.toggle('still', still); document.body.classList.toggle('paint', !!paint); tellTime();
}
let told = '';
function tellTime() { const n = world ? Math.round(world.clock.t) : 0, s = !n ? t('atMoment') : n < 120 ? t('after').replace('{n}', n) : t('afterLong').replace('{m}', Math.floor(n / 60)).replace('{n}', n % 60); if (s !== told) { told = s; $('clock').textContent = s; } }

/* ---------- starting ---------- */
async function start() {
  sayAll();
  const [painter, ground, place] = await Promise.all(['painter', 'ground', 'place-bridge'].map(n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })));
  renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: false, powerPreference: 'high-performance' });
  renderer.info.autoReset = false; renderer.setClearColor(mist, 1);
  world = new World({ painter, ground, place, look: painted, tiles: TILES, onLoad: redraw, renderer });
  const people = await fetch('data/figures-bridge.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); addFigures(world, people, people.count);
  addLife(world, ...await Promise.all(['behaviour-bridge', 'walk-bridge'].map(n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })))); addDoubtful(world, people.doubtful); world.clearGround([...people.count.entries, ...people.doubtful].map(e => e.box).filter(Boolean)); world.setEdge(); world.built('bridge', ['people', 'person', 'animal']);
  mover = new Mover(world); camera = new THREE.PerspectiveCamera(60, 1, .12, 400);
  if (P.ORDER.includes(asked.get('at'))) here = asked.get('at');
  goTo(here, 'walk'); world.clock.running = !still; resize(); state(); $('stretch').value = here;
  const v = asked.get('view'); if (v) await openView(v); else ready = true;
  requestAnimationFrame(frame);
}
/** Open exactly one view, time held: see the top of this file. */
async function openView(v) {
  const [way, ...n] = v.split(','), [X, Y, Z, head, tilt, t] = n.map(Number); if (!['walk', 'fly', 'soar'].includes(way) || n.slice(0, 5).some(q => !Number.isFinite(Number(q)))) { ready = true; return; }
  const c = world.clock; c.running = false; c.paintedMoment(); const steps = Math.round((t || 0) * 30); for (let i = 0; i < steps;) { const end = performance.now() + 60; while (i < steps && performance.now() < end) { c.step(); i++; } await new Promise(q => setTimeout(q, 0)); }
  mover.put(way, { X, Y, Z, yaw: head * Math.PI / 180, pitch: tilt * Math.PI / 180, exactly: true }); ready = true; state(); redraw();
}
function linkTo() { const m = mover, f = (q, k = 2) => +q.toFixed(k); return `${location.origin}${location.pathname}?view=${[m.mode, f(m.X), f(m.Y), f(m.Z), f(m.yaw * 180 / Math.PI, 1), f(m.pitch * 180 / Math.PI, 1), Math.round(world.clock.t)]}`; }

function placeOf(s, mode, n = 0) {
  const [a, b] = world.data.starts[s], [l, r] = P.STRETCHES[s];
  let from = a, to = b; if (n) { const x = r - (r - l) * [0, .5, .85][n]; from = [x, 1300]; to = [x - 900, 1150]; }
  const p = Q.spot(...from), q = Q.spot(...to), yaw = Math.atan2(q.X - p.X, -(q.Z - p.Z));
  if (mode === 'walk') return { X: p.X, Z: p.Z, yaw };
  if (mode === 'fly') { const X = p.X + 5, Z = Q.spot(from[0], 1757).Z + 5; return { X, Z, yaw: Math.atan2(q.X - X, Z - q.Z), Y: 12, pitch: -.36 }; }
  const m = Q.spot(from[0] - 900, 1757); return { X: m.X, Z: m.Z + 20, yaw: -.12, Y: 58, pitch: -.98 };
}
function goTo(s, mode = mover.mode, n = 0) {
  here = s; spot = n; const put = () => { if (paint) { const a = world.data.starts[s][0]; paint.cx = a[0] - 300; keepPaint(); } mover.put(mode, placeOf(s, mode, n)); redraw(); state(); };
  if (ready && !still) veil(put); else put();
}
function veil(then) { stage.style.transition = 'opacity .22s'; stage.style.opacity = over.style.opacity = 0; setTimeout(() => { then(); dirty = 4; setTimeout(() => { stage.style.opacity = 1; if (paint) over.style.opacity = $('strength').value / 100; }, 120); }, 230); }

function setWay(m) {
  if (paint) leavePaint();
  if (m === mover.mode) { state(); return; }
  const from = mover.state(), s = { X: mover.X, Z: mover.Z, yaw: mover.yaw };
  if (m === 'soar') { s.yaw = clampAngle(mover.yaw) * .3; s.Z += 34; }
  mover.put(m, s); if (!still) glide = { from, to: mover.state(), at: 0 }; redraw(); state();
}
const clampAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- the painter's view ---------- */
function enterPaint() {
  const go = () => { const x = Q.dotsOf(mover.X, mover.Z)[0], ahead = mover.mode === 'walk' ? Math.sin(mover.yaw) * 700 : 0; paint = { cx: x + ahead, cy: 878, h: 1757 }; keepPaint(); over.style.opacity = $('strength').value / 100; state(); redraw(); };
  $('card').hidden = true; if (still) go(); else veil(go);
}
function leavePaint() { const p = P.toLevel(paint.cx, Math.min(1500, Math.max(300, paint.cy))); paint = null; over.style.opacity = 0; over.style.transition = 'none'; if (Math.abs(p.X - mover.X) > 14) { mover.X = p.X; mover.Z = p.Z; if (mover.mode === 'walk') mover.put('walk', { X: p.X, Z: p.Z, yaw: mover.yaw }); } redraw(); state(); }
const shape = () => stage.clientWidth / Math.max(1, stage.clientHeight);
/** The box of the painting on the screen. The bottom buttons are left clear when the whole height is shown. */
function paintBox() { const h = paint.h, w = h * shape(); return { x0: paint.cx - w / 2, x1: paint.cx + w / 2, y0: paint.cy - h / 2, y1: paint.cy + h / 2 }; }
function keepPaint() { const W = P.PAINTING.w, H = P.PAINTING.h; paint.h = Math.min(H * 1.22, Math.max(240, paint.h)); const w = paint.h * shape(); paint.cx = w >= W ? W / 2 : Math.min(W - w / 2, Math.max(w / 2, paint.cx)); paint.cy = paint.h >= H ? H / 2 + (paint.h - H) * .3 : Math.min(H - paint.h / 2 + 60, Math.max(paint.h / 2, paint.cy)); here = P.stretchAt(paint.cx); }
const pictures = new Map();
function tile(key) { let i = pictures.get(key); if (!i) { i = new Image(); i.onload = redraw; i.src = TILES + key + '.jpg'; pictures.set(key, i); if (pictures.size > 90) pictures.delete(pictures.keys().next().value); } return i; }
/** Draw a box of the painting itself on a canvas, from the atlas's own tiles. */
function drawPainting(g, b, w, h) {
  const each = (b.x1 - b.x0) / w, L = Math.min(5, Math.max(0, Math.floor(Math.log2(Math.max(1, each * 1.2))))), s = 512 << L; let all = true;
  for (let c = Math.max(0, Math.floor(b.x0 / s)); c * s < Math.min(b.x1, P.PAINTING.w); c++) for (let r = Math.max(0, Math.floor(b.y0 / s)); r * s < Math.min(b.y1, P.PAINTING.h); r++) {
    const im = tile(`${L}/${c}_${r}`); if (!im.complete || !im.naturalWidth) { all = false; continue; }
    const tw = Math.min(s, P.PAINTING.w - c * s), th = Math.min(s, P.PAINTING.h - r * s); g.drawImage(im, (c * s - b.x0) / each, (r * s - b.y0) / each, tw / each + .6, th / each + .6);
  }
  return all;
}
$('painter').onclick = () => { paint ? leavePaint() : enterPaint(); };
$('strength').oninput = () => { over.style.transition = 'none'; over.style.opacity = $('strength').value / 100; };

/* ---------- each picture ---------- */
function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); over.width = w * ratio; over.height = h * ratio; if (paint) keepPaint(); redraw(); }
addEventListener('resize', () => renderer && resize());

/* THE LENS. 60 degrees from corner to corner, on any screen: a little wider than the 53 of a normal lens (so that a phone
   held upright is not a keyhole), and far from the wide lens this page had before, which pulled things apart at the edges
   and made every slope look steeper than it is. Given as the angle from top to bottom, which is what three.js wants. */
const lensFor = (w, h) => 2 * Math.atan(Math.tan(30 * Math.PI / 180) * h / Math.hypot(w, h)) * 180 / Math.PI;
const cell = new THREE.Box3(), level = each => Math.floor(Math.log2(Math.max(1, each * 1.25)));
const frustum = new THREE.Frustum(), M = new THREE.Matrix4(), eye = new THREE.Vector3(), corner = new THREE.Vector3();
function boxDots(b) { if (!b.dots) { const d = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; for (let i = 0; i < 8; i++) { const [x, y] = Q.seenAt(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); d.x0 = Math.min(d.x0, x); d.x1 = Math.max(d.x1, x); d.y0 = Math.min(d.y0, y); d.y1 = Math.max(d.y1, y); } b.dots = d; } return b.dots; }
function look() {                                         // what this picture can see, and how sharp its ground must be
  const s = painted.shared, w = stage.clientWidth, h = stage.clientHeight; s.uSize.value.set(w * ratio, h * ratio); s.uMinInk.value = 1.1 * ratio;
  if (paint) {
    const b = paintBox(); P.setCamera(camera, b); lens.uLensOn.value = 1; s.uGrain.value = 0; lens.uLensV.value.set(paint.cx, paint.cy, 2 / (b.x1 - b.x0), 2 / (b.y1 - b.y0)); eye.copy(camera.position); s.uEye.value.copy(eye);
    const hit = d => d.x1 > b.x0 - 30 && d.x0 < b.x1 + 30 && d.y1 > b.y0 - 30 && d.y0 < b.y1 + 30;
    return { sees: (box, d) => hit(d || boxDots(box)), dotsPerPixel: () => paint.h / (h * ratio), dotsOf: boxDots, cells: d => { const q = { x0: Math.max(d.x0, b.x0), x1: Math.min(d.x1, b.x1), y0: Math.max(d.y0, b.y0), y1: Math.min(d.y1, b.y1) }; return q.x1 > q.x0 && q.y1 > q.y0 ? [[q, level(paint.h / (h * ratio))]] : []; } };
  }
  lens.uLensOn.value = 0; s.uGrain.value = mover.mode === 'walk' ? mover.size : 0; camera.aspect = w / h; mover.aim(camera, lensFor(w, h)); eye.copy(camera.position); s.uEye.value.copy(eye); s.uMistFar.value.set(...MISTS[mover.mode]);
  frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const far = MISTS[mover.mode][1], per = 2 * Math.tan(camera.fov * Math.PI / 360) / (h * ratio);
  const cells = (d, box) => {                              // a thing standing where it was painted, or one that has moved: judged by where it is now
    const out = [], still = d.x1 - d.x0 > 600; if (!still) return [[d, level(Math.max(.4, box.distanceToPoint(eye)) * per * 82)]];
    for (let x = Math.max(0, Math.floor(d.x0 / 512)) * 512; x < Math.min(d.x1, P.PAINTING.w); x += 512) for (let y = 0; y < P.PAINTING.h; y += 512) { const a = Q.spot(x, y), c = Q.spot(x + 512, y + 700); cell.min.set(a.X - 3, 0, a.Z - 3); cell.max.set(c.X + 3, 7, c.Z + 3); if (cell.distanceToPoint(eye) < far && frustum.intersectsBox(cell)) out.push([{ x0: x, x1: x + 511, y0: y, y1: y + 511 }, level(Math.max(.4, cell.distanceToPoint(eye)) * per * 82)]); }
    return out; };
  return { eye, cells, dotsOf: boxDots, sees: box => box.distanceToPoint(eye) < far && frustum.intersectsBox(box), dotsPerPixel: box => Math.max(.4, box.distanceToPoint(eye)) * per * 88 };
}
function draw() {
  painted.shared.uShow.value = evidence ? 1 : 0; const v = look(); world.prepare(v); renderer.info.reset(); smooth.render(renderer, world.scene, camera, mist); last = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  if (paint) { const g = over.getContext('2d'); g.clearRect(0, 0, over.width, over.height); drawPainting(g, paintBox(), over.width, over.height); }
}
const smooth = new Smooth(), mist = new THREE.Color(painted.MIST); let before = 0, last = {}, slow = 0, sharesDue = 0, drew = false;
function frame(now) {
  requestAnimationFrame(frame); const gap = (now - before) / 1000, dt = Math.min(.1, gap || 0), ran = drew; before = now; drew = false; if (!ready || document.hidden) return;
  if (!still) {
    for (let i = 0, end = performance.now() + 24; i < pace && performance.now() < end; i++) world.clock.tick(dt); hands();      // a slow machine falls behind; it never takes a different path
    if (glide && (want.ahead || want.side || want.turn || want.climb || want.tilt || touches.size)) glide = null;      // the visitor's own hands come first
    if (glide) { glide.at = Math.min(1, glide.at + dt / 1.5); const e = glide.at * glide.at * (3 - 2 * glide.at), f = glide.from, o = glide.to, m = (a, b) => a + (b - a) * e; mover.X = m(f.X, o.X); mover.Y = m(f.Y, o.Y); mover.Z = m(f.Z, o.Z); mover.yaw = m(f.yaw, f.yaw + clampAngle(o.yaw - f.yaw)); mover.pitch = m(f.pitch, o.pitch); if (glide.at === 1) { mover.floor = o.floor; glide = null; } redraw(); }
    else if (paint) { if (want.ahead || want.side || want.turn || want.climb) { const v = paint.h * .8 * dt; paint.cx += (want.turn + want.side) * v; paint.cy -= want.ahead * v; paint.h *= 1 - want.climb * dt; keepPaint(); redraw(); } }
    else { const a = [mover.X, mover.Y, mover.Z, mover.yaw, mover.pitch]; mover.step(dt, want); if (Math.abs(mover.X - a[0]) + Math.abs(mover.Y - a[1]) + Math.abs(mover.Z - a[2]) > 1e-4 || Math.abs(mover.yaw - a[3]) + Math.abs(mover.pitch - a[4]) > 1e-5) redraw(); }
    if (world.clock.running) redraw(); tellTime();
  }
  const s = paint ? here : P.stretchAt(Q.dotsOf(mover.X, mover.Z)[0]); if (s !== $('stretch').value && document.activeElement !== $('stretch')) { here = s; $('stretch').value = s; }
  if (dirty > 0 || world.waiting) {
    const moved = dirty > 0; dirty = Math.max(0, dirty - 1); if (ran && !world.waiting && !evidence && smooth.note(gap)) redraw(); draw(); drew = !world.waiting;
    if (!$('wait').hidden && world.waiting === 0) { $('wait').style.opacity = 0; setTimeout(() => { $('wait').hidden = true; }, 850); }
    if (evidence && moved && now > sharesDue) { sharesDue = now + 700; showShares(); }
    if (dt > .045 && dt < .1 && ratio > 1.2 && !still && (smooth.done || !smooth.on)) { if (++slow > 45) { ratio = 1.2; resize(); } } else slow = Math.max(0, slow - 1);     // a slower phone draws fewer dots
  }
}

/* ---------- hands and keys ---------- */
const MAP = { KeyW: ['ahead', 1], ArrowUp: ['ahead', 1], KeyS: ['ahead', -1], ArrowDown: ['ahead', -1], KeyA: ['turn', -1], ArrowLeft: ['turn', -1], KeyD: ['turn', 1], ArrowRight: ['turn', 1], KeyQ: ['side', -1], KeyE: ['side', 1], KeyR: ['climb', 1], PageUp: ['climb', 1], KeyF: ['climb', -1], PageDown: ['climb', -1], KeyT: ['tilt', 1], KeyG: ['tilt', -1] };
function hands() {
  for (const k of ['ahead', 'side', 'turn', 'climb', 'tilt']) want[k] = 0;
  for (const c of keys) if (MAP[c]) want[MAP[c][0]] += MAP[c][1];
  want.ahead -= pad.y; want.climb += lift.v;
  if (mover.mode === 'soar' && !paint) { want.side += want.turn + pad.x; want.turn = 0; for (const c of keys) if (c === 'KeyQ' || c === 'KeyE') { want.side -= MAP[c][1]; want.turn += MAP[c][1]; } } else want.turn += pad.x;     // up high, left and right slide along the scroll
  if (mover.mode === 'walk' && !paint) { want.tilt += want.climb; want.climb = 0; }
  for (const k of ['ahead', 'side', 'turn', 'climb', 'tilt']) want[k] = Math.max(-1, Math.min(1, want[k])); want.fast = keys.has('ShiftLeft') || keys.has('ShiftRight');
}
addEventListener('keydown', e => {
  if (!ready || e.ctrlKey || e.metaKey || e.altKey) return; const on = e.target.tagName; if (e.key === 'Escape') { closeAll(); stage.focus(); return; }
  if (on === 'SELECT' || on === 'INPUT') return;
  if (on !== 'BUTTON' && on !== 'A' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); ask(stage.clientWidth / 2, stage.clientHeight / 2); return; }
  const act = { Digit1: () => setWay('walk'), Digit2: () => setWay('fly'), Digit3: () => setWay('soar'), KeyP: () => $('painter').click(), KeyV: () => $('evidence').click(), Digit0: () => $('moment').click() }[e.code];
  if (act && !e.repeat) { act(); return; }
  if (still) { if (['ArrowRight', 'ArrowDown', 'PageDown', 'KeyD', 'KeyS'].includes(e.code)) { e.preventDefault(); paint ? nudge(1) : turnPage(1); } if (['ArrowLeft', 'ArrowUp', 'PageUp', 'KeyA', 'KeyW'].includes(e.code)) { e.preventDefault(); paint ? nudge(-1) : turnPage(-1); } return; }
  if (MAP[e.code]) { if (e.code.startsWith('Arrow') || e.code.startsWith('Page')) e.preventDefault(); keys.add(e.code); } else if (e.code.startsWith('Shift')) keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const nudge = d => { paint.cx += d * paint.h * shape() * .5; keepPaint(); redraw(); };

const touches = new Map(); let pressed = null, spread = 0;
stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') document.body.classList.add('touch'); touches.set(e.pointerId, [e.offsetX, e.offsetY]); pressed = touches.size === 1 ? { x: e.offsetX, y: e.offsetY, far: 0, at: e.timeStamp } : null; if (touches.size === 2) spread = gap(); });
const gap = () => { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
stage.addEventListener('pointermove', e => {
  const p = touches.get(e.pointerId); if (!p) return; const dx = e.offsetX - p[0], dy = e.offsetY - p[1]; touches.set(e.pointerId, [e.offsetX, e.offsetY]);
  if (touches.size === 2) { const g = gap(); if (paint) { paint.h *= spread / g; keepPaint(); redraw(); } else if (!still && mover.mode !== 'walk') mover.v.climb += (spread - g) * .05; spread = g; return; }
  if (pressed) pressed.far += Math.hypot(dx, dy); if (pressed && pressed.far < 6) return;
  if (paint) { const k = paint.h / stage.clientHeight; paint.cx -= dx * k; paint.cy -= dy * k; keepPaint(); redraw(); }
  else if (!still) mover.drag(-dx * .0042, dy * .0036);
});
const upAt = e => { const was = pressed; touches.delete(e.pointerId); pressed = null; if (e.type === 'pointerup' && was && was.far < 6 && e.timeStamp - was.at < 700) ask(e.offsetX, e.offsetY); };
stage.addEventListener('pointerup', upAt); stage.addEventListener('pointercancel', upAt);
stage.addEventListener('wheel', e => { e.preventDefault(); const d = Math.max(-1, Math.min(1, e.deltaY / 100)); if (paint) { paint.h *= 1 + d * .12; keepPaint(); redraw(); } else if (!still) { if (mover.mode === 'walk') mover.drag(0, -d * .06); else mover.v.climb += d * 5; } }, { passive: false });

const padEl = $('pad'), knob = padEl.firstElementChild;
const padMove = e => { const r = padEl.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), n = Math.max(1, Math.hypot(x, y)); pad.x = Math.abs(x / n) < .12 ? 0 : x / n; pad.y = Math.abs(y / n) < .12 ? 0 : y / n; knob.style.transform = `translate(${x / n * 36}px, ${y / n * 36}px)`; };
padEl.addEventListener('pointerdown', e => { padEl.setPointerCapture(e.pointerId); padMove(e); }); padEl.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') padMove(e); });
for (const n of ['pointerup', 'pointercancel']) padEl.addEventListener(n, () => { pad.x = pad.y = 0; knob.style.transform = ''; });
for (const [b, v] of [['up', 1], ['down', -1]]) { $(b).addEventListener('pointerdown', () => { lift.v = v; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $(b).addEventListener(n, () => { lift.v = 0; }); }

/* ---------- a still world, stepped through ---------- */
function turnPage(d) { let s = P.ORDER.indexOf(here), n = spot + d; if (n > 2) { n = 0; s = (s + 1) % 6; } if (n < 0) { n = 2; s = (s + 5) % 6; } $('card').hidden = true; goTo(P.ORDER[s], mover.mode, n); $('stretch').value = here; }
$('next').onclick = () => turnPage(1); $('prev').onclick = () => turnPage(-1);
less.addEventListener('change', () => { still = less.matches; if (still) { world.clock.running = false; world.clock.paintedMoment(); glide = null; keys.clear(); } state(); redraw(); });

/* ---------- controls ---------- */
$('stretch').onchange = () => { goTo($('stretch').value); };
$('time').onclick = () => { world.clock.running = !world.clock.running; state(); };
$('pace').onchange = () => { pace = +$('pace').value; };
$('moment').onclick = () => { world.clock.running = false; world.clock.paintedMoment(); redraw(); state(); };
$('evidence').onclick = () => { evidence = !evidence; $('shares').hidden = !evidence; dirty = 3; sharesDue = 0; if (evidence) showShares(); state(); };
function small(most = 480) { const w = stage.clientWidth, h = stage.clientHeight, k = Math.min(1, most / Math.max(w, h)); return [Math.round(w * k), Math.round(h * k)]; }
function showShares() {
  world.prepare(look()); const s = world.shares(renderer, camera, ...small()); redraw(); if (!s) return;
  const ul = document.createElement('ul'); for (const m of painted.MARKS.slice(1)) { const li = document.createElement('li'), i = document.createElement('i'), n = document.createElement('span'), b = document.createElement('b'); i.style.background = painted.MARK_COLOURS[m]; n.textContent = t(m); b.textContent = s[m] + '%'; b.dataset.mark = m; li.append(i, n, b); ul.append(li); }
  const p = document.createElement('p'); p.textContent = t('evidenceNote'); $('shares').replaceChildren(p, ul);
}
function closeAll() { $('card').hidden = $('helpbox').hidden = true; state(); }
function panel(box, title) { box.replaceChildren(); const h = document.createElement('h2'); h.textContent = title; const c = document.createElement('button'); c.className = 'close'; c.type = 'button'; c.textContent = '×'; c.setAttribute('aria-label', t('close')); c.onclick = () => { box.hidden = true; state(); stage.focus(); }; box.append(h, c); }
function showHelp() { panel($('helpbox'), t('help')); const p = document.createElement('p'); p.textContent = t('helpText'); $('helpbox').append(p); $('helpbox').hidden = false; $('card').hidden = true; state(); }
$('help').onclick = () => { if ($('helpbox').hidden) { showHelp(); $('helpbox').focus(); } else closeAll(); };

/* ---------- asking what a thing is ---------- */
const area = o => { let s = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s); };
function what(sx, sy) {                                   // read the counting picture under the finger
  const v = look(); world.prepare(v); const [w, h] = small(1600), px = world.count(renderer, camera, w, h); redraw();
  const x = Math.min(w - 1, Math.floor(sx / stage.clientWidth * w)), y = Math.min(h - 1, Math.floor((1 - sy / stage.clientHeight) * h)); let i = 4 * (y * w + x);
  if (!px[i + 1] && !px[i + 2]) { let best = 17; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const X = x + a, Y = y + b, d = a * a + b * b, k = 4 * (Y * w + X); if (d < best && X >= 0 && Y >= 0 && X < w && Y < h && (px[k + 1] || px[k + 2])) { best = d; i = k; } } }      // a finger just beside a thin thing means the thing
  const mark = painted.MARKS[px[i]], number = px[i + 1] + 256 * px[i + 2];
  if (number) { const e = world.entries[number - 1]; const s = e.shape || e.footprint || e.line || e.outline, m = s ? s.reduce((a, p) => [a[0] + p[0] / s.length, a[1] + p[1] / s.length], [0, 0]) : e.at; return { e, mark, dot: m }; }
  let dot;
  if (paint) { const b = paintBox(); dot = [b.x0 + (b.x1 - b.x0) * sx / stage.clientWidth, b.y0 + (b.y1 - b.y0) * sy / stage.clientHeight]; }
  else { corner.set(sx / stage.clientWidth * 2 - 1, 1 - sy / stage.clientHeight * 2, .5).unproject(camera).sub(eye).normalize(); if (corner.y > -1e-3) return { mark: 'none' }; const hit = Y => { const k = (Y - eye.y) / corner.y; return [eye.x + corner.x * k, Y, eye.z + corner.z * k]; }; let q = hit(0); if (Q.groundAt(q[0], q[2]).on === 'water') q = hit(P.waterLevel()); dot = Q.seenAt(...q); }
  if (mark === 'none' || dot[0] < 0 || dot[0] > P.PAINTING.w || dot[1] < 0 || dot[1] > P.PAINTING.h) return { mark: 'uncertain', dot, off: true };
  const g = P.toGround(...dot), cover = world.entries.filter(e => e.kind === 'cover' && inside(e.shape, ...dot)).sort((a, b) => area(a.shape) - area(b.shape))[0];
  return { e: world.groundEntry(dot[0], dot[1], g.on === 'water'), mark, dot, ground: true, cover };
}
function ask(sx, sy) {
  const a = what(sx, sy), box = $('card'); $('helpbox').hidden = true;
  const line = (m, en, zh) => { const p = document.createElement('p'), s = document.createElement('span'); s.className = 'mark'; s.style.background = shade(m); s.textContent = t(m); p.append(s, lang === 'zh' ? zh : en); box.append(p); };
  if (a.off || a.mark === 'none' || !a.e) { panel(box, t('bare')); line('uncertain', ...words.bareSay); }
  else {
    const e = a.e, k = kinds[e.kind], name = e.name || k.name; panel(box, lang === 'zh' ? name.zh : name.en); box.dataset.entry = e.id;
    if (a.ground) line(a.mark, ...(a.mark === 'reading' ? words.hidden : words.brush)); if (a.ground && !paint && mover.mode === 'walk') line('reading', ...words.grain);
    if (a.cover && a.mark === 'reading') { const n = words[a.cover.of] || words.other; line('seen', words.stood[0].replace('{thing}', n[0]), words.stood[1].replace('{thing}', n[1])); }
    for (const s of world.life.says(e, k.says(e, a.mark))) line(s.mark, s.en, s.zh || s.en);
    const foot = a.ground ? a.dot : e.at || (e.footprint && e.footprint[0]), how = foot && P.localSize(...foot); if (how && Math.abs(how - 1) > .15) { const n = Math.round(how < 1 ? how * 10 : (how - 1) * 10), w = how < 1 ? words.smaller : words.larger; line('reading', w[0].replace('{n}', n), w[1].replace('{n}', n)); }
    const far = a.ground ? 0 : world.places.moved(e); if (far > .5) { const n = far.toFixed(1); line('reading', words.shifted[0].replace('{n}', n), words.shifted[1].replace('{n}', n)); }
    const c = document.createElement('canvas'), pts = a.ground || !(e.shape || e.footprint) ? null : e.shape || e.footprint, xs = pts && pts.map(p => p[0]), ys = pts && pts.map(p => p[1]);
    let b = pts ? { x0: Math.min(...xs) - 40, x1: Math.max(...xs) + 40, y0: Math.min(...ys) - 40, y1: Math.max(...ys) + 40 } : { x0: a.dot[0] - 260, x1: a.dot[0] + 260, y0: a.dot[1] - 170, y1: a.dot[1] + 170 };
    b.x0 = Math.max(0, b.x0); b.x1 = Math.min(P.PAINTING.w, b.x1); b.y0 = Math.max(0, b.y0); b.y1 = Math.min(P.PAINTING.h, b.y1); if (b.y1 - b.y0 < 40) b.y0 = b.y1 - 200;
    c.width = 680; c.height = Math.round(Math.min(620, 680 * (b.y1 - b.y0) / (b.x1 - b.x0))); b.x1 = b.x0 + (b.y1 - b.y0) * 680 / c.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('detail'));
    const g = c.getContext('2d'); let tries = 0; const paintIt = () => { if (!drawPainting(g, b, c.width, c.height) && c.isConnected && tries++ < 60) setTimeout(paintIt, 120); }; const cap = document.createElement('p'); cap.className = 'cap'; cap.textContent = t('detail'); box.append(c, cap); paintIt();
  }
  box.hidden = false; box.scrollTop = 0; state(); if (document.activeElement === stage) box.focus({ preventScroll: true });
}
const shade = m => ({ uncertain: '#6b655c', reading: '#8a5d08' })[m] || painted.MARK_COLOURS[m];

start().catch(e => { console.error(e); $('wait').innerHTML = ''; const a = document.createElement('a'); a.href = '../'; a.textContent = t('back'); $('wait').append(t('failed') + ' ', a); });
/** For the try-outs, and for a builder looking about in the browser's console. */
window.atlas = { Q, get world() { return world; }, get mover() { return mover; }, get clock() { return world.clock; }, P, lens, painted, get camera() { return camera; }, get renderer() { return renderer; }, get last() { return last; }, get paint() { return paint; }, get ready() { return ready && world.waiting === 0; }, get still() { return still; }, smooth, get gliding() { return !!glide; }, setPaint(o) { Object.assign(paint, o); keepPaint(); redraw(); }, draw, what, words, goTo, redraw, link: linkTo };
