/* The page: the picture on the screen, the visitor's hands and keys, and the panels. The world itself is world.js.

   ANY VIEW BY LINK.  ?view=fly,196.5,34,18,20,-62,71      way, X, height, Z, heading, tilt, seconds
     way      walk, fly or soar
     X, Z     the place in world metres (X along the scroll, Z toward the painter); height of the eye in metres
              (a walker stands on whatever is there at that height, the bridge or the walkway under it; if nothing is, on the ground)
     heading  degrees: 0 looks into the picture, -90 along it to the left, 180 back toward the painter
     tilt     degrees: 0 level, -90 straight down
     seconds  after the painted moment, up to 600. The world is run there step by step and then held still.
   A link that is damaged opens the ordinary first view.
   `atlas.link()` in the page's console gives the link to what is on the screen. */
import * as THREE from 'three';
import { World, P, Q, lens, inside } from './world.js';
import { Mover, EYE } from './move.js';
import { kinds } from './kinds/index.js';
import * as painted from './looks/painted.js';
import { hang } from './looks/patterns.js';
import { addFigures } from './kinds/figure.js';
import { paintedAt } from './kinds/built.js';
import { inFront } from './in-front.js';
import { Before } from './before.js';
import { Smooth } from './smooth.js';
import { addLife } from './life/life.js';
import { addDoubtful } from './kinds/doubtful.js';
import { words, t, setLang, lang } from './words.js';
import { useBook, tidy, lead, cite, heading, translated } from './card.js';
import { roleZh } from './kinds/figure/crowd.js';

const $ = id => document.getElementById(id), stage = $('stage'), over = $('over'), TILES = '../tiles/painting/';
const asked = new URLSearchParams(location.search), less = matchMedia('(prefers-reduced-motion: reduce)');
let still = less.matches, world, mover, renderer, camera, dirty = 3, evidence = false, paint = null, side = 'painting', open = false, failed = false, asking = null, glide = null, here = 'bridge', spot = 0, ready = false, ratio = Math.min(devicePixelRatio || 1, 2), pace = 1;
const want = { ahead: 0, side: 0, turn: 0, climb: 0, tilt: 0, fast: false }, keys = new Set(), pad = { x: 0, y: 0 }, lift = { v: 0 };
const MISTS = { walk: [45, 190], fly: [70, 280], soar: [190, 560] };
const redraw = () => { dirty = Math.max(dirty, 2); };
const onlyPainting = () => !!paint && side === 'painting';      // the painting alone on the screen, nothing of the world
const byTouch = () => matchMedia('(pointer: coarse)').matches || document.body.classList.contains('touch');
const news = s => { $('news').textContent = ''; setTimeout(() => { $('news').textContent = s; }, 60); };      // for those who listen to the page
/** Until the world is drawn its controls are asleep: `open` turns true with the first whole picture. */
const wake = () => { for (const b of document.querySelectorAll('#bar button, #bar select, #lift button')) b.disabled = !open; };
const BUILT = ['bridge'], placeName = s => (BUILT.includes(s) ? t(s) : t('notBuilt').replace('{name}', t(s)));      // the stretches that are more than bare ground and plain blocks
const file = n => (window.first?.data['data/' + n] || fetch('data/' + n).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }));      // first.js has begun to fetch them

/* ---------- language ---------- */
setLang(document.documentElement.lang.startsWith('zh') ? 'zh' : 'en');      // index.html has settled it, before anything was drawn
function sayAll() {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'; document.title = t('title'); for (const p of document.querySelectorAll('#banner p')) p.append(' ', p.querySelector(lang === 'zh' ? '[lang=en]' : '[lang=zh-Hans]'));      // the banner says it in both languages, the reader's own first
  $('h1').textContent = t('title'); $('lang').textContent = lang === 'zh' ? 'English' : '中文'; $('lang').lang = lang === 'zh' ? 'en' : 'zh-Hans';
  stage.setAttribute('aria-label', t('stage'));
  $('ways').setAttribute('aria-label', t('ways')); $('ways').replaceChildren(...['walk', 'fly', 'soar'].map(m => { const b = document.createElement('button'); b.type = 'button'; b.dataset.way = m; b.textContent = t(m); b.onclick = () => setWay(m); return b; }));
  $('stretch').setAttribute('aria-label', t('stretch')); $('stretch').replaceChildren(...BUILT.map(s => new Option(t(s), s)), (() => { const g = document.createElement('optgroup'); g.label = t('notBuiltYet'); g.append(...P.ORDER.filter(s => !BUILT.includes(s)).map(s => new Option(t(s), s))); return g; })()); $('stretch').value = here;      // the closed list has room for a name; that a place is not built yet stands over its group
 
  $('sides').setAttribute('aria-label', t('sides')); $('sides').replaceChildren(...[['painting', 'sidePainting'], ['world', 'sideWorld']].map(([k, w]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.side = k; b.textContent = t(w); b.onclick = () => setSide(k); return b; }));
  $('help').setAttribute('aria-label', t('help')); $('evidence').textContent = t('evidence'); $('shares').setAttribute('aria-label', t('evidence')); $('moment').textContent = t('moment'); $('marks').textContent = t('marks');
  $('up').setAttribute('aria-label', t('up')); $('down').setAttribute('aria-label', t('down')); $('prev').textContent = t('prev'); $('next').textContent = t('next'); $('stillnote').textContent = t('still'); $('draghint').textContent = t('dragHint'); $('arrive').textContent = t('arrive'); $('ended').textContent = t('worldEnd');
  $('pace').setAttribute('aria-label', t('pace')); $('pace').replaceChildren(...[1, 3, 10].map(n => new Option(t('pace' + n), n))); $('pace').value = pace;
  if (failed) sayFailed(); else if (!open) sayWait();
  wake(); if (failed) return; if (!$('card').hidden && asking) showCard(); if (!$('helpbox').hidden) showHelp(); state(); if (evidence && open) showShares(); if (renderer) resize();
}
function sayFailed() { if (window.first) first.done = true;      // the counter of loading falls silent, whatever still comes in
  const a = document.createElement('a'); a.href = '../#at-' + here; a.textContent = t('back'); $('wait').replaceChildren(t('failed') + ' ', a); }
$('lang').onclick = () => { $('news').textContent = '';      // what was last said aloud was said in the other language
  setLang(lang === 'zh' ? 'en' : 'zh'); try { localStorage.setItem('river-atlas-lang', lang); } catch { /* fine */ } if (asked.has('lang')) { const u = new URL(location.href); u.searchParams.set('lang', lang); history.replaceState(history.state, '', u.pathname + u.search.replace(/%2C/gi, ',') + u.hash); }      // a link that asked for the other language must not bring it back
  sayAll(); if (open) news(t('nowLang')); };

