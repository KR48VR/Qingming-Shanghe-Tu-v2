/* One figure in the world: what it is doing, where its feet are, and how it gets from one thing to the next. No three.js.
   The page of words at the top of ../figure.js says how to drive it. */
import { person as FP, beast as FB, thing as FT, place, fromRecord, copy, reach, qMul, qInv, qRot, qMix, qTurn, qYaw, qBetween, add, sub, mul, mix, unit, len, RAD } from './bones.js';
import { MOVES, BEAST_MOVES, GAIT, goingWith } from './moves.js';
import { ease, clamp } from './shape.js';
import { grasp } from './grasp.js';
import { CHAIR } from './things.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), yawOf = q => { const f = qRot(q, [0, 0, 1]); return Math.atan2(f[0], f[2]); };
const LIMBS = { person: [['thighR', 'shinR', 'footR'], ['thighL', 'shinL', 'footL']], beast: ['fr', 'fl', 'hr', 'hl'].map(n => [n + 'Top', n + 'Knee', n + 'Hoof']) };
const SOLE = { person: { up: .042, toe: .10, heel: -.036 }, beast: { up: .07, toe: 0, heel: 0 } };

export class Figure {
  /** r: a record of figures.json. where: { X, Y, Z }, size: metres to a body length, floor(X, Z, Y): the height it would stand at. */
  constructor(r, where, size, floor) {
    this.r = r; this.id = r.id; this.kind = r.kind === 'animal' ? 'beast' : 'person'; this.long = /robe/.test(r.dress?.top) || r.dress?.legs === 'skirt'; this.f = this.kind === 'beast' ? FB : FP; this.size = size; this.floor = floor; this.limbs = LIMBS[this.kind].map(l => l.map(n => this.f.index[n])); this.sole = SOLE[this.kind]; this.gait = GAIT[this.kind];
    this.painted = { ...where, heading: r.facing * RAD, pose: fromRecord(this.f, r.pose) }; this.moves = this.kind === 'beast' ? BEAST_MOVES : MOVES; this.reset();
  }
  /** At once as painted: place, heading, every joint. */
  reset() {
    const p = this.painted; this.X = p.X; this.Y = p.Y; this.Z = p.Z; this.heading = p.heading; this.pose = copy(p.pose); this.pose.carry = p.pose.carry; this.doing = 'painted'; this.exact = true; this.o = {}; this.s = 0; this.b = 1; this.from = null; this.phase = 0; this.going = 0; this.v = 0; this.pace = 0; this.goal = null; this.faceTo = null; this.home = false; this.follows = null; this.then = null; this.job = []; this.sink = this.need = this.tilt = 0; this.down = null; this.lag = null; this.up = null; if (this.mount && this.r.rides !== this.mount.id) this.mount = this.seat = null; this.swing = [[0, 0, 0, 0], [0, 0, 0, 0]]; this.ends = null;
    this.now = this.placed(this.pose); p.feet ||= this.limbs.map(l => { const q = this.now.Q[l[2]], hip = this.now.P[l[0]], knee = sub(this.now.P[l[1]], hip), d = sub(this.now.P[l[2]], hip); return { rel: qRot(qYaw(-p.heading), this.now.P[l[2]]), q: qMul(qYaw(-p.heading), q), knee: qRot(qYaw(-p.heading), unit(sub(knee, mul(d, .5)))) }; });
    this.feet = p.feet.map(f => this.painfoot(f)); this.bend = this.feet.map(f => f.knee); if (p.pose.carry) { const c = this.now.Q[this.f.index.chest], y = yawOf(c); p.load ||= Object.fromEntries(Object.entries(p.pose.carry).map(([n]) => { const i = this.f.index[n]; return [n, { rel: qRot(qYaw(-y), sub(this.now.P[i], this.now.P[this.f.index.chest])), q: qMul(qYaw(-y), this.now.Q[i]) }]; })); } this.held = p.held; this.rock = 0; this.changed = true;
  }
  /* a painted foot, where it is in the world */
  painfoot(f) { const p = add([this.painted.X, this.painted.Y, this.painted.Z], mul(qRot(qYaw(this.painted.heading), f.rel), this.size)); return { p, q: qMul(qYaw(this.painted.heading), f.q), knee: qRot(qYaw(this.painted.heading), f.knee), swing: null, planted: true, pitch: 0, yaw: 0, own: true }; }

