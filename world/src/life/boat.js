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

/** One of the two ropes that hang from the bridge at the painted moment. In the first two seconds its free end reaches a man aboard, and it runs taut from the rail to his hands while the boat is held for the mast. When the boat goes under, the men above let go, and it falls and lies in loops on the boat, and goes with it. Nothing tells what became of the ropes: this is our reading. */
class Rope {
  constructor(part, d) {
    Object.assign(this, d); this.part = part; this.body = part.body; const f = this.body.live.position.array, [i0, i1] = part.wash; this.i0 = i0; this.base = Float32Array.from(f.subarray(i0, i1)); this.each = this.base.length / d.pieces; this.piece = [];
    for (let i = 0; i < d.pieces; i++) { const c = [0, 0, 0], e = this.each; for (let j = 0; j < e; j++) c[j % 3] += this.base[i * e + j] / (e / 3); this.piece.push({ c }); }
    const P = this.piece, N = d.main; P.forEach((p, i) => { const a = P[i && i !== N ? i - 1 : i].c, b = P[i === N - 1 || i === P.length - 1 ? i : i + 1].c; p.dir = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let h = 0; for (let j = 0; j < this.each; j += 3) h = Math.max(h, Math.abs([0, 1, 2].reduce((s, k) => s + (this.base[i * this.each + j + k] - p.c[k]) * p.dir[k], 0))); p.half = h || .01; p.u = i < N ? (i + .5) / N : (d.from + (i - N + .5) * .8) / N; });      // (the thrown rope is drawn with a loop beside it: that lies along the rest once the rope is drawn out)
  }
  /** where it lies on the boat, as on the boat at the painted moment: loops one within the other, on the heights of the boards under them */
  lying(u) { const q = this.loops, a = u * q.turns * 2 * Math.PI, k = 1 - .16 * u * q.turns, x = q.wide[0] * k * Math.cos(a), z = q.wide[1] * k * Math.sin(a), [c, cx, cz, xx, xz, zz] = q.high; return [q.at[0] + x, c + cx * x + cz * z + xx * x * x + xz * x * z + zz * z * z + .012 + .006 * u * q.turns, q.at[1] + z]; }
  /** the place u of the way along it (0 the bridge end, 1 the boat end). t: seconds since the painted moment; freed: when it was let go, or null; hands: where it is held aboard; carry: from the boat at rest to the boat now */
  at(u, t, freed, hands, carry) {
    const p = this.piece[Math.min(this.main - 1, Math.floor(u * this.main))].c, e = ease(t / 1.6), f = freed === null ? 0 : (t - freed) / 1.1, line = [0, 1, 2].map(k => this.tie[k] + (hands[k] - this.tie[k]) * u); line[1] -= .06 * 4 * u * (1 - u); if (e < 1) return p.map((v, k) => v + (line[k] - v) * e); if (!f) return line;
    const k = ease(Math.max(0, Math.min(1, f * 1.5 - .5 * (1 - u)))), l = carry(this.lying(u)); return line.map((v, n) => v + (l[n] - v) * k);
  }
  draw(...how) {
    const out = this.body.live.position.array, N = this.main, e = this.each; this.piece.forEach((p, i) => { const w = i < N ? .5 / N : .4 / N, u = Math.min(1 - w, p.u), a = this.at(Math.max(0, u - w), ...how), b = this.at(Math.min(1, u + w), ...how), m = this.at(u, ...how), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1e-6, k = L / 2 / p.half, turn = qBetween(p.dir, d.map(v => v / L)); for (let j = 0; j < e; j += 3) { const o = i * e + j, v = [0, 1, 2].map(n => this.base[o + n] - p.c[n]), s = v[0] * p.dir[0] + v[1] * p.dir[1] + v[2] * p.dir[2], q = qRot(turn, v.map((x, n) => x + (k - 1) * s * p.dir[n])); for (let n = 0; n < 3; n++) out[this.i0 + o + n] = m[n] + q[n]; } });
  }
}
/* tie: where it goes over the rail. man: who catches it. loops: where it comes to lie, and the height of the boards round about there: a sum in x, z, xx, xz, zz, fitted to the built boat */
const ROPES = [{ id: 'bridge-bridge/thrown-rope', pieces: 116, main: 92, from: 16, man: 'bridge-p-046', tie: [213.78, 4.94, 6.745], loops: { at: [219.75, 6.32], wide: [.42, .24], turns: 3.5, high: [1.189, .294, -.167, -.096, -.036, -.257] } },
  { id: 'bridge-bridge/hanging-rope', pieces: 16, main: 16, from: 0, man: 'bridge-p-059', tie: [212.665, 4.986, 7.845], loops: { at: [217.35, 7.64], wide: [.32, .055], turns: 3.5, high: [-.375, 0, 0, 0, 0, 0] } }];

