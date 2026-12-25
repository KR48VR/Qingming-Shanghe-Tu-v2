/* The world: its entries, everything drawn, where one can stand, and the counting picture. It knows nothing of the
   page. Things are added with world.addObject(object3D, {x}) and movers with world.clock.add(...). */
import { Shade } from './shade.js';
import * as THREE from 'three';
import * as P from './painter.js';
import { startLens, lens } from './looks/lens.js';
import { Clock } from './clock.js';
import { Ground } from './ground.js';
import { Pen } from './make.js';
import { kinds } from './kinds/index.js';
import { make } from './kinds/built.js';
import { Moving } from './kinds/moving.js';
import * as Q from './place.js';

const inside = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };

/** Metres. GONE: nearer than this nothing of them is drawn, farther they are whole. KEEP: how near a walker comes: never so near that anyone goes. */
const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), C3 = new THREE.Vector3(), D3 = new THREE.Vector3(), O3 = new THREE.Vector3(), T3 = new THREE.Triangle();
const RIM = 3.5;                                           // metres before the edge of the drawn world
const GONE = { person: .42, beast: .42, thing: .36 }, KEEP = { person: .5, beast: .62, thing: .55 };
export class World {
  constructor({ painter, ground, look, tiles, onLoad, renderer, place }) {      // place: { moves, sizes, frame, deck }, see place.js
    this.onLoad = onLoad || (() => {}); this.anyCamera = new THREE.PerspectiveCamera();
    P.start(painter, ground); this.places = new Q.Places(place, place.frame, place.deck); startLens();
    this.look = look; this.scene = new THREE.Scene(); this.clock = new Clock();
    this.data = ground; this.made = make(P); this.entries = [...ground.entries, ...this.made.entries]; this.byId = new Map(this.entries.map(e => [e.id, e]));
    this.ground = new Ground({ entries: this.entries, look, tiles, onLoad }); this.scene.add(this.ground.group);
    this.washes = look.washMaterial(); this.lines = look.inkMaterial(); this.cuts = look.cutMaterial(this.ground.silk); this.gone = []; this.pools = []; this.parts = []; this.decks = []; this.blocks = [];
    this.places.things = new Map(this.made.things.map(t => [t.id, t])); this.build(); this.hiders(); this.clearGround([]); this.setEdge(); this.kin = new Map([['bridge-bridge/ramp', 'bridge-bridge/deck'], ['bridge-bridge/far-ramp', 'bridge-bridge/deck'], ['bridge-s-07/landing', 'bridge-s-07/stone-face']].map(q => q.map(k => this.byId.get(k)?.number)).filter(q => q[0] && q[1]));      // one painted surface under two names: they share their tone (looks/paint.js)
    this.renderer = renderer; if (renderer) this.paint = new look.Paint(this, renderer, look, tiles);
    if (renderer) { this.river = 2; for (const [name, u] of [['river', 'uRiver'], ['river-far', 'uRiverFar']]) { const im = new Image(), t = new THREE.Texture(im); im.onload = () => { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 1; t.needsUpdate = true; look.shared[u].value = t; this.river--; onLoad?.(); }; im.onerror = () => { this.river--; }; im.src = `data/${name}.png`; } }      // the painter's water lines, all of them and, for the view from above, his longest
    // The water's drift: a slow breath whose strength wanders by numbered draws. At t = 0 the water lies as painted.
    const w = this.water = { phase: 0, pace: 1, reset() { this.phase = 0; this.pace = 1; }, step(dt, t, draw) { this.pace = Math.min(1.5, Math.max(.6, this.pace + (draw() - .5) * .04)); this.phase += dt * this.pace; }, state() { return [this.phase, this.pace]; } };
    this.clock.add('water', w); this.clock.add('moving parts', this.moving);
    this.built('bridge', ['boat', 'stall', 'umbrella', 'goods', 'other', 'cart']);      // the bridge stretch has real shapes for these
  }