  /* ---- being told what to do ---- */
  /** Begin a movement. It blends in from whatever the figure is doing. options: { over: seconds to blend, ...the movement's own }. */
  play(name, o = {}) {
    if (name === 'walk' && this.r.loads?.length && !o.free && !this.down) name = goingWith(this.r);
    if (name !== 'rest' && name !== 'painted' && !this.moves[name]) throw new Error(`no movement called ${name}; there are ${Object.keys(this.moves).join(', ')}`);
    this.from = copy(this.pose); this.b = 0; this.over = o.over ?? .7; this.doing = name; this.o = o; this.s = 0; this.exact = false; this.home = false; if (name === 'rest' && this.isPainted()) { this.b = 1; this.from = null; } if (!name.startsWith('walk')) { this.goal = null; } else if (!o.to) this.goal = null; return this;
  }
  isPainted() { const p = this.painted; return Math.hypot(this.X - p.X, this.Z - p.Z) < 1e-9 && Math.abs(wrap(this.heading - p.heading)) < 1e-9 && this.pose.q.every((q, i) => q.every((v, k) => Math.abs(v - p.pose.q[i][k]) < 1e-9)); }
  /** Walk to a place { X, Z } and stand there. options: { speed: metres a second, face: a heading or a place to turn to at the end, then: called on arriving, move: which way of walking }. */
  walkTo(to, o = {}) { const name = o.move || (this.down ? 'walk' : goingWith(this.r)); if (this.doing !== name) this.play(name, { ...o, to }); this.o = { ...o, to }; this.goal = { X: to.X, Z: to.Z }; this.then = o.then || null; this.faceTo = null; this.home = false; return this; }
  /** Turn to face a place { X, Z } or a heading in degrees (0 toward the painter, 90 to the right of the picture). */
  face(to) { this.faceTo = typeof to === 'number' ? to * RAD : Math.atan2(to.X - this.X, to.Z - this.Z); if (this.doing === 'painted' || this.doing === 'rest') this.play('stand'); return this; }
  /** Go along with another figure or thing: { behind, side } in metres. Led animals, the second man of a pair. */
  follow(other, { behind = 1, side = 0, move } = {}) { this.follows = other && { other, behind, side }; this.goal = null; if (other && !this.doing.startsWith('walk')) this.play(move || goingWith(this.r)); return this; }
  /** Sit on an animal and go where it goes. Riders of the painting do this from the start. */
  ride(animal, { over = 1.6, then } = {}) {
    const p = this.painted, a = animal.painted; this.mount = animal; this.up = null; this.then = then || null;
    if (this.r.rides === animal.id) { p.seat = mul(qRot(qYaw(-a.heading), [p.X - a.X, p.Y - a.Y, p.Z - a.Z]), 1 / animal.size); p.off = wrap(p.heading - a.heading); this.seat = p.seat; this.off = p.off; }
    else { this.seat = [0, animal.paintedLoad() + .05, -.06]; this.off = 0; this.up = { t: 0, over, from: [this.X, this.Y, this.Z], turn: this.heading, down: false }; }
    if (this.up) { this.follows = this.goal = null; this.play('ride', { over }); } return this;
  }
  /** Get down beside the animal. */
  dismount({ side = 1, over = 1.4, then } = {}) {
    const m = this.mount; if (!m) return this; const R = qYaw(m.heading), o = qRot(R, [side * (.30 * m.size + .22 * this.size), 0, 0]), X = m.X + o[0], Z = m.Z + o[2]; this.up = { t: 0, over, from: [this.X, this.Y, this.Z], turn: this.heading, down: true, to: [X, this.floor(X, Z, m.Y), Z] }; this.play('stand', { over }); this.then = then || null; return this;
  }
  /** Back to the painted pose. If the figure has gone from its place it walks home first. { now: true } does it at once. */
  backToPainted({ now = false, speed, then } = {}) {
    if (now) { this.reset(); return this; } this.follows = null; this.job = [];
    if (this.down) return this.pickUp({ then: () => this.backToPainted({ speed, then }) });
    if (this.mount && this.r.rides !== this.mount.id) return this.dismount({ then: () => this.backToPainted({ speed, then }) }); const p = this.painted, far = Math.hypot(this.X - p.X, this.Z - p.Z);
    if (!this.mount && far > .02 * this.size) { this.walkTo(p, { speed, move: goingWith(this.r) }); this.home = true; this.then = then || null; return this; }
    this.play('painted', { over: 1 }); this.then = then || null; return this;
  }

  /* ---- each step of the clock ---- */
  step(dt, t, draw) {
    if (this.exact && this.doing === 'painted' && !this.mount?.moved && !this.job.length) return; this.changed = true; this.s += dt; this.moved = false; const was = [this.X, this.Z];
    if (this.b < 1) this.b = Math.min(1, this.b + dt / this.over); void draw;
    if (this.mount) this.seated(dt); else this.travel(dt); this.tasks(dt);
    this.moved = Math.hypot(this.X - was[0], this.Z - was[1]) > 1e-9 || this.doing.startsWith('walk');
    this.solve(dt);
  }
  seated(dt) {
    const m = this.mount, p = this.painted; if (!this.seat) return; const at = qRot(qYaw(m.heading), this.seat), rise = m.now.P[m.f.index.load][1] - m.paintedLoad(); let X = m.X + at[0] * m.size, Z = m.Z + at[2] * m.size, Y = m.Y + (at[1] + rise) * m.size, h = m.heading + this.off;
    if (m.exact && this.r.rides === m.id) { X = p.X; Y = p.Y; Z = p.Z; h = p.heading; }
    const u = this.up; if (u) { u.t = Math.min(1, u.t + dt / u.over); const e = ease(0, 1, u.t), to = u.down ? u.to : [X, Y, Z]; X = u.from[0] + (to[0] - u.from[0]) * e; Z = u.from[2] + (to[2] - u.from[2]) * e; Y = u.from[1] + (to[1] - u.from[1]) * e + Math.sin(Math.PI * u.t) * .16 * this.size; h = u.turn + wrap(h - u.turn) * e;
      if (u.t >= 1) { this.up = null; if (u.down) { this.mount = this.seat = null; const R = qYaw(h); [X, Y, Z] = u.to; this.X = X; this.Y = Y; this.Z = Z; this.heading = h; this.feet = [[-.055, 0, -10], [.055, 0, 10]].map(([x, z, o]) => ({ ...this.footAt(x, z, h + o * RAD, R), planted: true })); this.bend = this.feet.map((f, i) => this.knee(i, f)); } const then = this.then; this.then = null; if (then) then(this); } }
    this.X = X; this.Y = Y; this.Z = Z; this.heading = h;
  }
  paintedLoad() { if (this.pl === undefined) { const n = place(this.f, this.painted.pose); this.pl = n.P[this.f.index.load][1]; } return this.pl; }