export class Passage {
  constructor(world) {
    this.world = world; this.moving = world.moving; this.body = this.moving.bodies.get(ID); this.mast = this.moving.parts.get(ID + '/mast'); this.ropes = ROPES.filter(d => this.moving.parts.get(d.id)).map(d => new Rope(this.moving.parts.get(d.id), d));
    this.hull = world.blocks.find(b => b.e.id === ID + '/hull'); this.plan = this.hull && this.hull.b; const f = world.places.frame, c = f.near_foot.centre;
    /** metres across the bridge from its middle line, plus on the side where the boat comes out */
    this.across = (X, Z) => (X - c[0]) * f.across[0] + (Z - c[1]) * f.across[1]; this.half = f.width / 2; const front = this.plan ? this.plan.slice().sort((a, b) => a[0] - b[0]).slice(0, 2) : [[0, 0], [0, 0]]; this.front = [(front[0][0] + front[1][0]) / 2, 0, (front[0][1] + front[1][1]) / 2]; this.reset();
  }
  reset() { this.gone = 0; this.v = 0; this.phase = 0; this.through = null; this.up = 0; this.time = 0; this.freed = null; this.dirty = this.pulled; if (this.hull) this.shut(this.plan); this.spot = [WAY[0][0], WAY[0][1]]; this.deep = this.across(...this.spot); }
  /** 0 the mast comes down, 1 under the bridge, 2 the mast goes up, 3 on upstream, 4 made fast at the bank */
  get over() { return this.phase >= 2; }
  shut(b) { const xs = b.map(q => q[0]), zs = b.map(q => q[1]); Object.assign(this.hull, { b, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }); }
  /** where the bow is now */
  bow() { const p = this.moving.carry(ID, this.front); return { X: p[0], Z: p[2] }; }
  step(dt, t) {
    this.time = t + dt; if (this.phase === 0) this.dirty = true; if (this.phase === 4) return; const down = ease((t - 3) / 23), m = this.mast;
    if (this.phase === 0) { m.by = DOWN * down; if (down >= 1) { this.phase = 1; this.freed = this.time; } }
    if (this.phase === 2) { this.up += dt; m.by = DOWN + (UP - DOWN) * ease((this.up - 4) / 40); }
    /* held back until the mast is nearly down, then on through; easing once past */
    const left = along.end - this.gone, want = Math.min(this.phase === 0 ? .10 * ease((t - 6) / 6) + .2 * ease((t - 19) / 6) : this.phase === 1 ? FAST : SLOW, Math.sqrt(.04 * Math.max(0, left)) + .004); this.v += clamp(want - this.v, -.05 * dt, .05 * dt);
    this.gone = Math.min(along.end, this.gone + this.v * dt); const [x, z, yaw] = along(this.gone), mid = this.body.middle; this.spot = [x, z]; this.deep = this.across(x, z);
    if (this.gone > 0) this.body.pose = { x: x - mid[0], z: z - mid[2], up: 0, yaw }; if (this.phase === 2 && this.up > 44) this.phase = 3; if (this.phase === 3 && this.gone >= along.end) this.phase = 4;
    if (this.hull) this.shut(this.plan.map(([X, Z]) => { const p = this.moving.carry(ID, [X, 0, Z]); return [p[0], p[2]]; })); this.dirty = true;
    if (this.phase === 1 && this.hull && Math.min(...this.hull.b.map(q => this.across(...q))) > this.half + .7) { this.phase = 2; this.through = t; }
  }
  /** the hands aboard that hold rope k, where they are now */
  hands(k) { const f = this.world.figures.byId.get(this.ropes[k].man), I = f.f.index, p = [0, 1, 2].map(n => (f.now.P[I.handR][n] + f.now.P[I.handL][n]) / 2); return this.moving.carry(ID, [f.X + p[0] * f.size, f.Y + p[1] * f.size, f.Z + p[2] * f.size]); }
  how(k) { return [this.time, this.freed, this.hands(k), p => this.moving.carry(ID, p)]; }
  /** before a picture: let the drawn shapes follow the numbers */
  flush() { if (!this.dirty) return; this.dirty = false; this.moving.set(this.body); for (const b of new Set(this.ropes.map(r => r.body))) this.moving.set(b); this.pulled = this.time > 0; if (this.pulled) this.ropes.forEach((r, k) => r.draw(...this.how(k))); }
  state() { return [this.phase, this.gone, this.v, this.up, this.mast.by, this.time, this.freed]; }
  says() { return { 0: ['The mast is being laid down so that the boat can go under the bridge.', '正在放倒桅杆，好让船从桥下通过。'], 1: ['The boat is going under the bridge by its poles.', '船正靠撑篙从桥下通过。'], 2: ['The boat is through, and the mast is going up again.', '船已过桥，桅杆正重新立起。'], 3: ['The boat goes on upstream by its poles, toward the bank. Nothing tells where it went; this is our choice.', '船靠撑篙继续往上游走，向岸边靠去。没有资料说它去了哪里，这是我们的安排。'], 4: ['The boat has made fast at the near bank. Nothing tells where it went; this is our choice.', '船已在近岸系好。没有资料说它去了哪里，这是我们的安排。'] }[this.phase]; }
}
