/* Where one can walk, and how to get there. The map (data/walk.json, made by world/checks/make_walk.mjs) is small squares in
   two layers, the ground and the bridge's deck. A path is looked for a little at each step of the clock, so that no step is
   long, and always in the same order, so that the same start gives the same paths.

     map.ask({ X, Z, Y }, { X, Z, Y }, radius, crowd)   gives a request; when request.done, request.path is the places to pass, or null
     map.work(n)                                        look at n more squares
     map.free(X, Z, Y)                                  metres from here to the nearest thing one cannot walk through (0 if inside it) */
const hypot = (a, b) => Math.sqrt(a * a + b * b);
const NONE = 255;
export class WalkMap {
  constructor(world, d) {
    this.cell = d.cell; this.x0 = d.x0; this.z0 = d.z0; this.w = d.wide; this.h = d.deep; const n = this.n = this.w * this.h; this.open = new Uint8Array(2 * n); this.Y = new Float32Array(2 * n);
    const bits = s => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }, g = bits(d.ground), k = bits(d.deck), high = bits(d.raised), low = bits(d.low);
    const deck = world.decks.filter(q => q.e.id === 'bridge-bridge-1'); for (let i = 0; i < n; i++) { this.open[i] = g[i >> 3] >> (i & 7) & 1; this.Y[i] = high[i >> 3] >> (i & 7) & 1 ? .4 : low[i >> 3] >> (i & 7) & 1 ? -.32 : 0; if (k[i >> 3] >> (i & 7) & 1) { const [X, Z] = this.place(i), q = world.onDeck(deck, X, Z); if (q) { this.open[n + i] = 1; this.Y[n + i] = q.Y; } } else { this.Y[n + i] = -9; } }
    for (let i = 0; i < n; i++) if (this.Y[n + i] === -9) { const [X, Z] = this.place(i), q = world.onDeck(deck, X, Z); this.Y[n + i] = q ? q.Y : -9; }
    this.table(world, deck); this.next = new Int32Array(16 * n).fill(-1); const W = this.w; this.steps = [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1];
    for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) { const c = l * n + i; if (!this.open[c]) continue; const x = i % W; this.steps.forEach((s, q) => { const m = i + s, a = m % W; if (m < 0 || m >= n || Math.abs(a - x) > 1) return; for (const t of [l * n + m, (1 - l) * n + m]) if (this.open[t] && Math.abs(this.Y[t] - this.Y[c]) < .35) { this.next[8 * c + q] = t; break; } }); }
    /* how far each square is from the nearest shut one, in tenths of a metre: a wave outward from the edges */
    const far = this.far = new Uint8Array(2 * n).fill(NONE); let wave = []; for (let c = 0; c < 2 * n; c++) { if (!this.open[c]) { far[c] = 0; continue; } for (let q = 0; q < 4; q++) if (this.next[8 * c + q] < 0) { far[c] = 1; wave.push(c); break; } }
    while (wave.length) { const on = []; for (const c of wave) for (let q = 0; q < 8; q++) { const t = this.next[8 * c + q]; if (t < 0) continue; const v = far[c] + (q < 4 ? 2 : 3); if (v < far[t] && v < 40) { far[t] = v; on.push(t); } } wave = on; }
    this.cost = new Float32Array(2 * n); this.from = new Int32Array(2 * n); this.seen = new Int32Array(2 * n); this.shut = new Int32Array(2 * n); this.run = 0; this.crowd = new Uint8Array(2 * n); this.crowded = []; this.queue = []; this.heap = []; this.busy = null;
  }
  /** The deck's height, looked up instead of worked out: figures ask for it many thousands of times a second. */
  table(world, deck) { const q = deck.flatMap(k => k.d.flatMap(e => [e.n, e.f])), xs = q.map(p => p[0]), zs = q.map(p => p[1]), t = this.fine = { s: .1, x: Math.min(...xs), z: Math.min(...zs) }; t.w = Math.ceil((Math.max(...xs) - t.x) / t.s) + 1; t.h = Math.ceil((Math.max(...zs) - t.z) / t.s) + 1; t.y = new Float32Array(t.w * t.h); for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const d = world.onDeck(deck, t.x + i * t.s, t.z + j * t.s); t.y[j * t.w + i] = d ? d.Y : NaN; } }
  /** what world.standAt would say of the height here, or undefined where only the world itself can tell */
  height(X, Z, Y) { const t = this.fine, u = (X - t.x) / t.s, v = (Z - t.z) / t.s, i = Math.floor(u), j = Math.floor(v); if (i >= 0 && j >= 0 && i < t.w - 1 && j < t.h - 1) { const k = j * t.w + i, a = u - i, b = v - j, A = t.y, y = (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + t.w] * (1 - a) + A[k + t.w + 1] * a) * b; if (y === y) return Math.abs(y - Y) < .9 && Math.abs(y - Y) <= Math.abs(Y) + .02 ? y : undefined; if (A[k] === A[k] || A[k + 1] === A[k + 1] || A[k + t.w] === A[k + t.w] || A[k + t.w + 1] === A[k + t.w + 1]) return undefined; } const c = this.square(X, Z, 0); return c >= 0 && c < this.n && this.open[c] && !this.Y[c] && Math.abs(Y) < .9 ? 0 : undefined; }
  place(i) { i %= this.n; return [this.x0 + (i % this.w + .5) * this.cell, this.z0 + (Math.floor(i / this.w) + .5) * this.cell]; }
  /** the square at a place, on the layer whose height is nearer */
  square(X, Z, Y = 0) { const i = Math.floor((X - this.x0) / this.cell), j = Math.floor((Z - this.z0) / this.cell); if (i < 0 || j < 0 || i >= this.w || j >= this.h) return -1; const c = j * this.w + i, n = this.n, a = Math.abs(this.Y[n + c] - Y), b = Math.abs(this.Y[c] - Y); if (a < .9 && b < .9 && this.open[c] !== this.open[n + c]) return this.open[c] ? c : n + c; return a < b && a < .9 ? n + c : c; }
  free(X, Z, Y) { const c = this.square(X, Z, Y); return c < 0 ? 0 : this.far[c] / 10; }
  /** the nearest open square with room for `radius`, no more than `reach` metres off */
  near(X, Z, Y, radius = 0, reach = 1.2, ok) { const k = Math.ceil(reach / this.cell); let best = -1, b = 1e9; for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { const x = X + i * this.cell, z = Z + j * this.cell, c = this.square(x, z, Y); if (c < 0 || !this.open[c] || this.far[c] / 10 < radius || Math.abs(this.Y[c] - Y) > .9) continue; if (ok && !ok(c)) continue; const [a, e] = this.place(c), d = hypot(a - X, e - Z); if (d < b) { b = d; best = c; } } return b <= reach ? best : -1; }

  ask(a, b, radius, crowd) { const r = { a, b, radius, crowd, done: false, path: null }; this.queue.push(r); return r; }
  drop(r) { if (this.busy === r) this.busy = null; this.queue = this.queue.filter(q => q !== r); }
  reset() { this.queue = []; this.busy = null; this.heap = []; for (const c of this.crowded) this.crowd[c] = 0; this.crowded = []; }
  push(c, f) { const h = this.heap; let i = h.length; h.push([f, c]); while (i) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; const t = h[p]; h[p] = h[i]; h[i] = t; i = p; } }
  pop() { const h = this.heap, o = h[0], l = h.pop(); if (h.length) { h[0] = l; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= h.length) break; if (a + 1 < h.length && h[a + 1][0] < h[a][0]) a++; if (h[i][0] <= h[a][0]) break; const t = h[a]; h[a] = h[i]; h[i] = t; i = a; } } return o[1]; }
  begin(r) {
    this.busy = r; this.run++; this.heap = []; for (const c of this.crowded) this.crowd[c] = 0; this.crowded = [];
    for (const [X, Z, Y, R] of r.crowd || []) { const k = Math.ceil((R + .2) / this.cell); for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { if (hypot(i, j) * this.cell > R + .2) continue; const c = this.square(X + i * this.cell, Z + j * this.cell, Y); if (c >= 0 && !this.crowd[c]) { this.crowd[c] = 1; this.crowded.push(c); } } }
    let room = r.radius; r.goal = -1; while (r.goal < 0 && room > .05) { r.goal = this.near(r.b.X, r.b.Z, r.b.Y || 0, room); room -= .1; } r.room = room = r.radius; const own = this.square(r.a.X, r.a.Z, r.a.Y || 0); r.start = own >= 0 && this.open[own] ? own : -1; while (r.start < 0 && room > .05) { r.start = this.near(r.a.X, r.a.Z, r.a.Y || 0, room, 1.3); room -= .1; }
    if (r.goal < 0 || r.start < 0) { this.end(null); return; } r.least = Math.min(2, this.far[r.start], this.far[r.goal]); [r.gx, r.gz] = this.place(r.goal); this.cost[r.start] = 0; this.from[r.start] = -1; this.seen[r.start] = this.run; this.push(r.start, 0);
  }
  end(path) { const r = this.busy; r.done = true; r.path = path; r.crowd = null; this.busy = null; }
  work(n) {
    while (n > 0) {
      if (!this.busy) { if (!this.queue.length) return; this.begin(this.queue.shift()); n -= 60; continue; } const r = this.busy; if (!this.heap.length) { this.end(null); continue; }
      const c = this.pop(); if (this.shut[c] === this.run) continue; this.shut[c] = this.run; n--; if (c === r.goal) { this.end(this.trace(r, c)); continue; }
      const need = r.radius * 10; for (let q = 0; q < 8; q++) {
        const t = this.next[8 * c + q]; if (t < 0 || this.shut[t] === this.run) continue; const far = this.far[t], tight = far < need; if (far < r.least) continue; if (tight && far < need * .55) { const [x, z] = this.place(t); if (hypot(x - r.a.X, z - r.a.Z) > 1.3 && hypot(x - r.b.X, z - r.b.Z) > 1.3) continue; }
        const go = (q < 4 ? 1 : 1.414) * this.cell * (1 + (tight ? 5 : far < need + 3 ? .5 : far < need + 7 ? .2 : 0) + (this.crowd[t] ? 7 : 0)), v = this.cost[c] + go; if (this.seen[t] === this.run && v >= this.cost[t]) continue; this.seen[t] = this.run; this.cost[t] = v; this.from[t] = c; const [x, z] = this.place(t); this.push(t, v + 1.05 * hypot(x - r.gx, z - r.gz));
      }
    }
  }
  trace(r, c) { const all = []; for (let k = c; k >= 0; k = this.from[k]) all.push(k); all.reverse(); const out = [], pt = k => { const [X, Z] = this.place(k); return { X, Z, Y: this.Y[k] }; }; let i = 0; while (i < all.length - 1) { let j = Math.min(all.length - 1, i + 14); while (j > i + 1 && !this.clear(pt(all[i]), pt(all[j]), Math.min(r.radius, .3))) j--; out.push(pt(all[j])); i = j; } return out.length ? out : [pt(c)]; }
  /** can one go straight from a to b with this much room, and with no press of people that the path went round? */
  clear(a, b, radius) { const d = hypot(b.X - a.X, b.Z - a.Z), n = Math.ceil(d / (this.cell * .8)); let y = null; for (let i = 0; i <= n; i++) { const t = i / n, c = this.square(a.X + (b.X - a.X) * t, a.Z + (b.Z - a.Z) * t, a.Y + (b.Y - a.Y) * t); if (c < 0 || this.far[c] < radius * 10 || this.crowd[c] || y !== null && Math.abs(this.Y[c] - y) > .36) return false; y = this.Y[c]; } return true; }
}