/** Buttons and labels follow what is so. */
function state() {
  for (const b of $('ways').children) b.setAttribute('aria-pressed', String(!paint && mover && b.dataset.way === mover.mode));
  for (const b of $('sides').children) b.setAttribute('aria-pressed', String(b.dataset.side === side));
  const on = !!world && world.clock.running, shown = evidence && !onlyPainting();
  $('menu').textContent = t(document.body.classList.contains('menu') ? 'menuOff' : 'menu'); $('menu').setAttribute('aria-expanded', String(document.body.classList.contains('menu')));
  $('ways').hidden = !!paint; $('sides').hidden = !paint; $('painter').textContent = t(paint ? 'painterOff' : 'painter'); $('over').hidden = !onlyPainting();
  $('evidence').hidden = onlyPainting(); $('evidence').setAttribute('aria-pressed', String(evidence)); $('shares').hidden = !shown;
  $('time').hidden = still || !!paint; $('time').textContent = t(on ? 'pause' : 'time'); $('pace').hidden = still || !!paint || !on; $('moment').hidden = still || !!paint || !world || (!on && !world.clock.steps);
  document.body.classList.toggle('marked-up', shown && !folded); $('help').setAttribute('aria-expanded', String(!$('helpbox').hidden)); document.body.classList.toggle('carded', !$('card').hidden); document.body.classList.toggle('cardall', !$('card').hidden && $('card').classList.contains('all')); document.body.classList.toggle('cardlow', $('card').classList.contains('low')); document.body.classList.toggle('cardright', !$('card').hidden && $('card').classList.contains('right')); document.body.classList.toggle('helped', !$('helpbox').hidden); document.body.classList.toggle('meaning', !$('helpbox').hidden && helpKind === 'marks');
  $('prevnext').hidden = !still || !!paint; $('stillnote').hidden = !still || !open || !!paint || evidence || !$('card').hidden || !$('helpbox').hidden; document.body.classList.toggle('still', still); document.body.classList.toggle('paint', !!paint); $('draghint').hidden = dragged || !onlyPainting() || !byTouch() || !$('card').hidden || !$('helpbox').hidden; arrived(); barHeight(); legendHeight(); tellTime();
}
/** The stretch the visitor is in. What is built at the bridge reaches a little over its edges in the painting: as long as one is among it, one is at the bridge. */
let reach = null;
function whereAt() {
  if (!reach) { let a = 1e9, b = -1e9; for (const t of world.made.things) { const l = t.boat ? null : world.places.built(t); for (const q of t.parts) for (const f of q.faces) { const X = l ? l.point(f.p[0])[0] : f.p[0][0]; a = Math.min(a, X); b = Math.max(b, X); } } reach = [a - 3, b + 3]; }
  return mover.X > reach[0] && mover.X < reach[1] ? 'bridge' : P.stretchAt(Q.dotsOf(mover.X, mover.Z)[0]);
}
/** Whether someone just outside looks back at what is built, near enough to see it. */
function facesBuilt() { if (!reach || paint) return false; const d = mover.X < reach[0] ? reach[0] - mover.X : mover.X - reach[1]; return d < 45 && Math.sin(mover.yaw) * (mover.X < reach[0] ? 1 : -1) > .35; }
/** At the end of the world a walker is stopped (world.js, outward) while there is still ground to see. A line says so, for as long as they face that way: once stopped, it is
    the way last asked for that counts, turned with the eyes, so that it goes when they turn back. In the air it shows as soon as little of the world is left before the eyes (move.js, inView). */
let ended = false, went = [1, 0];
function atEnd() {
  if (!open || paint || still || glide) return false; if (mover.mode !== 'walk') return mover.atEdge(ended); if (want.ahead || want.side) went = [want.ahead, want.side]; else if (!ended) return false;
  const n = Math.hypot(...went), s = Math.sin(mover.yaw), c = Math.cos(mover.yaw), x = (s * went[0] + c * went[1]) / n, z = (-c * went[0] + s * went[1]) / n;
  if (world.outward(mover.X, mover.Z, x, z) < .2) return true; const q = Q.seenAt(mover.X + x * .4, 0, mover.Z + z * .4), out = q[0] < 40 || q[0] > P.PAINTING.w - 40; return out;      // the two ends of the scroll itself
}
function tellEnd() { const now = atEnd(); if (now === ended) return; ended = now; if (now) news(t('worldEnd')); state(); }
/** Where nothing is built yet a plain line says so, for as long as one is there. The way back opens the atlas at the same stretch. */
function arrived() { $('arrive').hidden = !open || BUILT.includes(here) || facesBuilt() || ended || onlyPainting() || !$('card').hidden || !$('helpbox').hidden ; $('ended').hidden = !ended || !$('card').hidden || !$('helpbox').hidden; if (!$('arrive').hidden || !$('ended').hidden) $('stillnote').hidden = true; $('back').href = '../#at-' + here; }
let told = '', dragged = false; try { dragged = !!localStorage.getItem('river-atlas-dragged'); } catch { /* fine */ }
function noteDrag() { if (dragged || !onlyPainting()) return; dragged = true; $('draghint').hidden = true; try { localStorage.setItem('river-atlas-dragged', '1'); } catch { /* fine */ } }
function tellTime() { const n = world ? Math.round(world.clock.t) : 0, s = !n ? t('atMoment') : n < 120 ? t('after').replace('{n}', n) : t('afterLong').replace('{m}', Math.floor(n / 60)).replace('{n}', n % 60); if (s !== told) { told = s; $('clock').textContent = s; } }

/* ---------- starting ---------- */
async function start() {
  if (window.first?.no3d) throw new Error('no 3D on this device'); if (window.first) first.words = () => t('loading'); sayAll(); const step = async part => { window.first?.build(part); await new Promise(q => setTimeout(q, 0)); };
  const [painter, ground, place] = await Promise.all(['painter', 'ground', 'place-bridge'].map(n => file(n + '.json')));
  renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: false, powerPreference: 'high-performance' });
  renderer.info.autoReset = false; renderer.setClearColor(mist, 1);
  await step(.1); world = new World({ painter, ground, place, look: painted, tiles: TILES, onLoad: redraw, renderer });
  const people = await file('figures-bridge.json'); addFigures(world, people, people.count);
  await step(.3); const [cards, walk] = await Promise.all(['behaviour-bridge', 'walk-bridge'].map(n => file(n + '.json'))); addLife(world, cards, walk); addDoubtful(world, people.doubtful); world.clearGround([...people.count.entries, ...people.doubtful].map(e => e.box).filter(Boolean)); world.setEdge(); world.built('bridge', ['people', 'person', 'animal']); useBook(await file('sources.json'), cards.because);
  await step(.5); mover = new Mover(world); camera = new THREE.PerspectiveCamera(60, 1, .12, 400);
  if (P.ORDER.includes(asked.get('at'))) here = asked.get('at');      // a place that is mistyped, or none at all, opens where the world is built
  goTo(here, 'walk'); world.clock.running = false; resize();      // the page opens on the painted moment, held; time runs when it is asked for
  state(); $('stretch').value = here;
  const v = asked.get('view'); if (v) await openView(v); else ready = true;
  requestAnimationFrame(frame);
}
/** What a link asks for, or null if any of it is missing or is no number. */
const LONGEST = 600;                                      // seconds: a link further on than this would take minutes to run to, and opens at the painted moment
function readView(v) {
  const [way, ...n] = v.split(','); if (!['walk', 'fly', 'soar'].includes(way) || n.length < 5 || n.slice(0, 6).some(q => !q.trim() || !Number.isFinite(Number(q)))) return null;
  const [X, Y, Z, head, tilt, s = 0] = n.map(Number), r = P.reach(); if (X < r.left - 40 || X > r.right + 40 || Math.abs(Z) > 300 || Y < -20 || Y > 400 || Math.abs(tilt) > 90) return null;
  return { way, X, Y, Z, yaw: head * Math.PI / 180, pitch: tilt * Math.PI / 180, seconds: s >= 0 && s <= LONGEST ? s : 0 };
}
/** Open exactly one view, time held: see the top of this file. */
async function openView(link) {
  const v = readView(link); if (!v) { ready = true; return; }
  const c = world.clock; c.running = false; c.paintedMoment(); const steps = Math.round(v.seconds * 30); for (let i = 0; i < steps;) { const end = performance.now() + 60; while (i < steps && performance.now() < end) { c.step(); i++; } await new Promise(q => setTimeout(q, 0)); }
  mover.put(v.way, { ...v, exactly: true });
  if (v.way === 'walk') stepOn(v.X, v.Z, v.Y - EYE);
  ready = true; state(); redraw();
}
/** Stand at the height the link tells: on the deck, not on the walkway or the bank beneath it. A link gives whole centimetres, and at the very edge of the deck that is enough to lie beside it: then the nearest place on it is meant. */
function stepOn(X, Z, floor) {
  for (const r of [0, .02, .05, .1, .2, .35]) for (let a = 0; a < (r ? 12 : 1); a++) { const x = X + r * Math.cos(a * Math.PI / 6), z = Z + r * Math.sin(a * Math.PI / 6), s = world.standAt(x, z, floor); if (Math.abs(s.Y - floor) < .28 && world.canStand(x, z, floor)) { mover.X = x; mover.Z = z; mover.floor = s.Y; mover.Y = s.Y + EYE; return true; } } return false;
}
function linkTo() { const m = mover, f = (q, k = 2) => +q.toFixed(k); return `${location.origin}${location.pathname}?view=${[m.mode, f(m.X), f(m.mode === 'walk' ? m.floor + EYE * m.size : m.Y), f(m.Z), f(m.yaw * 180 / Math.PI, 1), f(m.pitch * 180 / Math.PI, 1), Math.round(world.clock.t)]}`; }

