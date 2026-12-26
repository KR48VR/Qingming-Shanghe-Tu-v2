/* The three ways of moving. All of them ease in and out, never roll, and turn no faster than a person would look round.
     walk   at eye height on the ground, the same height everywhere, for the world is a place (place.js); not into water (except over a bridge), a building, or off the scroll
     fly    a small drone: forward and back, turn, climb, tilt
     soar   high above, gliding along and across the scroll, looking down like a bird
   In the air nobody is fenced in by a line on the ground: what counts is what the eye still has of the world (inView). Where the way ahead would leave nothing but bare silk before it, one is eased to a stop
   while there is still ground to see; and whoever goes on pushing there is turned back toward the bridge.
   What the visitor asks for comes in as `want`: ahead, side, turn, climb, tilt, each from -1 to 1. */
import * as P from './painter.js';
import * as Q from './place.js';

export const EYE = Q.TRUE_EYE;                          // metres, the same everywhere
const LIMIT = { walk: { pace: 2.6, turn: 1.1 }, fly: { pace: 11, turn: .95 }, soar: { pace: 34, turn: .6 } };
const HEIGHT = { fly: [1.6, 42], soar: [38, 150] }, TILT = { walk: [-.75, .6], fly: [-1.2, .5], soar: [-1.35, -.45] };
const LEVEL = { fly: -.32, soar: -.95 };                  // how a flyer and a soarer look when they set out
const CLEAR = { fly: 200, soar: 400 };                    // metres: ground farther off than this is all but lost in the mist (MISTS, main.js)
export const STOP = .1, TELL = .24;                       // parts of the picture that are ground of the world: at TELL one begins to slow, and the line that tells the world's end shows; at STOP there is no farther
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Mover {
  constructor(world) { this.world = world; this.size = 1; this.mode = 'walk'; this.X = this.Z = 0; this.Y = EYE; this.floor = 0; this.yaw = -Math.PI / 2; this.pitch = 0; this.v = { ahead: 0, side: 0, climb: 0 }; this.w = { turn: 0, tilt: 0 }; this.look = { yaw: 0, pitch: 0 }; this.pushed = 0; this.turning = false; }

  /** Go to a place at once. spot: {X, Z, yaw, pitch, Y}. yaw 0 looks into the picture, -90 degrees along it to the left. */
  put(mode, s) {
    this.pushed = 0; this.turning = false; this.mode = mode; this.X = s.X; this.Z = s.Z; this.yaw = s.yaw; this.v = { ahead: 0, side: 0, climb: 0 }; this.w = { turn: 0, tilt: 0 }; this.look = { yaw: 0, pitch: 0 };
    if (mode === 'walk') { this.settle(s.Y, s.exactly); this.Y = this.floor + EYE * this.size; this.pitch = s.pitch ?? 0; }
    else if (s.exactly) { this.Y = s.Y; this.pitch = s.pitch; }      // by link: just there
    else { this.Y = clamp(s.Y ?? (mode === 'fly' ? 11 : 62), ...HEIGHT[mode]); this.pitch = s.pitch ?? (mode === 'fly' ? -.32 : -.95); }
  }
  /** Standing room for whoever comes on foot. eye: how high the eye was, if it is known. On the deck, if it lies under the eye; else on the ground, a raised floor or the walkway
      there; and from over the water, or where there is no room, on the nearest such place. exactly: the eye is a walker's own: whoever stood on something stands on it still. */
  settle(eye, exactly) {
    if (eye < 1) eye = undefined;      // lower than the eye of anyone on their feet, even on the walkway: a link that tells no height
    const w = this.world, { X, Z } = this; if (exactly && eye !== undefined) { const s = w.standAt(X, Z, eye - EYE); if (Math.abs(s.Y - eye + EYE) < .5 && w.canStand(X, Z, eye - EYE)) { this.floor = s.Y; return; } }
    const deck = w.deckHeight(X, Z); if (deck && (eye === undefined || deck.Y <= eye) && w.canStand(X, Z, deck.Y)) {
      const near = w.reach?.(X, Z, deck.Y) || []; for (let r = 0; r < 1.6; r += .2) for (let a = 0; a < (r ? 12 : 1); a++) { const x = X + r * Math.cos(a * Math.PI / 6), z = Z + r * Math.sin(a * Math.PI / 6), h = w.deckHeight(x, z); if (h && w.canStand(x, z, h.Y) && near.every(p => p(x, z) <= 0)) { this.X = x; this.Z = z; this.floor = h.Y; return; } }      // not inside anybody
      this.floor = deck.Y; return; }
    for (let r = 0; r < 80; r += .5) for (let a = 0; a < (r ? 6.28 : .1); a += r < 6 ? .35 : 2.2 / r) { const x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, floor = w.landing(x, z); if (floor !== null) { this.X = x; this.Z = z; this.floor = floor; return; } }
  }
  /** Turn the head by hand (a drag): eased, not snapped. */
  drag(yaw, pitch) { this.look.yaw += yaw; this.look.pitch += pitch; }

  step(dt, want) {
    dt = Math.min(dt, .1); const L = LIMIT[this.mode], ease = 1 - Math.exp(-dt / (this.mode === 'soar' ? .55 : this.mode === 'fly' ? .35 : .14)), soft = 1 - Math.exp(-dt / .16);
    const n = Math.max(1, Math.hypot(want.ahead, want.side)), pace = L.pace * (want.fast ? 1.8 : 1) * (this.mode === 'fly' ? clamp(.35 + this.Y / 16, .4, 2) : 1);
    this.v.ahead += (want.ahead / n * pace - this.v.ahead) * ease; this.v.side += (want.side / n * pace - this.v.side) * ease;
    this.v.climb += (want.climb * (this.mode === 'soar' ? 22 : 6) - this.v.climb) * ease;
    this.w.turn += (want.turn * L.turn - this.w.turn) * soft; this.w.tilt += (want.tilt * .7 - this.w.tilt) * soft;
    const part = 1 - Math.exp(-dt / .07), dy = this.look.yaw * part, dp = this.look.pitch * part; this.look.yaw -= dy; this.look.pitch -= dp;
    this.yaw += this.w.turn * dt + dy; this.pitch = clamp(this.pitch + this.w.tilt * dt + dp, ...TILT[this.mode]);
    let ahead = this.v.ahead, aside = this.v.side; if (this.mode !== 'walk') { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), f = Math.sign(ahead), a = Math.sign(aside), k = f ? this.wayOn(s * f, -c * f, f > 0) : 1; ahead *= k; if (a) aside *= this.wayOn(c * a, s * a, false); this.turnBack(dt, want, k); }
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dX = (s * ahead + c * aside) * dt, dZ = (-c * ahead + s * aside) * dt;
    if (this.mode === 'walk') this.walk(dX, dZ, dt); else this.glide(dX, dZ, dt);
  }
  /** One step on foot: on dry ground, short of walls, half a metre from everybody. Where somebody stands in the way one goes round them, on the side one has begun with. */
  walk(dX, dZ, dt) {
    dX *= this.size; dZ *= this.size; const w = this.world, far = Math.hypot(dX, dZ), near = w.reach ? w.reach(this.X, this.Z, this.floor) : [];
    if (far > 1e-5 || w.clock?.running) this.makeWay(near, dt);
    const steps = Math.max(1, Math.ceil(far / .12)), out = w.outward ? w.outward(this.X, this.Z, dX, dZ) : 1, x = dX / steps, z = dZ / steps, side = Math.sign(this.side) || 1; 
    const ok = (X, Z) => w.canStand(X, Z, this.floor) && !w.wallAhead?.(X, Z, X - this.X, Z - this.Z, this.floor) && !w.low?.(X, Z, X - this.X, Z - this.Z, this.floor), free = (X, Z, room = 0) => near.every(p => { const q = p(X, Z) - room * p.room; return q <= 0 || q <= p(this.X, this.Z) - room * p.room - 1e-5; });
    for (let i = 0; i < steps && far > 1e-5; i++) {
      let to = null; const at = (a, k = 1) => [this.X + (x * Math.cos(a) - z * Math.sin(a)) * k * out, this.Z + (x * Math.sin(a) + z * Math.cos(a)) * k * out], room = this.tight > 0 ? 1 : 0;      // held up for a moment in a crowd: one squeezes by, a hand nearer; and if that will not do, steps back out and tries the other side
      const met = this.back > 0 || !free(...at(0), room); if (!met) { if (ok(...at(0))) to = at(0); else if (ok(this.X + x * out, this.Z) && free(this.X + x * out, this.Z, room)) to = [this.X + x * out, this.Z]; else if (ok(this.X, this.Z + z * out) && free(this.X, this.Z + z * out, room)) to = [this.X, this.Z + z * out]; }
      else for (const s of [side, -side]) { for (const a of this.back > 0 ? (this.tries > 0 ? [1.75, 2.1, 1.4, 2.6, 3.1] : [2.6, 3.1, 2.1, 1.7]) : [.35, .7, 1.05, 1.4, 1.75, 2.1]) { const q = at(a * s, .8); if (free(...q, room) && ok(...q)) { to = q; this.side = s; break; } } if (to) break; }
      if (!to) { this.v.ahead *= .5; this.v.side *= .5; break; } [this.X, this.Z] = to; this.floor = w.standAt(this.X, this.Z, this.floor).Y;
    }
    this.since = (this.since || 0) + dt; if (!this.from || far < 1e-5) { this.from = [this.X, this.Z]; this.since = 0; } else if (this.since > .35) { this.held = Math.hypot(this.X - this.from[0], this.Z - this.from[1]) < .1 ? (this.held || 0) + this.since : 0; this.from = [this.X, this.Z]; this.since = 0; if (this.held > .3) this.tight = 4; if (this.held > .6 && near.some(p => p(this.X, this.Z) > -.5)) { const j = this.jam; this.tries = j && Math.hypot(j[0] - this.X, j[1] - this.Z) < 2.5 ? Math.min(4, this.tries + 1) : 0; if (!this.tries) this.jam = [this.X, this.Z]; this.back = .9 + .7 * this.tries; this.side = -side; this.held = 0; }      /* the same crowd again: a wider way round each time */ } if (this.back > 0) this.back -= dt; if (this.tight > 0) this.tight -= dt;      // for a few seconds, or one could not get out by the way one squeezed in

    const eye = EYE * this.size; this.Y += (this.floor + eye - this.Y) * (1 - Math.exp(-dt / .12)); this.Y = Math.max(this.Y, this.floor + eye * .6);
  }
  /** Somebody comes too near on their own way: one steps aside for them. */
  makeWay(near, dt) {
    const w = this.world, most = (X, Z) => Math.max(-9, ...near.map(p => p(X, Z))); let now = most(this.X, this.Z); for (let i = 0; i < 4 && now > 0; i++) {
      const r = Math.min(now + .01, 2.4 * dt / 4 + .004); let best = null; for (let a = 0; a < 12; a++) { const X = this.X + r * Math.cos(a * Math.PI / 6), Z = this.Z + r * Math.sin(a * Math.PI / 6), q = most(X, Z); if (q < now - 1e-4 && (!best || q < best[2]) && w.canStand(X, Z, this.floor)) best = [X, Z, q]; }
      if (!best) return; [this.X, this.Z, now] = best; this.floor = w.standAt(this.X, this.Z, this.floor).Y;
    }
  }
  /** How much of the picture is ground of the world, 0 to 1, looked at from a place in the air: not beyond where the world ends (world.js, setEdge), nor lost in the mist. */
  inView(X = this.X, Z = this.Z, yaw = this.yaw, pitch = this.pitch) {
    const w = this.world, l = this.lens; if (!w.edgeAt || !l) return 1; const across = 9, down = 16, s = Math.sin(yaw), c = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), far = CLEAR[this.mode] || 100; let n = 0;
    for (let j = 0; j < down; j++) { const v = (1 - (2 * j + 1) / down) * l.up, y = v * cp + sp, f = cp - v * sp; if (y > -1e-3) continue; const t = -this.Y / y; for (let i = 0; i < across; i++) { const r = ((2 * i + 1) / across - 1) * l.out; if (t * Math.hypot(r, y, f) > far) continue; const x = X + t * (r * c + f * s), z = Z + t * (r * s - f * c); if (x < 3 || x > 423) continue; const [a, b] = w.edgeAt(x); if (z > a - 2 && z < b + 2) n++; } }
    return n / across / down;
  }
  /** How freely one goes on along (x, z): 1, less and less, 0. Whatever brings more of the world before the eye is always free. Straight ahead, where it brings neither more nor less of nothing, it is not. */
  wayOn(x, z, ahead) { const m = this.mode === 'soar' ? 8 : 3, now = this.inView(), then = this.inView(this.X + x * m, this.Z + z * m); if (then > now || (!ahead && then === now)) return 1; const t = clamp((then - STOP) / (TELL - STOP), 0, 1); return t * t * (3 - 2 * t); }
  /** Whether the world is all but out of sight. Not so for someone who only looks up at the sky. told: whether the line shows already; it does not flicker. */
  atEdge(told) { return this.inView(this.X, this.Z, this.yaw, Math.min(this.pitch, LEVEL[this.mode])) < TELL + (told ? .03 : 0) && this.inView() < TELL + (told ? .03 : 0); }
  /** Which way is back: to the bridge; from close above it, along the scroll. */
  homeward() { const f = this.world.places.frame, a = f.near_foot.centre, b = f.far_foot.centre, x = (a[0] + b[0]) / 2 - this.X, z = (a[1] + b[1]) / 2 - this.Z; return Math.hypot(x, z) > (this.mode === 'soar' ? 45 : 16) ? Math.atan2(x, -z) : Math.sin(this.yaw) < 0 ? -Math.PI / 2 : Math.PI / 2; }
  /** Whoever goes on pushing where there is no farther is turned round, no faster than they would turn themselves, until the way back lies before them. Only while they push, and never against their own hands. */
  turnBack(dt, want, k) {
    if (want.ahead < .3 || want.turn || want.tilt || Math.abs(this.look.yaw) + Math.abs(this.look.pitch) > .01) { this.pushed = 0; this.turning = false; return; }
    if (!this.turning) { this.pushed = k < .12 ? this.pushed + dt : 0; if (this.pushed < .8) return; this.turning = true; this.home = this.homeward(); this.spin = 0; }
    const off = Math.atan2(Math.sin(this.home - this.yaw), Math.cos(this.home - this.yaw)), low = this.inView(this.X, this.Z, this.home) < TELL ? LEVEL[this.mode] - this.pitch : 0, most = LIMIT[this.mode].turn;
    this.spin += (clamp(off * 1.8, -most, most) - this.spin) * (1 - Math.exp(-dt / .3)); this.yaw += this.spin * dt; this.pitch += clamp(low * 1.8, -.7, .7) * dt; if (Math.abs(off) < .08 && Math.abs(low) < .08) { this.turning = false; this.pushed = 0; }
  }
  glide(dX, dZ, dt) {
    const [lo, hi] = HEIGHT[this.mode], r = P.reach(), X = this.X + dX, Z = this.Z + dZ;
    this.X = clamp(X, r.left + 2, r.right - 2); const deep = Q.dotsOf(this.X, 0)[0];
    this.Z = clamp(Z, Q.spot(Q.dotsOf(this.X, -20)[0], 0).Z - 6, Q.spot(deep, 1757).Z + (this.mode === 'soar' ? 70 : 24));
    let floor = lo; if (this.mode === 'fly') { const s = this.world.standAt(this.X, this.Z, this.Y); if (s.Y <= this.Y) floor = Math.max(lo, s.Y + 1.4); }      // whoever flies under the arch is not drawn up through the deck
    if (this.Y < floor - .01) this.Y += (floor + .02 - this.Y) * (1 - Math.exp(-dt / .4)) + Math.max(0, this.v.climb) * dt;      // eased up to where it flies, never snatched
    else this.Y = clamp(this.Y + this.v.climb * dt, floor, hi);
  }
  aim(camera, fov) { camera.position.set(this.X, this.Y, this.Z); camera.rotation.set(this.pitch, -this.yaw, 0, 'YXZ'); camera.near = this.mode === 'walk' ? .12 * this.size : this.mode === 'fly' ? .15 : .6;      /* a flying eye passes close under eaves and umbrellas: they are not to be cut open */ camera.far = this.mode === 'soar' ? 900 : 420; if (fov) camera.fov = fov; const up = Math.tan(camera.fov * Math.PI / 360); this.lens = { up, out: up * camera.aspect }; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  state() { return { mode: this.mode, X: this.X, Y: this.Y, Z: this.Z, yaw: this.yaw, pitch: this.pitch, floor: this.floor, size: this.size }; }
}