  build() {
    const all = new Pen(this.look), pen = () => all;
    this.entries.forEach((e, i) => {
      e.number = i + 1; const k = kinds[e.kind]; if (!k || this.made.replaced.has(e.id)) return;
      const pts = e.footprint || e.shape || (e.at ? [e.at] : e.line || e.outline || [[0, 0]]), x = pts.reduce((s, p) => s + p[0], 0) / pts.length, p = pen(x);
      let n = 0; for (const c of e.id) n = (Math.imul(n, 31) + c.codePointAt(0)) >>> 0;
      const draws = () => { n = (n + 0x6D2B79F5) >>> 0; let t = Math.imul(n ^ (n >>> 15), n | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const t = e.thing, l = t ? (t.boat || e.part.move ? null : this.places.built(t)) : this.places.entry(e); p.at(l, !!t?.placed); p.begin(e.number, 'reading'); k.draw(e, { P, pen: p, draws, deckPoint: (x, y, points) => this.deckPoint(x, y, points) });
      for (const b0 of [k.walls && k.walls(e, P)].flatMap(b => !b ? [] : Array.isArray(b[0][0]) ? b : [b])) { const b = l ? b0.map(q => l.flat(q)) : b0; const xs = b.map(q => q[0]), zs = b.map(q => q[1]); this.blocks.push({ e, b, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }); }
      if (k.deck && e.deck_near) this.decks.push({ e, d: k.deck(e, P).map(q => (l ? { n: l.flat(q.n), f: l.flat(q.f), Y: q.Y * l.k } : q)) });
    }); all.at(null);
    for (const w0 of this.made.walls) { const l = this.places.built(w0.e.thing), w = l ? { e: w0.e, b: w0.b.map(q => l.flat(q)) } : w0, xs = w.b.map(q => q[0]), zs = w.b.map(q => q[1]); this.blocks.push({ e: w.e, b: w.b, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }); }
    /* Whatever looks like a wall is one: an upright face from the floor to at least a head's height and a foot broad, as a door's open leaf or a screen between rooms, where nothing solid is set down. */
    const had = [...this.blocks], solid = (X, Z) => had.some(k => X > k.x0 - .1 && X < k.x1 + .1 && Z > k.z0 - .1 && Z < k.z1 + .1 && (inside(k.b, X, Z) || k.b.some((p, i) => { const q = k.b[(i + 1) % k.b.length], x = q[0] - p[0], z = q[1] - p[1], t = Math.min(1, Math.max(0, ((X - p[0]) * x + (Z - p[1]) * z) / (x * x + z * z || 1))); return Math.hypot(X - p[0] - t * x, Z - p[1] - t * z) < .1; }))); this.leaves = 0;
    for (const e of this.entries) if (e.part && !e.thing?.boat && !e.part.move && !/^bridge-bridge$/.test(e.thing?.id)) { const l = this.places.built(e.thing); for (const f of e.part.faces) {
      if (f.p.length !== 4) continue; const q = l ? f.p.map(p => l.point(p)) : f.p, low = Math.min(...q.map(p => p[1])), high = Math.max(...q.map(p => p[1])); if (low > .95 || high - low < 1.45) continue; const foot = q.filter(p => p[1] < low + .12), head = q.filter(p => p[1] >= low + .12); if (foot.length !== 2) continue;
      const [a, b] = foot, n = Math.hypot(a[0] - b[0], a[2] - b[2]), lean = head.length === 2 ? Math.hypot((head[0][0] + head[1][0] - a[0] - b[0]) / 2, (head[0][2] + head[1][2] - a[2] - b[2]) / 2) : 0; if (n < .3 || lean > .25) continue; if ([.1, .5, .9].every(k => solid(a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k))) continue;
      const x = -(b[2] - a[2]) / n * .04, z = (b[0] - a[0]) / n * .04, r = [[a[0] + x, a[2] + z], [b[0] + x, b[2] + z], [b[0] - x, b[2] - z], [a[0] - x, a[2] - z]], xs = r.map(p => p[0]), zs = r.map(p => p[1]); this.blocks.push({ e, b: r, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }); this.leaves++; } }
    // the great bridge keeps its place in ground.json
    const set = this.made.floors.map(k => { const l = this.places.built(k.e.thing); return l ? { ...k, d: k.d.map(q => ({ n: l.flat(q.n), f: l.flat(q.f), Y: l.to[1] + (q.Y - l.at[1]) * l.k })) } : k; });
    this.floors = set.filter(k => k.floor); this.decks.push(...set.filter(k => !k.floor).map(k => ({ ...k, e: this.byId.get(k.e.thing.ground[0]) || k.e }))); this.moving = new Moving(this.made, this.entries, this.look, this.washes, this.lines, o => this.addObject(o), this.places);
    const W = P.waterLevel();
    const bank = l => [...l].sort((p, q) => (p[2]?.number || 0) - (q[2]?.number || 0) || Math.floor(p[0].x / 256) - Math.floor(q[0].x / 256)); let at = null; const along = (p, a, e, mark) => { const k = (e ? e.number : 0) + '/' + Math.floor(a.x / 256) + mark; if (k !== at) p.begin(e ? e.number : 0, mark); at = k; };      // a bank is many short clusters, not one long one
    for (const [a, b, e] of bank(this.ground.nearEdges)) { const p = all; along(p, a, e, e ? 'reading' : 'uncertain'); const [c, d] = [Q.go(a.p.X, a.p.Z), Q.go(b.p.X, b.p.Z)], u = [[a.p.X, 0, a.p.Z], [b.p.X, 0, b.p.Z], [b.p.X, W - .03, b.p.Z], [a.p.X, W - .03, a.p.Z]]; p.face([[c[0], 0, c[1]], [d[0], 0, d[1]], [d[0], W - .03, d[1]], [c[0], W - .03, c[1]]], { tone: 'earthShade', shade: .1, rest: u }); }
    at = null; for (const [a, b, e] of bank(this.ground.edges)) { const p = all; along(p, a, e, e ? e.mark : 'uncertain'); const [c, d] = [Q.go(a.p.X, a.p.Z), Q.go(b.p.X, b.p.Z)]; p.ink([[c[0], .015, c[1]], [d[0], .015, d[1]]], { width: .06, dark: .42 }); }
    for (const o of all.done(this.washes, this.lines, this.cuts, true)) this.addObject(o);
  }

  /** Add anything else to be drawn. It is left out of a picture when it is out of sight. */
  addObject(o) {
    const g = o.geometry, box = new THREE.Box3();
    if (o.userData.pool) { this.pools.push(o.userData.pool); for (const c of o.userData.pool.list) box.union(c.box); } else box.setFromObject(o); void g;
    o.userData.box = box; this.parts.push(o); this.scene.add(o); this.rememberPlaces(o); return o;
  }
  /** Note where the painter put a thing: call it (addObject does) while the thing stands as at the painted moment. */
  rememberPlaces(o) {
    o.updateMatrixWorld(true); const d = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }, v = new THREE.Vector3(), m = new THREE.Matrix4(); let any = false;
    const take = (g, M) => { const b = g.boundingBox || (g.computeBoundingBox(), g.boundingBox); for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(M); const [x, y] = P.toPainting(v.x, v.y, v.z); d.x0 = Math.min(d.x0, x); d.x1 = Math.max(d.x1, x); d.y0 = Math.min(d.y0, y); d.y1 = Math.max(d.y1, y); } };
    o.traverse(c => {
      if (!c.isMesh || !c.material.uniforms?.uRest) return; any = true; const g = c.geometry, rest = c.userData.rest = c.matrixWorld.clone();
      if (c.isInstancedMesh) {
        for (let k = 0; k < 4; k++) { const a = new Float32Array(c.instanceMatrix.count * 4); for (let i = 0; i < c.instanceMatrix.count; i++) for (let j = 0; j < 4; j++) a[4 * i + j] = c.instanceMatrix.array[16 * i + 4 * k + j]; g.setAttribute('aRest' + k, new THREE.InstancedBufferAttribute(a, 4)); }
        for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m); take(g, m.premultiply(rest)); }
      } else if (g.attributes.aRest) { const a = g.attributes.aRest; for (let i = 0; i < a.count; i++) { if (a.itemSize > 3 && a.getW(i) >= 4) continue; const [x, y] = P.toPainting(a.getX(i), a.getY(i), a.getZ(i)); d.x0 = Math.min(d.x0, x); d.x1 = Math.max(d.x1, x); d.y0 = Math.min(d.y0, y); d.y1 = Math.max(d.y1, y); } } else take(g, rest);
      const before = c.onBeforeRender; c.onBeforeRender = function (r, s, cam, geo, material, group) { if (before) before.call(this, r, s, cam, geo, material, group); material.uniforms.uRest.value.copy(c.userData.rest); if (material.uniforms.uTurn) material.uniforms.uTurn.value = c.userData.yaw || 0; material.uniformsNeedUpdate = true; };
    });
    if (any) { o.userData.restDots = d; this.paint?.refresh(d); }
  }
  /** Take a thing out of the world, and out of the painter's map. */
  removeObject(o) { this.scene.remove(o); this.parts = this.parts.filter(p => p !== o); this.pools = this.pools.filter(p => p !== o.userData.pool); if (o.userData.restDots) this.paint?.refresh(o.userData.restDots); }

  /** The hand-drawn outlines of boats, people and carts not built yet hide what stood behind them from the painter. */
  hiders() {
    if (this.standIns) this.scene.remove(this.standIns); const pen = new Pen(this.look);
    for (const e of this.entries) {
      if (e.kind !== 'cover' || e.of === 'seal' || this.gone.some(g => e.stretch === g.stretch && g.of.includes(e.of))) continue;
      const foot = Math.max(...e.shape.map(p => p[1])) - 6, x = e.shape.reduce((s, p) => s + p[0], 0) / e.shape.length, f = e.stretch === 'bridge' ? P.toLevel(x, foot) : this.deckPoint(x, foot, [[x, foot]])[0]; pen.begin(this.look.STAND_IN, 'reading');
      const up = e.shape.map(([a, b]) => { const p = P.toLevel(a, foot); return [p.X, f.Y + P.raised(a, foot, Math.min(b, foot)), f.Z]; });
      for (const t of THREE.ShapeUtils.triangulateShape(e.shape.map(p => new THREE.Vector2(...p)), [])) pen.face(t.map(i => up[i]));
    }
    for (const e of this.entries) if (e.kind === 'tree' && e.shape) { const [x, y] = e.at, Z = P.toLevel(x, y).Z; pen.begin(this.look.TREE_IN, 'reading'); const up = e.shape.map(([a, b]) => [P.toLevel(a, y).X, Math.max(0, P.raised(a, y, b)), Z]); for (const t of THREE.ShapeUtils.triangulateShape(e.shape.map(p => new THREE.Vector2(...p)), [])) pen.face(t.map(i => up[i])); }
    const [m] = pen.done(this.washes); this.standIns = m || null; if (m) { m.visible = false; this.scene.add(m); }
  }
  /** Real shapes now stand for these hand-drawn outlines (`of`: boat, people, person, animal, cart, ...): they no longer
      hide things from the painter. On the ground the outlines stay, beside the shapes' own: they hold the whole of what
      is painted there, also where a shape is a little small, so that no ghost of it is left lying. */
  built(stretch, of) { this.gone.push({ stretch, of }); this.hiders(); this.paint?.refresh(); }

  /** The points on a bridge's deck that painting dots show, for a thing whose middle is painted at (x, y) on that deck. */
  deckPoint(x, y, points) {
    let best = null;                                      // of all heights, the one where the line of sight meets the deck
    for (let Y = 0; Y < 8; Y += .02) { const p = P.atHeight(x, y, Y), h = this.deckHeight(p.X, p.Z); if (h && (!best || Math.abs(h.Y - Y) < best.off)) best = { off: Math.abs(h.Y - Y), Y: h.Y }; }
    return points.map(([a, b]) => { const p = P.atHeight(a, b, best ? best.Y : 0), h = this.deckHeight(p.X, p.Z); return { X: p.X, Y: h ? h.Y : p.Y, Z: p.Z }; });
  }

  /** Nothing the painter drew ON the ground is left lying on it: these boxes of the painting, and a margin, become bare ground or water. */
  clearGround(boxes) {
    const m = 16, own = this.made.things.map(t => t.box).filter(Boolean), all = [...own, ...boxes]; this.cleared = all.map(([a, b, c, d]) => ({ shape: [[a - m, b - m], [c + m, b - m], [c + m, d + m], [a - m, d + m]] }));
    this.ground.remask([...this.data.entries, ...this.cleared]); this.paint?.refresh();
  }
  /** Where the world ends, on the far side and on the near side, all along: the outermost thing within nine metres either way, never beyond the painting itself. */
  setEdge() {
    const n = 540, far = new Float32Array(n).fill(1e9), near = new Float32Array(n).fill(-1e9), put = (X, Z) => { for (let i = Math.max(0, Math.round(X + 31)); i <= Math.min(n - 1, X + 49); i++) { far[i] = Math.min(far[i], Z); near[i] = Math.max(near[i], Z); } };
    for (const e of this.entries) { const t = e.thing; if (t && !t.boat) { const l = this.places.built(t); for (const f of e.part.faces) { const q = l ? l.point(f.p[0]) : f.p[0]; put(q[0], q[2]); } } else if (['building', 'tree', 'wall', 'cover', 'bridge'].includes(e.kind) && e.of !== 'seal' && !this.made.replaced.has(e.id)) for (const q of e.footprint || (e.at ? [e.at] : e.line || (e.shape ? [[e.shape.reduce((s, p) => s + p[0] / e.shape.length, 0), Math.max(...e.shape.map(p => p[1]))]] : []))) { const p = Q.spot(...q); if (e.stretch !== 'bridge' || e.kind !== 'cover') put(p.X, p.Z); } }
    for (const f of this.figures?.list || []) put(f.X, f.Z); const d = new Float32Array(n * 4), at = i => { const x = Q.dotsOf(Math.min(440, Math.max(1, i - 40)), -10)[0], y = Q.dotsOf(Math.min(440, Math.max(1, i - 40)), 20)[0]; return [Q.spot(x, 0).Z, Q.spot(y, 1757).Z]; };
    for (let i = 0; i < n; i++) { const [a, b] = at(i); const more = i > 200 && i < 285 ? 9 : 0; far[i] = Math.max(a - more, far[i] > 1e8 ? a + 6 : far[i]); near[i] = Math.min(b + more, near[i] < -1e8 ? b : near[i]); }
    for (let i = 0; i < n; i++) { let a = 0, b = 0, w = 0; for (let k = -8; k <= 8; k++) { const j = Math.min(n - 1, Math.max(0, i + k)), q = 9 - Math.abs(k); a += far[j] * q; b += near[j] * q; w += q; } d[4 * i] = a / w; d[4 * i + 1] = b / w; }
    this.edgeAt = X => { const i = Math.min(n - 1, Math.max(0, Math.round(X + 40))); return [d[4 * i], d[4 * i + 1]]; }; const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; this.look.shared.uEdge.value = t;
  }

  /* ---- standing and walking ---- */

  /** The deck above a world place, if there is one: { Y, e }. Given a height too, the surface nearest to it: a bridge, the walkway under it, a raised floor. */
  deckHeight(X, Z, near) {
    if (near !== undefined) { let best = null; for (const k of [...this.decks, ...this.floors]) { const h = this.onDeck([k], X, Z); if (h && (!best || Math.abs(h.Y - near) < Math.abs(best.Y - near))) best = h; } return best; }
    return this.onDeck(this.decks, X, Z);
  }
  onDeck(decks, X, Z) {
    for (const k of decks) {
      if (!k.box) { const p = k.d.flatMap(q => [q.n, q.f]); k.box = [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]; }      // asked many thousands of times: most decks are nowhere near
      if (X < k.box[0] || X > k.box[1] || Z < k.box[2] || Z > k.box[3]) continue; const { e, d, floor } = k; for (let i = 0; i < d.length - 1; i++) {
      const a = d[i], b = d[i + 1]; if (!inside([a.n, b.n, b.f, a.f], X, Z)) continue;
      const far = c => Math.abs((c.f[0] - c.n[0]) * (Z - c.n[1]) - (c.f[1] - c.n[1]) * (X - c.n[0])) / (Math.hypot(c.f[0] - c.n[0], c.f[1] - c.n[1]) || 1), da = far(a), db = far(b), t = da + db ? da / (da + db) : 0;      // by the distance to the two cross lines, so that one piece runs into the next without a step
      return { Y: a.Y + t * (b.Y - a.Y), e, floor };
      }
    }
    return null;
  }

  /** The surface a walker at (X, Z), now at height Y, would stand on: { Y, on, e }. */
  standAt(X, Z, Y = 0) {
    const g = Q.groundAt(X, Z);
    const h = this.deckHeight(X, Z, Y);
    if (h && (Math.abs(h.Y - Y) < .9 || (g.on === 'water' && h.Y - Y < .9))) return { Y: h.Y, on: h.floor ? 'floor' : 'bridge', e: h.e, x: g.x, g: g.g };
    return g;
  }
  /** Whether a walker may be here: on land or a bridge, inside the painted scroll, not in a building. */
  canStand(X, Z, Y = 0) {
    const s = this.standAt(X, Z, Y); if (s.on === 'water' || Math.abs(s.Y - Y) > .9) return false; if (s.on === 'land' && this.ground.wetAt(s.x, s.g) > .5) return false;
    if (s.x < 40 || s.x > P.PAINTING.w - 40) return false; if (s.g < 15 || s.g > P.PAINTING.h - 12) { const e = this.edgeAt && s.x > 15400 && s.x < 20300 ? this.edgeAt(X) : null; if (!e || Z < e[0] - 1.5 || Z > e[1] + 1.5) return false; }      // in the bridge stretch things of true size reach a little beyond the painting: to where the world ends
    if (s.on !== 'bridge') for (const k of this.blocks) if (X > k.x0 && X < k.x1 && Z > k.z0 && Z < k.z1 && inside(k.b, X, Z)) return false;
    return true;
  }
  /** Where someone may be set down on foot off the bridge: the height of the ground, of a raised floor or of the walkway there, or null. Dry for half a step all round, and with room for a head under the bridge. */
  landing(X, Z) {
    const f = this.onDeck(this.floors, X, Z), Y = f ? f.Y : 0, over = this.onDeck(this.decks, X, Z); if (over && over.Y < Y + 2.1) return null; if (!this.canStand(X, Z, Y)) return null; if (this.reach(X, Z, Y, 0).some(p => p(X, Z) > 0)) return null;
    for (let a = 0; a < 8; a++) { const x = X + .5 * Math.cos(a * Math.PI / 4), z = Z + .5 * Math.sin(a * Math.PI / 4); if (!this.onDeck(this.floors, x, z) && this.wet(x, z)) return null; } return Y;
  }
  /** Whether the river is drawn there. The banks are cut out of the ground by a map of small squares (ground.js), which rounds its corners a little otherwise than groundAt does. */
  wet(X, Z, g = Q.groundAt(X, Z)) { return g.on === 'water' || this.ground.wetAt(g.x, g.g) > .5; }
  /** A walker stops short of a wall, or their eyes would be filled with one brown: more so of the plain blocks of what is not built yet, which show nothing at all from close by. Only what lies ahead counts:
      along a wall, through a door and away from it one goes as before. */
  /** Room for a head: whoever goes under the bridge does not push on in among its beams, where the way up comes down to the ground. Out again is always free. */
  low(X, Z, dX, dZ, floor) { const h = this.onDeck(this.decks, X, Z); if (!h || h.Y < floor + .9 || h.Y > floor + 2.7) return false; const b = this.onDeck(this.decks, X - dX, Z - dZ); return !b || h.Y < b.Y - 1e-4 || b.Y > floor + 2.7; }
  wallAhead(X, Z, dX, dZ, floor) {
    const l = Math.hypot(dX, dZ); if (l < 1e-6) return false; const x = dX / l, z = dZ / l; if (this.standAt(X, Z, floor).on === 'bridge') return false;
    for (const k of this.blocks) {
      if (X < k.x0 - 1.3 || X > k.x1 + 1.3 || Z < k.z0 - 1.3 || Z > k.z1 + 1.3) continue; if (k.long === undefined) { const e = k.b.map((p, i) => { const q = k.b[(i + 1) % k.b.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }); k.long = Math.max(...e); k.off = k.e.thing ? .6 : 1.2; }
      if (k.long < 1.5) continue; for (let i = 0; i < k.b.length; i++) { const p = k.b[i], q = k.b[(i + 1) % k.b.length], ex = q[0] - p[0], ez = q[1] - p[1], n = Math.hypot(ex, ez); if (n < 1.2) continue; const det = x * ez - z * ex; if (Math.abs(det) < .35 * n) continue; const t = ((p[0] - X) * ez - (p[1] - Z) * ex) / det, u = ((p[0] - X) * z - (p[1] - Z) * x) / det; if (t >= 0 && t < k.off && u >= 0 && u <= 1) return true; }
    } return false;
  }
  /** The entry of the ground at a level painting place: the smallest road, field or water there, else open ground. */
  groundEntry(x, y, water) {
    const hit = this.entries.filter(e => e.outline && (water ? e.kind === 'water' : e.kind !== 'water') && inside(e.outline, x, y));
    const area = e => { let s = 0; const o = e.outline; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s); };
    return hit.sort((a, b) => area(a) - area(b))[0] || this.byId.get('land');
  }

  /* ---- each picture ---- */

  /** Nobody is seen from inside: whoever the eye is all but in is not drawn at all, everyone else is whole. How far off: a person, from their middle; an animal, from the nearest of its joints; the chair and
      the barrows, from their sides. On foot one never comes so near (reach); flying, one may pass through. Nor is anybody drawn whose skin, or load, lies so close before the eye that it would be cut open: a leaning head is far from its own middle. */
  giveWay() {
    const s = this.look.shared, eye = s.uEye.value, out = []; s.uInside.value = lens.uLensOn.value > 0 ? 0 : .5; if (!lens.uLensOn.value && this.figures?.list) { const afoot = s.uGrain.value > 0; this.figures.list.forEach((f, i) => { const d = this.farOff(f, eye); if (d < GONE[f.kind] || d < (afoot ? .98 : 2.6) && this.touches(i, eye, afoot ? .155 : .195)) out.push([f.entry.number, 1]); }); }
    s.uGiveN.value = Math.min(8, out.length); out.slice(0, 8).forEach((q, i) => s.uGive.value[i].set(...q)); return out;
  }
  /** For one body: a corner of its skin -> where it is now, measured from the eye. */
  bentPoint(i, eye) {
    const b = this.figures.batch; const g = b.skin.attributes, pos = g.position.array, bone = g.aBone.array, J = b.joints, row = J.length / b.n * i, at = new Map();
    return v => { let q = at.get(v); if (q) return q; const x = pos[3 * v], y = pos[3 * v + 1], z = pos[3 * v + 2], k = bone[4 * v + 2], A = row + bone[4 * v] * 12, B = row + bone[4 * v + 1] * 12; q = [0, 0, 0]; for (let a = 0; a < 3; a++) { const o = 4 * a, m = J[A + o] * x + J[A + o + 1] * y + J[A + o + 2] * z + J[A + o + 3]; q[a] = (k > .001 ? m * (1 - k) + (J[B + o] * x + J[B + o + 1] * y + J[B + o + 2] * z + J[B + o + 3]) * k : m) - (a ? a === 1 ? eye.y : eye.z : eye.x); } at.set(v, q); return q; };
  }
  /** Whether somebody's skin, as it is bent now, comes within r of the eye. Asked only of the few who are close. */
  touches(i, eye, r) {
    const F = this.figures.batch.faces[i]?.[0]; if (!F) return false; const put = this.bentPoint(i, eye);
    for (let t = 0; t < F.length; t += 3) { const p = put(F[t]), q = put(F[t + 1]), s = put(F[t + 2]); let far = false; for (let a = 0; a < 3 && !far; a++) far = Math.min(p[a], q[a], s[a]) > r || Math.max(p[a], q[a], s[a]) < -r; if (far) continue; T3.set(A3.set(...p), B3.set(...q), C3.set(...s)).closestPointToPoint(O3, D3); if (D3.lengthSq() < r * r) return true; } return false;
  }
  /** On foot: everyone within reach of a place, each as a measure of how much nearer than KEEP a place is to them (over 0: too near). */
  reach(X, Z, floor, far = 2.2) { const out = []; for (const f of this.figures?.list || []) if (Math.abs(f.X - X) < far + 2 && Math.abs(f.Z - Z) < far + 2 && Math.abs(f.Y - floor) < 1.1) { const p = (x, z) => KEEP[f.kind] - this.beside(f, x, z); p.room = f.kind === 'person' ? .045 : .16; if (p(X, Z) > -far) out.push(p); const l = this.loads(f, X, Z, floor); if (l) out.push(l); } return out; }
  /** What somebody holds out before the eyes of whoever stands there: a basket on a pole, a tray on the head. One keeps a hand's breadth and a half off that too. */
  loads(f, X, Z, floor) {
    if (Math.hypot(f.X - X, f.Z - Z) > 2.4) return null; const b = this.figures.batch, i = this.figures.list.indexOf(f), F = b?.faces[i]?.[0]; if (!F) return null; const P = [], y = floor + 1.6, seen = new Set(), eye = { x: 0, y: 0, z: 0 }, put = this.bentPoint(i, eye);
    for (const v of F) { if (seen.has(v)) continue; seen.add(v); const q = put(v); if (Math.abs(q[1] - y) < .3 && Math.hypot(q[0] - f.X, q[2] - f.Z) > .3) P.push(q); } if (!P.length) return null;
    const p = (x, z) => { let d = 9; for (const q of P) d = Math.min(d, Math.hypot(q[0] - x, q[2] - z)); return .22 - d; }; p.room = .3; return p;
  }
  /** How far a place on the ground is from somebody, looked at from above. */
  beside(f, X, Z) {
    const dx = X - f.X, dz = Z - f.Z; if (f.kind === 'thing') { const c = Math.cos(f.heading), n = Math.sin(f.heading), [a, b] = f.r.type === 'chair' ? [.34, .42] : [.4, .75]; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * n) - a), Math.max(0, Math.abs(dx * n + dz * c) - b)); }
    if (f.kind === 'person' || !f.now?.P) return Math.hypot(dx, dz); let d = 9; for (const p of f.now.P) d = Math.min(d, Math.hypot(dx - p[0] * f.size, dz - p[2] * f.size)); return d;
  }
  /** Whether the way on leads out of the world, where only bare silk is left to see: a walker is stopped while there is still ground before the eyes. 1: go on; 0: no farther; between: slower and slower. Only outward; back is always free. */
  outward(X, Z, dX, dZ) {
    if (!this.edgeAt) return 1; const [far, near] = this.edgeAt(X), soft = m => Math.min(1, Math.max(0, m / 1.5)); let k = 1; if (dZ < 0) k = Math.min(k, soft(Z - far - RIM)); if (dZ > 0) k = Math.min(k, soft(near - RIM - Z)); return k;
  }
  farOff(f, eye) {
    const dx = eye.x - f.X, dz = eye.z - f.Z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) return 9; const up = t => Math.max(0, eye.y - f.Y - t, f.Y - eye.y);
    if (f.kind === 'thing') { const c = Math.cos(f.heading), n = Math.sin(f.heading), u = Math.abs(dx * c - dz * n), v = Math.abs(dx * n + dz * c), [a, b, t] = f.r.type === 'chair' ? [.34, .42, 1.95] : [.4, .75, 1.55]; return Math.hypot(Math.max(0, u - a), Math.max(0, v - b), up(t)); }
    if (f.kind === 'person' || !f.now?.P) return Math.hypot(dx, dz, up(f.size * 1.02));
    let d = 9; for (const p of f.now.P) d = Math.min(d, Math.hypot(dx - p[0] * f.size, eye.y - f.Y - p[1] * f.size, dz - p[2] * f.size)); return d;
  }

  /** view: see Ground.update. Hides what is out of sight, then nothing more: the page draws. */
  /** The painter's view, "The world from his side": every built thing, boat and person stands where he drew it. The place itself is not touched. */
  seat(on) {
    const turned = !!this.seated !== on; if (turned) { this.seated = on; for (const p of this.pools) p.seat?.(on); this.moving.seat(on); const boat = this.life?.boat; if (!on && boat) { boat.dirty = true; boat.flush(); } }
    const list = this.figures?.list || []; if (turned || on) for (const f of list) f.changed = true; if (!on) return null; const was = list.map(f => [f.X, f.Y, f.Z, f.size]);
    for (const f of list) { const l = f.layout; if (!l) continue; const [X, Z] = Q.go(l.X, l.Z); f.X = X; f.Y = l.Y || 0; f.Z = Z; f.size = l.size; } return () => list.forEach((f, i) => { [f.X, f.Y, f.Z, f.size] = was[i]; });
  }
  prepare(view) {
    this.giveWay();
    if (this.look.shared.uShow.value === 1 && !this.slimmed) { this.slimmed = true; this.scene.traverse(o => o.userData.pool?.slim?.()); }
    const back = this.seat(!view.eye); try { this.figures?.prepare(view); } finally { back?.(); }
    if (this.renderer) { this.shade ||= this.figures && new Shade(this, this.renderer); this.shade?.prepare(view, (X, Z) => Q.groundAt(X, Z).on); }
    this.ground.update(view); this.look.shared.uTime.value = this.water.phase;
    for (const o of this.parts) o.visible = !o.userData.hidden && (view.sees(o.userData.box, null) || !view.eye && !!o.userData.restDots && view.sees(o.userData.box, o.userData.restDots));
    if (this.paint) {                                      // the painting, as sharp as each thing in sight needs it
      const need = []; let x0 = 1e9, x1 = -1e9; for (const o of this.parts) { const d = o.userData.restDots || (o.userData.cut && view.dotsOf(o.userData.box)); if (!o.visible || !d) continue; for (const c of view.cells(d, o.userData.box)) { x0 = Math.min(x0, c[0].x0); x1 = Math.max(x1, c[0].x1); need.push(c); } }
      this.paint.want(need); if (x1 > x0) this.paint.see({ x0: Math.max(0, x0), x1: Math.min(P.PAINTING.w - 1, x1) }); else this.paint.unmapped = 0;
    }
    // last, for drawing the painter's map borrows the pools: this may be the only picture for a while
    for (const p of this.pools) if (p.mesh.visible) { p.update(view); p.mesh.visible = p.drawn > 0; }
  }

  /** Whether anything is still on its way: tiles, or the painter's map. */
  get waiting() { return (this.river || 0) + this.ground.wanted + (this.paint ? this.paint.missing + this.paint.unmapped : 0); }

  /** Draw the counting picture, small, and give it back: for each dot the mark (red) and the entry (green, blue). */
  count(renderer, camera, w, h, show = 2, asked = true) {
    if (!this.target || this.target.width !== w || this.target.height !== h) { this.target?.dispose(); this.target = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.pixels = new Uint8Array(w * h * 4); }
    const s = this.look.shared, was = s.uShow.value, size = s.uSize.value.clone(), colour = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    s.uShow.value = show; s.uAsked.value = asked ? 1 : 0; s.uSize.value.set(w, h); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(this.scene, camera);
    renderer.readRenderTargetPixels(this.target, 0, 0, w, h, this.pixels);
    renderer.setRenderTarget(null); renderer.setClearColor(colour, alpha); s.uShow.value = was; s.uSize.value.copy(size);
    return this.pixels;
  }
  /** The share of what is on screen under each mark, in whole parts of a hundred, adding up to 100. */
  shares(renderer, camera, w, h) {
    const px = this.count(renderer, camera, w, h, 2, false), n = [0, 0, 0, 0, 0, 0]; let all = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i]) { n[px[i]]++; all++; }
    if (!all) return null;
    const raw = n.map(v => v * 100 / all), out = raw.map(Math.floor); let left = 100 - out.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => out[i]++);
    return Object.fromEntries(this.look.MARKS.map((m, i) => [m, out[i]]).slice(1));
  }
}
export { P, Q, lens, inside };