/** Good places to stand by the bridge, with it in view and room ahead: [X, Z, heading in degrees]. The first is where the page opens. */
const SPOTS = [[224.7, 21.1, -48], [216, 16, -21], [208, 20, 10], [200, 20, 33], [188, 16, 61], [208, -12, 169], [220, -16, -155], [224, 24, -32]];
const INSIDE = 385;                                       // metres along: the drawn ground ends at 423 (looks/painted.js), and whoever is set down in the air has some of it on either hand
function placeOf(s, mode, n = 0) {
  if (s === 'bridge' && n) {
    const [X, Z, h] = SPOTS[n], yaw = h * Math.PI / 180; if (mode === 'walk') return { X, Z, yaw };
    if (mode === 'fly') return { X: X - 9 * Math.sin(yaw), Z: Z + 9 * Math.cos(yaw), yaw, Y: 12, pitch: -.36 }; const m = placeOf(s, mode); return { ...m, X: m.X + [0, -12, 10, -22, 18, -6][n % 6] };
  }
  const [a, b] = world.data.starts[s], [l, r] = P.STRETCHES[s];
  let from = a, to = b; if (n) { const x = r - (r - l) * [0, .5, .85][n]; from = [x, 1300]; to = [x - 900, 1150]; }
  const p = Q.spot(...from), q = Q.spot(...to), yaw = Math.atan2(q.X - p.X, -(q.Z - p.Z));
  if (mode === 'walk') return { X: p.X, Z: p.Z, yaw };
  if (mode === 'fly') { const X = s === 'bridge' ? p.X + 5 : Math.min(p.X + 5, Q.spot(r - 60, 1757).X), Z = Q.spot(from[0], 1757).Z + 5; return { X: Math.min(X, INSIDE), Z, yaw: Math.atan2(q.X - X, Z - q.Z), Y: 12, pitch: -.36 }; }      // not over the edge into the place before
  const m = Q.spot(from[0] - 900, 1757); return { X: Math.min(m.X, INSIDE), Z: m.Z + 20, yaw: -.12, Y: 58, pitch: -.98 };
}
function goTo(s, mode = mover.mode, n = 0) {
  if (open) news(`${t('nowPlace').replace('{name}', placeName(s))}${BUILT.includes(s) ? '' : ' ' + t('arrive')}`); here = s; spot = n; const put = () => { if (paint) { paint.cx = world.data.starts[s][0][0] - 300; keepPaint(); } else mover.put(mode, placeOf(s, mode, n)); redraw(); state(); };
  if (open && !still) veil(put); else put();
}
function veil(then) { for (const c of [stage, over]) { c.style.transition = 'opacity .22s'; c.style.opacity = 0; } setTimeout(() => { try { then(); } finally { dirty = 4; setTimeout(() => { stage.style.opacity = over.style.opacity = 1; }, 120); } }, 230); }      // whatever happens in between, the picture comes back

function setWay(m) {
  if (!open) return; if (paint) { leavePaint().then(() => setWay(m)); return; }
  if (m === mover.mode) { state(); return; }
  const from = mover.state(), s = { X: mover.X, Z: mover.Z, yaw: mover.yaw };
  if (m === 'soar') { s.yaw = clampAngle(mover.yaw) * .3; s.Z += 34; }
  const high = mover.mode === 'soar'; if (m === 'walk' && high) setDown(s); else { if (m === 'walk') s.Y = mover.Y; mover.put(m, s); if (m === 'walk') clearAhead(); } /* what is under the eye: move.js, settle */ if (!still) glide = { from, to: mover.state(), at: 0 }; redraw(); if (!$('helpbox').hidden) showHelp(); state(); news(t('nowWay').replace('{name}', t(m)));
}
/** For someone just set down on their feet: the way to face, nearest to the one given, with nothing built and nobody within
    CLEAR metres ahead, a little to each side and a little up and down. If people stand all round, only what is built counts;
    if that is all round too, they are set down at the nearest place where there is such a way. */
const CLEAR = 5.2;                                        // metres: five, and a little over
function clearAhead() {
  const yaw = mover.yaw, was = [mover.X, mover.Z], first = wayFrom(yaw); if (first.free || world.standAt(...was, mover.floor).on === 'bridge') { mover.yaw = first.yaw; return; }      // on the deck one stays where one came down
  for (let r = 1; r <= 12; r++) for (let a = 0; a < 8; a++) {
    const X = was[0] + r * Math.cos(a * Math.PI / 4), Z = was[1] + r * Math.sin(a * Math.PI / 4), s = world.standAt(X, Z, mover.floor); if (Math.abs(s.Y - mover.floor) > .9 || world.landing(X, Z) !== s.Y) continue; const f = mover.floor;
    mover.X = X; mover.Z = Z; mover.floor = s.Y; mover.Y = s.Y + EYE; const w = wayFrom(yaw); if (w.free) { mover.yaw = w.yaw; return; } mover.floor = f; mover.Y = f + EYE;
  }
  [mover.X, mover.Z] = was; mover.yaw = first.yaw;
}
/** Down from high above: on the ground the visitor was looking at, or as near to it as one can stand, with room ahead. Where the bridge is within SIGHT
    it is what they face, and it must be seen, not only be there: a small counting picture tells. Close by, the good places are tried first. */
