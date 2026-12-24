/* Whose paint is it? The painter's map (paint.js) says which built surface shows at each place of the painting. But a surface
   carries only the brushwork of ITSELF: never that of a person, an animal or a thing that stood before it or beside it.
   So a cell of the map is taken from its surface when
     - it lies outside the outline the count gives that thing (its box, less a rim), or
     - it lies inside the outline, with a rim, of a person, an animal, or a loose thing, umbrella, awning or post that stands nearer to the painter;
   and a part that keeps less than KEEP of what shows of it is drawn by us altogether: half a patch looks torn;
     - the surface is a post or a thin timber (plain.js).
   Works on plain numbers, four to a cell, as paint.js reads them back; asked for by the try-outs too. */
import * as P from '../painter.js';
import { thin } from './plain.js';
export const RIM = 6, KEEP = .8;                    // dots; share

export class Owners {
  constructor(world, size) { this.world = world; Object.assign(this, size); this.sums = new Map(); }
  /** What stands where: [{ id, box, near }], near: how near to the painter it stands. Made afresh when asked, since people come after the world. */
  fronts() {
    const w = this.world, sh = P.shares(), n = (X, Y, Z) => Z * sh.upright + Y * sh.depth, out = [];
    for (const f of w.figures?.list || []) { const b = f.entry?.count?.box || w.byId.get(f.id)?.count?.box; if (b) out.push({ id: f.id, box: b, near: n(f.layout.X, f.layout.Y || 0, f.layout.Z) + .3 }); }
    for (const e of w.entries) if (e.doubt && e.shape) out.push({ id: e.id, box: [0, 1, 2, 3].map(k => Math[k < 2 ? 'min' : 'max'](...e.shape.map(q => q[k % 2]))), near: e.layout ? n(e.layout.X, e.layout.Y || 0, e.layout.Z) + .3 : 1e9 });
    for (const t of w.made.things) { const b = t.box; if (!b || ['house', 'shed', 'boat', 'bridge', 'gate-frame', 'walkway', 'wall', 'fence'].includes(t.kind)) continue; let near = -1e9; for (const p of t.parts) for (const f of p.faces) { for (const q of f.rest || f.p) near = Math.max(near, n(...q)); } out.push({ id: t.id, box: b, near, thing: t }); }
    return out;
  }
  own(e) {                                                 // the outline of an entry in the count: [box] or [polygon]; null: nothing to hold it to
    if (e.thing) { const b = e.thing.box; if (!b) return null; const more = (e.thing.ground || []).map(i => this.world.byId.get(i)).filter(g => g?.shape && (g.stretch !== 'bridge')); return { box: b, shapes: more.map(g => g.shape) }; }
    return e.shape && e.kind !== 'tree' && e.kind !== 'cover' ? { shapes: [e.shape] } : null;
  }
  /** One part of the map: what is left of it. px: 4 bytes a cell, bottom row first. */
  clear(c, px) {
    const { CELL, CW, CH, WIDE } = this, w = this.world, x0 = c * WIDE, out = Uint8Array.from(px), before = new Map(), fronts = this.fronts().filter(f => f.box[2] + RIM > x0 && f.box[0] - RIM < x0 + WIDE), at = (i, j) => 4 * ((CH - 1 - j) * CW + i), num = o => px[o + 2] * 256 + px[o + 3], mine = n => { const e = w.entries[n - 1]; return e && !e.figure && (e.thing || e.kind === 'building' || e.kind === 'wall') ? e : null; }, wipe = o => { out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0; };
    const kinds = new Map(), of = n => { if (!kinds.has(n)) { const e = mine(n); kinds.set(n, e ? { e, own: this.own(e), id: e.thing?.id || e.id } : null); } return kinds.get(n); };
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const o = at(i, j), n = num(o); if (!n) continue; const k = of(n); if (!k) continue; before.set(n, (before.get(n) || 0) + 1); if (k.own && !within(k.own, x0 + (i + .5) * CELL, (j + .5) * CELL, CELL)) wipe(o); }
    for (const f of fronts) { const b = f.box, a0 = Math.max(0, Math.floor((b[0] - RIM - x0) / CELL)), a1 = Math.min(CW - 1, Math.floor((b[2] + RIM - x0) / CELL)), b0 = Math.max(0, Math.floor((b[1] - RIM) / CELL)), b1 = Math.min(CH - 1, Math.floor((b[3] + RIM) / CELL)); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const o = at(i, j), n = num(o); if (!n || !out[o + 2] && !out[o + 3]) continue; const k = of(n); if (!k || k.id === f.id || k.e.thing && k.e.thing === f.thing) continue; const d = Math.floor((px[o] * 256 + px[o + 1]) / 4) / 16383 * 400 - 200; if (d < f.near) wipe(o); } }
    const after = new Map(); for (let o = 0; o < out.length; o += 4) { const n = out[o + 2] * 256 + out[o + 3]; if (n && before.has(n)) after.set(n, (after.get(n) || 0) + 1); }
    this.sums.set(c, { before, after }); return out;
  }
  /** Every part of the map whose surfaces must be drawn anew: those with a part that is given up, or no longer given up, and the one just looked at. */
  keep(own, last) {
    const all = new Map(), add = (n, i, v) => { const s = all.get(n) || [0, 0]; s[i] += v; all.set(n, s); }; for (const s of this.sums.values()) { for (const [n, v] of s.before) add(n, 0, v); for (const [n, v] of s.after) add(n, 1, v); }
    this.thin ||= thin(this.world); const lost = new Set([...all].filter(([n, [b, a]]) => a < KEEP * b || this.thin.has(n)).map(q => q[0])), changed = new Set([...lost].filter(n => !this.lost?.has(n))); for (const n of this.lost || []) if (!lost.has(n)) changed.add(n); this.lost = lost;
    const out = new Map(); for (const [c, px] of own) { if (c !== last && ![...changed].some(n => this.sums.get(c).before.has(n))) continue; const q = Uint8Array.from(px); for (let o = 0; o < q.length; o += 4) if (lost.has(q[o + 2] * 256 + q[o + 3]) && (q[o + 2] || q[o + 3])) q[o] = q[o + 1] = q[o + 2] = q[o + 3] = 0; out.set(c, q); }
    return out;
  }
}
/** Whether a cell lies inside an outline, a cell's breadth from its rim. */
export function within(own, x, y, rim) { const b = own.box; if (b && x > b[0] + rim && x < b[2] - rim && y > Math.max(-1e9, b[1] <= 2 ? -9 : b[1] + rim) && y < b[3] - rim) return true; return (own.shapes || []).some(s => { let c = false; for (let i = 0, j = s.length - 1; i < s.length; j = i++) if ((s[i][1] > y) !== (s[j][1] > y) && x < (s[j][0] - s[i][0]) * (y - s[i][1]) / (s[j][1] - s[i][1]) + s[i][0]) c = !c; return c; }); }
