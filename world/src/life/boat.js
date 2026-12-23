/* The boat in trouble, on the clock. What all accounts share (rule book: boats-trouble-disagree): the mast comes down, the
   boat goes under the bridge by its poles, and past it the mast goes up again. The way it takes was looked for so that hull,
   roof and lowered mast keep clear of the timbers; world/checks/try_life.mjs B4 measures it at every step.
   Only numbers are changed here on the clock. The drawn shape follows once for each picture (`flush`). */
const hypot = (a, b) => Math.sqrt(a * a + b * b);
const ID = 'bridge-b-03', DOWN = -34, UP = 60, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* the middle of the boat (x, z) and how far it has swung, in degrees from the painted moment */
const WAY = [[222.74, 4.04, 0], [221.7, 4.95, -2], [220.3, 5.9, -9], [218.5, 6.4, -20], [216.5, 6.55, -32], [214.6, 6.35, -42], [213, 5.65, -49], [211, 3.95, -51], [209, 2.15, -51], [207.3, .85, -48], [205.5, .4, -41], [203.5, .4, -35], [200.5, .4, -29], [197, .5, -25], [193, 1.1, -13], [190, 3.2, -2], [187.9, 6.2, -8], [186.6, 8.9, -22]];      // the last of it, to the near bank: nothing tells where the boat went
const FAST = .42, SLOW = .24;             // metres a second under the bridge, and after it
const along = (() => { const s = [0]; for (let i = 1; i < WAY.length; i++) s.push(s[i - 1] + hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1])); const n = WAY.length, m = [0, 1, 2].map(k => WAY.map((p, i) => i === 0 ? (WAY[1][k] - p[k]) / (s[1] - s[0]) : i === n - 1 ? 0 : (WAY[i + 1][k] - WAY[i - 1][k]) / (s[i + 1] - s[i - 1]))); m[2][0] = 0;
  const f = d => { d = clamp(d, 0, s[n - 1]); let i = 0; while (i < n - 2 && s[i + 1] < d) i++; const h = s[i + 1] - s[i], t = (d - s[i]) / h, a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = -2 * t ** 3 + 3 * t * t, e = t ** 3 - t * t; return [0, 1, 2].map(k => a * WAY[i][k] + b * h * m[k][i] + c * WAY[i + 1][k] + e * h * m[k][i + 1]); }; f.end = s[n - 1]; return f; })();

import { qBetween, qRot, unit } from '../kinds/figure/bones.js';

