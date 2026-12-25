/* The figures of a stretch in the world: made from their records, put in their places, marked part by part, drawn in one
   batch, and moved on the world's clock. */
import * as P from '../../painter.js';
import * as Q from '../../place.js';
import { qYaw, qRot, qMul, qInv, qTurn, fromRecord, sub, copy, place, RAD } from './bones.js';
import { person } from './body.js';
import { near } from './near.js';
import { beast } from './beast.js';
import { Batch, skinned, hexRgb } from './batch.js';
import { Figure, Thing } from './mover.js';
import { vehicle, CHAIR } from './things.js';
import { about } from './about.js';

/* colours where the painting shows none of a part: the undyed cloth, ink and wood of its neighbours */
/* Metres at the shoulder within which each kind of animal is kept, whatever the brush made of it: plain limits of ours, a reading. */
const HIGH = { horse: [1.25, 1.45], donkey: [.9, 1.15], mule: [1.1, 1.35], ox: [1.15, 1.4], pig: [.5, .8], dog: [.4, .65] };
const SPOTS = [[0, 0], [1, 0], [0, 1], [.5, .5], [.5, 0], [0, .5], [.33, .33], [.2, .2], [.6, .2], [.2, .6]];      // places on a face, for measuring what lies on it
const FINE = 6, PLAINS = 12;                              // at most so many figures at once in the fine shape, and in the plain one
const PLAIN = { skin: '#a68a68', top: '#ab9069', legs: '#ab9069', hips: '#7a6551', head: '#544b40', body: '#8a7050', mane: '#55493c', load: '#937549', cloth: '#6e5c50', wood: '#8a6d47', shoe: '#5b5044' };
const MARKS = ['none', 'seen', 'documented', 'reading', 'uncertain', 'disagree'], LIFT = 1.05;    // the silk's dark threads are drawn by the look, so the wash itself is a little lighter
const soft = h => '#' + hexRgb(h).map((v, i) => Math.round(v * .4 + [180, 148, 107][i] * .6).toString(16).padStart(2, '0')).join('');   // a face is bare silk with a little warmth; one spot of it is a poor witness
const lift = h => hexRgb(h).map(v => Math.min(255, Math.round(v * LIFT)));

export function coloursOf(r) {
  if (r.kind === 'thing') return { wood: lift(r.type === 'chair' ? '#86694a' : PLAIN.wood), hat: hexRgb(r.type === 'chair' ? '#5a5045' : '#4c443b'), cloth: lift('#7d5f4c'), load: lift(PLAIN.load), top: lift(r.type === 'chair' ? '#a58a63' : PLAIN.wood) };
  if (r.kind === 'animal') { const c = r.colours || {}; return Object.fromEntries(Object.entries({ body: c.body || PLAIN.body, mane: c.mane || PLAIN.mane, load: c.load || PLAIN.load, cloth: PLAIN.cloth, top: PLAIN.body }).map(([k, v]) => [k, lift(v)])); }
  const of = n => r.parts.find(p => p.part === n)?.colour, top = of('top') || PLAIN.top, head = of('head') || PLAIN.head, dark = h => { const c = hexRgb(h), l = (c[0] + c[1] + c[2]) / 3; return l > 105 ? c.map(v => Math.round(v * 80 / l)) : c; }, hat = r.dress.head;
  const c = Object.fromEntries(Object.entries({ skin: soft(of('face') || of('hands') || PLAIN.skin), top, sleeve: of('armR') || of('armL') || top, legs: of('legs') || PLAIN.legs, hips: of('hips') || PLAIN.hips, load: PLAIN.load, wood: PLAIN.wood, shoe: PLAIN.shoe }).map(([k, v]) => [k, lift(v)]));
  c.hat = hat === 'headcloth-pale' ? lift(head) : ['wide-hat', 'round-hat', 'pointed-hat'].includes(hat) ? hexRgb(head) : dark(head); c.hair = ['hair', 'hair-knot', 'tufts', 'bald'].includes(hat) ? dark(head) : hexRgb('#4a4238'); c.beard = c.hair.map((v, i) => Math.round(v * .72 + c.skin[i] * .28)); return c;
}
/** A figure's three shapes: fine (close by), plain, and far, for when it is no taller than a finger's breadth on the screen. */
export const shapesOf = r => [true, false, 'far'].map(fine => r.kind === 'thing' ? vehicle(r.type, { id: r.id, fine, r }) : r.kind === 'animal' ? beast({ kind: r.animal === 'unclear' ? 'donkey' : r.animal, loads: r.loads }, { id: r.id, fine }) : (r.kit === 2 ? near : person)({ ...r.dress, build: r.build, loads: r.loads }, { id: r.id, fine }));

