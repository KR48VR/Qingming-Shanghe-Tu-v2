/* The boat in trouble, on the clock. What all accounts share (rule book: boats-trouble-disagree): the mast comes down, the
   boat goes under the bridge by its poles, and past it the mast goes up again. The way it takes was looked for so that hull,
   roof and lowered mast keep clear of the timbers; world/checks/try_life.mjs B4 measures it at every step.
   Only numbers are changed here on the clock. The drawn shape follows once for each picture (`flush`). */
const hypot = (a, b) => Math.sqrt(a * a + b * b);
const ID = 'bridge-b-03', DOWN = -34, UP = 60, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* the middle of the boat (x, z) and how far it has swung, in degrees from the painted moment */
const WAY = [[222.76, -.78, 0], [221, .1, 0], [219.3, 1, -2], [217.3, 1.9, -14], [215.3, 2.1, -28], [213, 2, -37], [210.5, 1.9, -40], [208.5, 1.1, -40], [206.5, .1, -40], [204.8, -.65, -37], [203, -1, -33], [200, -1.1, -31], [192, -1.1, -31]];
const CLEAR = 202.8, FAST = .42, SLOW = .24;             // the stern is out from under the bridge; metres a second under it, and after it
const along = (() => { const s = [0]; for (let i = 1; i < WAY.length; i++) s.push(s[i - 1] + hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1])); const n = WAY.length, m = [0, 1, 2].map(k => WAY.map((p, i) => i === 0 ? (WAY[1][k] - p[k]) / (s[1] - s[0]) : i === n - 1 ? 0 : (WAY[i + 1][k] - WAY[i - 1][k]) / (s[i + 1] - s[i - 1]))); m[2][0] = 0;
  const f = d => { d = clamp(d, 0, s[n - 1]); let i = 0; while (i < n - 2 && s[i + 1] < d) i++; const h = s[i + 1] - s[i], t = (d - s[i]) / h, a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = -2 * t ** 3 + 3 * t * t, e = t ** 3 - t * t; return [0, 1, 2].map(k => a * WAY[i][k] + b * h * m[k][i] + c * WAY[i + 1][k] + e * h * m[k][i + 1]); }; f.end = s[n - 1]; return f; })();

export class Passage {
  constructor(world) {
    this.world = world; this.moving = world.moving; this.body = this.moving.bodies.get(ID); this.mast = this.moving.parts.get(ID + '/mast'); this.ropes = ['bridge-bridge/thrown-rope', 'bridge-bridge/hanging-rope'].map(i => this.moving.parts.get(i)).filter(Boolean);
    this.hull = world.blocks.find(b => b.e.id === ID + '/hull'); this.plan = this.hull && this.hull.b; this.reset();
  }
  reset() { this.gone = 0; this.v = 0; this.phase = 0; this.through = null; this.up = 0; this.swing = this.ropes.map(() => [0, 0]); this.dirty = false; if (this.hull) this.shut(this.plan); this.spot = [WAY[0][0], WAY[0][1]]; }
  /** 0 the mast comes down, 1 under the bridge, 2 the mast goes up, 3 at rest */
  get over() { return this.phase >= 2; }
  shut(b) { const xs = b.map(q => q[0]), zs = b.map(q => q[1]); Object.assign(this.hull, { b, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }); }
  /** where the bow is now */
  bow() { const p = this.moving.carry(ID, [218.2, 0, 1.9]); return { X: p[0], Z: p[2] }; }
  step(dt, t) {
    if (this.phase === 3) { this.ropeStep(dt); return; } const down = ease((t - 3) / 23), m = this.mast;
    if (this.phase === 0) { m.by = DOWN * down; if (down >= 1) this.phase = 1; }
    if (this.phase === 2) { this.up += dt; m.by = DOWN + (UP - DOWN) * ease((this.up - 4) / 40); }
    /* held back until the mast is nearly down, then on through; easing once past */
    const left = along.end - this.gone, want = Math.min(this.phase === 0 ? .10 * ease((t - 6) / 6) + .2 * ease((t - 19) / 6) : this.phase === 1 ? FAST : SLOW, Math.sqrt(.04 * Math.max(0, left)) + .004); this.v += clamp(want - this.v, -.05 * dt, .05 * dt);
    this.gone = Math.min(along.end, this.gone + this.v * dt); const [x, z, yaw] = along(this.gone), mid = this.body.middle; this.spot = [x, z];
    if (this.gone > 0) this.body.pose = { x: x - mid[0], z: z - mid[2], up: 0, yaw }; if (this.gone >= along.end && this.phase === 2 && this.up > 44) this.phase = 3;
    if (this.phase === 1 && x < CLEAR) { this.phase = 2; this.through = t; }
    if (this.hull) this.shut(this.plan.map(([X, Z]) => { const p = this.moving.carry(ID, [X, 0, Z]); return [p[0], p[2]]; })); this.ropeStep(dt); this.dirty = true;
  }
  /* the two ropes hang from the bridge like pendulums; the passing boat's crew catch hold of them for a moment and draw them along */
  ropeStep(dt) { const near = this.phase === 1 && this.spot[0] > 209 && this.spot[0] < 219; this.ropes.forEach((r, k) => { const s = this.swing[k], pull = near ? -14 - 5 * k : 0; if (!near && Math.abs(s[0]) < .01 && Math.abs(s[1]) < .01) { if (r.by) { r.by = s[0] = s[1] = 0; this.dirty = true; } return; } s[1] += ((pull - s[0]) * 3.2 - s[1] * .9) * dt; s[0] += s[1] * dt; r.by = clamp(s[0], ...r.move.range); this.dirty = true; }); }
  /** before a picture: let the drawn shapes follow the numbers */
  flush() { if (!this.dirty) return; this.dirty = false; this.moving.set(this.body); for (const b of new Set(this.ropes.map(r => r.body))) this.moving.set(b); }
  state() { return [this.phase, this.gone, this.v, this.up, this.swing, this.mast.by]; }
  says() { return { 0: ['The mast is being laid down so that the boat can go under the bridge.', '正在放倒桅杆，好让船从桥下通过。'], 1: ['The boat is going under the bridge by its poles.', '船正靠撑篙从桥下通过。'], 2: ['The boat is through, and the mast is going up again.', '船已过桥，桅杆正重新立起。'], 3: ['The boat lies quiet above the bridge. The painting does not tell where it goes next.', '船静静停在桥的上游。它接着去哪里，画中没有交代。'] }[this.phase]; }
}