const SIGHT = 42;                                         // metres
function setDown(s) {
  const d = Math.min(70, Math.max(0, (mover.Y - EYE) / Math.tan(Math.max(.35, -mover.pitch)))), at = { X: s.X + Math.sin(mover.yaw) * d, Z: s.Z - Math.cos(mover.yaw) * d, yaw: s.yaw }, span = world.decks.filter(k => !k.floor && k.e?.thing?.id === 'bridge-bridge' || k.e?.id === 'bridge-bridge-1').flatMap(k => k.d.map(q => [(q.n[0] + q.f[0]) / 2, (q.n[1] + q.f[1]) / 2])), far = (X, Z) => Math.min(...span.map(q => Math.hypot(q[0] - X, q[1] - Z)));
  mover.put('walk', at); const first = [mover.X, mover.Z], list = far(...first) < SIGHT + 20 ? [...SPOTS].sort((a, b) => Math.hypot(a[0] - at.X, a[1] - at.Z) - Math.hypot(b[0] - at.X, b[1] - at.Z)).slice(0, 5) : []; list.push(first); for (let r = 2; r <= 17; r += 3) for (let a = 0; a < 8; a++) list.push([first[0] + r * Math.cos(a * Math.PI / 4), first[1] + r * Math.sin(a * Math.PI / 4)]);
  let spare = null; for (const [X, Z] of list) {
    mover.put('walk', { X, Z, yaw: at.yaw }); if (!world.canStand(mover.X, mover.Z, mover.floor)) continue; const close = far(mover.X, mover.Z) < SIGHT, mid = span[span.length >> 1], aims = close ? [mid, span[0], span.at(-1)].map(q => Math.atan2(q[0] - mover.X, mover.Z - q[1])) : [at.yaw];
    for (const y of aims) { const w = wayFrom(y); if (!w.free || w.snug) break; mover.yaw = w.yaw; spare ||= { X: mover.X, Z: mover.Z, yaw: w.yaw }; if (!close || bridgeShows()) return; }
  }
  mover.put('walk', spare || at); if (!spare) clearAhead();
}
function bridgeShows() {
  world.prepare(look()); const w = 160, h = Math.max(40, Math.round(160 / shape())), px = world.count(renderer, camera, w, h); let n = 0; for (let i = 0; i < w * h; i++) { const e = world.entries[px[4 * i + 1] + 256 * px[4 * i + 2] - 1]; if (e && (e.thing?.id === 'bridge-bridge' || e.id === 'bridge-bridge-1')) n++; } return n > w * h * .008;
}
function wayFrom(yaw) {
  const o = [mover.X, mover.floor + EYE, mover.Z], near = [], R = CLEAR + .1;
  for (const part of world.parts) part.traverse(m => {      // every face of anything built, or grown, that comes within reach
    if (!m.isMesh || m.isInstancedMesh || m.geometry.isInstancedBufferGeometry || m.userData.cut) return; const a = m.geometry.attributes.position?.array, box = part.userData.box; if (!a || (box && box.distanceToPoint(eye.set(...o)) > R)) return; const ix = m.userData.pool ? null : m.geometry.index?.array, n = ix ? ix.length : a.length / 3;
    for (let i = 0; i < n; i += 3) { const t = []; for (let k = 0; k < 3; k++) { const v = 3 * (ix ? ix[i + k] : i + k); t.push(a[v] - o[0], a[v + 1] - o[1], a[v + 2] - o[2]); } if (Math.min(t[0], t[3], t[6]) < R && Math.max(t[0], t[3], t[6]) > -R && Math.min(t[2], t[5], t[8]) < R && Math.max(t[2], t[5], t[8]) > -R && Math.min(t[1], t[4], t[7]) < 1.2 && Math.max(t[1], t[4], t[7]) > -1.2) near.push(t); }
  });
  const hit = (d, t) => {                                 // how far along d the face t is met
    const e = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], f = [t[6] - t[0], t[7] - t[1], t[8] - t[2]], p = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2]; if (Math.abs(det) < 1e-9) return 1e9;
    const u = -(t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) / det; if (u < 0 || u > 1) return 1e9; const q = [-t[1] * e[2] + t[2] * e[1], -t[2] * e[0] + t[0] * e[2], -t[0] * e[1] + t[1] * e[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (v < 0 || u + v > 1) return 1e9; const s = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; return s > 0 ? s : 1e9; };
  const people = world.figures.list.filter(f => Math.abs(f.Y - mover.floor) < 2).map(f => [f.X - o[0], f.Z - o[2]]).filter(q => Math.hypot(...q) < CLEAR);
  const room = y => { let least = 1e9; for (const a of [0, -.05, .05, -.1, .1, -.15, .15, -.2, .2, -.28, .28]) for (const b of [0, -.14, .14, .22]) { const d = [Math.sin(y + a) * Math.cos(b), Math.sin(b), -Math.cos(y + a) * Math.cos(b)]; for (const t of near) least = Math.min(least, hit(d, t)); } return least; }, crowded = y => [0, -.2, .2].some(a => { const x = Math.sin(y + a), z = -Math.cos(y + a); return people.some(q => q[0] * x + q[1] * z > 0 && Math.abs(q[0] * z - q[1] * x) < .4); });
  const ways = Array.from({ length: 72 }, (_, i) => yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 36), rooms = ways.map(room), free = ways.filter((_, i) => rooms[i] >= CLEAR); return { free: free.length > 0, snug: Math.min(...rooms) < .9, yaw: free.find(y => !crowded(y)) ?? free[0] ?? ways[rooms.indexOf(Math.max(...rooms))] };
}
const clampAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- the painter's view ---------- */
/* The painting itself, alone; or, by one switch, the world drawn as he would lay it out. Never one over the other. Time is
   held at the painted moment. The visitor's own place in the world is not touched, so that leaving is coming back to it. */
function enterPaint() {
  if (glide) { Object.assign(mover, { X: glide.to.X, Y: glide.to.Y, Z: glide.to.Z, yaw: glide.to.yaw, pitch: glide.to.pitch, floor: glide.to.floor }); glide = null; }
  halt(); $('card').hidden = true; world.clock.running = false; const moment = world.clock.steps;
  const go = () => { if (paint) return; const kept = moment ? world.life.keep() : null; if (moment) world.clock.paintedMoment(); const x = Q.dotsOf(mover.X, mover.Z)[0], ahead = mover.mode === 'walk' ? Math.sin(mover.yaw) * 700 : 0; paint = { cx: x + ahead, cy: 878, h: 1757, kept }; side = 'painting'; keepPaint(); if (!$('helpbox').hidden) showHelp(); state(); redraw(); news(t('nowPainting')); };
  if (still) go(); else veil(go);
}
function halt() { mover.v = { ahead: 0, side: 0, climb: 0 }; mover.w = { turn: 0, tilt: 0 }; mover.look = { yaw: 0, pitch: 0 }; }
/** Back to the place, which was never left, and to the moment: where time had run, the world was put by on the way in (life/keep.js) and is
    set back as it was, at once. A visitor who has meanwhile asked for less movement stays at the painted moment. */
async function leavePaint() {
  $('card').hidden = true; if (paint.kept && !still) world.life.back(paint.kept);
  paint = null; halt(); if (!$('helpbox').hidden) showHelp(); redraw(); state(); news(t('nowLeft')); if (document.activeElement === document.body) $('painter').focus({ preventScroll: true });
}
const sayWait = () => { $('wait').textContent = `${t('loading')} ${Math.floor((window.first?.part || 0) * 100)}%`; };
function setSide(s) { if (!open || !paint || s === side) return; side = s; $('card').hidden = true; state(); sharesDue = 0; redraw(); news(t(s === 'world' ? 'nowSide' : 'nowPainting')); if (evidence && s === 'world') showShares(); }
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
$('painter').onclick = () => { if (open) paint ? leavePaint() : enterPaint(); };

/* ---------- each picture ---------- */
function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); over.width = w * ratio; over.height = h * ratio; if (paint) keepPaint(); redraw(); }
new ResizeObserver(() => { if (renderer && !failed) resize(); }).observe(stage);
/** The panels stand clear of the controls (--bar). The pad and the arrows stand clear of as many rows as the controls can ever take
    here (--most), so that they stay where the thumb has found them when time starts. */