  travel(dt) {
    const walks = this.doing.startsWith('walk'); let want = 0, to = null, top = (this.o.speed ?? .62 * this.size * (this.kind === 'beast' ? 1.2 : this.doing === 'walk' ? 1 : .8));
    if (this.follows) { const f = this.follows, o = f.other, h = o.heading; to = { X: o.X - Math.sin(h) * f.behind + Math.cos(h) * f.side, Z: o.Z - Math.cos(h) * f.behind - Math.sin(h) * f.side }; if (!f.side) { const d = Math.hypot(this.X - o.X, this.Z - o.Z) || 1; to = { X: o.X + (this.X - o.X) / d * f.behind, Z: o.Z + (this.Z - o.Z) / d * f.behind }; f.towards = Math.atan2(o.X - this.X, o.Z - this.Z); } top = Math.max(o.v * 1.25, .2 * this.size); }
    else if (this.goal) to = this.goal;
    const round = this.follows ? 0 : this.o.radius || (this.kind === 'beast' ? .9 * this.size : 0);      // an animal cannot turn on the spot at a walk: it goes round
    if (to) {
      const dx = to.X - this.X, dz = to.Z - this.Z, d = Math.hypot(dx, dz);
      if (d > .015 * this.size) { const a = Math.atan2(dx, dz), off = wrap(a - this.heading), near = this.follows ? .02 : .10 * this.size; if (this.follows?.towards !== undefined) this.turn(this.follows.towards, dt, 2.6); else if (d > near) this.turn(a, dt, round ? Math.max(.08, this.v / Math.min(round, Math.max(.25 * this.size, d * .45))) : 2.6); want = d > near && Math.abs(off) > .9 && !round && !this.follows ? 0 : Math.min(top, Math.sqrt(2 * .55 * this.size * d)); if (this.follows) { want = Math.min(want, this.follows.other.v + d * 1.5); if (d < .12 * this.size && this.follows.other.v > 0) { this.X = to.X; this.Z = to.Z; this.v = Math.min(this.follows.other.v * 1.1, Math.max(this.v, this.follows.other.v)); want = this.v; } } if (round && d > near) { this.X += Math.sin(this.heading) * this.v * dt; this.Z += Math.cos(this.heading) * this.v * dt; } else if (d < near || this.follows || Math.abs(off) < .9) { const go = Math.min(d, this.v * dt); this.X += dx / d * go; this.Z += dz / d * go; } }
      else if (!this.follows) { this.X = to.X; this.Z = to.Z; this.goal = null; this.arrive(); }
      else if (d < .015 * this.size) this.turn(this.follows.towards ?? this.follows.other.heading, dt, 2);
    } else if (walks && !this.o.spot) { want = top; if (this.faceTo !== null) this.turn(this.faceTo, dt, 1.6); this.X += Math.sin(this.heading) * this.v * dt; this.Z += Math.cos(this.heading) * this.v * dt; }
    else if (this.doing === 'painted') this.turn(this.painted.heading, dt, this.kind === 'beast' ? .7 : 2.4); else if (this.faceTo !== null && !walks) { if (this.turn(this.faceTo, dt, this.kind === 'beast' ? .7 : 2)) this.faceTo = null; }
    if (this.holds?.pair && want > 0 && !this.home) want *= this.together(); const rate = .9 * this.size; this.v += clamp(want - this.v, -rate * 1.6 * dt, rate * dt); this.pace = this.v / this.size;
    const lively = this.o.spot ? 1 : clamp(this.pace / .22, 0, 1); this.going += clamp((walks ? lively : 0) - this.going, -dt * 3, dt * 3);
    const y = this.floor(this.X, this.Z, this.Y); if (this.doing === 'painted' && !walks && Math.hypot(this.X - this.painted.X, this.Z - this.painted.Z) < .03 * this.size) { this.X += (this.painted.X - this.X) * Math.min(1, dt * 6); this.Z += (this.painted.Z - this.Z) * Math.min(1, dt * 6); this.Y += (this.painted.Y - this.Y) * Math.min(1, dt * 6); } else if (Math.hypot(this.X - this.painted.X, this.Z - this.painted.Z) > 1e-9) this.Y += (y - this.Y) * Math.min(1, dt * 9);
    if (walks && (this.v > .01 * this.size || this.o.spot)) { const L = this.o.spot ? .34 : this.gait.step(this.pace), T = this.o.spot ? 1.15 : clamp(2 * L / Math.max(this.pace, .05), .55, 3); this.T = T; this.phase = (this.phase + dt / T) % 1; }
  }
  /** Turn toward a heading. Gives true once there. */
  turn(a, dt, fast) {
    if (this.holds?.pair && !this.home && !this.exact) { const h = this.holds.heading, off = wrap(a - h); if (Math.abs(off) > .9) a = h + Math.sign(off) * .9; }      // nobody turns round under a chair: its poles lie on both shoulders. Whoever has to go back steps back, facing the way of the chair
    const d = wrap(a - this.heading), loaded = !this.down && this.painted.load?.pole ? .9 : 9, top = Math.min(fast, loaded) * Math.min(1, .15 + Math.abs(d) * 2.2); this.spin = Math.abs(this.spinAt - this.s + dt) < 1e-6 ? Math.min(top, this.spin + 5 * dt) : Math.min(top, 5 * dt); this.spinAt = this.s; const m = this.spin * dt; /* it eases into a turn, and with a pole on the shoulder it goes round slowly */ if (Math.abs(d) <= m || Math.abs(d) < .002) { this.heading = a; return true; } this.heading += Math.sign(d) * m; return false; }
  arrive() { const then = this.then; if (this.home) { this.home = false; this.play('painted', { over: 1 }); return; } const f = this.o.face; this.play(this.o.after || 'stand'); if (f !== undefined) this.face(f); this.then = null; if (then) then(this); }

  placed(pose) { const p = { at: qRot(qYaw(this.heading), pose.at), q: pose.q.slice(), carry: null }; p.q[0] = qMul(qYaw(this.heading), pose.q[0]); const c = this.exact && pose.carry; if (c) p.carry = Object.fromEntries(Object.entries(c).map(([n, x]) => [n, { at: qRot(qYaw(this.heading), x.at), q: qMul(qYaw(this.heading), x.q) }])); return place(this.f, p); }

