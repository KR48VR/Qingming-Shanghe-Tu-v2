/* The ground and the water of the whole scroll, carrying the painting's own brushwork.
   The painting is laid on them tile by tile through painter.js, sharper where the visitor is near. The tiles are the
   atlas's own (site/tiles/painting); nothing is copied. Where a building, a boat or a figure stood in the painter's
   way the ground shows plain silk. */
import * as THREE from 'three';
import * as P from './painter.js';
import { go } from './place.js';

const { w: W, h: H } = P.PAINTING;
const CELL = 12, BOX = { x: -1500, y: -500, nx: 3319, ny: 250 };        // the mask: one cell every 12 dots
const TOP = 2, KEEP = 96;                                               // coarsest tile level drawn; tiles kept in memory

/** For every cell: how much of it is water (on the level ground), and how much of the painting there is hidden. */
export function makeMask(entries) {
  const d = new Uint8Array(BOX.nx * BOX.ny * 2);
  for (let i = 0; i < BOX.nx; i++) {
    const add = new Float32Array(BOX.ny);
    for (let s = 0; s < 3; s++) for (const [t, b] of P.waterLevelColumn(BOX.x + (i + (s + .5) / 3) * CELL)) fill(add, t, b, 1 / 3);
    for (let j = 0; j < BOX.ny; j++) d[2 * (j * BOX.nx + i)] = Math.min(255, add[j] * 255);
  }
  for (const e of entries) if (e.shape) {
    const s = e.shape, xs = s.map(p => p[0]), i0 = Math.max(0, Math.floor((Math.min(...xs) - BOX.x) / CELL)), i1 = Math.min(BOX.nx - 1, Math.floor((Math.max(...xs) - BOX.x) / CELL));
    for (let i = i0; i <= i1; i++) {
      const add = new Float32Array(BOX.ny);
      for (let u = 0; u < 2; u++) {
        const x = BOX.x + (i + (u + .5) / 2) * CELL, ys = [];
        for (let a = 0; a < s.length; a++) { const p = s[a], q = s[(a + 1) % s.length]; if ((p[0] <= x) !== (q[0] <= x)) ys.push(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])); }
        ys.sort((p, q) => p - q);
        for (let a = 0; a + 1 < ys.length; a += 2) fill(add, ys[a], ys[a + 1], .5);
      }
      for (let j = 0; j < BOX.ny; j++) if (add[j]) { const k = 2 * (j * BOX.nx + i) + 1; d[k] = Math.max(d[k], Math.min(255, add[j] * 255)); }
    }
  }
  // Outlines were drawn by hand: spread them half a cell, so that no rim of a boat or a sleeve is left on the ground.
  const out = d.slice();
  for (let j = 1; j < BOX.ny - 1; j++) for (let i = 1; i < BOX.nx - 1; i++) { const k = 2 * (j * BOX.nx + i) + 1; out[k] = Math.max(d[k], .62 * Math.max(d[k - 2], d[k + 2], d[k - 2 * BOX.nx], d[k + 2 * BOX.nx])); }
  return out;
}
function fill(col, t, b, share) {
  t = Math.max(0, (t - BOX.y) / CELL); b = Math.min(BOX.ny, (b - BOX.y) / CELL);
  for (let j = Math.floor(t); j < b; j++) col[j] += share * (Math.min(b, j + 1) - Math.max(t, j));
}