function barHeight() {
  const card = $('card'); if (!card.hidden) { document.documentElement.style.setProperty('--card', card.offsetHeight + 'px'); }      // with a card open the one button that stays stands right beside it
  const bar = $('bar'), h = bar.offsetHeight; if (h) document.documentElement.style.setProperty('--bar', h + 'px'); if (!h || paint || still || !$('card').hidden) return;
  const was = ['pace', 'moment'].map(i => $(i).hidden), word = $('time').textContent, clock = $('clock').textContent; let most = 0; $('pace').hidden = $('moment').hidden = false; for (const w of ['time', 'pause']) { $('time').textContent = t(w); most = Math.max(most, bar.offsetHeight); }
  $('time').textContent = word; $('clock').textContent = clock; ['pace', 'moment'].forEach((i, n) => { $(i).hidden = was[n]; }); document.documentElement.style.setProperty('--most', most + 'px');
}
addEventListener('resize', () => barHeight()); new ResizeObserver(() => { const h = $('bar').offsetHeight; if (h) document.documentElement.style.setProperty('--bar', h + 'px'); }).observe($('bar')); new ResizeObserver(() => barHeight()).observe($('card'));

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
  lens.uLensOn.value = 0; s.uGrain.value = mover.mode === 'walk' ? mover.size : 0; camera.aspect = w / h; mover.aim(camera, lensFor(w, h)); eye.copy(camera.position); s.uEye.value.copy(eye); s.uMistFar.value.set(...MISTS[mover.mode]); hang(s, camera);
  frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const far = MISTS[mover.mode][1], per = 2 * Math.tan(camera.fov * Math.PI / 360) / (h * ratio);
  const cells = (d, box) => {                              // a thing standing where it was painted, or one that has moved: judged by where it is now
    const out = [], still = d.x1 - d.x0 > 600; if (!still) return [[d, level(Math.max(.4, box.distanceToPoint(eye)) * per * 82)]];
    for (let x = Math.max(0, Math.floor(d.x0 / 512)) * 512; x < Math.min(d.x1, P.PAINTING.w); x += 512) for (let y = 0; y < P.PAINTING.h; y += 512) { const a = Q.spot(x, y), c = Q.spot(x + 512, y + 700); cell.min.set(a.X - 3, 0, a.Z - 3); cell.max.set(c.X + 3, 7, c.Z + 3); if (cell.distanceToPoint(eye) < far && frustum.intersectsBox(cell)) out.push([{ x0: x, x1: x + 511, y0: y, y1: y + 511 }, level(Math.max(.4, cell.distanceToPoint(eye)) * per * 82)]); }
    return out; };
  return { eye, cells, dotsOf: boxDots, sees: box => box.distanceToPoint(eye) < far && frustum.intersectsBox(box), dotsPerPixel: box => Math.max(.4, box.distanceToPoint(eye)) * per * 88 };
}
function draw() {
  painted.shared.uShow.value = evidence ? 1 : 0; const v = look(); world.prepare(v); renderer.info.reset(); if (onlyPainting()) { renderer.setClearColor(mist, 1); renderer.clear(); } else smooth.render(renderer, world.scene, camera, mist); last = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  if (onlyPainting()) { const g = over.getContext('2d'); g.clearRect(0, 0, over.width, over.height); drawPainting(g, paintBox(), over.width, over.height); }
}
const smooth = new Smooth(), mist = new THREE.Color(painted.MIST); let before = 0, last = {}, slow = 0, sharesDue = 0, drew = false, begun = 0, most = 0;
function frame(now) {
  requestAnimationFrame(frame); const gap = (now - before) / 1000, dt = Math.min(.1, gap || 0), ran = drew; before = now; drew = false; if (!ready || document.hidden) return; begun ||= now;
  if (!still) {
    for (let i = 0, end = performance.now() + 24; i < pace && performance.now() < end; i++) world.clock.tick(dt); hands();      // a slow machine falls behind; it never takes a different path
    if (glide && (want.ahead || want.side || want.turn || want.climb || want.tilt || touches.size)) glide = null;      // the visitor's own hands come first
    if (glide) { glide.at = Math.min(1, glide.at + dt / 1.5); const e = glide.at * glide.at * (3 - 2 * glide.at), f = glide.from, o = glide.to, m = (a, b) => a + (b - a) * e; mover.X = m(f.X, o.X); mover.Y = m(f.Y, o.Y); mover.Z = m(f.Z, o.Z); mover.yaw = m(f.yaw, f.yaw + clampAngle(o.yaw - f.yaw)); mover.pitch = m(f.pitch, o.pitch); if (glide.at === 1) { mover.floor = o.floor; glide = null; } redraw(); }
    else if (paint) { if (want.ahead || want.side || want.turn || want.climb) { const v = paint.h * .8 * dt; paint.cx += (want.turn + want.side) * v; paint.cy -= want.ahead * v; paint.h *= 1 - want.climb * dt; keepPaint(); redraw(); } }
    else { const a = [mover.X, mover.Y, mover.Z, mover.yaw, mover.pitch]; mover.step(dt, want); if (Math.abs(mover.X - a[0]) + Math.abs(mover.Y - a[1]) + Math.abs(mover.Z - a[2]) > 1e-4 || Math.abs(mover.yaw - a[3]) + Math.abs(mover.pitch - a[4]) > 1e-5) redraw(); }
    if (world.clock.running) redraw(); tellTime(); tellEnd();
  }
  const s = paint ? here : whereAt(); if (s !== $('stretch').value && document.activeElement !== $('stretch')) { here = s; $('stretch').value = s; state(); } else if (!paint && !BUILT.includes(here) && facesBuilt() === !$('arrive').hidden) state();
  if (dirty > 0 || world.waiting) {
    const moved = dirty > 0; dirty = Math.max(0, dirty - 1); if (ran && !world.waiting && !evidence && smooth.note(gap)) redraw(); draw(); drew = !world.waiting;
    if (!open) { most = Math.max(most, world.waiting); window.first?.build(.6 + .35 * (most ? 1 - world.waiting / most : 1)); }
    if (!open && (world.waiting === 0 || now - begun > 40000)) { begun = 0; open = true; if (window.first) first.done = true; pad.x = pad.y = lift.v = 0; keys.clear(); wake(); state(); }      // 40 s: a piece that never comes must not keep the door shut
    if (!$('wait').hidden && open) { $('wait').style.opacity = 0; setTimeout(() => { $('wait').hidden = true; }, 850); }
    if (evidence && !onlyPainting() && moved && now > sharesDue) { sharesDue = now + 700; showShares(); }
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
  if (!open || e.ctrlKey || e.metaKey || e.altKey) return; const on = e.target.tagName; if (e.key === 'Escape') { closeAll(); stage.focus(); return; }
  if (on === 'SELECT' || on === 'INPUT') return;
  if (on !== 'BUTTON' && on !== 'A' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); ask(stage.clientWidth / 2, stage.clientHeight / 2); return; }
  const act = { Digit1: () => setWay('walk'), Digit2: () => setWay('fly'), Digit3: () => setWay('soar'), KeyP: () => $('painter').click(), KeyV: () => { if (!onlyPainting()) $('evidence').click(); }, Digit0: () => $('moment').click() }[e.code];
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
  if (touches.size === 2) { if (!open) return; const g = gap(); if (paint) { paint.h *= spread / g; keepPaint(); redraw(); } else if (!still && mover.mode !== 'walk') mover.v.climb += (spread - g) * .05; spread = g; return; }
  if (pressed) pressed.far += Math.hypot(dx, dy); if (pressed && pressed.far < 6) return; if (!open) return;
  if (paint) { const k = paint.h / stage.clientHeight; noteDrag(); paint.cx -= dx * k; paint.cy -= dy * k; keepPaint(); redraw(); }
  else if (!still) mover.drag(-dx * .0042, dy * .0036);
});
const upAt = e => { const was = pressed; touches.delete(e.pointerId); pressed = null; if (e.type === 'pointerup' && was && was.far < 6 && e.timeStamp - was.at < 700 && open) ask(e.offsetX, e.offsetY); };
stage.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });      // a finger's tap is done with at pointerup; the click a browser sends after it would press whatever has just opened under the finger
stage.addEventListener('pointerup', upAt); stage.addEventListener('pointercancel', upAt);
stage.addEventListener('wheel', e => { e.preventDefault(); if (!open) return; const d = Math.max(-1, Math.min(1, e.deltaY / 100)); if (paint) { paint.h *= 1 + d * .12; keepPaint(); redraw(); } else if (!still) { if (mover.mode === 'walk') mover.drag(0, -d * .06); else mover.v.climb += d * 5; } }, { passive: false });

const padEl = $('pad'), knob = padEl.firstElementChild;
const padMove = e => { if (!open) return; const r = padEl.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), n = Math.max(1, Math.hypot(x, y)); pad.x = Math.abs(x / n) < .12 ? 0 : x / n; pad.y = Math.abs(y / n) < .12 ? 0 : y / n; knob.style.transform = `translate(${x / n * 36}px, ${y / n * 36}px)`; };
padEl.addEventListener('pointerdown', e => { padEl.setPointerCapture(e.pointerId); padMove(e); }); padEl.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') padMove(e); });
for (const n of ['pointerup', 'pointercancel']) padEl.addEventListener(n, () => { pad.x = pad.y = 0; knob.style.transform = ''; });
/* The arrows go on for as long as they are held. A short tap, a key or a screen reader's press gives one step of a third of a second or so. */
let letGo = 0; const STEP = 450;
for (const [b, v] of [['up', 1], ['down', -1]]) {
  let since = 0; const step = ms => { lift.v = v; clearTimeout(letGo); letGo = setTimeout(() => { lift.v = 0; }, ms); };
  $(b).addEventListener('pointerdown', () => { if (!open) return; clearTimeout(letGo); since = performance.now(); lift.v = v; });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $(b).addEventListener(n, () => { if (!since) return; const held = performance.now() - since; since = 0; if (held < STEP) step(STEP - held); else lift.v = 0; });
  $(b).addEventListener('click', e => { if (open && e.detail === 0) step(STEP); });
}