  solve(dt) {
    const p = this.painted, name = this.doing, still = name === 'painted' || name === 'rest', m = still ? null : this.moves[name](this, this.s, this.o), e = ease(0, 1, this.b), pose = { at: null, q: null }, I = this.f.index;
    /* 1. the body, between where it was and where it is going */
    const aim = still ? p.pose : { at: m.at || p.pose.at, q: this.f.names.map((n, i) => m.turn[n] ? qTurn(m.turn[n]) : n.startsWith('held') ? p.pose.q[i] : [0, 0, 0, 1]) };
    if (this.b < 1) { pose.at = mix(this.from.at, aim.at, e); pose.q = aim.q.map((q, i) => qMix(this.from.q[i], q, e)); } else pose.at = aim.at.slice(), pose.q = aim.q.map(q => q.slice());
    if (name === 'painted' && this.b >= 1 && this.settled()) { this.X = p.X; this.Y = p.Y; this.Z = p.Z; this.heading = p.heading; this.pose = copy(p.pose); this.pose.carry = p.pose.carry; this.exact = true; this.now = this.placed(this.pose); this.feet = p.feet.map(f => this.painfoot(f)); this.ends = null; const then = this.then; this.then = null; if (then) then(this); return; }
    if (name === 'rest') this.rest(pose, dt);
    const R = qYaw(this.heading), origin = [this.X, this.Y, this.Z], local = w => mul(sub(w, origin), 1 / this.size), hung = this.mount || m?.feet === 'hang'; this.exact = false;
    /* 2. the feet: planted, stepping, or hanging */
    if (!hung) this.stepFeet(dt, m, still);
    if (this.kind === 'beast') {                          // four legs on a slope: the back goes with it
      const s = this.size, at = d => this.floor(this.X + Math.sin(this.heading) * d * s, this.Z + Math.cos(this.heading) * d * s, this.Y), k = still ? 0 : clamp((at(.38) - at(-.46)) / (.84 * s), -1, 1); this.tilt += (k - this.tilt) * Math.min(1, dt * 6); if (Math.abs(this.tilt - k) < .0008) this.tilt = k;
      if (this.tilt) { pose.at[1] += (pose.at[2] + .04) * this.tilt; pose.q[0] = qMul(qTurn([-Math.atan(this.tilt) / RAD, 0, 0]), pose.q[0]); }
    }
    if (this.holds?.pair && !still) { const w = qYaw(clamp(wrap(this.holds.heading - this.heading), -.9, .9) / 2); for (const n of [I.spine, I.chest]) pose.q[n] = qMul(w, pose.q[n]); }      // under a chair the shoulders stay square to its poles, whichever way the feet go
    const body = { at: pose.at, q: pose.q }; let now = this.placed(body);
    if (!hung) {
      const reachOf = this.limbs.map(([a, b, c]) => len(this.f.step[b]) + len(this.f.step[c])); let drop = 0;
      this.limbs.forEach((l, i) => { const hip = now.P[l[0]], a = local(this.feet[i].p), d = Math.hypot(a[0] - hip[0], a[2] - hip[2]), max = reachOf[i] * .9985, up = a[1] + Math.sqrt(Math.max(.02, max * max - d * d)); drop = Math.max(drop, hip[1] - up); });
      this.need = drop; this.sink = Math.max(drop, (this.sink || 0) - .22 * dt); if (this.sink > 0) { pose.at[1] -= this.sink; now = this.placed(body); }      // down as far as the legs need at once, up again gently
    }
    /* 3. hands that hold something */
    if (this.kind === 'person') this.carry(now, dt, name); if (m?.hands) for (const s of ['R', 'L']) { let w = m.hands[s]; if (!w || this.r.grips?.[s]?.on && !this.down) continue; if (this.holds?.r.type === 'chair') continue; const l = ['arm', 'fore', 'hand'].map(n => I[n + s]), sx = s === 'R' ? -1 : 1, el = m.elbow || [.35, -.8, -.4]; if (w === 'pole') { if (!this.ends) continue; w = add(this.ends.at, add(mul(this.ends.dir, .15), [0, -.045, 0])); } else w = qRot(R, w); const q0 = l.map(i => pose.q[i].slice()), was = l.map(i => now.Q[i]); reach(this.f, pose, now, l, w, qRot(R, [el[0] * sx, el[1], el[2]])); void was; for (let i = 0; i < 3; i++) pose.q[l[i]] = qMix(q0[i], pose.q[l[i]], e); now = this.redo(pose, now); }
    if (this.r.grips && !this.down) for (const [s, g] of Object.entries(this.r.grips)) { const c = g.on && now.carried?.[g.on]; if (c) this.closeHand(pose, now, s, g, c, R); }      // the second kit: a hand closed round a cord or a pole stays closed round it
    if (this.holds?.r.type === 'chair' && (still || name === 'stand' || name.startsWith('walk'))) { this.holdPoles(pose, now); now = this.redo(pose, now); }
    /* 4. legs to the feet */
    if (!hung) this.limbs.forEach((l, i) => { const f = this.feet[i], a = local(f.p), to = f.own && still ? f.knee : this.knee(i, f), near = 1 - Math.exp(-dt * 7); this.bend[i] = unit(mix(this.bend[i], to, near)); if (len(sub(this.bend[i], to)) < .004) this.bend[i] = to; reach(this.f, pose, now, l, a, this.bend[i]); pose.q[l[2]] = qMul(qInv(now.Q[l[1]]), f.q); });
    if (this.long) this.drape(pose, now, R);
    now = this.redo(pose, now); this.pose = pose; if (this.kind === 'person') this.carry(now, 0, name, pose); if (m?.pole === 'hands') this.poleInHands(now, pose, e); this.now = now;
  }
  /** The hand goes to the thing it holds wherever that swings: g: { on: 'loadA' | 'loadB', drop: how far down its cord, elbow }. */
  closeHand(pose, now, s, g, c, R) { grasp(this.f, pose, now, s, { at: add(c.at, qRot(c.q, [0, -g.drop, 0])), along: qRot(c.q, [0, 1, 0]), elbow: qRot(R, g.elbow || [s === 'R' ? -.6 : .6, -.8, -.3]) }); }
  /** Where the cross-piece of a sedan chair lies on this bearer's shoulders: from where they stand, in body lengths. */
  shoulders(now = this.now) { const c = this.f.index.chest, r = this.f.rest[c], at = this.yoke; return add(now.P[c], qRot(now.Q[c], [0, at[0] - r[1], at[1] - r[2]])); }
  /** Two who carry one chair cannot draw apart or run into it: the one who would, waits for the other. 1: free to go, 0: held. */
  together() { const h = this.holds, o = h.by[0] === this ? h.by[1] : h.by[0], x = this.X - o.X, z = this.Z - o.Z, d = Math.hypot(x, z), on = (Math.sin(this.heading) * x + Math.cos(this.heading) * z) / (d || 1), span = h.apart; return on > .15 ? clamp((span + .16 - d) / .12, 0, 1) : on < -.15 ? clamp((d - span + .16) / .12, 0, 1) : 1; }
  /** Both hands on the poles, a little before the shoulders. */
  holdPoles(pose, now) {
    const h = this.holds, q = h.now.Q[0], k = h.size / this.size, at = this.shoulders(now), R = qYaw(this.heading), along = qRot(q, [0, 0, 1]);
    for (const [s, x] of [['R', -1], ['L', 1]]) grasp(this.f, pose, now, s, { at: add(at, qRot(q, [x * CHAIR.x * k, (CHAIR.pole - CHAIR.bar) * k, .10])), along, elbow: qRot(R, [x * .55, -.8, .1]) });
  }
  /** A long hem hangs: where the shin is thrown back further than a little, the cloth over it goes only part of the way. */
  drape(pose, now, R) {
    const I = this.f.index, fwd = qRot(R, [0, 0, 1]), side = qRot(R, [1, 0, 0]); for (const [c, n] of [[I.clothR, I.shinR], [I.clothL, I.shinL]]) { const Q = now.Q[n], d = qRot(Q, [0, -1, 0]), a = Math.atan2(-(d[0] * fwd[0] + d[2] * fwd[2]), -d[1]), up = Math.max(0, a - .10) * .42 * this.going; if (up < 1e-4) { pose.q[c] = [0, 0, 0, 1]; continue; } const h = -up / 2, s = Math.sin(h); pose.q[c] = qMul(qInv(Q), qMul([side[0] * s, 0, side[2] * s, Math.cos(h)], Q)); }
  }
  redo(pose, now) { const c = {}, cloth = this.long && this.going > 0; for (const n of ['pole', 'loadA', 'loadB']) if (now.carried?.[n]) c[n] = now.carried[n]; const q = place(this.f, { at: qRot(qYaw(this.heading), pose.at), q: pose.q.map((v, i) => i ? v : qMul(qYaw(this.heading), v)), carry: c, cloth }); q.carried = now.carried; return q; }
  knee(i, f) { const h = f.swing ? this.heading : yawOf(f.q) * .5 + this.heading * .5 + (Math.abs(wrap(yawOf(f.q) - this.heading)) > 2 ? 0 : 0); if (this.kind === 'beast') return [Math.sin(this.heading) * (i < 2 ? 1 : -1), 0, Math.cos(this.heading) * (i < 2 ? 1 : -1)]; const off = wrap(yawOf(f.q) - this.heading) * .5 + (i ? .10 : -.10); void h; return [Math.sin(this.heading + off), .05, Math.cos(this.heading + off)]; }