export class Ground {
  constructor({ entries, look, tiles, onLoad }) {
    this.tiles = tiles; this.onLoad = onLoad || (() => {}); this.group = new THREE.Group(); this.cache = new Map(); this.waiting = 0; this.queue = []; this.patches = new Map(); this.wanted = 0;
    this.maskData = makeMask(entries); this.base = this.maskData.slice();
    const mask = this.mask = new THREE.DataTexture(this.maskData, BOX.nx, BOX.ny, THREE.RGFormat); mask.unpackAlignment = 1; mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.needsUpdate = true;
    const box = new THREE.Vector4(BOX.x, BOX.y, BOX.nx * CELL, BOX.ny * CELL);
    this.silk = { value: flat() }; this.loadSilk();
    this.mats = {};
    for (const [k, o] of Object.entries({ land: {}, water: { isWater: true }, bank: { isBank: true } })) {
      const m = this.mats[k] = look.groundMaterial({ silk: this.silk, ...o }); m.uniforms.uMask.value = mask; m.uniforms.uMaskBox.value = box;
    }
    this.blank = flat();
    this.roots = [];
    for (let c = 0; c * (512 << TOP) < W; c++) this.roots.push({ L: TOP, c, r: 0 });
    // Beyond the painting's edges the ground runs on a little way as bare silk and is lost in mist. It laps over by a few dots, or hairlines show between.
    for (const [x0, x1, y0, y1] of [[-1500, W + 1500, -1500, 6], [-1500, W + 1500, H - 6, H + 1500], [-1500, 6, 0, H], [W - 6, W + 1500, 0, H]]) {
      const n = Math.ceil((x1 - x0) / 256);
      this.group.add(this.mesh({ x0, x1, y0, y1 }, 0, 'land', n, 12, null), this.mesh({ x0, x1, y0, y1 }, P.waterLevel(), 'water', n, 12, null));
    }
    this.banks(entries.filter(e => e.kind === 'bank'));
  }

  /** The hand-drawn outlines have changed. */
  remask(entries) { this.base = makeMask(entries); this.maskData.set(this.base); this.mask.needsUpdate = true; }
  /** The painter's map of one part of the scroll: wherever a built thing stood, and for 20 dots round it, the ground
      shows quiet silk. there(x, y): whether something stood at that place of the map. */
  stood(x0, cell, w, h, there) {
    const a = Math.floor((x0 - BOX.x) / CELL), n = Math.ceil(w * cell / CELL) + 1, near = new Uint8Array((n + 4) * BOX.ny); const R = 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (there(x, y)) near[Math.floor(((y + .5) * cell - BOX.y) / CELL) * (n + 4) + Math.floor((x + .5) * cell / CELL) + R] = 1;
    for (let j = 0; j < BOX.ny; j++) for (let i = 0; i < n; i++) {
      let v = 0; for (let q = -R; q <= R && v < 255; q++) for (let p = -R; p <= R; p++) { const J = j + q; if (J < 0 || J >= BOX.ny || !near[J * (n + 4) + i + R + p]) continue; const d = Math.hypot(p, q); v = Math.max(v, d < 1.9 ? 255 : 130); if (v === 255) break; }
      const k = 2 * (j * BOX.nx + a + i) + 1; if (a + i >= 0 && a + i < BOX.nx) this.maskData[k] = Math.max(this.base[k], v);
    }
    this.mask.needsUpdate = true;
  }

  /** How much of the drawn ground is river at a level place of the painting, 0 to 1: what the picture reads from the same map. */
  wetAt(x, g) { const i = (x - BOX.x) / CELL - .5, j = (g - BOX.y) / CELL - .5, a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b, d = this.maskData; if (a < 0 || b < 0 || a >= BOX.nx - 1 || b >= BOX.ny - 1) return 0; const at = (p, q) => d[2 * (q * BOX.nx + p)] / 255; return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v; }

  loadSilk() {                                     // the silk's own tone, from the atlas's silk sheet at its smallest useful size
    const c = document.createElement('canvas'); c.width = 1151; c.height = 55; const g = c.getContext('2d'); let n = 0;
    for (let i = 0; i < 3; i++) { const im = new Image(); im.onload = () => { g.drawImage(im, i * 512, 0); if (++n === 3) { const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.silk.value = t; this.onLoad(); } }; im.src = `${this.tiles}../silk/5/${i}_0.jpg`; }
  }

