/* Painting from the painting: what the materials in painted.js need to clothe a shape in the painter's own strokes.

   Three pictures are kept on the graphics card:
     the tiles   the atlas's own tiles, as many as are needed near the visitor, sharper where they are close
     the map     once, at the painted moment, every thing is drawn from the painter's view as plain numbers: which
                 entry shows at each place, which part of it, and how near. A face is painted only where the map says
                 that the painter saw that very face there; anything hidden from the painter is treated as added
     the tones   the middle colour of the painted part of each entry (and of up to four parts of it), for its added faces
   The map also tells the ground which places had something standing on them. */
import * as THREE from 'three';
import * as P from '../painter.js';
import { lens } from './lens.js';

const { w: W, h: H } = P.PAINTING, WIDE = 2048, CELL = 4, CW = WIDE / CELL, CH = 440, COLS = 4, CHUNKS = Math.ceil(W / WIDE), ROWS = Math.ceil(CHUNKS / COLS);
const LAYERS = 40, TONES = 512;
export const STAND_IN = 65535;                      // the number of a stand-in: an outline that hides, but is not drawn

export const paint = { uTiles: { value: null }, uTileAt: { value: null }, uMap: { value: null }, uThingTone: { value: null }, uPaint: { value: 1 } };

/** For fragment shaders. uLensP is the painter's (depth, upright, reference height). */
export const PAINT_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray uTiles; uniform sampler2D uTileAt, uMap, uThingTone; uniform float uPaint;
vec4 tileColour(vec2 at){                                    // the painting at a dot; alpha 0 if no tile has come yet
  at = clamp(at, vec2(1.), vec2(${W - 26}., ${H - 9}.));
  vec4 e = texelFetch(uTileAt, ivec2(at / 512.), 0) * 255.; if (e.r < .5) return vec4(0.);
  float s = 512. * exp2(floor(e.g + .5)); vec2 uv = clamp(fract(at / s), .5 / 512., 1. - .5 / 512.);
  return vec4(textureLod(uTiles, vec3(uv, floor(e.r - .5)), 0.).rgb, 1.);
}
vec4 mapAt(vec2 at, ivec2 off){                               // x how near, y part, z entry
  float c = clamp(floor(at.x / ${WIDE}.), 0., ${CHUNKS - 1}.); ivec2 q = ivec2(floor((at - vec2(c * ${WIDE}., 0.)) / ${CELL}. - .5)) + off; q = clamp(q, ivec2(0), ivec2(${CW - 1}, ${CH - 1}));
  vec4 m = floor(texelFetch(uMap, ivec2(int(mod(c, ${COLS}.)) * ${CW} + q.x, int(c / ${COLS}.) * ${CH} + ${CH - 1} - q.y), 0) * 255. + .5);
  float d = m.r * 256. + m.g; return vec4(floor(d / 4.) / 16383. * 400. - 200., mod(d, 4.), m.b * 256. + m.a, 0.);
}
float nearness(vec3 w){ return w.z * uLensP.y + w.y * uLensP.x; }
/* Whether the painter saw this very place of this entry. slack: how far, in metres, the face may lie behind the map. */
float painterSaw(vec2 at, vec3 rest, float entry, float slack){      // 0 to 1: softened over the map's own grain
  if (at.x < 14. || at.x > ${W - 26}. || at.y < 9. || at.y > ${H - 9}.) return 0.;
  float d = nearness(rest), sum = 0.; vec2 f = fract(at / ${CELL}. - .5);
  for (int i = 0; i < 4; i++) { vec4 m = mapAt(at, ivec2(i & 1, i >> 1)); vec2 k = vec2((i & 1) == 1 ? f.x : 1. - f.x, i > 1 ? f.y : 1. - f.y); if (abs(m.z - entry) < .5 && m.x - d < slack) sum += k.x * k.y; }
  return smoothstep(.3, .7, sum);
}
vec4 thingTone(float entry, float part){ float n = entry * 4. + part; return texelFetch(uThingTone, ivec2(int(mod(n, ${TONES}.)), int(n / ${TONES}.)), 0); }
`;
/** For vertex shaders, after LENS_GLSL: the painting dot at which the painter saw a world place. */
export const DOT_GLSL = `
vec2 dotOf(vec3 w){ vec4 p = lensAt((w.x - uLensT.z) / uLensT.w, uLensT.x); return vec2(p.x, uLensP.z + w.z * p.y * uLensP.x - w.y * p.y * uLensP.y); }
`;

export class Paint {
  constructor(world, renderer, look, tiles) {
    Object.assign(this, { world, renderer, look, tiles }); this.frame = 0; this.waiting = 0; this.cells = new Map(); this.done = new Set(); this.sums = new Map(); this.small = new Map(); this.standIns = null;
    const t = this.tex = new THREE.DataArrayTexture(null, 512, 512, LAYERS); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t);
    this.layers = Array.from({ length: LAYERS }, () => null);
    this.atData = new Uint8Array(72 * 4 * 4); this.at = new THREE.DataTexture(this.atData, 72, 4); this.at.needsUpdate = true;
    this.map = new THREE.WebGLRenderTarget(CW * COLS, CH * ROWS, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.toneData = new Uint8Array(TONES * TONES * 4); this.tones = new THREE.DataTexture(this.toneData, TONES, TONES); this.tones.needsUpdate = true;
    paint.uTiles.value = t; paint.uTileAt.value = this.at; paint.uMap.value = this.map.texture; paint.uThingTone.value = this.tones;
    const col = new THREE.Color(), a = renderer.getClearAlpha(); renderer.getClearColor(col); renderer.setClearColor(0, 0); renderer.setRenderTarget(this.map); renderer.clear(); renderer.setRenderTarget(null); renderer.setClearColor(col, a);
  }

  /* ---- tiles ---- */

  /** need: a list of [box of dots, level wanted]. Called once a picture. */
  want(need) {
    this.frame++; this.missing = 0; const keys = new Map();
    for (const [b, L] of need) {
      const l = Math.max(0, Math.min(2, L));
      for (const k of [2, l]) { const s = 512 << k; for (let c = Math.max(0, Math.floor(b.x0 / s)); c * s < Math.min(b.x1, W); c++) for (let r = Math.max(0, Math.floor(b.y0 / s)); r * s < Math.min(b.y1, H); r++) { const key = `${k}/${c}_${r}`; if (k === 2 || !keys.has(key)) keys.set(key, k); } }
    }
    const list = [...keys].sort((a, b) => b[1] - a[1]).slice(0, LAYERS - 2); let changed = false;      // the coarse ones first: something everywhere before more anywhere
    for (const [key] of list) { const t = this.cells.get(key); if (t) { t.used = this.frame; if (t.layer === undefined) this.missing++; } else { this.missing++; if (this.waiting < 6) this.load(key); } }
    if (this.fresh) { this.fresh = false; changed = true; } if (changed) this.index();
  }
  load(key) {
    this.waiting++; const t = { used: this.frame }; this.cells.set(key, t); const im = new Image(); im.decoding = 'async';
    im.onerror = () => { this.waiting--; this.cells.delete(key); };
    im.onload = () => {
      this.waiting--; let n = this.layers.findIndex(k => k === null);
      if (n < 0) { let old = null; this.layers.forEach((k, i) => { const c = this.cells.get(k); if (c.used < this.frame - 2 && (!old || c.used < old.used)) { old = c; n = i; } }); if (n < 0) { this.cells.delete(key); return; } this.cells.delete(this.layers[n]); }
      const gl = this.renderer.getContext(), st = this.renderer.state, set = (k, v) => (st.pixelStorei ? st.pixelStorei(k, v) : gl.pixelStorei(k, v));      // through three.js, which remembers what it set
      st.bindTexture(gl.TEXTURE_2D_ARRAY, this.renderer.properties.get(this.tex).__webglTexture);
      set(gl.UNPACK_FLIP_Y_WEBGL, false); set(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); set(gl.UNPACK_ALIGNMENT, 4); set(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); set(gl.UNPACK_ROW_LENGTH, 0); set(gl.UNPACK_SKIP_ROWS, 0); set(gl.UNPACK_SKIP_PIXELS, 0);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, n, im.naturalWidth, im.naturalHeight, 1, gl.RGBA, gl.UNSIGNED_BYTE, im);
      this.layers[n] = key; t.layer = n; this.fresh = true; this.world.onLoad();
    };
    im.src = `${this.tiles}${key}.jpg`;
  }
  index() {                                        // for every 512-dot cell of the painting: the sharpest tile at hand
    for (let r = 0; r < 4; r++) for (let c = 0; c < 72; c++) { const i = 4 * (r * 72 + c); this.atData[i] = 0; for (let L = 0; L < 3; L++) { const t = this.cells.get(`${L}/${c >> L}_${r >> L}`); if (t && t.layer !== undefined) { this.atData[i] = t.layer + 1; this.atData[i + 1] = L; break; } } }
    this.at.needsUpdate = true;
  }

  /* ---- the map of what the painter saw ---- */

  /** Things were added or their painted places changed: look again, everywhere or in one box of dots. */
  refresh(b = { x0: 0, x1: W }) { for (let c = 0; c < CHUNKS; c++) if (b.x1 >= c * WIDE && b.x0 <= (c + 1) * WIDE) this.done.delete(c); this.world.onLoad(); }

  /** Map the parts in view, one a picture. Returns how many are still to do. */
  see(b) {
    const todo = []; for (let c = Math.max(0, Math.floor(b.x0 / WIDE)); c < CHUNKS && c * WIDE <= b.x1; c++) if (!this.done.has(c)) todo.push(c);
    this.unmapped = todo.length; if (!todo.length) return 0; const c = todo[Math.floor(todo.length / 2)], im = this.thumb(c); if (!im) return this.unmapped;
    this.draw(c); this.tone(c, im); this.done.add(c); this.unmapped--; return this.unmapped;
  }
  thumb(c) {                                       // the painting an eighth of its size, for the tones
    const t = c >> 1, key = `3/${t}_0`; let i = this.small.get(t); if (!i) { i = new Image(); i.onload = () => this.world.onLoad(); i.src = `${this.tiles}${key}.jpg`; this.small.set(t, i); } return i.complete && i.naturalWidth ? i : null;
  }
  draw(c) {
    const r = this.renderer, s = this.look.shared, w = this.world, was = [s.uShow.value, lens.uLensOn.value, lens.uLensV.value.clone()], col = new THREE.Color(), a = r.getClearAlpha(); r.getClearColor(col);
    s.uShow.value = 3; lens.uLensOn.value = 1; lens.uLensV.value.set((c + .5) * WIDE, CH * CELL / 2, 2 / WIDE, 2 / (CH * CELL));
    const seen = w.scene.children.map(o => o.visible), box = { x0: c * WIDE - 8, x1: (c + 1) * WIDE + 8 };
    for (const o of w.scene.children) { const d = o.userData.restDots; o.visible = !!d && d.x1 > box.x0 && d.x0 < box.x1; }      // figures, the ground, lines and cut-out trees are not in it
    if (w.standIns) w.standIns.visible = true; for (const p of w.pools) if (p.whole) p.whole(box);
    const x = (c % COLS) * CW, y = Math.floor(c / COLS) * CH, t = this.map; t.viewport.set(x, y, CW, CH); t.scissor.set(x, y, CW, CH); t.scissorTest = true;
    paint.uMap.value = this.at; r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.render(w.scene, w.anyCamera); paint.uMap.value = t.texture;      // the map cannot be read while it is drawn
    this.pixels = this.pixels || new Uint8Array(CW * CH * 4); r.readRenderTargetPixels(t, x, y, CW, CH, this.pixels);
    r.setRenderTarget(null); t.scissorTest = false; r.setClearColor(col, a); w.scene.children.forEach((o, i) => { o.visible = seen[i]; }); [s.uShow.value, lens.uLensOn.value] = was; lens.uLensV.value.copy(was[2]);
  }
  tone(c, im) {
    const k = document.createElement('canvas'); k.width = 256; k.height = 220; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(im, -(c & 1) * 256, 0); const q = g.getImageData(0, 0, 256, 220).data, px = this.pixels, mine = new Map();
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = 4 * ((CH - 1 - y) * CW + x), n = px[i + 2] * 256 + px[i + 3]; if (!n || n === STAND_IN) continue; const slot = n * 4 + (px[i + 1] & 3), j = 4 * (Math.min(219, y >> 1) * 256 + (x >> 1)); let s = mine.get(slot); if (!s) mine.set(slot, s = [0, 0, 0, 0]); s[0] += q[j]; s[1] += q[j + 1]; s[2] += q[j + 2]; s[3]++; }
    const upright = (x, y) => { const i = 4 * ((CH - 1 - y) * CW + x); return [px[i + 2] * 256 + px[i + 3], ((px[i] * 256 + px[i + 1]) >> 2) / 16383 * 400 - 200]; };
    const drew = (x, y, d, n) => { const X = Math.floor((x - c * WIDE) / CELL - .5), Y = Math.floor(y / CELL - .5); for (let k = 0; k < 9; k++) { const u = X + (k % 3) * 3 - 3, v = Y + Math.floor(k / 3) * 3 - 3; if (u < 0 || v < 0 || u >= CW || v >= CH) continue; const [m, e] = upright(u, v); if (m === n && e - d < .5) return true; } return false; };
    for (const p of this.world.pools) p.heed?.(c, drew);
    this.world.ground.stood(c * WIDE, CELL, CW, CH, (x, y) => { const i = 4 * ((CH - 1 - y) * CW + x), n = px[i + 2] * 256 + px[i + 3]; return n > 0 && n < STAND_IN; });
    this.sums.set(c, mine); const all = new Map();
    for (const slot of mine.keys()) { const t = [0, 0, 0, 0]; for (const m of this.sums.values()) { const s = m.get(slot); if (s) for (let i = 0; i < 4; i++) t[i] += s[i]; } all.set(slot, t); }
    for (const [slot, s] of all) if (s[3] >= 3) this.toneData.set([s[0] / s[3], s[1] / s[3], s[2] / s[3], 255], 4 * slot);
    this.tones.needsUpdate = true;
  }
}