  /** The smallest life, laid on the painted pose: a breath, a shift of weight, now and then a look aside. */
  rest(pose) {
    if (this.b < 1) return; const s = this.s, k = ease(0, 4, s), n = this.beat ||= [...this.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) / 9973, I = this.f.index, w = (every, lag) => Math.sin(2 * Math.PI * (s / (every * (.8 + .5 * n)) + lag * n)) - Math.sin(2 * Math.PI * lag * n), nudge = (j, a) => { pose.q[I[j]] = qMul(pose.q[I[j]], qTurn(a.map(v => v * k))); };
    if (this.kind === 'beast') { nudge('neck', [1.2 * w(6, 3), 1.0 * w(11, 5), 0]); nudge('tail', [0, 6 * w(3.1, 7), 0]); nudge('tailEnd', [0, 0, 5 * w(3.1, 7.6)]); return; }
    pose.at = [pose.at[0] + .0022 * w(8, 3) * k, pose.at[1], pose.at[2]]; nudge('spine', [.25 * w(4.4, 5), 0, .22 * w(8, 3)]); nudge('chest', [.45 * w(4.4, 5), .5 * w(13, 2), 0]); const look = Math.sin(2 * Math.PI * (s / (19 + 9 * n) + n)), a = Math.max(0, Math.abs(look) - .72) / .28; nudge('head', [1.2 * w(9, 4), 11 * Math.sign(look) * a * a * (3 - 2 * a), 0]);
  }