  mesh(b, Y, mat, nx, ny, tile) {
    const pos = [], dot = [], lev = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = b.x0 + (b.x1 - b.x0) * i / nx, y = b.y0 + (b.y1 - b.y0) * j / ny, p = P.atHeight(x, y, Y);
      const q = go(p.X, p.Z); pos.push(q[0], Y, q[1]); dot.push(x, y); lev.push(x, P.groundAt(p.X, p.Z).g);
      if (i < nx && j < ny) { const a = j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aDot', new THREE.Float32BufferAttribute(dot, 2)); g.setAttribute('aLevel', new THREE.Float32BufferAttribute(lev, 2)); g.setIndex(idx); g.computeBoundingBox();
    return this.object(g, mat, tile, b);
  }
  object(g, mat, tile, b) {
    const m = new THREE.Mesh(g, this.mats[mat]); m.frustumCulled = false; m.userData = { tile, b };
    m.onBeforeRender = (r, s, c, geo, material) => {
      const t = tile && this.cache.get(tile), u = material.uniforms;
      u.uTile.value = t && t.tex ? t.tex : this.blank; u.uHas.value = t && t.tex ? 1 : 0; if (t) t.used = this.frame;
      u.uBox.value.set(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); material.uniformsNeedUpdate = true;
    };
    return m;
  }

  /** The faces of the banks, all along the water's edge as the ground is cut there. Those turned to the painter carry
      his brushwork; those turned away are kept for the world to draw as plain earth. */
  banks(entries) {
    const far = new Map(), v = (i, j) => this.maskData[2 * (j * BOX.nx + i)] / 255 - .5, dot = (i, j) => [BOX.x + (i + .5) * CELL, BOX.y + (j + .5) * CELL], W0 = P.waterLevel();
    this.nearEdges = []; this.edges = [];
    const lines = []; for (const e of entries) for (let i = 0; i + 1 < e.line.length; i++) lines.push([...e.line[i], ...e.line[i + 1], e]);
    const owner = (x, y) => { let best = null, d = 1e12; for (const [ax, ay, bx, by, e] of lines) { if (x < Math.min(ax, bx) - 150 || x > Math.max(ax, bx) + 150) continue; const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)), q = (x - ax - t * (bx - ax)) ** 2 + (y - ay - t * (by - ay)) ** 2; if (q < d) { d = q; best = e; } } return best; };
    const end = ([x, g]) => { const p = P.toLevel(x, g); return { x, g, p, y: P.toPainting(p.X, W0, p.Z)[1] }; };
    for (let j = 0; j + 1 < BOX.ny; j++) for (let i = 0; i + 1 < BOX.nx; i++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], z = q.map(c => v(...c)); if (z.every(n => n > 0) || z.every(n => n <= 0)) continue;
      const cut = []; for (let k = 0; k < 4; k++) { const a = z[k], b = z[(k + 1) % 4]; if ((a > 0) === (b > 0)) continue; const t = a / (a - b), A = dot(...q[k]), B = dot(...q[(k + 1) % 4]); cut.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
      for (let k = 0; k + 1 < cut.length; k += 2) {
        const a = end(cut[k]), b = end(cut[k + 1]); if (a.x < -300 || a.x > W + 300 || a.g < -300 || a.g > H + 300) continue;      // lost in the mist
        const e = owner((a.x + b.x) / 2, (a.y + b.y) / 2), wetBelow = z[2] + z[3] > z[0] + z[1] + .02;
        if (wetBelow && a.x > 14 && a.x < W - 26 && a.g > 0 && a.g < H) { const c = Math.floor((a.x + b.x) / 2 / 2048); if (!far.has(c)) far.set(c, []); far.get(c).push([a, b]); } else this.nearEdges.push([a, b, e]);
        this.edges.push([a, b, e]);
      }
    }
    for (const [c, list] of far) {
      const pos = [], at = [];
      for (const [a, b] of list) for (const [p, low] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { const q = go(p.p.X, p.p.Z); pos.push(q[0], low ? W0 - .03 : 0, q[1]); at.push(p.x, low ? p.y : p.g); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aDot', new THREE.Float32BufferAttribute(at, 2)); g.setAttribute('aLevel', new THREE.Float32BufferAttribute(at, 2)); g.computeBoundingBox();
      const m = this.object(g, 'bank', `${TOP}/${c}_0`, box(TOP, c, 0)); m.userData.root = `${TOP}/${c}_0`; this.group.add(m);
    }
  }

  /** Choose tiles for this picture. `view`: {inside(box3), dotsPerPixel(box3) , dots: {x0,x1,y0,y1} or null}. */
  update(view) {
    this.frame = (this.frame || 0) + 1;
    const show = new Set(); this.wanted = 0;
    const visit = t => {
      const key = `${t.L}/${t.c}_${t.r}`, land = this.patch(key, t);
      if (!view.sees(land.box, land.b)) return true;
      const need = view.dotsPerPixel(land.box, land.b) * (view.sharp || 1);
      const tex = this.want(key, t.L === TOP ? 0 : 1);
      if (t.L > 0 && need < (1 << t.L) * .75) {
        const kids = []; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const k = { L: t.L - 1, c: t.c * 2 + i, r: t.r * 2 + j }; const b = box(k.L, k.c, k.r); if (b.x0 < W && b.y0 < H) kids.push(k); }
        const ready = kids.map(k => { const q = this.patch(`${k.L}/${k.c}_${k.r}`, k); return !view.sees(q.box, q.b) || this.want(`${k.L}/${k.c}_${k.r}`, 1); });
        if (ready.every(Boolean)) { kids.forEach(visit); return true; }
      }
      show.add(key); return tex;
    };
    this.roots.forEach(visit);
    for (const [key, p] of this.patches) { const on = show.has(key); p.land.visible = on; if (p.water) p.water.visible = on; if (!on && this.frame - (p.seen || 0) > 600) { this.group.remove(p.land); p.land.geometry.dispose(); if (p.water) { this.group.remove(p.water); p.water.geometry.dispose(); } this.patches.delete(key); } else if (on) p.seen = this.frame; }
    for (const m of this.group.children) if (m.userData.root) { this.want(m.userData.root, 0); m.visible = view.sees(m.geometry.boundingBox, m.userData.b); }
    this.pump(); this.tidy();
  }
  patch(key, t) {
    let p = this.patches.get(key); if (p) return p;
    const b = box(t.L, t.c, t.r), n = Math.max(4, 16 >> (TOP - t.L)), land = this.mesh(b, 0, 'land', n, n, key);
    let wet = false; for (let x = b.x0; x <= b.x1 && !wet; x += 32) wet = P.waterColumn(x).some(([a, z]) => z > b.y0 - 200 && a < b.y1 + 200);
    p = { land, b, water: wet ? this.mesh(b, P.waterLevel(), 'water', n, n, key) : null, seen: this.frame };
    p.box = land.geometry.boundingBox.clone(); if (p.water) p.box.union(p.water.geometry.boundingBox);
    this.group.add(land); if (p.water) this.group.add(p.water); this.patches.set(key, p); return p;
  }
  want(key, rank) {
    let t = this.cache.get(key);
    if (!t) { t = { tex: null, used: this.frame, rank }; this.cache.set(key, t); this.queue.push(key); }
    t.used = this.frame; if (!t.tex) this.wanted++; return !!t.tex;
  }
  pump() {
    this.queue.sort((a, b) => this.cache.get(b).rank - this.cache.get(a).rank);
    while (this.waiting < 6 && this.queue.length) {
      const key = this.queue.pop(), t = this.cache.get(key); if (t.used < this.frame - 5) { this.cache.delete(key); continue; }
      this.waiting++; const im = new Image(); im.decoding = 'async';
      im.onload = () => { this.waiting--; const x = new THREE.Texture(im); x.flipY = false; x.anisotropy = 4; x.wrapS = x.wrapT = THREE.ClampToEdgeWrapping; x.needsUpdate = true; t.tex = x; this.onLoad(); };
      im.onerror = () => { this.waiting--; this.cache.delete(key); };
      im.src = `${this.tiles}${key}.jpg`;
    }
  }
  tidy() {
    if (this.cache.size <= KEEP) return;
    const old = [...this.cache].filter(([k, t]) => t.tex && t.used < this.frame - 30 && !k.startsWith(TOP + '/')).sort((a, b) => a[1].used - b[1].used);
    for (const [k, t] of old.slice(0, this.cache.size - KEEP)) { t.tex.dispose(); this.cache.delete(k); }
  }
}
const box = (L, c, r) => { const s = 512 << L; return { x0: c * s, y0: r * s, x1: Math.min(W, (c + 1) * s), y1: Math.min(H, (r + 1) * s) }; };
const flat = () => { const t = new THREE.DataTexture(new Uint8Array([158, 132, 92, 255]), 1, 1); t.needsUpdate = true; return t; };