/** Which record part a piece of the body belongs to. */
const PART = { neck: 'top', chest: 'top', hair: 'head', beard: 'face', handR: 'hands', handL: 'hands', legR: 'legs', legL: 'legs', footR: 'feet', footL: 'feet' }, LEG = { fr: 'legs', fl: 'legs', hr: 'legs', hl: 'legs', mane: 'neck' };

/** Marks for one shape as painted: a face is `seen` when its part is seen in the painting, it turns to the painter, no
    nearer face of the same figure covers it, and it falls inside the box the count gives for what shows. */
export function markShape(r, box, shape, at) {
  const animal = r.kind === 'animal', parts = Object.fromEntries(r.parts.map(p => [p.part, p])), rec = i => parts[animal ? LEG[shape.part[i]] || shape.part[i] : PART[shape.part[i]] || shape.part[i]] || parts.top || parts.body, d = at.map(p => P.toPainting(...p));
  const other = i => MARKS.indexOf(rec(i)?.rest.mark || 'uncertain'), shows = i => rec(i)?.seen && !(animal && LEG[shape.part[i]] === 'legs' && !r.seen_legs.includes(shape.part[i]));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of d) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } x0 = Math.floor(x0); y0 = Math.floor(y0); const w = Math.ceil(x1) - x0 + 2, h = Math.ceil(y1) - y0 + 2, near = new Float32Array(w * h).fill(-1e9), face = [];
  for (const [a, b, c] of shape.tris) {
    const A = d[a], B = d[b], C = d[c], s = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); face.push(s); if (Math.abs(s) < 1e-6) continue;
    for (let y = Math.floor(Math.min(A[1], B[1], C[1])); y <= Math.max(A[1], B[1], C[1]); y++) for (let x = Math.floor(Math.min(A[0], B[0], C[0])); x <= Math.max(A[0], B[0], C[0]); x++) {
      const px = x + .5, py = y + .5, u = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / s, v = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / s, t = 1 - u - v; if (u < 0 || v < 0 || t < 0) continue;
      const z = u * at[a][2] + v * at[b][2] + t * at[c][2], i = (y - y0) * w + x - x0; if (z > near[i]) near[i] = z;
    }
  }
  const eps = .03 * r.dots / P.scaleAt(r.foot[0]), clear = (x, y, z) => { if (box && (x < box[0] - 1.5 || x > box[2] + 1.5 || y < box[1] - 1.5 || y > box[3] + 1.5)) return false; const i = (Math.floor(y) - y0) * w + Math.floor(x) - x0; return z > (near[i] ?? -1e9) - eps; };
  const tri = shape.tris.map(([a, b, c], i) => { if (!shows(a) || face[i] >= 0) return other(a); const x = (d[a][0] + d[b][0] + d[c][0]) / 3, y = (d[a][1] + d[b][1] + d[c][1]) / 3, z = (at[a][2] + at[b][2] + at[c][2]) / 3; return clear(x, y, z) ? 1 : other(a); });
  return { tri, face, dots: d, homes: at, stroke: shape.strokes.map(s => { const p = parts[animal ? LEG[s.part] || s.part : PART[s.part] || s.part]; return p?.seen ? 1 : MARKS.indexOf(p?.rest.mark || 'uncertain'); }) };
}

/** How large the painter drew this very person or animal: 1 is the size they are built at here. Null where the count cannot say: a head that is
    hidden, or an animal of which it sees no feet. (No `at` stands on these entries: the page would read from it the usual size of the place, not theirs.) */