  /* ---- feet ---- */
  settled() { return this.mount || !this.tilt && this.sink - this.need < .0005 && this.feet.every((f, i) => !f.swing && f.own && (len(sub(this.bend[i], f.knee)) < 1e-6)); }
  stance(m, still) {                                     // where each foot wants to stand, in the world
    if (still) return this.painted.feet.map(f => this.painfoot(f)); const R = qYaw(this.heading), list = m.feet === 'gait' ? (this.kind === 'beast' ? [[-.1, .34], [.1, .34], [-.1, -.48], [.1, -.48]] : [[-this.gait.wide, 0, -4], [this.gait.wide, 0, 4]]) : m.feet;
    return list.map(([x, z, out = 0]) => this.footAt(x, z, this.heading + out * RAD, R));
  }
  footAt(x, z, yaw, R, X = this.X, Z = this.Z) { const o = qRot(R, [x, 0, z]); return { ...this.laid(X + o[0] * this.size, Z + o[2] * this.size, yaw), swing: null, own: false }; }
  /* a foot flat on whatever is under it: on a slope it tips with the slope, heel and toe both down */
  laid(wx, wz, yaw) {
    const s = this.size, at = d => this.floor(wx + Math.sin(yaw) * d * s, wz + Math.cos(yaw) * d * s, this.Y), { up, toe, heel } = this.sole; if (!toe) return { p: [wx, at(0) + up * s, wz], q: qYaw(yaw) };
    const a = at(toe), b = at(heel), k = (a - b) / ((toe - heel) * s), steep = Math.abs(k) < 1.1 ? k : 0, y = steep === k ? b + k * -heel * s : at(0), q = qMul(qYaw(yaw), qTurn([-Math.atan(steep) / RAD, 0, 0])); return { p: add([wx, y, wz], mul(qRot(q, [0, up, 0]), s)), q };
  }
  tipped(f, pitch) {                                     // a standing foot rolling over its toe (+) or its heel (-)
    const z = pitch > 0 ? this.sole.toe : this.sole.heel; if (!z) return f; const arm = [0, this.sole.up, -z], q = qMul(f.q, qTurn([pitch, 0, 0])), ground = sub(f.p, mul(qRot(f.q, arm), this.size)); return { p: add(ground, mul(qRot(q, arm), this.size)), q, pivot: ground };
  }
  stepFeet(dt, m, still) {
    const walks = m?.feet === 'gait', moving = walks && (this.v > .01 * this.size || this.o.spot), G = this.gait, sz = this.size;
    if (moving) {
      this.feet.forEach((f, i) => {
        const p = (this.phase + G.order[i]) % 1, T = this.T || 1;
        if (p >= G.down) {                               // in the air
          if (!f.swing || !f.swing.gait) { f.swing = { gait: true, p: f.p, q: f.q, from: (p - G.down) / (1 - G.down) }; f.base = null; }
          /* whoever walks behind a sedan chair sets the feet down shorter: on the slope its box hangs low in front of the shins */ const s0 = f.swing.from, s = clamp(((p - G.down) / (1 - G.down) - s0) / (1 - s0), 0, 1), left = (1 - p) * T, h = this.heading, behindChair = this.holds?.pair && this.holds.by[1] === this, ahead = this.v * left + (this.o.spot ? 0 : this.v * T * G.down * (behindChair ? .28 : .5)), X = this.X + Math.sin(h) * ahead, Z = this.Z + Math.cos(h) * ahead;
          const x = (i % 2 ? 1 : -1) * G.wide, z = this.kind === 'beast' ? (i < 2 ? .34 : -.48) : 0, to = this.footAt(x, z, h + (i % 2 ? 4 : -4) * RAD * (this.kind === 'beast' ? 0 : 1), qYaw(h), X, Z), end = this.kind === 'beast' || this.o.spot ? to : this.tipped(to, -10), e = ease(0, 1, s), up = Math.sin(Math.PI * s) ** 2 * G.lift * sz * (.55 + .45 * this.going);
          f.p = mix(f.swing.p, end.p, e); f.p[1] += up; f.q = qMul(qMix(f.swing.q, end.q, e), qTurn([(this.kind === 'beast' ? 26 : 14) * Math.sin(Math.PI * Math.min(1, s * 1.3)) * (s < .77 ? 1 : 0), 0, 0])); f.to = to; f.own = false; f.planted = false;
        } else {                                         // on the ground
          if (f.swing) { f.swing = null; f.base = f.to || this.footAt(0, 0, this.heading, qYaw(this.heading)); } if (!f.base) f.base = { p: f.own ? this.flat(f).p : f.p, q: f.own ? this.flat(f).q : f.q };
          const pitch = this.kind === 'beast' || this.o.spot ? 0 : p < .10 ? -10 * (1 - ease(0, .10, p)) : p > G.down - .20 ? 26 * ease(G.down - .20, G.down, p) * this.going : 0, r = pitch ? this.tipped(f.base, pitch) : f.base; if (f.own && this.b < 1) { const e = ease(0, 1, this.b); f.p = mix(f.p, r.p, e); f.q = qMix(f.q, r.q, e); } else { f.p = r.p; f.q = r.q; f.own = false; } f.planted = true; f.tip = pitch;
        }
      }); return;
    }
    /* standing: a foot that is not where it should be takes a step, one at a time (an animal: two) */
    const want = this.stance(m || {}, still), off = (f, w) => Math.hypot(f.p[0] - w.p[0], f.p[2] - w.p[2]) / sz + .25 * Math.min(1, Math.abs(wrap(yawOf(f.q) - yawOf(w.q)))) + Math.abs(f.p[1] - w.p[1]) / sz; let air = this.feet.filter(f => f.swing).length;
    const order = this.feet.map((f, i) => [off(f, want[i]), i]).sort((a, b) => b[0] - a[0]);
    for (const [d, i] of order) {
      const f = this.feet[i], w = want[i]; f.base = null; if (f.swing?.gait) f.swing = { p: f.p, q: f.q, at: 0, over: .34 };
      if (!f.swing && d > (still ? .0015 : .030) && !(f.own && still) && air < (this.kind === 'beast' ? 2 : 1)) { f.swing = { p: f.p, q: f.q, at: 0, over: clamp(.24 + d * .9, .26, .55), high: clamp(d * .28, .004, .05) }; air++; }
      if (f.swing) { const g = f.swing; g.at = Math.min(1, g.at + dt / g.over); const e = ease(0, 1, g.at); f.p = mix(g.p, w.p, e); f.p[1] += Math.sin(Math.PI * g.at) ** 2 * (g.high ?? .03) * sz; f.q = qMix(g.q, w.q, e); f.planted = false; f.own = false; if (g.at >= 1) { f.swing = null; f.p = w.p; f.q = w.q; f.own = !!w.own; if (w.own) f.knee = w.knee; f.planted = true; } }
      else if (still && d <= .0015) { f.p = w.p; f.q = w.q; f.knee = w.knee; f.own = true; f.planted = true; }
      else f.planted = true;
    }
  }
  flat(f) { return this.laid(f.p[0], f.p[2], yawOf(f.q)); }