/* ---------- a still world, stepped through ---------- */
/** From view to view, round what is built: never into an empty street. From a place not built yet it leads back to the bridge. */
function turnPage(d) { if (!open) return; const n = BUILT.includes(here) ? (spot + d + SPOTS.length) % SPOTS.length : 0; $('card').hidden = true; goTo('bridge', mover.mode, n); $('stretch').value = here; }
$('next').onclick = () => turnPage(1); $('prev').onclick = () => turnPage(-1);
less.addEventListener('change', () => { still = less.matches; if (still && world) { world.clock.running = false; world.clock.paintedMoment(); glide = null; keys.clear(); } state(); redraw(); });

/* ---------- controls ---------- */
$('stretch').onchange = () => { if (open) goTo($('stretch').value); };
$('time').onclick = () => { if (!open || paint || still) return; world.clock.running = !world.clock.running; news(t(world.clock.running ? 'nowRuns' : 'nowHeld')); state(); };
$('pace').onchange = () => { pace = +$('pace').value; };
$('moment').onclick = () => { if (!open) return; world.clock.running = false; world.clock.paintedMoment(); redraw(); const had = document.activeElement === $('moment') || document.activeElement === document.body; state(); if (had) $('time').focus({ preventScroll: true }); news(t('nowMoment')); };
$('evidence').onclick = () => { if (!open || onlyPainting()) return; evidence = !evidence; dirty = 3; sharesDue = 0; if (evidence) { folded ??= innerWidth < 600 || innerHeight < 500; showShares(); news(`${t('evidence')}. ${t('evidenceNote')}: ${sharesTold}. ${edgeLine()}`); } state(); };
function small(most = 480) { const w = stage.clientWidth, h = stage.clientHeight, k = Math.min(1, most / Math.max(w, h)); return [Math.round(w * k), Math.round(h * k)]; }
/** What the edge of a part too thin for a pattern says (looks/patterns.js). The marks' names are taken from words.js, so they cannot drift. */
const edgeLine = () => ['documented', 'reading', 'uncertain', 'disagree'].reduce((s, m) => s.replace(`{${m}}`, t(m)), t('edge'));
let helpKind = 'help', folded = null;                                        // the list of marks: folded from the start on a small screen, and after that as the visitor left it
let sharesTold = '';                                       // the shares in words, to be read out also when the list is folded
function showShares() {
  world.prepare(look()); const s = world.shares(renderer, camera, ...small()); redraw(); if (!s) return;
  const ul = document.createElement('ul'); for (const m of painted.MARKS.slice(1)) { const li = document.createElement('li'), i = document.createElement('i'), n = document.createElement('span'), b = document.createElement('b'); i.className = 'sw ' + m; i.style.backgroundColor = painted.MARK_COLOURS[m]; n.textContent = t(m); b.textContent = ' ' + s[m] + '% '; b.dataset.mark = m; li.append(i, n, b); ul.append(li); }
  sharesTold = [...ul.children].map(q => q.textContent.trim()).join('; ');
  const p = document.createElement('p'); p.textContent = t('evidenceNote'); const e = document.createElement('p'); e.className = 'edge'; e.textContent = edgeLine(); const k = document.createElement('button'); k.type = 'button'; k.className = folded ? 'key' : 'key close'; k.id = 'key'; k.textContent = folded ? t('key') : '×'; k.setAttribute('aria-expanded', String(!folded)); k.setAttribute('aria-label', t(folded ? 'key' : 'keyOff')); k.onclick = () => { folded = !folded; showShares(); state(); $('key').focus({ preventScroll: true }); };      // folded, it leaves the whole picture to look at, still in its marks
  const had = document.activeElement?.id === 'key'; $('shares').replaceChildren(...(folded ? [k] : [p, ul, e, marksButton(), k])); $('shares').classList.toggle('folded', folded); if (had) k.focus({ preventScroll: true }); legendHeight();
}
/** A line at the top of the picture stands clear of the list of marks (--key). Where the open list needs the room of the pad and the arrows, or of
    the buttons, these step aside until it is folded: it never lies over something to press. */
function legendHeight() {
  const box = $('shares'), body = document.body.classList; body.remove('nopad', 'nobar'); const shown = box.checkVisibility(); document.documentElement.style.setProperty('--key', (shown ? box.offsetHeight + 10 : 0) + 'px'); if (!shown || folded) return;
  const k = box.getBoundingClientRect(), under = l => [...document.querySelectorAll(l)].some(e => { if (!e.checkVisibility()) return false; const r = e.getBoundingClientRect(); return r.left < k.right + 4 && k.left < r.right + 4 && r.top < k.bottom + 4 && k.top < r.bottom + 4; }); body.toggle('nopad', under('#pad, #lift button')); body.toggle('nobar', under('#bar button, #bar select, #clock'));
}
addEventListener('resize', () => { if (open) legendHeight(); });
function closeAll() { $('card').hidden = $('helpbox').hidden = true; state(); }
function panel(box, title) { box.replaceChildren(); const h = document.createElement('h2'); h.textContent = title; h.id = box.id + '-title'; box.setAttribute('aria-labelledby', h.id); const c = document.createElement('button'); c.className = 'close'; c.type = 'button'; c.textContent = '×'; c.setAttribute('aria-label', t('close')); c.onclick = () => { box.hidden = true; state(); stage.focus(); }; box.append(h, c); }
/** The help for this screen, this way of moving and this moment: a few lines, and only what works now. */
function helpLines() {
  const m = mover.mode;
  if (byTouch()) {
    if (paint) return [still ? 'hPanStill' : 'hPan', 'hSides', 'hTap', 'hEvidence', still ? 'hStill' : 'hHeld', 'hLeave'];
    return still ? ['hStep', 'hTap', 'hEvidence', 'hPainter', 'hStill'] : ['hPad', m === 'walk' ? 'hHead' : 'hRise', 'hTap', 'hEvidence', 'hTime', 'hPainter'];
  }
  if (paint) return [still ? 'kPanStill' : 'kPan', 'hSides', 'kAskStill', 'hEvidence', still ? 'hStill' : 'hHeld', 'kLeave'];
  if (still) return ['kStep', 'kAskStill', 'kOtherStill', 'hEvidence', 'hPainter', 'hStill'];
  return [...{ walk: ['kWalk', 'kWalkUp'], fly: ['kFly', 'kUp'], soar: ['kSoar', 'kUp'] }[m], 'kAsk', 'kOther', 'hEvidence', 'hTime'];
}
/** What each of the five marks means: one tap from the help and from an opened card. */
function showMarks() { helpKind = 'marks'; showHelp(); $('helpbox').focus(); $('helpbox').scrollTop = 0; news(`${t('marksTitle')}. ${painted.MARKS.slice(1).map(m => `${t(m)}: ${t(m + 'Means')}`).join(' ')}`); }
function marksButton() { const b = document.createElement('button'); b.type = 'button'; b.className = 'marksopen'; b.textContent = t('marks'); b.setAttribute('aria-label', t('marksTitle')); b.onclick = showMarks; return b; }
$('marks').onclick = () => { if (open) showMarks(); };
function showHelp() {
  const box = $('helpbox'), marks = helpKind === 'marks'; panel(box, t(marks ? 'marksTitle' : 'help')); const ul = document.createElement('ul'); ul.className = marks ? 'means' : '';
  if (marks) for (const m of painted.MARKS.slice(1)) { const li = document.createElement('li'); li.append(badge(m), t(m + 'Means')); ul.append(li); } else for (const k of helpLines()) { const li = document.createElement('li'); li.textContent = t(k); ul.append(li); }
  if (!marks) { const b = marksButton(); b.classList.add('beside'); box.append(b); }
  const who = document.createElement('p'); who.className = 'who'; who.textContent = t('whoHelp'); box.append(ul, who); box.hidden = false; $('card').hidden = true; state();
}
$('menu').onclick = () => { if (!open) return; document.body.classList.toggle('menu'); $('bar').scrollTop = 0; state(); };
/* On the smallest screens the controls lie under one button. Whoever chooses one of them wants to see what it did. */
const menuDone = e => { if (e.target.closest('.row') && document.body.classList.contains('menu')) { document.body.classList.remove('menu'); state(); $('menu').focus({ preventScroll: true }); } }; $('bar').addEventListener('click', e => { if (e.target.closest('button')) menuDone(e); }); $('bar').addEventListener('change', menuDone);
$('help').onclick = () => { if (!open) return; if ($('helpbox').hidden) { helpKind = 'help'; showHelp(); $('helpbox').focus(); } else closeAll(); };

