/* One clock. t = 0 is the painted moment. Time goes in fixed steps, and every chance event draws from a numbered,
   seeded list, so the same start always gives the same events. Nothing in the world may use Math.random or the
   time of day. Later builders' people, boats and animals are `movers` on this clock:

     clock.add('walkers', { reset(draw) {}, step(dt, t, draw) {}, state() { return {...}; } });

   `draw()` gives the next number from 0 to 1 in that mover's own list. Adding a mover does not disturb the others. */

export const DT = 1 / 30;
const SEED = 1186;

function list(name) {              // mulberry32, started from the seed and the mover's name
  let h = SEED; for (const c of name) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  let s = h, n = 0;
  const draw = () => { n++; s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  draw.state = () => [s, n]; draw.restart = () => { s = h; n = 0; };
  return draw;
}

export class Clock {
  constructor() { this.steps = 0; this.running = false; this.movers = new Map(); this.left = 0; }
  get t() { return this.steps * DT; }
  add(name, mover) { const m = { mover, draw: list(name) }; this.movers.set(name, m); mover.reset(m.draw); }
  step() { this.steps++; for (const m of this.movers.values()) m.mover.step(DT, this.t, m.draw); }
  run(seconds) { for (let i = Math.round(seconds / DT); i > 0; i--) this.step(); }
  /** Called once a picture with the seconds since the last one. A slow machine loses time; it never takes a different path. */
  tick(seconds) { if (!this.running) return; this.left = Math.min(this.left + seconds, 0.25); while (this.left >= DT) { this.left -= DT; this.step(); } }
  paintedMoment() { this.steps = 0; this.left = 0; for (const m of this.movers.values()) { m.draw.restart(); m.mover.reset(m.draw); } }
  /** Everything that makes this moment what it is. Two worlds with the same state are the same world. */
  state() { const o = { steps: this.steps }; for (const [k, m] of this.movers) o[k] = { draws: m.draw.state(), is: m.mover.state() }; return JSON.stringify(o); }
}