  /* ---- things carried ---- */
  tasks(dt) { const j = this.job[0]; if (!j) return; j.t = (j.t || 0) + dt; if (j.t < j.wait) return; this.job.shift(); j.do(); }
  /** How low the loads hang: from the pole's ends to their undersides, and how far that is off the ground now. */
  hang() { const l = (this.r.loads || []).filter(l => l.on === 'loadA' || l.on === 'loadB'), I = this.f.index; return { list: l, off: l.length ? Math.min(...l.map(q => this.now.P[I[q.on]][1] - q.drop - q.size[1] * (q.mid ? .5 : 1))) : 0 }; }
  /** Go down with a shoulder pole until its loads stand on the ground, leave them, and rise. They lie there until pickUp. */
  setDown({ then } = {}) {
    if (this.down || !this.painted.load) throw new Error(`${this.id} has nothing on a pole or in both arms to set down`);
    this.play('lower', { by: Math.max(0, this.hang().off), over: 1.1 }); this.job = [{ wait: 1.5, do: () => {
      const I = this.f.index, w = n => add(mul(this.now.P[I[n]], this.size), [this.X, this.Y, this.Z]), lie = {}; let low = 0, k = 0;
      for (const q of this.hang().list) { const a = w(q.on), tall = (q.drop + q.size[1] * (q.mid ? .5 : 1)) * this.size, y = this.floor(a[0], a[2], this.Y) + tall; low += y - a[1]; k++; lie[q.on] = { from: a, at: [a[0], y, a[2]], q: this.now.Q[I[q.on]] }; }
      if (this.painted.load.pole) { const a = w('pole'); lie.pole = { from: a, at: [a[0], a[1] + (k ? low / k : 0), a[2]], q: this.now.Q[I.pole] }; }
      this.down = { t: 0, lie, X: this.X, Z: this.Z, heading: this.heading, o: this.o }; this.play('stand', { over: 1 }); if (then) this.job = [{ wait: 1, do: () => then(this) }];
    } }]; return this;
  }
  /** Walk back to where the load was set down, go under the pole, and rise with it. */
  pickUp({ then } = {}) {
    const d = this.down; if (!d) throw new Error(`${this.id} has set nothing down`); const lift = () => { this.X = d.X; this.Z = d.Z; this.heading = d.heading; this.play('lower', { ...d.o, over: 1 }); this.job = [{ wait: 1.5, do: () => { { const I = this.f.index, c = this.now.P[I.chest], y = qYaw(yawOf(this.now.Q[I.chest])), off = {}; for (const [n, l] of Object.entries(d.lie)) off[n] = sub(mul(sub(l.at, [this.X, this.Y, this.Z]), 1 / this.size), add(c, qRot(y, this.painted.load[n].rel))); this.lag = { t: 0, off }; } this.down = null; this.swing = [[0, 0, 0, 0], [0, 0, 0, 0]]; this.play('stand-pole', { over: 1.1 }); if (then) this.job = [{ wait: 1.1, do: () => then(this) }]; } }]; };
    if (Math.hypot(this.X - d.X, this.Z - d.Z) < .02 * this.size && Math.abs(wrap(this.heading - d.heading)) < .02) { lift(); return this; }
    return this.walkTo(d, { move: 'walk', then: () => { this.face(d.heading / RAD); const wait = () => { this.job = [{ wait: .1, do: () => this.faceTo === null ? lift() : wait() }]; }; wait(); } });
  }
  carry(now, dt, name, pose) {
    const I = this.f.index, load = this.painted.load; if (load && this.down) { const out = {}; for (const [n, l] of Object.entries(this.down.lie)) out[n] = { at: mul(sub(mix(l.from, l.at, ease(0, .6, this.down.t)), [this.X, this.Y, this.Z]), 1 / this.size), q: l.q }; this.down.t += dt; now.carried = out; this.ends = null; for (const [n, o] of Object.entries(out)) { now.P[I[n]] = o.at; now.Q[I[n]] = o.q; } } else if (load) {
      const c = I.chest, y = qYaw(yawOf(now.Q[c])), out = {}; for (const [n, l] of Object.entries(load)) out[n] = { at: add(now.P[c], qRot(y, l.rel)), q: qMul(y, l.q) };
      if (this.lag) { this.lag.t += dt; const k = 1 - ease(0, .8, this.lag.t); for (const n in out) if (this.lag.off[n]) out[n].at = add(out[n].at, mul(this.lag.off[n], k)); if (!k) this.lag = null; }      // just lifted: the pole comes to the shoulder, it does not leap there
      if (out.pole) this.ends = { at: out.pole.at, dir: qRot(out.pole.q, [0, 0, 1]) };
      ['loadA', 'loadB'].forEach((n, k) => { if (!out[n]) return; const w = this.swing[k]; if (dt > 0) { const at = add(mul(out[n].at, this.size), [this.X, this.Y, this.Z]), v = w.was ? mul(sub(at, w.was), 1 / dt) : [0, 0, 0], a = w.v ? mul(sub(v, w.v), 1 / dt) : [0, 0, 0], long = .55 * this.size; w.was = at; w.v = v; for (const [i, axis] of [[0, 0], [1, 2]]) { const pull = clamp(a[axis], -3, 3); w[i + 2] += (-9.8 / long * w[i] - 1.3 * w[i + 2] - pull / long) * dt; w[i] = clamp(w[i] + w[i + 2] * dt, -.16, .16); } }
        const s = this.doing === 'painted' ? 1 - ease(0, 1, this.b) : 1; out[n].q = qMul(qMul(qBetween([0, -1, 0], unit([w[0] * s, -1, w[1] * s])), [0, 0, 0, 1]), out[n].q); });
      now.carried = out; for (const [n, o] of Object.entries(out)) { now.P[I[n]] = o.at; now.Q[I[n]] = o.q; }
    }
    for (const l of this.r.loads || []) if (l.upright && l.on.startsWith('held') && pose) { const h = I['hand' + l.on.at(-1)], i = I[l.on], q = qYaw(this.heading), e = this.doing === 'painted' || this.doing === 'rest' ? 0 : 1; if (!e) continue; now.Q[i] = q; pose.q[i] = qMul(qInv(now.Q[h]), q); }
  }
  /* a long pole goes through both hands */
  poleInHands(now, pose, e) { const l = (this.r.loads || []).find(l => l.type === 'boat-pole'); if (!l) return; const I = this.f.index, i = I[l.on], s = l.on.at(-1), o = s === 'R' ? 'L' : 'R', d = unit(sub(now.P[I['held' + o]], now.P[i])), down = d[1] < 0 ? d : mul(d, -1), q = qMul(qInv(now.Q[I['hand' + s]]), qBetween([0, 0, 1], down)); pose.q[i] = qMix(pose.q[i], q, e); now.Q[i] = qMul(now.Q[I['hand' + s]], pose.q[i]); }
}