const drawnAt = (r, c, size) => (r.kind === 'person' ? c.head && c.foot && !c.head_hidden : c.foot && !c.foot_hidden) ? P.heightOf(r.foot[0], r.foot[1], r.dots) / size : null;
export class Crowd {
  /** records: figures.json. census: the count, for boxes and words. */
  constructor(world, { figures, things = [], place }, census) {
    this.world = world; this.placed = place; this.list = []; this.byId = new Map(); this.census = new Map(census.entries.map(e => [e.id, e])); this.running = true;
    const order = [...figures].sort((a, b) => (a.kind === 'animal' ? 0 : 1) - (b.kind === 'animal' ? 0 : 1));
    for (const r of order) {
      const lay = this.layoutOf(r), f = new Figure(r, this.placeOf(r, lay), this.sizeOf(r, lay), null); f.layout = lay; f.floor = this.floorFor(f); f.reset(); f.asPainted = f.now; if (r.aboard && !this.placed) { const a = r.aboard, p = f.painted; p.X += a.move[0]; p.Y += a.move[1]; p.Z += a.move[2]; p.pose = fromRecord(f.f, a.pose); p.feet = null; f.reset(); }      /* what bears one of the crew: checks/make_crew.mjs */ this.list.push(f); this.byId.set(r.id, f);
      const c = this.census.get(r.id), b = c.box, e = { id: r.id, kind: 'figure', figure: f, count: c, mark: c.doing_mark || c.use_mark || 'seen', shape: [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], drawn: this.placed ? null : drawnAt(r, c, f.size), about: about(r.id) }; e.name = nameOf(r, c); world.entries.push(e); e.number = world.entries.length; world.byId.set(e.id, e); f.entry = e;
    }
    for (const r of things) if (!world.byId.has(r.id)) {      // chair and barrows, unless someone has built them already
      const lay = this.layoutOf(r), t = new Thing(r, this.placeOf(r, lay), this.sizeOf(r, lay)), c = this.census.get(r.id), b = c.box; t.layout = lay; if (r.type === 'chair' && r.by?.length === 2) this.shoulder(t, ...r.by.map(i => this.byId.get(i))); this.list.push(t); this.byId.set(r.id, t); const e = { id: r.id, kind: 'figure', figure: t, count: c, mark: 'seen', shape: [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], about: about(r.id), name: { en: r.name[0], zh: r.name[1] } }; world.entries.push(e); e.number = world.entries.length; world.byId.set(e.id, e); t.entry = e; if (r.by?.length) t.heldBy(...r.by.map(i => this.byId.get(i)));
    }
    for (const f of this.list) if (f.r.rides) f.ride(this.byId.get(f.r.rides));
    this.items = this.list.map(f => this.item(f)); this.make(); if (world.rememberPlaces) this.stillCopy();
  }
  /** Put a sedan chair on its two bearers. Where the cross-piece lies is found on each one's own cloth, behind the neck; at
      the painted moment the chair stays where it is and they stand where its cross-pieces are, upright enough to bear it. */
  shoulder(t, ...by) {
    for (const f of by) {
      const p = f.painted.pose, I = f.f.index, s = shapesOf(f.r)[0], up = new Set(['top', 'armR', 'armL', 'neck']); for (const [n, a] of [['pelvis', 3], ['spine', 9], ['chest', 12]]) p.q[I[n]] = n === 'pelvis' ? qTurn([a, 0, 0]) : qMul(qYaw(Math.atan2(Math.sin(t.painted.heading - f.heading), Math.cos(t.painted.heading - f.heading)) / 2), qTurn([a, 0, 0]));      // he bends under it, and so do they
      p.q[I.neck] = qTurn([-5, 0, 0]); p.q[I.head] = qTurn([-9, 0, 0]); f.painted.feet = null; f.reset(); const zA = -.070, r = CHAIR.barR, near = (yA, now) => { f.yoke = [yA, zA]; const c = f.shoulders(now), Q = qYaw(f.heading), pts = skinned(s, now, f.f.rest); let d = 1; for (const t of s.tris) { if (!up.has(s.part[t[0]])) continue; const T = t.map(i => qRot(qInv(Q), sub(pts[i], c))); for (const [u, v] of SPOTS) { const y = T[0][1] * (1 - u - v) + T[1][1] * u + T[2][1] * v, z = T[0][2] * (1 - u - v) + T[1][2] * u + T[2][2] * v, x = T[0][0] * (1 - u - v) + T[1][0] * u + T[2][0] * v; if (Math.abs(x) < .13) d = Math.min(d, Math.hypot(y, z) - r); } } return d; };
      f.yoke = [.84, zA]; f.lay = () => { let y = .90; for (let n = 0; n < 60; n++) { const d = near(y, f.now); if (d < -.004) break; y -= Math.max(.0008, Math.min(.010, d * .8)); }      /* it presses the cloth a little behind the neck, and so lies on both shoulders */ f.yoke = [y, zA]; };
    }
    /* where they stand: on the line of the chair, a cross-piece's distance before and behind it */
    const a = by[0], b = by[1], lean = () => { const p = this.world.standAt(t.X + Math.sin(t.painted.heading), t.Z + Math.cos(t.painted.heading), t.Y).Y - this.world.standAt(t.X - Math.sin(t.painted.heading), t.Z - Math.cos(t.painted.heading), t.Y).Y; return 2 / Math.hypot(2, p); }, span = 2 * CHAIR.half; if (this.placed) { t.size = Math.hypot(a.X - b.X, a.Z - b.Z) / span || t.size; } else {
      t.size = (a.size + b.size) / 2; const h = t.painted.heading, near = lean(); for (const [f, e] of [[a, 1], [b, -1]]) { for (let n = 0; n < 3; n++) { const c = f.shoulders(), X = t.X + Math.sin(h) * e * CHAIR.half * near * t.size - c[0] * f.size, Z = t.Z + Math.cos(h) * e * CHAIR.half * near * t.size - c[2] * f.size; Object.assign(f.painted, { X, Z, Y: this.world.standAt(X, Z, f.painted.Y).Y, feet: null }); f.reset(); } f.floor = this.floorFor(f); }
    }
    /* feet flat on what is under them, and both hands on the poles */
    t.by = by; t.pair = true; t.hung(); for (const f of by) { f.holds = t; for (let n = 0; n < 3; n++) { const p = copy(f.painted.pose), now = place(f.f, { at: qRot(qYaw(f.heading), p.at), q: p.q.map((q, i) => i ? q : qMul(qYaw(f.heading), q)) }); f.holdPoles(p, now); f.painted.pose = p; f.reset(); f.lay(); t.hung(); } }
  }
  /** Metres to a body length, at true size: what the painter drew, over the size at which he draws people there. An adult
      is kept between 1.45 and 1.75 m: his brush is not a measuring rod. A size set in place.json goes before both. */
  sizeOf(r, lay) {
    if (this.placed) return P.heightOf(r.foot[0], r.foot[1], r.dots); const drawn = lay.size, own = this.world.places.sizes[r.id]; if (own) return own;
    const v = drawn / P.localSize(...P.toPainting(lay.X, lay.on === 'deck' ? lay.Y : 0, lay.Z)); if (r.kind === 'person' && r.build?.age !== 'child') return Math.min(1.75, Math.max(1.45, v)); if (r.kind === 'person') return Math.min(1.4, Math.max(.8, v)); const h = HIGH[r.animal] || (r.kind === 'animal' ? [.9, 1.4] : [1.5, 1.8]); return Math.min(h[1], Math.max(h[0], v));
  }
  /** Where a record stands in the place (place.js), from where it stands in the layout. */
  placeOf(r, lay) {
    if (this.placed) return this.placed(r); const W = this.world.places, m = W.move(r.id); if (r.rides) { const a = this.byId.get(r.rides), k = a.size / a.layout.size; return { X: a.X + (lay.X - a.layout.X) * k, Y: a.Y + (lay.Y - a.layout.Y) * k, Z: a.Z + (lay.Z - a.layout.Z) * k }; }
    if (lay.on === 'deck') { const [X, Y, Z] = W.onFrame(lay.s + m[0], lay.u + m[1]); return { X, Y, Z }; }
    if (lay.on === 'boat') { const [X, Y, Z] = W.built(this.world.made.things.find(t => t.id === lay.boat)).point([lay.X, lay.Y, lay.Z]); return { X: X + m[0], Y, Z: Z + m[1] }; }
    const up = W.parent(r.id), [X, , Z] = up ? up.point([lay.X, lay.Y, lay.Z]) : (([a, b]) => [a, 0, b])(Q.go(lay.X, lay.Z)), x = X + m[0], z = Z + m[1]; return { X: x, Y: W.heights[r.id] ?? W.footing(x, z), Z: z };
  }
  /** Where a record stands in the painter's layout: there his pixels are looked up. */
  layoutOf(r) {
    if (this.placed) return { ...this.placed(r), size: P.heightOf(r.foot[0], r.foot[1], r.dots) }; const at = this.painted(r); return { size: P.heightOf(r.foot[0], r.foot[1], r.dots), ...at };
  }
  painted(r) {
    const [x, y] = r.foot, w = this.world;
    if (r.rides) { const a = this.byId.get(r.rides), Z = a.layout.Z + (a.now.P[a.f.index.load][2]) * a.layout.size, g = P.toPainting(P.toLevel(x, 0).X, 0, Z)[1]; return { X: P.toLevel(x, y).X, Y: P.raised(x, g, y), Z }; }
    if (r.on === 'ground') return P.toLevel(x, y);
    if (/^(boat|roof):/.test(r.on)) { const q = this.aboard(r.on.split(':')[1], x, y, r.on.startsWith('roof')); if (q) return { ...q, on: 'boat', boat: r.on.split(':')[1] }; }
    if (r.on === 'bridge') { const q = w.places.seenOnDeck(x, y), hw = w.places.frame.width / 2 - .3; return { ...q.p, on: 'deck', s: q.q.s, u: Math.min(hw, Math.max(-hw, q.q.u)) }; }
    return  (({ X, Y, Z }) => ({ X, Y, Z }))(P.toGround(x, y));
  }
  /** On a boat: the level part of its own shape that the painter's line of sight meets at the foot, or the nearest such. */
  aboard(boat, x, y) {
    const all = this.boats ||= new Map(); if (!all.has(boat)) {
      const mine = new Set(this.world.entries.map((e, i) => e.id === boat || e.id.startsWith(boat + '/') ? i + 1 : 0).filter(Boolean)), list = [];
      for (const o of this.world.parts) o.traverse?.(m => { const g = m.geometry, a = g?.attributes; if (!a?.position || !a.aTag || !a.aTone || !a.aRest) return; const ix = g.index, n = ix ? ix.count : a.position.count, at = i => new Vector3().fromBufferAttribute(a.aRest, ix ? ix.getX(i) : i);
        for (let i = 0; i + 2 < n; i += 3) { if (!mine.has(Math.round(a.aTag.getX(ix ? ix.getX(i) : i)))) continue; const q = [at(i), at(i + 1), at(i + 2)], u = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])), l = u.length(); if (l > .004 && Math.abs(u.y) / l > .55) list.push({ q, d: q.map(v => P.toPainting(v.x, v.y, v.z)) }); } });
      all.set(boat, list);
    }
    let best = null; for (const { q, d } of all.get(boat)) {
      const [A, B, C] = d, s = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(s) < 1e-3) continue; const u = ((B[0] - x) * (C[1] - y) - (B[1] - y) * (C[0] - x)) / s, v = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / s, t = 1 - u - v, hit = u >= 0 && v >= 0 && t >= 0;
      let off = 0, Y, Z; if (hit) { Y = u * q[0].y + v * q[1].y + t * q[2].y; Z = u * q[0].z + v * q[1].z + t * q[2].z; } else { const m = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3]; off = Math.min(...d.map(e => Math.hypot(e[0] - x, e[1] - y)), Math.hypot(m[0] - x, m[1] - y)); if (off > 70) continue; Y = (q[0].y + q[1].y + q[2].y) / 3; Z = (q[0].z + q[1].z + q[2].z) / 3; }
      const rank = off * 10 - Z * .1; if (!best || rank < best.rank) best = { rank, Y };
    }
    return best && P.atHeight(x, y, best.Y);
  }
  /** Painted on the bridge, but its foot falls just past the deck's drawn edge: the height of the deck nearest to where it is seen. */
  /* (not used by the bridge any more: see seenOnDeck in place.js) */
  nearDeck(x, y) {
    let best = null; for (let Y = 0; Y < 8; Y += .06) { const p = P.atHeight(x, y, Y); for (const [a, b] of [[0, 0], [0, .6], [0, -.6], [0, 1.4], [0, -1.4], [.7, 0], [-.7, 0], [1.5, 0], [-1.5, 0], [0, 2.4], [0, -2.4], [2.6, 0], [-2.6, 0]]) { const h = this.world.deckHeight(p.X + a, p.Z + b); if (!h) continue; const off = Math.abs(h.Y - Y) * 3 + Math.hypot(a, b); if (!best || off < best.off) best = { off, p }; } }
    return best && best.off < 3.5 ? best.p : null;
  }
  /* what a figure's foot finds under it: its own painted footing near its own place, the world's floor elsewhere */
  floorFor(f) { return (X, Z, Y) => { const p = f.painted, s = this.world.standAt(X, Z, Y).Y; if (Math.hypot(X - p.X, Z - p.Z) < 1.1 * f.size && (f.r.on !== 'ground' && f.r.on !== 'bridge' || Math.abs(s - p.Y) > .3 * f.size)) return p.Y; return s; }; }
  item(f) {
    const r = f.r, c = this.census.get(r.id), shapes = shapesOf(r), marked = new Map(), rest = f.f.rest, was = { ...f }, lay = f.layout; f.reset();
    const mk = s => { if (!marked.has(s)) marked.set(s, markShape(r, c?.box, s, skinned(s, f.asPainted || f.now, rest).map(p => [lay.X + p[0] * lay.size, lay.Y + p[1] * lay.size, lay.Z + p[2] * lay.size]))); return marked.get(s); };
    shapes.forEach(mk); Object.assign(f, was, { painted: f.painted, changed: true });      // whatever it was doing, it goes on doing
    return { number: f.entry.number, frame: f.f, shapes, colours: coloursOf(r), marks: mk, homes: s => mk(s).homes };
  }
  /** The painter's map (looks/paint.js) must see everyone as painted, whoever is in sight or has walked off: a still copy
      of them all, never shown, that is there only when the map is drawn. */
  stillCopy() {
    const pos = [], tag = [], list = []; for (const it of this.items) { const s = it.shapes[1], from = pos.length / 3; for (const h of it.homes(s)) { pos.push(...h); tag.push(it.number, 1, 0); } for (const t of s.tris) list.push(from + t[0], from + t[1], from + t[2]); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aTone', new Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); g.setAttribute('aTag', new Float32BufferAttribute(tag, 3)); g.setIndex(list);
    const m = this.copy = new Mesh(g, this.world.washes); m.frustumCulled = false; m.visible = false; this.world.scene.add(m); this.world.rememberPlaces(m);
  }
  make() {
    const old = this.batch; this.batch = new Batch(this.items, { steady: this.list.some(f => f.r.kit === 2) }); if (old) { old.meshes.forEach(m => { this.world.scene.remove(m); this.world.parts.splice(this.world.parts.indexOf(m), 1); }); old.dispose(); }
    for (const m of this.batch.meshes) { this.world.addObject(m); m.userData.box = { distanceToPoint: () => 0, min: { x: -1e6, y: -1e6, z: -1e6 }, max: { x: 1e6, y: 1e6, z: 1e6 }, dots: { x0: -1e9, x1: 1e9, y0: -1e9, y1: 1e9 } }; m.userData.figures = true; }
    this.list.forEach(f => { f.changed = true; }); this.write();
  }
  /** Put a new shape on a figure (after figure.hold): the batch is made again. */
  remake(f) { this.items[this.list.indexOf(f)] = this.item(f); this.make(); }
  write() {
    this.list.forEach((f, i) => {
      const b = f.r.on && /^(boat|roof):/.test(f.r.on) && this.world.moving?.bodies.get(f.r.on.split(':')[1]), away = b && (b.pose.x || b.pose.z || b.pose.up || b.pose.yaw); if (!f.changed && !away && !f.away) return; f.changed = false; f.away = !!away;
      if (!away) { this.batch.pose(i, f.now, f.f.rest, f, f.size); return; }
      /* the boat has moved: whoever is aboard goes with it, and keeps their own place on it */
      const [X, Y, Z] = this.world.moving.carry(b.id, [f.X, f.Y, f.Z]), t = qYaw(b.pose.yaw * RAD); this.batch.pose(i, { P: f.now.P.map(p => qRot(t, p)), Q: f.now.Q.map(q => qMul(t, q)) }, f.f.rest, { X, Y, Z }, f.size);
    });
  }

  /* ---- on the clock ---- */
  reset() { const given = this.list.filter(f => f.first); for (const f of given) { f.r = f.first; f.painted.load = f.firstLoad; f.first = null; this.items[this.list.indexOf(f)] = this.item(f); } if (given.length) this.make(); for (const f of this.list) { f.reset(); if (!this.still) f.play('rest'); } this.write(); }
  step(dt, t, draw) { for (const f of this.list) f.step(dt, t, draw); for (const h of this.after || []) h(dt, t); }
  state() { return this.list.reduce((s, f) => s + f.X * 7 + f.Z * 3 + f.heading + f.pose.q.reduce((a, q) => a + q[0] + q[1] * 2 + q[2] * 3, 0), 0).toFixed(6); }

  /** Before each picture: who is in sight, and who is near enough for the fine shape. */
  prepare(view) {
    this.write(); const want = new Int8Array(this.list.length), tall = new Float32Array(this.list.length);
    this.list.forEach((f, i) => { const b = f.box ||= new Box(), s = f.size; b.set(f.X, f.Y, f.Z, s); if (f.away) { const v = this.world.moving.bodies.get(f.r.on.split(':')[1]).pose; b.expandByVector(new Vector3(Math.abs(v.x || 0), Math.abs(v.up || 0), Math.abs(v.z || 0))); } const seen = view.sees(b, b.dots()) || (f.down && Object.values(f.down.lie).some(l => { const c = f.box2 ||= new Box(); c.set(l.at[0], l.at[1] - s * .6, l.at[2], s * .6); return view.sees(c, c.dots()); })); tall[i] = seen ? f.r.dots / Math.max(.05, view.dotsPerPixel(b)) : 0; });
    /* how tall each stands on the screen chooses its shape; only the FINE tallest may have the fine one, and the next PLAIN the plain one */
    const order = [...tall.keys()].sort((a, b) => tall[b] - tall[a]); let fine = 0, plain = 0;
    for (const i of order) { const t = tall[i], was = this.batch.detail[i], keep = d => was === d ? .92 : 1; want[i] = !t ? -1 : t > 240 * keep(0) && fine < FINE ? (fine++, 0) : t > 96 * keep(1) && (plain < PLAINS || t > 190) ? (plain++, 1) : 2; }
    /* far enough off and seen from the painter's side, a figure wears the painting itself (looks/figures-painted.js): then
       neither our outline nor our strokes show on it, and they are not drawn */
    const worn = new Uint8Array(this.list.length); this.list.forEach((f, i) => { const e = view.eye, far = !e || want[i] === 2 && f.r.dots / tall[i] > 1.85; if (e && tall[i] && tall[i] < 34) { worn[i] = 1; return; }      /* a finger's breadth high or less: a wash is enough */ if (e && tall[i] < 74) worn[i] = 2; if (!far) return; const x = e && e.x - f.X, y = e && e.y - f.Y, z = e && e.z - f.Z; if (Math.abs(f.heading - f.painted.heading) < .35 && (!e || (y * .4104 + z * .9119) / Math.hypot(x, y, z) > .95)) worn[i] = 1; });
    if (this.detail !== undefined) { want.fill(this.detail); worn.fill(0); } this.batch.setDetail(want, order, worn);
  }
}
import { Box3, Vector3, BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
class Box extends Box3 {
  set(X, Y, Z, s) { (this.min ||= new Vector3()).set(X - s, Y - .3 * s, Z - s); (this.max ||= new Vector3()).set(X + s, Y + 1.5 * s, Z + s); return this; }
  dots() { const a = P.toPainting(this.min.x, this.max.y, this.min.z), b = P.toPainting(this.max.x, this.min.y, this.max.z); return { x0: a[0], x1: b[0], y0: a[1], y1: b[1] }; }
}
const ZH = { boatman: '船工', porter: '脚夫', onlooker: '看热闹的人', child: '孩童', woman: '妇女', groom: '牵马人', carter: '车夫', attendant: '随从', peddler: '小贩', stallholder: '摊主', 'barrow man': '推车人', 'donkey driver': '赶驴人', 'chair-bearer': '轿夫', 'shop servant': '店伙计', 'traveller of some standing': '有身份的行人', 'the mounted traveller of the atlas note': '图志中提到的骑马人' };
export const roleZh = g => ZH[g] || g;
function nameOf(r, c) { if (r.kind === 'animal') return { en: r.name[0], zh: r.name[1] }; return c.size === 'child' ? { en: 'A child', zh: '孩童' } : { en: 'A person', zh: '人物' }; }