/* ---------- asking what a thing is ---------- */
const area = o => { let s = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s); };
/** On the painting itself nothing has moved: a tap finds what he painted at that dot. First a painted head. Then the counting picture taken from his side, where every thing stands where he drew it and what lies
    behind another does not answer; but a body only within the box he painted it in, and a built thing only where he drew it himself (kinds/built.js, paintedAt): what we added is not his. Then what has only an outline traced from the painting; then the ground, or the river.
    Last, in-front.js holds that answer against the painting's own outlines: what he drew in front answers before what lies behind it.
    (The outline a built thing carries will not do for this: it is only the box round the whole of it, and the box round the bridge holds the river too.) */
function whatPainted(sx, sy) {
  const b = paintBox(), dot = [b.x0 + (b.x1 - b.x0) * sx / stage.clientWidth, b.y0 + (b.y1 - b.y0) * sy / stage.clientHeight]; if (dot[0] < 0 || dot[0] > P.PAINTING.w || dot[1] < 0 || dot[1] > P.PAINTING.h) return { mark: 'uncertain', dot, off: true };
  const v = look(); world.prepare(v); const [w, h] = small(1600), px = world.count(renderer, camera, w, h); redraw(); let e = null, best = 9;
  for (const q of world.entries) if (q.kind === 'figure' && q.count?.head && !q.count.head_hidden) { const d = Math.hypot(q.count.head[0] - dot[0], q.count.head[1] - dot[1]); if (d < best) { best = d; e = q; } }
  const head = !!e, x = Math.min(w - 1, Math.floor(sx / stage.clientWidth * w)), y = Math.min(h - 1, Math.floor((1 - sy / stage.clientHeight) * h)), his = q => { if (q.kind === 'built') return !!paintedAt(dot, q.thing); if (q.kind !== 'figure') return true; const [p, , r] = q.shape; return dot[0] > p[0] - 4 && dot[0] < r[0] + 4 && dot[1] > p[1] - 4 && dot[1] < r[1] + 4; };
  if (!e) { best = 17; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = x + i, Y = y + j, d = i * i + j * j, k = 4 * (Y * w + X); if (d >= best || X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = world.entries[px[k + 1] + 256 * px[k + 2] - 1]; if (q && kinds[q.kind] && !['cover', 'shade'].includes(q.kind) && his(q)) { best = d; e = q; } } }      // a finger just beside a thin thing means the thing
  if (!e) { const p = paintedAt(dot); if (p) e = world.byId.get(p.id); }
  if (!e || !['built', 'figure', 'doubtful'].includes(e.kind)) e = world.entries.filter(q => kinds[q.kind] && !['cover', 'shade', 'built', 'figure', 'doubtful'].includes(q.kind) && !world.made.replaced.has(q.id)).map(q => ({ q, o: q.shape || q.footprint })).filter(q => q.o?.length > 2 && inside(q.o, ...dot)).sort((p, q) => area(p.o) - area(q.o))[0]?.q || e;      // where only plain blocks stand, their heights are guessed and they hide one another wrongly: there the outline traced from the painting tells, the smallest first
  if (!head) e = inFront(world, dot, e);      // where our shapes and his strokes part, the painting itself has the last word (in-front.js)
  if (e) return { e, mark: 'seen', dot, painting: true }; const g = P.toGround(...dot); return { e: world.groundEntry(dot[0], dot[1], g.on === 'water'), mark: 'seen', dot, ground: true, painting: true };
}
let standing = null;                                       // what stands before a spot in the painting (before.js): put together at the first tap on the ground
function what(sx, sy) {                                   // read the counting picture under the finger
  if (onlyPainting()) return whatPainted(sx, sy);
  const v = look(); world.prepare(v); const [w, h] = small(1600), px = world.count(renderer, camera, w, h); redraw();
  const x = Math.min(w - 1, Math.floor(sx / stage.clientWidth * w)), y = Math.min(h - 1, Math.floor((1 - sy / stage.clientHeight) * h)); let i = 4 * (y * w + x);
  if (!px[i + 1] && !px[i + 2]) { let best = 17; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const X = x + a, Y = y + b, d = a * a + b * b, k = 4 * (Y * w + X); if (d < best && X >= 0 && Y >= 0 && X < w && Y < h && (px[k + 1] || px[k + 2])) { best = d; i = k; } } }      // a finger just beside a thin thing means the thing
  const mark = painted.MARKS[px[i]], number = px[i + 1] + 256 * px[i + 2];
  const shade = world.entries[number - 1]?.kind === 'shade' ? world.entries[number - 1] : null;      // it has no place of its own: it is asked about where the finger is
  if (number && !shade) { const e = world.entries[number - 1]; const s = e.shape || e.footprint || e.line || e.outline, m = s ? s.reduce((a, p) => [a[0] + p[0] / s.length, a[1] + p[1] / s.length], [0, 0]) : e.at; return { e, mark, dot: m }; }
  let dot;
  if (paint) { const b = paintBox(); dot = [b.x0 + (b.x1 - b.x0) * sx / stage.clientWidth, b.y0 + (b.y1 - b.y0) * sy / stage.clientHeight]; }
  else { corner.set(sx / stage.clientWidth * 2 - 1, 1 - sy / stage.clientHeight * 2, .5).unproject(camera).sub(eye).normalize(); if (corner.y > -1e-3) return { mark: 'none', sky: true }; const hit = Y => { const k = (Y - eye.y) / corner.y; return [eye.x + corner.x * k, Y, eye.z + corner.z * k]; }; let q = hit(0); if (Q.groundAt(q[0], q[2]).on === 'water') q = hit(P.waterLevel()); dot = Q.seenAt(...q); }
  if (mark === 'none' || dot[0] < 0 || dot[0] > P.PAINTING.w || dot[1] < 0 || dot[1] > P.PAINTING.h) return { mark: 'uncertain', dot, off: true };
  if (shade) return { e: shade, mark, dot }; const wet = P.toGround(...dot).on === 'water', before = (standing ||= new Before(world.entries, world.made.things)).at(dot);      // the surface that lies here is ours or his: what is told is whether he left the spot open
  return { e: world.groundEntry(dot[0], dot[1], wet), mark: before ? 'reading' : 'seen', dot, ground: true, wet, before };
}
function ask(sx, sy) { asking = { a: what(sx, sy), x: sx, y: sy, all: false }; $('helpbox').hidden = true; showCard(); if (document.activeElement === stage) $('card').focus({ preventScroll: true }); }
/** 十分之六, not 十分之6. */
const zhNumber = n => { const D = '〇一二三四五六七八九', t = Math.floor(n / 10); return (t > 1 ? D[t] : '') + (t ? '十' : '') + (n % 10 || !t ? D[n % 10] : ''); };
const COVERED = /\b(hidden|hides?|covers?|out of sight|not seen|nobody can see)\b/i;
/** What a thing is, seen from the spot that was tapped: ground "left bare" is not called so where something stands before it. */
const seenFrom = a => a.ground && a.mark === 'reading' && a.e.kind === 'land' ? { ...a.e, about: null } : a.e;
/** Everything there is to say of what was tapped, in order, in the words of card.js. */
function everything(a) {
  const e = a.e, list = [], line = (mark, [en, zh]) => list.push({ mark, en, zh }); if (a.sky) { line('seen', words.skySay); return tidy(null, list); } if (a.off || a.mark === 'none' || !e) { line('uncertain', words.bareSay); return tidy(null, list); }
  const hid = a.ground && a.mark === 'reading';      // in the painting something stands before the very spot that was tapped: then nothing here says that the spot is seen, or bare
  if (hid) line('reading', words[a.wet ? 'hiddenWater' : 'hidden'].map((w, i) => w.replace('{thing}', (words[a.before] || words.other)[i]))); if (!hid || e.mark !== 'seen') for (const s of world.life.says(e, kinds[e.kind].says(e, a.mark))) list.push(s);      // first what the thing is; what covers it, and what its silk is, come after
  if (a.ground && !a.painting && !hid && e.mark !== 'seen' && !COVERED.test(list.map(l => l.en).join(' ') + (e.about?.en || ''))) line(a.mark, words.brush); if (a.ground && !paint && mover.mode === 'walk') line('reading', words.grain);
  if (e.kind === 'shade') return tidy(e, list);
  const foot = a.ground ? a.dot : e.at || (e.footprint && e.footprint[0]), how = foot && P.localSize(...foot); if (how && Math.abs(how - 1) > .15) { const n = Math.round(how < 1 ? how * 10 : (how - 1) * 10); line('reading', (how < 1 ? words.smaller : words.larger).map((w, i) => w.replace('{n}', i ? zhNumber(n) : n))); }
  const far = a.ground ? 0 : world.places.moved(e); if (far > .5) line('reading', words.shifted.map(w => w.replace('{n}', far.toFixed(1))));
  return tidy(e, list);
}
const make = (tag, cls, text) => { const q = document.createElement(tag); if (cls) q.className = cls; if (text) q.textContent = text; return q; };
function badge(m, of) { const s = make('span', 'mark'), i = make('i', 'sw ' + m); i.style.backgroundColor = painted.MARK_COLOURS[m]; s.append(i, t(m)); if (!of) return s; const both = make('span', 'marked'); both.append(s, make('span', 'of', ' ' + of)); return both; }
/** The painting's own detail of a thing, drawn from the atlas's tiles. Never a thin slip: a little of what lies round it is kept. */
function detail(a) {
  const e = a.e, pts = a.ground || !(e.shape || e.footprint) ? null : e.shape || e.footprint, xs = pts && pts.map(p => p[0]), ys = pts && pts.map(p => p[1]), W = P.PAINTING.w, H = P.PAINTING.h;
  const b = pts ? { x0: Math.min(...xs) - 30, x1: Math.max(...xs) + 30, y0: Math.min(...ys) - 30, y1: Math.max(...ys) + 30 } : { x0: a.dot[0] - 230, x1: a.dot[0] + 230, y0: a.dot[1] - 170, y1: a.dot[1] + 170 };
  let w = Math.max(b.x1 - b.x0, 170), h = Math.min(H, Math.max(b.y1 - b.y0, 150)); if (w < h) w = h; if (w > h * 1.8) { h = Math.min(H, w / 1.8); } const cx = Math.min(W - w / 2, Math.max(w / 2, (b.x0 + b.x1) / 2)), cy = Math.min(H - h / 2, Math.max(h / 2, (b.y0 + b.y1) / 2));
  const c = make('canvas'), box = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 }; c.width = 680; c.height = Math.round(680 * h / w); c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('detail'));
  const g = c.getContext('2d'); let tries = 0; const paintIt = () => { if (!drawPainting(g, box, c.width, c.height) && tries++ < 60) setTimeout(paintIt, 120); }; paintIt(); return c;
}
const onItsSide = matchMedia('(max-height: 480px) and (min-width: 481px)');      // as in app.css
/** The card: short first (its name, its mark, a sentence or two, and the painting's own detail), the rest under "More". */
function showCard() {
  const { a, x, y, all } = asking, box = $('card'), e = a.e, bare = a.off || a.mark === 'none' || !e, lines = everything(a), top = lead(bare ? null : seenFrom(a), lines, bare ? null : e.name || kinds[e.kind].name), i = lang === 'zh' ? 'zh' : 'en';
  const head = bare ? null : heading(e, e.name || kinds[e.kind].name, roleZh); panel(box, bare ? t(a.sky ? 'sky' : 'bare') : head[i]); if (head?.mark) box.querySelector('h2').append(badge(head.mark, t('who1'))); if (bare) delete box.dataset.entry; else box.dataset.entry = e.id; box.classList.toggle('all', all);
  const short = make('div', 'short'), say = make('div', 'say'); if (top.first?.mark) say.append(badge(top.first.mark)); if (top.first) say.append(make('div', 'lead', top.first[i])); if (top.then && !top.part) say.append(badge(top.then.mark, head?.mark ? t('who2') : ''), make('div', top.first ? 'lead then' : 'lead', top.then[i]));      // each mark stands right before the words it speaks for
  if (!bare) { const f = make('figure'); f.append(detail(a), make('figcaption', '', t('fromPainting'))); short.append(f); } short.append(say); box.append(short); if (top.part) box.append(make('div', 'lead tapped', top.part[i]));
  const rest = make('div', 'rest'); rest.hidden = !all; rest.id = 'card-rest';
  const told = new Set(), about = top.first?.mark ? [{ ...top.first }, ...lines] : lines; for (const l of about) { const p = make('p', l.note ? 'note' : ''); if (!l.note) p.append(badge(l.mark)); p.append(l[i] || l.en); const c = cite(l.src, i); if (c) p.append(make('span', 'src', t('source') + (told.has(c) ? t('asAbove').replace('{name}', cite(l.src.map(q => ({ id: q.id })), i)) : c))); told.add(c); rest.append(p); } rest.append(make('p', 'who', t('who')));
  const foot = make('div', 'foot'), more = make('button', '', t(all ? 'lessOf' : 'more')); more.type = 'button'; more.setAttribute('aria-expanded', String(all)); more.setAttribute('aria-controls', rest.id); more.onclick = () => { asking.all = !asking.all; showCard(); box.querySelector('.foot > button:last-of-type').focus({ preventScroll: true }); };
  if (translated(top, i)) foot.append(make('div', 'who', t('whoShort'))); if (all) foot.append(marksButton()); if (!still && !paint) { const b = make('button', 'cardtime', t(world.clock.running ? 'pause' : 'time')); b.type = 'button'; b.onclick = () => { $('time').click(); b.textContent = t(world.clock.running ? 'pause' : 'time'); }; foot.append(b); } foot.append(more); box.append(rest, foot);
  box.classList.toggle('low', y < stage.clientHeight / 2); box.classList.toggle('right', x < (onItsSide.matches ? stage.clientWidth / 2 : 430));      // away from what was tapped
  box.hidden = false; box.scrollTop = 0; state();
}

start().catch(e => { console.warn(e); failed = true; ready = open = false; document.body.classList.add('dead'); $('wait').hidden = false; sayFailed(); });
/** For the try-outs, and for looking about in the browser's console. */
window.atlas = { Q, get world() { return world; }, get mover() { return mover; }, get clock() { return world?.clock; }, P, lens, painted, get camera() { return camera; }, get renderer() { return renderer; }, get last() { return last; }, get paint() { return paint; }, get ready() { return open && world.waiting === 0; }, get side() { return side; }, setSide, get still() { return still; }, smooth, get gliding() { return !!glide; }, setPaint(o) { Object.assign(paint, o); keepPaint(); redraw(); }, draw, what, everything, lead, words, card(a, x = 200, y = 0, all = false) { asking = { a, x, y, all }; showCard(); }, goTo, redraw, link: linkTo };