/** A sedan chair or a barrow: it has no will of its own, but goes where the people who hold it go. */
export class Thing {
  constructor(r, where, size) { this.r = r; this.id = r.id; this.kind = 'thing'; this.f = FT; this.size = size; this.painted = { ...where, heading: r.facing * RAD }; this.by = []; this.reset(); }
  reset() { const p = this.painted; Object.assign(this, { X: p.X, Y: p.Y, Z: p.Z, heading: p.heading, roll: 0, tip: 0, v: 0, changed: true }); this.set(); if (this.pair) this.hung(); }
  /** Carried by two (front, back) or pushed by one: call while they stand to it as they should. */
  heldBy(...by) { this.by.forEach(f => { f.holds = null; }); this.by = by; this.pair = this.r.type === 'chair' && by.length === 2; by.forEach(f => { f.holds = this; if (this.pair) f.yoke ||= [.828, -.070]; }); if (this.pair) this.apart = Math.hypot(by[0].X - by[1].X, by[0].Z - by[1].Z); const w = this.mid(); this.rel = { h: wrap(this.heading - w.h), at: mul(qRot(qYaw(-w.h), [this.X - w.X, this.Y - w.Y, this.Z - w.Z]), 1 / this.size) }; return this; }
  mid() { const [a, b] = this.by; return b ? { h: Math.atan2(a.X - b.X, a.Z - b.Z), X: (a.X + b.X) / 2, Y: (a.Y + b.Y) / 2, Z: (a.Z + b.Z) / 2 } : { h: a.heading, X: a.X, Y: a.Y, Z: a.Z }; }
  /** A chair hangs from its bearers' shoulders: its two cross-pieces lie on them, wherever they are. by: front, back. */
  hung() {
    const [A, B] = this.by.map(f => add([f.X, f.Y, f.Z], mul(f.shoulders(), f.size))), d = sub(A, B), M = mul(add(A, B), .5), flat = Math.hypot(d[0], d[2]), q = qMul(qYaw(Math.atan2(d[0], d[2])), qTurn([-Math.atan2(d[1], flat) / RAD, 0, 0])), y = CHAIR.bar, slide = len(d) / 2 / this.size - CHAIR.half, joint = (c, z) => { const v = qRot(q, [c[0], c[1] - y, c[2] + z]); return [v[0], v[1] + y, v[2]]; }, was = [this.X, this.Y, this.Z];
    this.X = M[0]; this.Z = M[2]; this.Y = M[1] - y * this.size; this.heading = this.by.every(f => f.exact) ? this.painted.heading : Math.atan2(d[0], d[2]); this.now = { P: [joint(this.f.rest[0], 0), joint(this.f.rest[1], slide), joint(this.f.rest[2], -slide)], Q: [q, q, q] }; this.slide = slide; this.pose = { at: [this.X, this.Y, this.Z], q: this.now.Q }; if (len(sub(was, [this.X, this.Y, this.Z])) > 1e-7) this.changed = true;
  }
  isPainted() { const p = this.painted; if (this.pair) return this.by.every(f => f.isPainted()); return this.X === p.X && this.Z === p.Z && this.heading === p.heading && !this.roll; }
  play() { return this; }
  step(dt) {
    if (!this.by.length) return; if (this.pair) { const X = this.X, Z = this.Z; this.hung(); this.v = dt ? Math.hypot(this.X - X, this.Z - Z) / dt : 0; return; } if (this.by.every(f => f.exact || f.doing === 'rest')) { if (!this.isPainted()) this.reset(); this.v = 0; return; }
    const a = this.by[0], w = this.mid(), o = qRot(qYaw(w.h), this.rel.at), was = [this.X, this.Z]; this.X = w.X + o[0] * this.size; this.Z = w.Z + o[2] * this.size; this.Y = w.Y + o[1] * this.size; this.heading = w.h + this.rel.h;
    const d = Math.hypot(this.X - was[0], this.Z - was[1]); this.v = d / dt; this.roll += d / this.size / .30; this.tip = Math.sin(4 * Math.PI * (a.phase || 0)) * .006 * (a.going || 0); this.set(); this.changed = true;
  }
  set() { const q = qYaw(this.heading); this.now = { P: [[0, this.tip, 0], [0, .30 + this.tip, 0], [0, .30 + this.tip, 0]], Q: [q, qMul(q, qTurn([this.roll / RAD, 0, 0])), q] }; this.pose = { at: [this.X, this.Y, this.Z], q: this.now.Q }; }
}
