/* Everyone as an agent: a card (what they are about), a place in it, and the few rules of life.js for getting along with the
   rest. Nothing here knows a story; the scenes come from the cards and from who is in whose way. */
import { qMul, qInv, qRot, qYaw } from '../kinds/figure/bones.js';
const { sin, cos, atan2, abs, min, max, PI } = Math, hypot = (a, b) => Math.sqrt(a * a + b * b), wrap = a => atan2(sin(a), cos(a)), RAD = PI / 180;
const OFF = [0, 10, -10, 22, -22, 36, -36, 54, -54, 75, -75, 100, -100].map(v => v * RAD), WIDE = { person: .165, beast: .20 }, ROOM = { rider: .42, chair: .5, barrow: .48, pack: .34 }, PACE = .62;
const f0 = a => a.f.doing.startsWith('walk') && !a.f.home;
const LEAST = .41;                                       // metres between the middles of two people, however hard they squeeze
const FIRM = /leaning|sitting|squatting|climbing/;
const UPRIGHT = ['waits', 'rest', 'stand', 'stand-pole', 'easy', 'tend', 'at-rail', 'back-rest'], STIRS = new Set(['easy', 'at-rail', 'seated', 'on-ground', 'tend', 'crouch', 'back-rest']), CALM = new Set([...UPRIGHT, 'sit', 'squat', 'lean', 'seated', 'on-ground', 'crouch']), GLANCE = [0, .45, -.4, .3, 0, -.55];

export class People {
  constructor(world, data, map, boat) {
    this.world = world; this.map = map; this.boat = boat; this.data = data; this.places = data.places; this.crowd = world.figures; this.byId = new Map(); this.list = [];
    for (const c of data.cards) { const f = this.crowd.byId.get(c.id); if (!f) throw new Error('a card for nobody: ' + c.id); const a = { id: c.id, c, f, size0: f.size, aboard: /^(boat|roof)/.test(f.r.on), wide: WIDE[f.kind], firm: FIRM.test(f.r.posture || '') || ['seated', 'on-ground', 'crouch'].includes(c.rest?.move) || /outside|stall|tied|driverless|eat/.test(c.then[0].because) && !c.then[0].for }; this.byId.set(c.id, a); this.list.push(a); }
    const order = new Map(this.crowd.list.map((f, i) => [f.id, i])); this.list.sort((a, b) => (a.c.order ? 0 : 1) - (b.c.order ? 0 : 1) || order.get(a.id) - order.get(b.id));
    /* the ground under a walker: the world's own, eased into the painted footing near the painted place (the figures' own rule
       holds the painted height for a whole body length and then lets go, which on the bridge's slope is a drop) */
    /* what the world says of the height where the map cannot tell (on a floor, among benches): asked once for every place of 2 cm, and kept, since it never changes */
    const known = new Map(), stand = (X, Z, Y) => { const i = Math.round(X * 50), j = Math.round(Z * 50), k = Math.round(Y * 10), key = ((i + 1000) * 65536 + j + 32768) * 256 + k + 128; let y = known.get(key); if (y === undefined) { if (known.size > 150000) known.clear(); y = world.standAt(i / 50, j / 50, k / 10).Y; known.set(key, y); } return y; };
    for (const a of this.list) if (a.aboard) { const Y = a.f.painted.Y; a.f.floor = () => Y; } else if (!a.f.mount) { const f = a.f, p = f.painted, at = world.standAt(p.X, p.Z, p.Y).Y, good = abs(at - p.Y) < .9, off = good ? p.Y - at : 0; a.hold = 1; f.floor = (X, Z, Y) => { const d = hypot(X - p.X, Z - p.Z) / (1.1 * a.size0), y = map.height(X, Z, Y) ?? stand(X, Z, Y); if (abs(y - Y) > .9) return Y;      // a foot beyond the edge of the deck does not go down to the ground
      return d >= 1 ? y : !good && abs(y - p.Y) > .9 ? p.Y : y + off * a.hold * (1 - d); }; }      // hold: 1 at the painted moment; once time runs the feet come down on what is really under them
    for (const a of this.list) { const s = a.c.then[0]; if (s.do === 'with') { a.lead = this.byId.get(s.who); a.how = s; } }
    for (const a of this.list) { let r = a; while (r.lead) r = r.lead; a.party = r.id; a.head = r; a.rank = a.lead ? this.list.filter(b => b.lead === a.lead && !b.f.mount && !b.how.trail).indexOf(a) + this.list.filter(b => b.lead === a.lead && b.how.trail).length : 0; }
    this.things = this.crowd.list.filter(f => f.kind === 'thing').map(t => ({ t, a: this.byId.get(t.by[0].id), size0: t.size }));
    this.seats = data.seats.map(s => ({ ...s }));
    this.rail = this.railPlaces(0); this.farRail = this.railPlaces(1); this.midst = this.midPlaces(); const own = p => this.list.some(a => !a.aboard && !a.f.mount && hypot(a.f.painted.X - p.X, a.f.painted.Z - p.Z) < .55); this.midst = this.midst.filter(p => !own(p)); this.stops = this.farRail.filter(p => p.s > 3.8 && !own(p));      // never on a place someone may come home to
    this.reset(() => .5);
  }
  /** places to stand along a rail, looking down at the water: 0 the near one, 1 the far one. s: metres along the bridge from its near foot */
  railPlaces(side) { const W = this.world.places, out = [], half = W.frame.width / 2; for (let s = 1; s <= W.frame.length + 2.6; s += .6) for (const inn of [.8, 1.35]) { const [X, Y, Z] = W.onFrame(s, (side ? 1 : -1) * (half - inn)), c = this.map.square(X, Z, Y); if (c >= this.map.n && this.map.open[c]) out.push({ X, Z, Y, inn, s, side, u: (side ? 1 : -1) * (half - inn), part: this.data.parts.findIndex(d => s >= d.from && s < d.to) }); } return out.sort((a, b) => a.inn - b.inn); }
  /** places to stop on the open deck: either side of the middle line, where chairs and riders pass, with two metres and more left free between them */
  midPlaces() { const W = this.world.places, out = []; for (let s = 1; s <= W.frame.length + 3; s += .8) for (const u of [-2.7, -1.2, 1.2, 2.7]) { const [X, Y, Z] = W.onFrame(s, u), c = this.map.square(X, Z, Y); if (c >= this.map.n && this.map.open[c]) out.push({ X, Z, Y, inn: 0, s, side: u > 0 ? 1 : 0, u, mid: true, part: this.data.parts.findIndex(d => s >= d.from && s < d.to) }); } return out; }
  /** nobody there, and nobody on the way there */
  spare(p, a) { return this.room(p.X, p.Z, p.Y, .3 * a.f.size, a) && !this.list.some(q => q !== a && q.trip && hypot(q.trip.to.X - p.X, q.trip.to.Z - p.Z) < .55); }
  /** the way a man at the rail faces: out over the water */
  outward(p) { const c = this.world.places.frame.across, k = p.side ? 1 : -1; return { X: p.X + 4 * k * c[0], Z: p.Z + 4 * k * c[1] }; }

