/* The three ways of moving. All of them ease in and out, never roll, and turn no faster than a person would look round.
     walk   at eye height on the ground, the same height everywhere, for the world is a place (place.js); not into water (except over a bridge), a building, or off the scroll
     fly    a small drone: forward and back, turn, climb, tilt
     soar   high above, gliding along and across the scroll, looking down like a bird
   What the visitor asks for comes in as `want`: ahead, side, turn, climb, tilt, each from -1 to 1. */
import * as P from './painter.js';
import * as Q from './place.js';

export const EYE = Q.TRUE_EYE;                          // metres, the same everywhere
const LIMIT = { walk: { pace: 2.6, turn: 1.1 }, fly: { pace: 11, turn: .95 }, soar: { pace: 34, turn: .6 } };
const HEIGHT = { fly: [1.6, 42], soar: [38, 150] }, TILT = { walk: [-.75, .6], fly: [-1.2, .5], soar: [-1.35, -.45] };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Mover {
  constructor(world) { this.world = world; this.size = 1; this.mode = 'walk'; this.X = this.Z = 0; this.Y = EYE; this.floor = 0; this.yaw = -Math.PI / 2; this.pitch = 0; this.v = { ahead: 0, side: 0, climb: 0 }; this.w = { turn: 0, tilt: 0 }; this.look = { yaw: 0, pitch: 0 }; }

  /** Go to a place at once. spot: {X, Z, yaw, pitch, Y}. yaw 0 looks into the picture, -90 degrees along it to the left. */
  put(mode, s) {
    this.mode = mode; this.X = s.X; this.Z = s.Z; this.yaw = s.yaw; this.v = { ahead: 0, side: 0, climb: 0 }; this.w = { turn: 0, tilt: 0 }; this.look = { yaw: 0, pitch: 0 };
    if (mode === 'walk') { this.settle(s.Y, s.exactly); this.Y = this.floor + EYE * this.size; this.pitch = s.pitch ?? 0; }
    else if (s.exactly) { this.Y = s.Y; this.pitch = s.pitch; }      // by link: just there
    else { this.Y = clamp(s.Y ?? (mode === 'fly' ? 11 : 62), ...HEIGHT[mode]); this.pitch = s.pitch ?? (mode === 'fly' ? -.32 : -.95); }
  }
  /** Standing room for whoever comes on foot. eye: how high the eye was, if it is known. On the deck, if it lies under the eye; else on the ground, a raised floor or the walkway
      there; and from over the water, or where there is no room, on the nearest such place. exactly: the eye is a walker's own: whoever stood on something stands on it still. */
  settle(eye, exactly) {
    if (eye < 1) eye = undefined;      // lower than the eye of anyone on their feet, even on the walkway: a link that tells no height
    const w = this.world, { X, Z } = this; if (exactly && eye !== undefined) { const s = w.standAt(X, Z, eye - EYE); if (Math.abs(s.Y - eye + EYE) < .5 && w.canStand(X, Z, eye - EYE)) { this.floor = s.Y; return; } }
    const deck = w.deckHeight(X, Z); if (deck && (eye === undefined || deck.Y <= eye) && w.canStand(X, Z, deck.Y)) { this.floor = deck.Y; return; }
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
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dX = (s * this.v.ahead + c * this.v.side) * dt, dZ = (-c * this.v.ahead + s * this.v.side) * dt;
    if (this.mode === 'walk') this.walk(dX, dZ, dt); else this.glide(dX, dZ, dt);
  }
  walk(dX, dZ, dt) {
    dX *= this.size; dZ *= this.size;
    const steps = Math.max(1, Math.ceil(Math.hypot(dX, dZ) / .12));
    for (let i = 0; i < steps; i++) {
      const x = dX / steps, z = dZ / steps, ok = (X, Z) => this.world.canStand(X, Z, this.floor) && !this.world.wallAhead(X, Z, X - this.X, Z - this.Z, this.floor);
      if (ok(this.X + x, this.Z + z)) { this.X += x; this.Z += z; } else if (ok(this.X + x, this.Z)) this.X += x; else if (ok(this.X, this.Z + z)) this.Z += z; else { this.v.ahead *= .5; this.v.side *= .5; break; }
      this.floor = this.world.standAt(this.X, this.Z, this.floor).Y;
    }
    const eye = EYE * this.size; this.Y += (this.floor + eye - this.Y) * (1 - Math.exp(-dt / .12)); this.Y = Math.max(this.Y, this.floor + eye * .6);
  }
  glide(dX, dZ, dt) {
    const [lo, hi] = HEIGHT[this.mode], r = P.reach(), X = this.X + dX, Z = this.Z + dZ;
    this.X = clamp(X, r.left + 2, r.right - 2); const deep = Q.dotsOf(this.X, 0)[0];
    this.Z = clamp(Z, Q.spot(Q.dotsOf(this.X, -20)[0], 0).Z - 6, Q.spot(deep, 1757).Z + (this.mode === 'soar' ? 70 : 24));
    let floor = lo; if (this.mode === 'fly') { const s = this.world.standAt(this.X, this.Z, this.Y); if (s.Y <= this.Y) floor = Math.max(lo, s.Y + 1.4); }      // whoever flies under the arch is not drawn up through the deck
    if (this.Y < floor - .01) this.Y += (floor + .02 - this.Y) * (1 - Math.exp(-dt / .4)) + Math.max(0, this.v.climb) * dt;      // eased up to where it flies, never snatched
    else this.Y = clamp(this.Y + this.v.climb * dt, floor, hi);
  }
  aim(camera, fov) { camera.position.set(this.X, this.Y, this.Z); camera.rotation.set(this.pitch, -this.yaw, 0, 'YXZ'); camera.near = this.mode === 'walk' ? .12 * this.size : .6; camera.far = this.mode === 'soar' ? 900 : 420; if (fov) camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  state() { return { mode: this.mode, X: this.X, Y: this.Y, Z: this.Z, yaw: this.yaw, pitch: this.pitch, floor: this.floor, size: this.size }; }
}