export class Passage {
  constructor(world) {
    this.world = world; this.moving = world.moving; this.body = this.moving.bodies.get(ID); this.mast = this.moving.parts.get(ID + '/mast'); this.ropes = ['bridge-bridge/thrown-rope', 'bridge-bridge/hanging-rope'].map(i => this.moving.parts.get(i)).filter(Boolean);
    this.hull = world.blocks.find(b => b.e.id === ID + '/hull'); this.plan = this.hull && this.hull.b; const f = world.places.frame, c = f.near_foot.centre;
    /** metres across the bridge from its middle line, plus on the side where the boat comes out */
    this.across = (X, Z) => (X - c[0]) * f.across[0] + (Z - c[1]) * f.across[1]; this.half = f.width / 2; const front = this.plan ? this.plan.slice().sort((a, b) => a[0] - b[0]).slice(0, 2) : [[0, 0], [0, 0]]; this.front = [(front[0][0] + front[1][0]) / 2, 0, (front[0][1] + front[1][1]) / 2]; this.reset();
  }
  reset() { this.gone = 0; this.v = 0; this.phase = 0; this.through = null; this.up = 0; this.swing = this.ropes.map(() => [0, 0]); this.dirty = false; this.haul = 0; this.hands = this.lowest = null; if (this.hull) this.shut(this.plan); this.spot = [WAY[0][0], WAY[0][1]]; this.deep = this.across(...this.spot); }
  /** 0 the mast comes down, 1 under the bridge, 2 the mast goes up, 3 on upstream, 4 made fast at the bank */
  get over() { return this.phase >= 2; }
  shut(b) { const xs = b.map(q => q[0]), zs = b.map(q => q[1]); Object.assign(this.hull, { b, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }); }
  /** where the bow is now */
  bow() { const p = this.moving.carry(ID, this.front); return { X: p[0], Z: p[2] }; }
  step(dt, t) {
    if (this.phase === 4) { this.ropeStep(dt); return; } const down = ease((t - 3) / 23), m = this.mast;
    if (this.phase === 0) { m.by = DOWN * down; if (down >= 1) this.phase = 1; }
    if (this.phase === 2) { this.up += dt; m.by = DOWN + (UP - DOWN) * ease((this.up - 4) / 40); }
    /* held back until the mast is nearly down, then on through; easing once past */
    const left = along.end - this.gone, want = Math.min(this.phase === 0 ? .10 * ease((t - 6) / 6) + .2 * ease((t - 19) / 6) : this.phase === 1 ? FAST : SLOW, Math.sqrt(.04 * Math.max(0, left)) + .004); this.v += clamp(want - this.v, -.05 * dt, .05 * dt);
    this.gone = Math.min(along.end, this.gone + this.v * dt); const [x, z, yaw] = along(this.gone), mid = this.body.middle; this.spot = [x, z]; this.deep = this.across(x, z);
    if (this.gone > 0) this.body.pose = { x: x - mid[0], z: z - mid[2], up: 0, yaw }; if (this.phase === 2 && this.up > 44) this.phase = 3; if (this.phase === 3 && this.gone >= along.end) this.phase = 4;
    if (this.hull) this.shut(this.plan.map(([X, Z]) => { const p = this.moving.carry(ID, [X, 0, Z]); return [p[0], p[2]]; })); this.ropeStep(dt); this.dirty = true;
    if (this.phase === 1 && this.hull && Math.min(...this.hull.b.map(q => this.across(...q))) > this.half + .7) { this.phase = 2; this.through = t; }
  }
  /* the two ropes hang from the bridge like pendulums; the passing boat's crew catch hold of them for a moment and draw them along */
  ropeStep(dt) { const near = this.phase === 1 && this.deep > -8 && this.deep < -1; this.ropes.forEach((r, k) => { const s = this.swing[k], pull = near ? -14 - 5 * k : 0; if (!near && Math.abs(s[0]) < .01 && Math.abs(s[1]) < .01) { if (r.by) { r.by = s[0] = s[1] = 0; this.dirty = true; } return; } s[1] += ((pull - s[0]) * 3.2 - s[1] * .9) * dt; s[0] += s[1] * dt; r.by = clamp(s[0], ...r.move.range); this.dirty = true; }); }
  /** before a picture: let the drawn shapes follow the numbers */
  flush() { if (!this.dirty) return; this.dirty = false; this.moving.set(this.body); for (const b of new Set(this.ropes.map(r => r.body))) this.moving.set(b); if (this.haul) this.drawUp(); }
  /** Hand over hand: the thrown rope slides up along its own line, over the rail to the hands of the man who threw it, and lies there in loops. */
  hauling(dt, hands) { this.hands = hands; this.haul = Math.min(1, this.haul + dt / 24); this.dirty = true; return this.haul >= 1; }
  drawUp() {
    const r = this.ropes[0], b = r.body, k = 'position', from = b.live[k].array, [i0, i1] = r.wash, N = 116, each = (i1 - i0) / N, mid = [], s = [0];      // the rope is 92 short pieces, and a loop of 24 more that leaves it at the 16th (rainbow.js)
    for (let i = 0; i < N; i++) { const c = [0, 0, 0]; for (let j = 0; j < each; j++) c[j % 3] += from[i0 + i * each + j] / (each / 3); mid.push(c); if (i) s.push(i === 92 ? s[16] : s[i - 1] + Math.hypot(c[0] - mid[i - 1][0], c[1] - mid[i - 1][1], c[2] - mid[i - 1][2])); }
    const top = mid[0], H = this.hands, D = Math.hypot(H[0] - top[0], H[1] - top[1], H[2] - top[2]), long = s[91] + D + .3, off = long * this.haul;
    const at = d => { if (d >= 0) { let i = 1; while (i < 91 && s[i] < d) i++; const t = Math.min(1, (d - s[i - 1]) / (s[i] - s[i - 1] || 1)); return mid[i - 1].map((v, n) => v + (mid[i][n] - v) * t); } if (d > -D) return top.map((v, n) => v + (H[n] - v) * -d / D); const a = (-d - D) / .13; return [H[0] + .13 * Math.cos(a), H[1] - .14 + .14 * Math.sin(a) - .004 * a, H[2] + .03 * Math.sin(a * .37)]; };
    this.lowest = 99; const out = []; for (let i = 0; i < N; i++) { const q = at(s[i] - off), e = at(s[i] - off + .04), p = i && i !== 92 ? mid[i - 1] : mid[i], n = i === 91 || i === 115 ? mid[i] : mid[i + 1], turn = qBetween(unit([n[0] - p[0], n[1] - p[1], n[2] - p[2]]), unit([e[0] - q[0], e[1] - q[1], e[2] - q[2]])); for (let j = 0; j < each; j += 3) { const a = i0 + i * each + j, v = qRot(turn, [from[a] - mid[i][0], from[a + 1] - mid[i][1], from[a + 2] - mid[i][2]]); out.push(q[0] + v[0], q[1] + v[1], q[2] + v[2]); } this.lowest = Math.min(this.lowest, q[1]); }
    from.set(out, i0);
  }
  state() { return [this.phase, this.gone, this.v, this.up, this.swing, this.mast.by, this.haul]; }
  says() { return { 0: ['The mast is being laid down so that the boat can go under the bridge.', '正在放倒桅杆，好让船从桥下通过。'], 1: ['The boat is going under the bridge by its poles.', '船正靠撑篙从桥下通过。'], 2: ['The boat is through, and the mast is going up again.', '船已过桥，桅杆正重新立起。'], 3: ['The boat goes on upstream by its poles, toward the bank. Nothing tells where it went; this is our choice.', '船靠撑篙继续往上游走，向岸边靠去。没有资料说它去了哪里，这是我们的安排。'], 4: ['The boat has made fast at the near bank. Nothing tells where it went; this is our choice.', '船已在近岸系好。没有资料说它去了哪里，这是我们的安排。'] }[this.phase]; }
}