  reset(draw) {
    this.n = 0; this.t = 0; this.last = this.strolled = 0; this.meetings = []; this.map.reset(); this.lost = 0; for (const s of this.seats) s.by = null;
    for (const a of this.list) Object.assign(a, { i: 0, s: {}, trip: null, over: null, meet: null, note: null, back: null, held: 0, minds: 0, stuck: 0, path: null, k: .9 + .2 * draw(), side: 0, vx: 0, vz: 0, px: a.f.X, pz: a.f.Z, sitting: false, say: null, quiet: 0, there: false, eye: null, turned: 0, wants: 0, mine: null, done: null, lock: null, glide: null, bend: 0, asked: null, breath: false, base: undefined, hold: 1, trail: null, on: false, from: null, gap0: 0, behind: 0, gone: 0, near: 0, waits: 0, wx: a.f.X, wz: a.f.Z, speak: null, seek: 0, py: a.f.Y, v: 0, by: null, inside: false, file: 0, at: 0, went: false, lag: draw() });
    /* Rule 9: whoever leads a party goes no faster than the slowest of them can keep up with */
    for (const a of this.list) { a.gait = PACE * a.size0 * a.c.pace * a.k; a.leads = this.list.some(b => b.lead === a); } for (const a of this.list) if (a.lead && !a.f.mount) a.head.gait = min(a.head.gait, .92 * PACE * a.size0 * a.k);
    for (const { t, size0 } of this.things) { t.size = size0; } this.look();
  }
  /* ---- what is where ---- */
  /** Rule 12: how many people are staying on each part of the deck (data.parts; whoever only passes through does not count), and in `fill` also how many are on their way to stop there */
  parts() {
    const F = this.world.places.frame, c = F.near_foot.centre, D = this.data.parts; this.fill = D.map(() => 0); this.here = D.map(() => 0); const along = q => (q.X - c[0]) * F.along[0] + (q.Z - c[1]) * F.along[1]; this.cells = new Map();
    for (const a of this.list) { a.part = -1; const f = a.f; if (f.kind !== 'person' || a.aboard) continue; const x = f.X - c[0], z = f.Z - c[1], u = x * F.across[0] + z * F.across[1], s = x * F.along[0] + z * F.along[1]; if (abs(u) > F.width / 2 || (f.mount ? f.mount.Y : f.Y) < -.1 && !a.c.rest?.how.hang) continue; a.part = D.findIndex(d => s >= d.from && s < d.to); if (a.part < 0) continue; const T = a.head.trip || f.mount && this.byId.get(f.mount.id).trip; if (T) { const e = along(T.to); if (e < D[a.part].from || e >= D[a.part].to) continue; }      // only passing through
      this.fill[a.part]++; this.here[a.part]++; const k = this.cell(a.part, s, u); this.cells.set(k, (this.cells.get(k) || 0) + 1); }
    for (const a of this.list) { const to = a.trip && a.c.then[a.i].do === 'pause' && a.s.to; if (to && a.part !== to.part) { this.fill[to.part]++; const k = this.cell(to.part, to.s, to.u); this.cells.set(k, (this.cells.get(k) || 0) + 1); } }
  }
  /** each part is six cells, three along by two across */
  cell(part, s, u) { const d = this.data.parts[part]; return part * 6 + min(2, max(0, Math.floor((s - d.from) / (d.to - d.from) * 3))) * 2 + (u > 0 ? 1 : 0); }
  /** someone whose time is up stays a little longer, though not for ever, where the deck would grow thin without them */
  stays(a, m) { m.most ??= 300 + 300 * this.draw(); const k = a.part; if (k < 0) return false; if (this.here[k] > this.data.parts[k].want || this.here[k] > this.data.parts[k].want - (k === 2 ? 1 : 2) && this.t > (m.till0 ?? m.till) + m.most && this.t > this.last + 25) { if (this.here[k]-- <= this.data.parts[k].want) this.last = this.t; return false; } if (!(m.ask > this.t)) m.ask = this.t + 2 + 4 * this.draw(); return true; }      // one at a time
  /** Rule 13: nobody sets out over the top toward the far end while several others are on their way up or over it: they wait their turn, one by one */
  crest(a, to) {
    const F = this.world.places.frame, c = F.near_foot.centre, along = q => (q.X - c[0]) * F.along[0] + (q.Z - c[1]) * F.along[1]; if (a.leads || a.part < 0 || along(a.f) > 16 || along(to) < 9.5) return true; let n = 0;
    for (const b of this.list) { if (b === a || b.part < 0 || b.f.kind !== 'person') continue; const h = b.head, T = h.trip || b.f.mount && this.byId.get(b.f.mount.id).trip; if (T && !h.meet && along(T.to) >= 9.5 && along(b.f) > 1 && along(b.f) < 18) n++; }      // everyone on the way up or over, and each of a party
    return n < (this.t < 62 ? 6 : 7);
  }
  /** Rule 14: a chair, a rider or a string of animals waits on the bank until no other such party is crossing the bridge; and whoever has waited longest goes first */
  clearWay(a, to) { if (!a.leads || !a.c.heavy || this.inPart(a.f) >= 0) return true; const over = (p, q) => p.Z > 1 !== q.Z > 1; const M = this.world.places.onFrame(9, 0), off = q => hypot(q.f.X - M[0], q.f.Z - M[2]);      // from bank to bank: the river runs along Z = 0. Whoever is still a long way off does not hold up those who are at the bridge
    if (!over(a.f, to)) return true; a.asked ??= this.t; if (this.list.some(b => b !== a && b.leads && b.c.heavy && (b.trip ? this.onBridge(b) || over(b.f, b.trip.to) && off(b) < off(a) + 35 : b.asked != null && (b.asked < a.asked || b.asked === a.asked && b.id < a.id)))) return false; a.asked = null; return true; }
  onBridge(a) { return this.list.some(b => b.head === a && this.inPart(b.f) >= 0); }
  inPart(f) { const F = this.world.places.frame, c = F.near_foot.centre, x = f.X - c[0], z = f.Z - c[1], s = x * F.along[0] + z * F.along[1]; return abs(x * F.across[0] + z * F.across[1]) > F.width / 2 ? -1 : this.data.parts.findIndex(d => s >= d.from && s < d.to); }
  look() {
    this.parts();
    const g = this.grid = new Map(), put = (a, X, Z, Y, r) => { const d = { a, X, Z, Y, r, vx: a.vx, vz: a.vz }, k = Math.floor(X / 2) * 4096 + Math.floor(Z / 2); const l = g.get(k); if (l) l.push(d); else g.set(k, [d]); };
    for (const a of this.list) { if (a.aboard || a.f.mount) continue; const f = a.f; if (f.kind === 'beast') { const s = sin(f.heading), c = cos(f.heading), z = f.size; for (const o of [.36, 0, -.40]) put(a, f.X + s * o * z, f.Z + c * o * z, f.Y, a.wide * z); } else put(a, f.X, f.Z, f.Y, a.wide * f.size); }
    for (const { t, a } of this.things) put(a, t.X, t.Z, t.Y, (t.r.type === 'chair' ? .24 : .22) * t.size);
  }
  /** whoever comes within R of here with any part of their width. (The squares are looked through half a metre farther out than R: someone stands in the square of their own middle.) */
  about(X, Z, Y, R) { const out = [], F = R + .5, a = Math.floor((X - F) / 2), b = Math.floor((X + F) / 2), c = Math.floor((Z - F) / 2), d = Math.floor((Z + F) / 2); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = this.grid.get(i * 4096 + j); if (l) for (const q of l) if (abs(q.Y - Y) < 1.2 && hypot(q.X - X, q.Z - Z) < R + q.r) out.push(q); } return out; }
  /** is there room for one more here? */
  room(X, Z, Y, r, me) { return !this.about(X, Z, Y, r).some(q => q.a !== me && q.a.party !== me.party); }

  /* ---- going somewhere ---- */
  radius(a) { return a.c.heavy ? ROOM[a.c.heavy] : .16 * a.f.size; }
  go(a, to, o = {}) { const t = a.trip = { to, o, done: false, i: 0, ask: null }; a.stuck = 0; if (this.asPainted(a) || this.resting(a)) a.inside = false; this.plan(a, t); return t; }
  plan(a, t) { const f = a.f; if (t.ask) this.map.drop(t.ask); const crowd = []; for (const b of this.list) if (b !== a && b.party !== a.party && !b.aboard && !b.f.mount && !b.trip && (b.firm || hypot(b.f.X - f.X, b.f.Z - f.Z) < 14)) crowd.push([b.f.X, b.f.Z, b.f.Y, b.wide * b.f.size + this.radius(a) * .5]); t.ask = this.map.ask({ X: f.X, Z: f.Z, Y: f.Y }, { X: t.to.X, Z: t.to.Z, Y: t.to.Y || 0 }, this.radius(a), crowd); }
  /** Rule 2 and 3: of a few headings, take the one that leads nearest to where one is going before anything is in the way, and go no faster than one can stop. */
  steer(a, tx, tz, want) {
    const f = a.f, z = f.size, dx = tx - f.X, dz = tz - f.Z, D = hypot(dx, dz), base = atan2(dx, dz), H = min(1.7 * z, max(D, .5 * z)), heavy = !!a.c.heavy, ease = max(a.stuck > 12 ? .36 : .5, 1 - .11 * a.stuck), mine = (f.kind === 'beast' ? .27 : a.wide) * z, near = this.about(f.X, f.Z, f.Y, H + .6 * z).filter(q => q.a !== a && (q.a.party !== a.party || (a.lead ? !a.how.trail : q.a.how?.trail || a.c.heavy === 'chair'))), here = this.map.free(f.X, f.Z, f.Y), wall = a.inside ? max(.05, min(.10 * z, here)) : min(.10 * z, here), v0 = max(want, .1); let best = 1e9, off = 0, room = 0, who = null;
    for (const o of OFF) {
      const s = sin(base + o), c = cos(base + o); let go = H, by = null;
      for (const q of near) { const give = q.a.party === a.party ? .8 : q.a.c.heavy && !heavy ? 1.2 : heavy && !q.a.c.heavy ? .85 : 1, R = max((mine + q.r) * ease * give, min(LEAST, mine + q.r)), x = q.X - f.X, y = q.Z - f.Z, wx = s * v0 - q.vx, wz = c * v0 - q.vz, g = x * x + y * y - R * R, b = x * wx + y * wz; if (g <= 0) { if (b > 0) { go = 0; by = q.a; } continue; } const w = wx * wx + wz * wz, d = b * b - w * g; if (b <= 0 || d <= 0 || w < 1e-6) continue; const e = (b - Math.sqrt(d)) / w * v0; if (e < go) { go = e; by = q.a; } }
      let y = f.Y; for (let e = .18 * z; e < go; e += .18 * z) { const q = this.map.square(f.X + s * e, f.Z + c * e, y); if (q < 0 || this.map.far[q] / 10 < wall || abs(this.map.Y[q] - y) > .38) { go = e - .18 * z; by = null; break; } y = this.map.Y[q]; }
      const m = go * go + H * H - 2 * go * H * cos(o) + .05 * abs(o - a.side) * z - (o < 0 ? .004 : 0); if (m < best) { best = m; off = o; room = go; who = by; }
    }
    a.side = off; a.by = who; if (heavy && who && room < 1.1 * z) this.askAside(a, who); return { a: base + off, v: min(want, max(0, room - .08 * z) / .7) };
  }
  /** Rule 3: a path is followed a little to its right-hand side where there is room, so that those who meet pass each other */
  keepRight(a, p) { const r = this.radius(a), off = .22 + .28 * a.f.size, out = []; let was = { X: a.f.X, Z: a.f.Z, Y: a.f.Y }; for (let i = 0; i < p.length; i++) { let q = p[i]; if (i < p.length - 1) { const n = p[i + 1], h = atan2(n.X - was.X, n.Z - was.Z); for (const k of [1, .6]) { const s = { X: q.X - cos(h) * off * k, Z: q.Z + sin(h) * off * k, Y: q.Y }, c = this.map.square(s.X, s.Z, q.Y); if (c < 0 || !this.map.open[c] || this.map.far[c] < r * 10 + 1 || abs(this.map.Y[c] - q.Y) > .7) continue; s.Y = this.map.Y[c]; if (this.map.clear(was, s, min(.2, r)) && this.map.clear(s, n, min(.2, r))) { q = s; break; } } } out.push(q); was = q; } return out; }
  /** one look ahead, ten times a second */
  /** never through a body: whoever has come too near another is moved off by a finger's breadth at a time */
  off(a) { const f = a.f; let mx = 0, mz = 0; for (const q of this.about(f.X, f.Z, f.Y, .14)) { if (q.a === a || q.a.f.mount) continue; const g = q.a.f, o = g.kind === 'beast' ? q : g, x = f.X - o.X, y = f.Z - o.Z, d = hypot(x, y) || .01, near = q.a.party === a.party && !(f.kind === 'person' && g.kind === 'person') ? max(LEAST, .13 * (f.size + g.size) / 2) : f.home ? LEAST - .03 : LEAST + .04; if (d > near) continue; const k = min(d < LEAST - .03 ? .055 : .034, .01 + .5 * (near - d)) * (f0(a) ? 1 : .5); mx += x / d * k; mz += y / d * k; } if (!mx && !mz) return; const L = hypot(mx, mz), k = min(1, .052 / L); for (const [u, v] of [[mx, mz], [mx, 0], [0, mz]]) { const X = f.X + u * k, Z = f.Z + v * k, c = this.map.square(X, Z, f.Y); if (c >= 0 && this.map.open[c] && abs(this.map.Y[c] - f.Y) < .36) { f.X = X; f.Z = Z; return; } } }
  walk(a) {
    const f = a.f, t = a.trip, z = f.size; if (t.ask) { if (!t.ask.done) return; if (!t.ask.path && !t.path) { t.done = t.lost = true; this.lost++; this.halt(a); a.trip = null; return; } if (t.ask.path) { t.path = this.keepRight(a, t.ask.path); t.i = 0; } t.ask = null; }
    if (t.last) { if (f.goal && (this.t > (t.by ??= this.t + 6) || !t.o.exact && this.about(f.X, f.Z, f.Y, .16).some(q => q.a !== a && !q.a.trip && hypot(q.X - f.X, q.Z - f.Z) < LEAST))) this.halt(a); if (f.goal === null) { t.done = true; a.trip = null; a.stuck = 0; } return; }
    const p = t.path; const me = { X: f.X, Z: f.Z, Y: f.Y }; while (t.i < p.length - 1) { const d = hypot(p[t.i].X - f.X, p[t.i].Z - f.Z); if (d < .15 * z || !(t.tight > this.t) && (d < .45 * z && this.map.clear(me, p[t.i + 1], .1)) || this.map.clear(me, p[t.i + 1], t.tight > this.t ? this.radius(a) : min(.25, this.radius(a) * .8))) t.i++; else break; }
    const q = p[t.i], end = t.i === p.length - 1, d = hypot(q.X - f.X, q.Z - f.Z); let v = a.gait; if (t.o.pace) v *= t.o.pace; this.meeting(a); if (a.meet) v = 0;
    if (a.head === a && this.tail(a)) v *= .3;
    if (end && d < .7 * z) { const g = t.o.exact ? t.to : q; if (t.o.exact || d < .1 * z || this.room(g.X, g.Z, f.Y, .16 * z, a) || a.stuck > 5) { t.last = true; f.walkTo(a.stuck > 5 && !t.o.exact ? { X: f.X, Z: f.Z } : { X: g.X, Z: g.Z }, { speed: v * .8, ...t.o.stop }); return; } v *= .3; }
    if (a.back) { if (this.t < a.back.till) { const s = this.steer(a, a.back.X, a.back.Z, .55 * PACE * z); this.drive(a, s.a, s.v); return; } a.back = null; a.stuck = 1; this.plan(a, t); return; }      // giving way to someone who comes the other way
    const s = v > 0 ? this.steer(a, q.X, q.Z, v) : { a: f.heading, v: 0 }; this.drive(a, s.a, s.v); this.patience(a, s.v, v);
  }
  /** Two who bear a chair cannot turn round under it (figure/mover.js, turn): they come about in an arc, no more than 48 degrees off the way of the chair, to the nearer side, or to the one with more room if they have to go right round */
  arc(a, h, v) { const f = a.f, c = f.holds.heading, d = wrap(h - c), most = .84; if (abs(d) <= most) { a.bend = 0; return [h, v]; } const room = k => { let r = 9; for (const [e, s] of [[1, .84], [2, 1.5], [2.8, 2.2]]) r = min(r, this.map.free(f.X + sin(c + k * s) * e, f.Z + cos(c + k * s) * e, f.Y)); return r; }; if (abs(d) < 2.4) a.bend = Math.sign(d); else if (!a.bend) { const r = room(1), l = room(-1); a.bend = min(r, .9) > min(l, .9) + .1 ? 1 : min(l, .9) > min(r, .9) + .1 ? -1 : Math.sign(d); } return [c + a.bend * most, min(v, .5 * f.size)]; }
  drive(a, h, v) { if (a.f.holds?.pair && !a.lead) [h, v] = this.arc(a, h, v); const f = a.f, g = { X: f.X + sin(h) * 1.3 * f.size, Z: f.Z + cos(h) * 1.3 * f.size }; if (!f.doing.startsWith('walk')) { if (v < .02) return; f.walkTo(g, { speed: v }); a.went = true; } else { f.goal = g; f.o.to = g; f.o.speed = v; f.faceTo = null; f.home = false; } a.v = v; }
  halt(a, then = 'stand') { const f = a.f; if (f.doing.startsWith('walk')) f.play(then); f.goal = null; }
  /** Rule 4 and 5: someone standing in the way is asked to step aside; whoever waits long squeezes by, then looks for another way. */
  patience(a, v, want) {
    if (want <= 0) return; if (v > .3 * want) { a.stuck = max(0, a.stuck - .3); return; } a.stuck += .1; const b = a.by;
    if (!b && a.stuck > 1.5 && a.trip && !a.trip.ask && !(a.trip.tight > this.t - 4)) { a.trip.tight = this.t + 8; this.plan(a, a.trip); }      // held up by a corner, not by a person: look again, and go round it step by step
    if (b && a.stuck > 1.2) this.askAside(a, b);
    if (b && b.trip && !b.back && a.stuck > 3 && b.stuck > 1.5 && a.trip && !a.trip.ask && !a.c.heavy && a.head === a && (b.c.heavy || this.draw() < .12)) { const f = a.f, h = atan2(f.X - b.f.X, f.Z - b.f.Z); let best = null, g = 0; for (const d of [0, 45, -45, 80, -80]) { const X = f.X + sin(h + d * RAD) * 1.5, Z = f.Z + cos(h + d * RAD) * 1.5, r = min(this.map.free(X, Z, f.Y), .8) - .25 * this.about(X, Z, f.Y, .5).length; if (r > g) { g = r; best = { X, Z }; } } if (best) a.back = { ...best, till: this.t + 2 + 2 * this.draw() }; }
    if (a.trip && !a.trip.ask && a.stuck > 5 && this.n - (a.trip.again || -999) > 240) { a.trip.again = this.n; this.plan(a, a.trip); }
    if (a.trip && a.stuck > 45) { this.lost++; a.trip.done = a.trip.lost = true; a.trip = null; this.halt(a); a.stuck = 0; }
  }
  askAside(a, b) { if (b.trip || b.over || b.firm || b.aboard || b.lead || b.c.heavy || b.sitting || b.f.down || b.f.job.length || b.f.home || !UPRIGHT.includes(b.f.doing) || !['keep', 'watch', 'leave', 'go', 'buy', 'look', 'pause'].includes(b.c.then[b.i].do)) return; b.over = { do: 'aside', for: a, s: {} }; }
  /** the head of a file waits when the last of it has fallen behind */
  tail(a) { return this.list.some(b => b.head === a && b !== a && b.behind > .8 * b.f.size); }

  /* ---- going along with someone ---- */
  /** the way the leader went, with those behind already on it at t = 0 */
  trailOf(l, b) { const f = l.f; if (!l.trail) { l.trail = [{ X: f.X, Z: f.Z, s: 0 }]; l.gone = 0; } const e = l.trail.at(-1), d = hypot(f.X - e.X, f.Z - e.Z); if (d > .08) { l.gone = e.s + d; l.trail.push({ X: f.X, Z: f.Z, s: l.gone }); if (l.trail.length > 260) l.trail.splice(0, 60); } else l.near = d; if (b && b.at === 0 && !b.on) { b.on = true; b.gap0 = hypot(b.f.X - f.X, b.f.Z - f.Z); } return l.trail; }
  onTrail(l, b, s) { const T = l.trail; if (s <= T[0].s) { const d = T[0].s - s, w = b.from ||= { X: b.f.X, Z: b.f.Z }, L = hypot(w.X - T[0].X, w.Z - T[0].Z) || 1, k = min(1, d / L); return { X: T[0].X + (w.X - T[0].X) * k, Z: T[0].Z + (w.Z - T[0].Z) * k }; } let i = T.length - 1; while (i > 0 && T[i - 1].s > s) i--; const p = T[i], q = T[max(0, i - 1)], u = p.s > q.s ? max(0, min(1, (s - q.s) / (p.s - q.s))) : 1; return { X: q.X + (p.X - q.X) * u, Z: q.Z + (p.Z - q.Z) * u }; }
  goWith(a) {
    const f = a.f, l = a.lead, L = l.f, h = a.how, z = f.size; if (f.mount) return; this.trailOf(l, a); 
    /* left behind, with a wall or a rail between: look for the way like anyone else, until near again */
    const away = hypot(L.X - f.X, L.Z - f.Z); a.held = h.trail && a.behind > .4 * z && f.v < .05 * z ? a.held + .1 : 0; if (a.trip) { if (away < 1.7 * z) { if (a.trip.ask) this.map.drop(a.trip.ask); a.trip = null; } else { if (this.t > a.seek && !a.trip.ask) { a.seek = this.t + 5; a.trip.to = { X: L.X, Z: L.Z, Y: L.Y }; this.plan(a, a.trip); a.trip.last = false; } return; } } else if ((h.trail ? a.held > 4 : away > 2.6 * z) && this.t > a.seek) { a.seek = this.t + 5; this.go(a, { X: L.X, Z: L.Z, Y: L.Y }, {}); return; }
    const moving = l.v > .02 && L.doing.startsWith('walk') && L.v > .01 * L.size; let to, err, closing = false, top = PACE * z * a.k;
    if (!h.trail) { const d = hypot(L.X - f.X, L.Z - f.Z); if (a.stuck > 1.5 || d > 3 * z) a.file = this.t + 4; else if (a.file < this.t) a.file = 0; }
    if (f.kind === 'person' && !a.over && !f.doing.startsWith('walk') && f.b >= 1 && !(h.trail && a.c.heavy)) { const q = this.about(f.X, f.Z, f.Y, .1).find(q => q.a !== a && hypot(q.X - f.X, q.Z - f.Z) < LEAST - .02); if (q) { a.over = { do: 'aside', for: q.a, s: {} }; return; } }
    if (!h.trail && !a.file) { const s = sin(L.heading), c = cos(L.heading); if (!this.map.clear({ X: L.X, Z: L.Z, Y: L.Y }, { X: L.X + s * h.ahead * L.size + c * h.side * L.size, Z: L.Z + c * h.ahead * L.size - s * h.side * L.size, Y: L.Y }, .1)) a.file = this.t + 3; }      // no room beside the leader: in file behind
    if (h.trail || a.file) { const gap = (!h.trail ? (.95 + .6 * a.rank) * L.size : h.gap ? h.gap * L.size : a.gap0 * z / a.size0), s = l.gone + (l.near || 0) - gap; to = this.onTrail(l, a, s + .5 * z); const at = this.onTrail(l, a, s), close = (L.kind === 'beast' ? .36 * L.size : 0) + .42; const e = (at.X - f.X) * sin(L.heading) + (at.Z - f.Z) * cos(L.heading), d = hypot(at.X - f.X, at.Z - f.Z); err = abs(e) < d * .4 && d < .4 * z ? 0 : e < 0 && d < .8 * z ? -d : d; a.behind = max(0, err); if (!moving && (d < .14 * z || away < close)) err = 0; if (!moving && err > 0) to = at;
      if (f.holds?.pair && !a.trip) { const far = away - f.holds.apart; if (far > .04 && err < far) { err = far; closing = far > .1; to = this.onTrail(l, a, s + .8); } } }      // two under one chair: whoever is behind closes up to the length of its poles, along the way the other has gone, or the man in front would wait for ever
    else { const s = sin(L.heading), c = cos(L.heading), x = L.X + s * h.ahead * L.size + c * h.side * L.size, y = L.Z + c * h.ahead * L.size - s * h.side * L.size; if (!moving && !l.trip) { if (f.doing.startsWith('walk')) { this.drive(a, f.heading, 0); if (f.v < .02) this.halt(a); } return; } const d = hypot(x - f.X, y - f.Z); err = d < .12 * z ? 0 : (x - f.X) * s + (y - f.Z) * c < -.1 * z ? -d : d; to = { X: x + s * .8 * z, Z: y + c * .8 * z }; if (!moving && d < .3 * z) err = 0; a.behind = 0; }
    if (!moving && err <= 0) { if (f.doing.startsWith('walk')) { if (h.trail && l.f.doing.startsWith('walk')) this.drive(a, f.heading, 0); else { this.drive(a, f.heading, 0); if (f.v < .01) { this.halt(a); if (!h.trail) f.face(L.heading / RAD); } } } return; }
    const want = max(0, min(top, (moving ? L.v : 0) + 1.3 * err)); if (want < .02) { if (f.doing.startsWith('walk')) this.drive(a, f.heading, 0); return; }
    if (closing) { const s = this.steer(a, to.X, to.Z, want); this.drive(a, s.a, max(s.v, .12)); return; }      // round the corner of a wall, not against it
    if (h.trail || a.file) { const g = atan2(to.X - f.X, to.Z - f.Z), front = this.about(f.X + sin(g) * .34 * z, f.Z + cos(g) * .34 * z, f.Y, .14 * z).some(q => q.a !== a && (!h.trail || q.a.party !== a.party) && hypot(q.X - f.X, q.Z - f.Z) < LEAST + .22); if (front && f.kind === 'person' && (!h.trail || a.stuck >= 4)) { a.stuck = max(0, a.stuck - .05); const s = this.steer(a, to.X, to.Z, min(want, PACE * z)); this.drive(a, s.a, s.v); return; } if (front && a.stuck < 4) { a.stuck += .1; this.drive(a, g, 0); return; } a.stuck = max(0, a.stuck - .05); this.drive(a, atan2(to.X - f.X, to.Z - f.Z), want); return; } const s = this.steer(a, to.X, to.Z, want); this.drive(a, s.a, s.v); this.patience(a, s.v, want);
  }

  /* ---- two great parties meet ---- */
  /** Rule 6: on the bridge, a chair and a rider who come head to head both stop; their people speak for them; a numbered draw says who waits. */
  meeting(a) {
    if (a.meet || a.head !== a || !['chair', 'rider'].includes(a.c.heavy) || a.f.Y < .9) return; const f = a.f;
    for (const b of this.list) { if (b === a || b.head !== b || !b.trip || b.meet || !['chair', 'rider'].includes(b.c.heavy)) continue; const g = b.f, dx = g.X - f.X, dz = g.Z - f.Z, d = hypot(dx, dz), z = (f.size + g.size) / 2; if (d > 3 * z || abs(g.Y - f.Y) > 1.2) continue; if (dx * sin(f.heading) + dz * cos(f.heading) < .3 * d || -(dx * sin(g.heading) + dz * cos(g.heading)) < .3 * d) continue; if (this.meetings.some(m => (m.a === a && m.b === b || m.a === b && m.b === a) && this.t - m.t < 90)) continue;
      const m = { a, b, t: this.t, till: this.t + (this.meetings.length ? 13 : 60) + 7 * this.draw(), wait: null, first: this.meetings.length === 0 }; this.meetings.push(m); a.meet = b.meet = m; for (const p of this.list) if ((p.head === a || p.head === b) && !p.f.mount && p.f.kind === 'person' && !p.how?.trail && p.lead) p.speak = { m, other: p.head === a ? b : a, next: this.t + .4 + 2 * this.draw() }; return; }
  }
  settle() {
    for (const m of this.meetings) { if (m.done) continue; if (!m.wait) { if (this.t < m.till) continue; const [w, g] = this.draw() < .5 ? [m.a, m.b] : [m.b, m.a]; m.wait = w; m.goes = g; g.meet = null; g.stuck = 0; if (g.trip) this.plan(g, g.trip); for (const p of this.list) if (p.speak?.m === m) p.speak = null; continue; }
      const f = m.wait.f, g = m.goes.f, dx = f.X - g.X, dz = f.Z - g.Z, d = hypot(dx, dz); let last = d; for (const p of this.list) if (p.head === m.goes && !p.f.mount) { const x = f.X - p.f.X, y = f.Z - p.f.Z; if (x * sin(g.heading) + y * cos(g.heading) > -.6 * f.size) last = 0; } if (last > 0 && dx * sin(g.heading) + dz * cos(g.heading) < 0 && d > 1.6 * f.size || this.t - m.till > 60) { m.done = true; m.wait.meet = null; m.wait.stuck = 0; if (m.wait.trip) this.plan(m.wait, m.wait.trip); } }
  }
  speak(a) { const s = a.speak, f = a.f; if (f.doing.startsWith('walk')) { this.drive(a, f.heading, 0); if (f.v > .02) return; } if (this.t < s.next) return; s.next = this.t + 3 + 3 * this.draw(); s.n = (s.n || 0) + 1; f.play(s.n % 3 === 0 ? 'stand' : s.n % 3 === 1 ? 'call' : 'point', { over: .9 }); f.face({ X: s.other.f.X, Z: s.other.f.Z }); }

  /** Rule 2 for those who stand: if someone has come to stand on top of them, one of the two moves off a little */
  apart() { for (const a of this.list) { if (a.aboard || a.f.mount || a.trip || a.over || a.lead || a.firm || a.sitting || a.c.heavy || a.f.down || a.f.job.length || a.f.home || hypot(a.f.X - a.f.painted.X, a.f.Z - a.f.painted.Z) < .5 || !UPRIGHT.includes(a.f.doing)) continue; const q = this.about(a.f.X, a.f.Z, a.f.Y, .1 * a.f.size).find(q => q.a !== a && !q.a.trip && !q.a.over && hypot(q.X - a.f.X, q.Z - a.f.Z) < LEAST); if (q) a.over = { do: 'aside', for: q.a, s: {} }; } }

  /* ---- small life ---- */
  /** at rest, and free to turn the head */
  idle(a) { const f = a.f; return f.kind === 'person' && !a.trip && !a.over && !a.speak && CALM.has(f.doing) && f.b >= 1; }
  /** how far the head would have to turn, from where the body holds it */
  round(a, X, Z) { const q = qRot(a.f.now.Q[a.f.f.index.chest], [0, 0, 1]); return wrap(atan2(X - a.f.X, Z - a.f.Z) - atan2(q[0], q[2])); }
  /** Rule 11: now and then two who stand or sit together turn to each other for a word. Once a second one person, drawn by number, may begin. */
  chatter() {
    for (const a of this.list) if (a.say && (this.t > a.say.till || !this.idle(a))) a.say = null; if (this.draw() > .6 || this.list.filter(a => a.say).length > 14) return; const l = this.list.filter(a => !a.say && this.idle(a) && this.t > (a.quiet || 0)); if (!l.length) return; const a = l[Math.floor(this.draw() * l.length)], f = a.f;
    let best = null, d0 = 1.15; for (const b of l) { if (b === a || b.f.r.on.split(':')[1] !== f.r.on.split(':')[1] || abs(b.f.Y - f.Y) > .9) continue; const d = hypot(b.f.X - f.X, b.f.Z - f.Z) / f.size; if (d < d0 && abs(this.round(a, b.f.X, b.f.Z)) < 1.9 && abs(this.round(b, f.X, f.Z)) < 1.9) { d0 = d; best = b; } } if (!best) return;
    const till = this.t + 3 + 6 * this.draw(); a.say = { to: best, till }; best.say = { to: a, till: till - .5 }; a.quiet = till + 12; best.quiet = till + 12;
  }
  /** Rule 7: heads follow the boat while it is in trouble, and the chair and the rider while they are stopped. */
  eyes() { const met = this.meetings.find(m => !m.wait), B = this.boat.spot; for (const a of this.list) { a.eye = null; if (!this.idle(a) || a.f.r.on.endsWith('b-03')) continue; const f = a.f; if (met && hypot(met.a.f.X - f.X, met.a.f.Z - f.Z) < 6.5 && a.party !== met.a.id && a.party !== met.b.id && a.lag > .3 && abs(this.round(a, met.a.f.X, met.a.f.Z)) < 1.7) a.eye = 'meet'; else if ((this.boat.phase < 2 || a.there && this.t < this.boat.through + 40) && hypot(B[0] - f.X, B[1] - f.Z) < 26 && a.lag * 8 < this.t && a.lag > .15 && abs(this.round(a, B[0], B[1])) < 1.7) a.eye = 'boat'; } }
  /** After a figure has taken its step: turn head and neck toward what it looks at, a little at a time. Gives true while the head is on its way. */
  head(a, dt) {
    const f = a.f; let want = 0; if (this.idle(a) && (a.say || a.eye)) { const m = a.eye === 'meet' && this.meetings.find(m => !m.wait), t = a.say ? [a.say.to.f.X, a.say.to.f.Z] : m ? [(m.a.f.X + m.b.f.X) / 2, (m.a.f.Z + m.b.f.Z) / 2] : this.boat.spot; const h = qRot(f.now.Q[f.f.index.head], [0, 0, 1]), c = this.round(a, ...t), was = wrap(atan2(h[0], h[2]) - atan2(t[0] - f.X, t[1] - f.Z)); want = abs(c) < 2 ? max(-1.05, min(1.05, -was)) : 0; }
    else if (f.kind === 'person' && !a.say && this.t > 3 && (f.mount || a.c.heavy === 'chair' || f.doing.startsWith('walk') && f.v < .02)) want = GLANCE[Math.floor(this.t / 6.5 + a.lag * 31) % GLANCE.length];      // who sits in the saddle, bears a chair or is held up on the way looks about
    a.wants = want; if (!want && !a.turned) return; const step = 1.5 * dt; a.turned += max(-step, min(step, (want - a.turned) * min(1, 5 * dt) + Math.sign(want - a.turned) * min(abs(want - a.turned), .15 * dt))); if (!want && abs(a.turned) < .004) { a.turned = 0; return; } if (f.exact) return;
    const I = f.f.index, Q = f.now.Q, n = qMul(qYaw(.35 * a.turned), Q[I.neck]), h = qMul(qYaw(a.turned), Q[I.head]); f.pose.q[I.neck] = qMul(qInv(Q[I.chest]), n); f.pose.q[I.head] = qMul(qInv(n), h); f.now = f.redo(f.pose, f.now);
  }

  /* ---- the steps of a card ---- */
  secs(r) { return Array.isArray(r) ? r[0] + (r[1] - r[0]) * this.draw() : r; }
  /** Rule 15: nobody stays as a statue. From the painted pose everyone eases, within a few seconds, into a way of staying that they could keep up: on the seat, the rail or the ground that holds them (card: `rest`, from world/checks/make_rest.mjs), at their work, or on their feet. */
  resting(a) { return !!a.mine && a.f.o === a.mine; }
  /** still, or again, in the painted pose */
  asPainted(a) { const f = a.f; return !f.home && (f.doing === 'painted' || f.doing === 'rest' && !this.resting(a)); }
  easeIn(a) { const f = a.f, r = a.c.rest; a.breath = false; if (f.kind !== 'person') { a.mine = { seed: a.lag, over: 2 }; f.play('waits', a.mine); return; } if (f.mount || !r) { if (f.doing !== 'rest') f.play('rest'); a.mine = f.o; return; } a.mine = { ...r.how, seed: a.lag, over: 1.7 + 1.3 * a.lag }; a.lock = r.move === 'seated' && r.at ? { P: this.hip(f), Y: f.Y } : null; f.play(r.move, a.mine); f.face(r.face ?? f.painted.heading / RAD); }
  /** at home and at rest, or on the way to being so */
  rest(a) { const f = a.f; if (this.resting(a)) return true; if (this.asPainted(a)) { if (a.mine || this.t >= 2.5 * a.lag) this.easeIn(a); return true; } if (!f.home) f.backToPainted(); return false; }
  /** whoever is simply left standing somewhere stands at ease, at the rail if that is where they went; and nobody waits for their turn in the painted pose */
  settleIn(a) {
    if (STIRS.has(a.f.doing) && a.f.b >= 1 && a.f.s > (a.breath ? 12 + 12 * a.lag : 36 + 34 * a.lag) && !a.f.goal && !a.over && !a.speak && a.f.o.at !== 'eat') this.stir(a);
    const f = a.f; if (this.asPainted(a)) { if ((a.mine || this.t >= 2.5 * a.lag + (a.trip ? 3 : 0)) && !(f.kind !== 'person' && a.trip)) this.easeIn(a); return; }
    if (f.kind !== 'person' && f.doing.startsWith('walk') && hypot(f.X - a.wx, f.Z - a.wz) < .12) { a.waits += .1; if (a.waits > 3 && f.v < .02) { a.waits = 0; f.play('waits', { seed: a.lag, over: 1.6 }); } return; } if (f.kind !== 'person') { a.waits = 0; a.wx = f.X; a.wz = f.Z; if (f.doing === 'stand' && f.b >= 1 && f.s > .9 && !f.goal && !a.trip) f.play('waits', { seed: a.lag, over: 1.6 }); return; }
    /* held up on the way for more than a moment: they stand, and set off again when there is room */
    if (f.kind === 'person' && f.doing.startsWith('walk') && !f.home && !f.mount && !a.c.heavy && !a.trip?.last && hypot(f.X - a.wx, f.Z - a.wz) < .12) { a.waits += .1; if (a.waits > 1.8) { a.waits = 0; f.play('stand'); } return; } a.waits = 0; a.wx = f.X; a.wz = f.Z;
    if (['point', 'call', 'lead'].includes(f.doing) && f.s > 6 && !f.goal && !a.speak && !a.over && !['act', 'crew', 'eat'].includes(a.c.then[a.i].do)) { const face = f.faceTo; f.play('stand'); f.faceTo = face; return; }
    if (f.doing !== 'stand' || f.b < 1 || f.s < .9 || f.goal || f.mount || a.over || a.speak || a.sitting || f.job.length || a.c.heavy === 'chair') return; const q = { seed: a.lag, over: 1.4 }, to = a.s.to;
    if (f.painted.load?.pole && !f.down) { f.play('stand-pole', q); return; } if (f.faceTo === null && to?.inn > 0 && to.inn < 1 && !a.c.heavy && !f.painted.load && hypot(to.X - f.X, to.Z - f.Z) < .3) { const F = this.world.places.frame, c = F.near_foot.centre, u = abs((f.X - c[0]) * F.across[0] + (f.Z - c[1]) * F.across[1]), o = this.outward(to); if (abs(wrap(atan2(o.X - f.X, o.Z - f.Z) - f.heading)) < .12) { f.play('at-rail', { ...q, rail: 1 / f.size, reach: max(.17, min(.33, (4.35 - u) / f.size)), tilt: (this.world.places.height(to.s + .3) - this.world.places.height(to.s - .3)) / .6 * (to.side ? -1 : 1) }); return; } }
    const face = f.faceTo; a.base = face ?? f.heading; f.play('easy', { ...q, ...(a.c.easy || { v: Math.floor(a.lag * 50) % 5 }) }); f.faceTo = face;
  }
  /** every minute or so: another way of standing, sitting or leaning in the same place; whoever simply stands turns a little, too */
  stir(a) { const f = a.f, own = this.resting(a), r = a.c.rest; if (own && !a.trip && !a.c.then[a.i].parts && ['tend', 'crouch'].includes(r.move) && r.how.low < .42) { a.breath = !a.breath; a.mine = { ...(a.breath ? a.c.easy || { v: Math.floor(5 * this.draw()) } : r.how), seed: this.draw(), over: 1.8 }; f.play(a.breath ? 'easy' : r.move, a.mine); return; }      // whoever works bent low straightens up for a while, and goes on
    const o = { ...f.o, seed: this.draw(), over: 1.6, d: own ? r?.how.d : undefined }, easy = f.doing === 'easy', base = own ? (a.c.rest.face ?? f.painted.heading / RAD) * RAD : a.base ??= f.heading; if (easy && !o.hands) o.v = Math.floor(5 * this.draw()); f.play(f.doing, o); if (own) a.mine = o; if (easy && !a.aboard) f.face((base + (this.draw() - .5) * 1.5) / RAD); }
  /** the last hand's breadth: from the painted place to where the rest is, and down on to what is really under the feet */
  /** where someone's hips are, along the ground */
  hip(f) { const p = f.now.P[0]; return [f.X + p[0] * f.size, f.Z + p[2] * f.size]; }
  slide(a, dt) {
    const f = a.f, r = a.c.rest; if (a.lock) { if (!this.resting(a) || f.b >= 1) a.lock = null; else {      // who is seated stays on the seat while the painted pose gives way: the hips go straight to their place, and body and legs follow
      const e = f.b * f.b * (3 - 2 * f.b), p = f.now.P[0], x = f.painted.X + r.at[0], z = f.painted.Z + r.at[1], h = (r.face ?? f.painted.heading / RAD) * RAD, X = x - .02 * f.size * sin(h), Z = z - .02 * f.size * cos(h); f.X = a.lock.P[0] + (X - a.lock.P[0]) * e - p[0] * f.size; f.Z = a.lock.P[1] + (Z - a.lock.P[1]) * e - p[2] * f.size; a.hold = 1 - e; f.Y = a.lock.Y + (f.floor(x, z, f.Y) - a.lock.Y) * e; return; } }
    if (a.hold > 0 && (!f.exact || f.doing !== 'painted')) a.hold = max(0, a.hold - dt / 2.5); if (!r || !this.resting(a) || a.aboard && !r.at) return; if (r.at) { const x = f.painted.X + r.at[0] - f.X, z = f.painted.Z + r.at[1] - f.Z, d = hypot(x, z), k = min(1, .34 * dt / (d || 1), 4 * dt); f.X += x * k; f.Z += z * k; } const y = a.aboard ? f.Y : f.floor(f.X, f.Z, f.Y); f.Y += (y - f.Y) * min(1, 4 * dt); if (!a.hold && abs(y - f.Y) < 2e-4 && (!r.at || hypot(f.painted.X + r.at[0] - f.X, f.painted.Z + r.at[1] - f.Z) < 2e-4)) a.done = a.mine; }
  target(s, a) { if (s.face === 'boat') return this.boat.bow(); const o = this.byId.get(s.face); return o ? { X: o.f.X, Z: o.f.Z } : null; }
  step(dt, t, draw) {
    this.draw = draw; this.t = t; this.n++; const beat = this.n % 3; this.map.work(450);
    for (const a of this.list) { if (a.hold > 0 || a.mine && a.done !== a.mine) this.slide(a, dt); if (a.glide) { const f = a.f, x = a.glide.X - f.X, z = a.glide.Z - f.Z, d = hypot(x, z), k = min(1, .38 * dt / (d || 1)); f.X += x * k; f.Z += z * k; if (k >= 1) a.glide = null; } a.vx = (a.f.X - a.px) / dt; a.vz = (a.f.Z - a.pz) / dt; if (a.went && !a.sitting ) this.keepIn(a); a.px = a.f.X; a.pz = a.f.Z; a.py = a.f.Y; if (a.went || a.f.mount) this.sizeOf(a); }
    if (this.n % 30 === 0) { this.apart(); this.chatter(); this.eyes(); } if (beat === 0) this.look(); this.settle(); for (const h of this.things) this.thing(h); for (const a of this.list) { if (a.went && !a.sitting && !a.f.exact && a.f.doing !== 'painted' && (!a.f.home || hypot(a.f.X - a.f.painted.X, a.f.Z - a.f.painted.Z) > .03) && !a.f.down && !a.f.job.length) this.off(a); }
    this.list.forEach((a, i) => { if ((i + this.n) % 3) return; this.settleIn(a); if (a.f.home && a.f.goal) this.mind(a); if (a.trip) this.walk(a);  if (a.speak) { this.speak(a); return; } if (a.over) { if (this.asideStep(a)) a.over = null; return; } const s = a.c.then[a.i]; if (DO[s.do].call(this, a, s, a.s)) { a.i = a.i + 1 < a.c.then.length ? a.i + 1 : a.c.again; a.s = {}; } });
  }
  /** a walker does not go through a wall: a step that would is taken along it instead */
  keepIn(a) { const f = a.f, m = this.map, open = (X, Z) => { const c = m.square(X, Z, f.Y); return c >= 0 && m.open[c] && abs(m.Y[c] - f.Y) < .38; }; if (open(f.X, f.Z)) { a.inside = true; return; } if (!a.inside || !open(a.px, a.pz) || a.trip?.last && a.trip.o.exact || a.f.home) return; f.Y = a.py; if (open(f.X, a.pz)) f.Z = a.pz; else if (open(a.px, f.Z)) f.X = a.px; else { f.X = a.px; f.Z = a.pz; f.v = 0; }
    if (f.kind === 'beast') { f.v = min(f.v, .12 * f.size); if (f.goal) f.heading += max(-.035, min(.035, wrap(atan2(f.goal.X - f.X, f.goal.Z - f.Z) - f.heading))); } }      // an animal held up by a wall turns on its feet toward the way out
  /** Rule 8: everyone keeps their own true size wherever they walk. A rider goes with the animal's. */
  sizeOf(a) { const f = a.f, p = f.painted; if (f.mount) { f.size = a.size0 * f.mount.size / this.byId.get(f.mount.id).size0; return; } if (f.exact || hypot(f.X - p.X, f.Z - p.Z) < .06) { f.size = a.size0; return; } f.size = a.size0; }
  thing({ t, a, size0 }) { t.size = size0 * a.f.size / a.size0; const r = t.rel; if (a.f.v > .05) { r.h *= .985; const k = t.r.type === 'chair' ? .985 : 1; r.at = [r.at[0] * .985, r.at[1], r.at[2] * k]; } }

  keep(a, s, m) { if (!this.rest(a)) return false; a.went = false; if (!s.for) return false; m.till ??= this.t + this.secs(s.for); return this.t >= m.till && !(m.ask > this.t) && !(s.hold && this.stays(a, m)); }
  watch(a, s, m) { this.rest(a); if (s.until === 'freed') return this.boat.phase >= 1; if (s.until === 'under') return this.boat.phase >= 1 && this.boat.deep > -5.5 + 3 * a.lag; if (!this.boat.over) return false; m.till ??= this.t + this.secs(s.drift); return this.t >= m.till; }
  act(a, s, m) { if (m.till === undefined) { m.till = this.t + this.secs(s.for); a.f.play(s.move === 'talk' ? 'lead' : s.move, { over: 1 }); const to = this.target(s, a); if (to) a.f.face(to); } return this.t >= m.till; }
  home(a, s, m) {
    const f = a.f, p = f.painted; if (this.resting(a)) return true; if (a.went && this.asPainted(a)) { a.went = false; this.easeIn(a); return true; } if (a.trip) return false; if (f.home || f.doing === 'painted') return false;
    if (m.tried || hypot(f.X - p.X, f.Z - p.Z) < 1.3) { m.tried = false; if (hypot(f.X - p.X, f.Z - p.Z) > 2.2) { this.go(a, { X: p.X, Z: p.Z, Y: p.Y }); m.tried = true; return false; } if (!this.room(p.X, p.Z, p.Y, .1, a) && (m.wait = (m.wait || 0) + 1) < 200) { m.tried = true; return false; } f.backToPainted({ speed: .4 * f.size }); return false; } this.go(a, this.gap(a, p) || { X: p.X, Z: p.Z, Y: p.Y }); m.tried = true; return false;
  }
  /** the last steps into one's own place: wait, but not for ever, while someone passes just in front */
  mind(a) { const f = a.f, s = sin(f.heading), c = cos(f.heading), shut = a.minds < 5 && this.about(f.X, f.Z, f.Y, .2).some(q => { const x = q.X - f.X, z = q.Z - f.Z, d = hypot(x, z); return q.a !== a && d < LEAST + .06 && x * s + z * c > .35 * d; }); a.minds = shut ? a.minds + .1 : max(0, a.minds - .02); f.o.speed = (shut ? .02 : .4) * f.size; }
  /** where to step into one's place from, when others stand close beside it: the open side, or null when there is no need */
  gap(a, p) { const l = this.about(p.X, p.Z, p.Y, .5).filter(q => q.a !== a && !q.a.trip); if (!l.length) return null; let best = null, b = .5; for (let k = 0; k < 12; k++) { const X = p.X + .75 * sin(k * 30 * RAD), Z = p.Z + .75 * cos(k * 30 * RAD), c = this.map.square(X, Z, p.Y); if (c < 0 || !this.map.open[c] || abs(this.map.Y[c] - p.Y) > .5) continue; const g = min(...this.about(X, Z, p.Y, 1.2).filter(q => q.a !== a).map(q => hypot(q.X - X, q.Z - Z)), 1.2); if (g > b) { b = g; best = { X, Z, Y: this.map.Y[c] }; } } return best; }
  /** a free spot about a named place */
  spot(a, k) { const p = this.places[k], r = max(.3, this.radius(a)); for (let i = 0; i < 14; i++) { const X = p.X + (2 * this.draw() - 1) * p.about[0], Z = p.Z + (2 * this.draw() - 1) * p.about[1], c = this.map.near(X, Z, p.Y || 0, r, .5); if (c < 0) continue; const [x, z] = this.map.place(c), Y = this.map.Y[c]; if (!this.room(x, z, Y, r + .3, a)) continue; if (this.list.some(b => b !== a && b.trip && hypot(b.trip.to.X - x, b.trip.to.Z - z) < r + .5)) continue; return { X: x, Z: z, Y }; } return { X: p.X, Z: p.Z, Y: p.Y || 0 }; }
  /** off to a named place; if there is no way through, wait a little and try for another spot there */
  reach(a, k, m) { if (m.again > this.t) return false; if (!m.to) { const to = this.spot(a, k); if (!this.crest(a, to) || !this.clearWay(a, to)) { m.again = this.t + .4 + .6 * this.draw(); return false; } m.to = to; m.trip = this.go(a, m.to); return false; } if (a.trip) return false; if (m.trip.lost) { m.to = null; m.again = this.t + 4 + 6 * this.draw(); return false; } return true; }
  /** whoever has a pole on the shoulder sets the loads down where they were going, and takes them up again before moving on */
  unload(a, m) { const f = a.f; if (!f.painted.load?.pole || f.r.loads.some(l => l.type === 'chair-pole')) return this.t >= m.till; if (!m.down) { if (f.v > 1e-3 || !UPRIGHT.includes(f.doing) || this.t < m.since + 1.2) return false; m.down = 1; f.setDown(); return false; } if (m.down === 1) { if (this.t < m.till || !f.down || f.job.length) return false; m.down = 2; f.pickUp(); return false; } return !f.down && !f.job.length && f.b >= 1; }
  leave(a, s, m) { if (!this.reach(a, s.by, m)) return false; if (m.till === undefined) { m.till = this.t + this.secs(s.away); m.since = this.t; } return this.unload(a, m); }
  goto(a, s, m) { if (!this.reach(a, s.to, m)) return false; if (m.till === undefined) { m.since = this.t; m.till = this.t + this.secs(s.wait); if (!a.c.heavy) a.f.face({ X: this.places[s.to].X, Z: this.places[s.to].Z }); } return this.unload(a, m); }
  buy(a, s, m) { const was = m.till; if (this.goto(a, s, m)) { a.note = null; return true; } if (was !== undefined && !m.paid && m.till - this.t < 4) { m.paid = true; a.f.play('lead', { over: .8 }); a.note = 'pay'; } return false; }
  /** Rule 7: across the deck to the far rail, to see the boat come out */
  cross(a, s, m) { if (!m.to) { let best = null, b = 1e9; for (const p of this.farRail) { const d = abs(p.s - 7.6) + 2 * p.inn; if (d < b && this.spare(p, a)) { b = d; best = p; } } if (!best) return true; m.to = best; m.trip = this.go(a, best); return false; } if (a.trip) return false; if (m.trip.lost) return true; if (m.till === undefined) { m.till = this.t + 14 + 22 * this.draw(); a.f.face(this.boat.bow()); a.there = true; } return this.boat.over && this.t >= m.till; }
  /** Rule 12: on the way over, stop at a rail or on the deck where there is room: in the part of the deck that is thinnest for its size, and there where fewest stand */
  pause(a, s, m) {
    if (!m.to) {
      if (m.again > this.t) return false; const D = this.data.parts, need = this.fill.map((n, i) => (D[i].want - n) / D[i].want + .1 * this.draw()), part = m.same ?? s.part ?? need.indexOf(max(...need)), all = [...this.stops, ...this.midst].filter(p => p.part === part && (s.mid === undefined || !!p.mid === s.mid || this.draw() < .3)); let best = null, b = 1e9;
      for (let i = 0; i < 14; i++) { const p = all[Math.floor(this.draw() * all.length)]; if (!p || !this.spare(p, a)) continue; const near = this.about(p.X, p.Z, p.Y, .75).filter(q => q.a !== a).length, v = (this.cells.get(this.cell(p.part, p.s, p.u)) || 0) + 2.5 * near + .15 * hypot(p.X - a.f.X, p.Z - a.f.Z) + (abs(p.u) > 2 ? 1 : 0);      // where fewest stand, the nearer the better, and rather toward the middle than behind those at the rail
        if (v < b) { b = v; best = p; } }
      if (!best) { m.again = this.t + 2; return false; } if (!this.crest(a, best)) { m.again = this.t + .4 + .6 * this.draw(); return false; } m.to = best; m.trip = this.go(a, best); this.parts(); return false;
    }
    if (a.trip) return false; if (m.trip.lost) return true;
    if (m.till === undefined) { m.till = this.t + this.secs(s.for); const b = m.to.mid && this.list.filter(b => b !== a && !b.f.mount && !b.aboard && abs(b.f.Y - a.f.Y) < .9 && hypot(b.f.X - a.f.X, b.f.Z - a.f.Z) < 2.2).sort((p, q) => hypot(p.f.X - a.f.X, p.f.Z - a.f.Z) - hypot(q.f.X - a.f.X, q.f.Z - a.f.Z))[0]; if (!a.c.heavy) a.f.face(b ? { X: b.f.X, Z: b.f.Z } : this.outward(m.to)); }
    if (this.t < m.till || m.ask > this.t) return false; if (this.stays(a, m)) { if (this.t > m.till + 20 && this.t > this.strolled + 5) { this.strolled = this.t; a.s = { moves: m.moves, same: a.part, till0: m.till0 ?? m.till, most: m.most }; } return false; } /* (staying on, but not on the same spot: along to another place on the same part) */ const D = this.data.parts; if ((m.moves || 0) < 3 && a.part >= 0 && this.fill.some((n, i) => n < D[i].want - 2)) { const k = (m.moves || 0) + 1; a.s = { moves: k }; return false; } return true;      // room elsewhere on the bridge: there first, before going off it
  }
  lookStep(a, m, s) { if (s.until === 'under' && this.boat.phase >= 1 && this.boat.deep > -5.5 + 3 * a.lag) return true; if (!m.to) { if (this.boat.over) return true; let best = null, b = 1e9; for (const p of this.rail) { const d = hypot(p.X - a.f.X, p.Z - a.f.Z) + 3 * p.inn; if (d < b && this.spare(p, a)) { b = d; best = p; } } if (!best) return true; if (!this.crest(a, best)) return false; m.to = best; this.go(a, best); return false; } if (a.trip) return false; if (!m.there) { m.there = true; a.f.face(this.boat.bow()); m.next = this.t + 4 + 5 * this.draw(); } if (!this.boat.over) { if (this.t > m.next) { m.next = this.t + 6 + 6 * this.draw(); const d = this.draw(); a.f.play(d < .3 ? 'point' : d < .45 ? 'call' : 'stand', { over: .9 }); a.f.face(this.boat.bow()); } return false; } m.till ??= this.t + 3 + 40 * this.draw(); return this.t >= m.till; }
  eat(a, s, m) {
    /* a guest comes to the end of the bench, sits down there and moves along to the place, legs under the table; and goes the same way */
    const f = a.f; if (!m.seat) { const q = this.seats.filter(q => q.at === s.at && !q.by); if (!q.length) return true; m.seat = q[Math.floor(this.draw() * q.length)]; m.seat.by = a.id; m.by = { X: m.seat.from[0], Z: m.seat.from[1], Y: 0 }; this.go(a, m.by, { exact: true }); m.k = 0; return false; }
    if (a.trip) return false; const q = m.seat;
    if (m.k === 0) { if (hypot(f.X - m.by.X, f.Z - m.by.Z) > .6) { q.by = null; return true; } m.k = 1; a.sitting = true; f.walkTo(m.by, { speed: .3 * f.size, face: q.face }); return false; }
    if (m.k === 1) { if (f.goal || f.faceTo !== null || f.doing !== 'stand') return false; f.play('seated', { seat: (q.high - .008) / f.size, foot: 0, table: q.table && { h: q.table[0] / f.size, z: q.table[1] / f.size }, at: 'eat', seed: a.lag, over: 1.2 }); m.k = 2; return false; }
    if (m.k === 2) { if (f.b < 1) return false; a.glide = { X: q.X, Z: q.Z }; m.k = 3; return false; }
    if (m.k === 3) { if (a.glide) return false; m.till = this.t + this.secs(s.for); m.k = 4; return false; }
    if (m.k === 4) { if (this.t < m.till) return false; a.glide = { X: m.by.X, Z: m.by.Z }; m.k = 5; return false; }
    if (m.k === 5) { if (a.glide) return false; f.play('stand', { over: 1.2 }); m.k = 6; m.till = this.t + 1.4; return false; }
    if (m.k === 6) { if (this.t < m.till) return false; f.play('lead', { over: .8 }); a.note = 'pay'; m.till = this.t + 4; m.k = 7; return false; } if (this.t < m.till) return false; q.by = null; a.sitting = false; a.note = null; return true;
  }
  abreast(a, s, m) { const f = a.f; if (!m.go) { const B = this.boat.bow(), W = this.world.places; if (this.boat.phase < 1 || this.boat.across(B.X, B.Z) < this.boat.across(f.X, f.Z) - .8) return false; m.go = true; const [X, , Z] = W.onFrame(W.frame.length - 2.3, 6.3); this.go(a, { X, Z, Y: f.Y }, { pace: .55 }); return false; } if (a.trip) return false; return this.boat.over; }
  crew(a, s, m) { const k = this.boat.phase; if (m.k === k) return false; if (m.k === undefined) { m.k = k; m.next = 0; this.crewMove(a, s, k); return false; } m.next ||= this.t + .4 + 3 * this.draw(); if (this.t < m.next) return false; m.k = k; m.next = 0; this.crewMove(a, s, k); return false; }
  /** aboard: how each word of a card is done, so that nobody hangs in the air: low down with a hand on the roof or the deck, at the gear, or on their feet */
  crewMove(a, s, k) { const v = s.parts[k].move, f = a.f; if (v === 'keep') { if (!this.resting(a)) this.easeIn(a); return; } const [name, o] = { squat: ['crouch', { at: 'duck', low: 0 }], point: ['order', {}], hold: ['pull', {}], bend: ['crouch', { low: 0 }], stand: ['easy', a.c.easy || { v: Math.floor(a.lag * 50) % 5 }] }[v] || [v, {}]; f.play(name, { over: v === 'hold' ? 1 : 1.3, seed: a.lag, ...o }); if (v === 'hold') { const r = this.boat.ropes.find(r => r.man === a.id); if (r) f.face({ X: r.tie[0], Z: r.tie[2] }); } }
  /** straight from here to there without brushing against anyone */
  past(a, X, Z) { const f = a.f, x = X - f.X, z = Z - f.Z, l = x * x + z * z || 1; return !this.about(f.X, f.Z, f.Y, 1.2).some(q => { if (q.a === a) return false; const u = q.X - f.X, v = q.Z - f.Z, t = max(0, min(1, (u * x + v * z) / l)); return hypot(u - x * t, v - z * t) < min(LEAST - .02, hypot(u, v) - .005); }); }
  asideStep(a) { const o = a.over, m = o.s, f = a.f; if (m.k === 1 && !f.goal && !f.doing.startsWith('walk') && (m.again || 0) < 5) { const q = this.about(f.X, f.Z, f.Y, .12).find(q => q.a !== a && hypot(q.X - f.X, q.Z - f.Z) < LEAST - .03); if (q) { o.for = q.a; m.k = 0; m.again = (m.again || 0) + 1; } } const b = o.for.f; if (!m.k) { m.k = 1; const h = atan2(f.X - b.X, f.Z - b.Z); let best = null; for (const d of [90, -90, 60, -60, 120, -120]) { const X = f.X + sin(h + d * RAD) * .75 * f.size, Z = f.Z + cos(h + d * RAD) * .75 * f.size; if (this.map.free(X, Z, f.Y) > .2 && this.room(X, Z, f.Y, .26 * f.size, a) && this.past(a, X, Z)) { best = { X, Z }; break; } } if (!best && !o.far) { for (let k = 0; k < 12 && !best; k++) { const X = f.X + sin(h + k * 30 * RAD) * 1.1, Z = f.Z + cos(h + k * 30 * RAD) * 1.1; if (this.map.free(X, Z, f.Y) > .15 && this.room(X, Z, f.Y, .14 * f.size, a) && this.past(a, X, Z)) best = { X, Z }; } } if (!best) return true; m.away ||= hypot(f.X - f.painted.X, f.Z - f.painted.Z) > .5; f.walkTo(best, { speed: .4 * f.size }); m.till = this.t + 6; a.went = true; return false; } if (m.k === 1) { if (f.goal && (this.t > m.till + 3 || this.about(f.X, f.Z, f.Y, .1).some(q => q.a !== a && hypot(q.X - f.X, q.Z - f.Z) < LEAST - .02 && (q.X - f.X) * sin(f.heading) + (q.Z - f.Z) * cos(f.heading) > 0))) this.halt(a); if (f.goal || this.t < m.till) return false; if (m.away) return true; const p = f.painted; if (!this.room(p.X, p.Z, p.Y, .22 * f.size, a) && this.t < m.till + 20) return false; m.k = 2; f.backToPainted({ speed: .4 * f.size }); return false; } if (f.doing === 'painted' && !f.home) { a.went = false; this.easeIn(a); return true; } return false; }

  /* ---- saying what is so ---- */
  /** { en, zh, because } for this moment, and for the step after it */
  now(a) {
    if (this.t === 0) return { en: a.c.now.en, zh: a.c.now.zh, because: 'seen' }; const s = a.c.then[a.i], m = a.head.meet || a.speak?.m;
    if (a.over) return { en: 'Steps aside to let someone through.', zh: '往旁边让一让，好让人过去。', because: 'aside' };
    if (m && !m.done) return m.wait ? { en: 'Waits while the other party goes by.', zh: '等对方一行先过去。', because: 'way' } : { en: a.speak ? 'Waves and calls to the other party to make way.' : 'Has stopped, face to face with the other party. Neither gives way yet.', zh: a.speak ? '挥手喊话，要对方让路。' : '停了下来，与对方迎面相持，谁也没让。', because: 'way' };
    if (a.note === 'pay') return { en: 'Counts out the coins to pay.', zh: '点数铜钱付账。', because: 'pay' };
    if (s.do === 'crew') return s.parts[a.s.k ?? this.boat.phase]; if (a.trip && a.stuck > 2) return { en: `${s.en} Waits for a gap in the crowd.`, zh: `${s.zh}在等人群让出空来。`, because: 'pressed' };
    if (s.do === 'leave' && !a.trip && a.s.to && this.places[s.by].within) return { en: `Has come to ${this.places[s.by].en}, and stays there a little before going on.`, zh: `已到${this.places[s.by].zh}，停一会儿再走。`, because: s.because };
    if (s.do === 'leave' && !a.trip && a.s.to) return { en: 'Has gone on along the road into the next stretch, and will soon turn back.', zh: '已沿路走进下一段，过一会儿就往回走。', because: s.because };
    if (['keep', 'watch', 'pause'].includes(s.do) && a.say) return { en: 'Says a word to a neighbour.', zh: '和身旁的人说句话。', because: 'neighbour' };
    if (s.do === 'keep' && a.eye === 'boat') return { en: `Looks round at the boat in trouble. ${s.en}`, zh: `转头看那条遇险的船。${s.zh}`, because: 'help' }; if (s.do === 'keep' && a.eye === 'meet') return { en: `Looks round at the two parties who have stopped. ${s.en}`, zh: `转头看那两拨停下来相持的人。${s.zh}`, because: 'help' };
    if (s.do === 'keep' && s.because === 'quiet') return { en: `${s.en} (As painted: ${a.c.now.en})`, zh: `${s.zh}（如画中所见：${a.c.now.zh}）`, because: 'quiet' }; return s;
  }
  after(a) { const s = a.c.then[a.i]; if (this.t === 0) return s.do === 'crew' ? s.parts[0] : s; if (s.do === 'crew') return (a.s.k ?? 0) < 4 ? s.parts[(a.s.k ?? 0) + 1] : null; const n = a.c.then[a.i + 1 < a.c.then.length ? a.i + 1 : a.c.again]; return n === s ? null : n; }
  state() { return this.list.map(a => [a.i, a.f.X, a.f.Z, a.f.size, a.stuck, a.s.till || 0, a.s.k || 0]); }
}
/** what each word of a card does; each gives true when that step is over */
const DO = { keep: People.prototype.keep, watch: People.prototype.watch, look(a, s, m) { return this.lookStep(a, m, s); }, cross: People.prototype.cross, pause: People.prototype.pause, act: People.prototype.act, home: People.prototype.home, leave: People.prototype.leave, go: People.prototype.goto, buy: People.prototype.buy, eat: People.prototype.eat, abreast: People.prototype.abreast, crew: People.prototype.crew, with(a) { this.goWith(a); return false; } };
