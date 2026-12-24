/* What can move in the bridge stretch: the boats, and every part that turns, hangs or slides. Each boat is one body;
   its mast, rudder, oars, poles and ropes are parts of it with a pivot, an axis and a range of their own. All of it
   is drawn as two objects for each boat (its washes, its lines), and one more pair for what hangs elsewhere.

     moving.turn('bridge-b-03/mast', -20)               degrees from the painted moment about the part's own axis
     moving.slide('bridge-b-05/spar', .5)               metres along the part's axis
     moving.boat('bridge-b-03', { x, z, up, yaw })      move a whole boat: metres, and degrees about its middle
     moving.rest()                                      everything exactly as painted

   The painted moment is 0 for every part. The drawn numbers are always worked out afresh from the kept painted ones,
   so nothing drifts, and rest() copies them back. A part of kind `stay` is a rope whose one end goes with another
   part (the mast) or stays on the bank (a mooring) while the other goes with the boat. */
import * as THREE from 'three';
import { Pen } from '../make.js';
import { put } from './built.js';

const rotate = (p, o, i, at, k, sin, cos) => {           // turn the point p[i..] about the line through `at` along k
  const x = p[i] - at[0], y = p[i + 1] - at[1], z = p[i + 2] - at[2], d = (x * k[0] + y * k[1] + z * k[2]) * (1 - cos);
  o[i] = at[0] + x * cos + (k[1] * z - k[2] * y) * sin + k[0] * d; o[i + 1] = at[1] + y * cos + (k[2] * x - k[0] * z) * sin + k[1] * d; o[i + 2] = at[2] + z * cos + (k[0] * y - k[1] * x) * sin + k[2] * d;
};
class Body {
  constructor(id, middle) { this.id = id; this.middle = middle; this.parts = []; this.pose = { x: 0, z: 0, up: 0, yaw: 0 }; this.rest = {}; this.live = {}; }
}
export class Moving {
  /** made: what built.make gave. look, washes, lines: as in world.js. add(object) puts a drawn object in the world. */
  constructor(made, entries, look, washes, lines, add, places) {
    this.bodies = new Map(); this.parts = new Map(); const pens = new Map();
    for (const e of entries) {
      const t = e.thing, p = e.part; if (!t || !(t.boat || p.move)) continue; const id = t.boat ? t.id : 'hung';
      if (!this.bodies.has(id)) { const h = t.hullPlan, l0 = places && t.boat ? places.built(t) : null, mid0 = h ? h.reduce((s, q) => s.map((v, i) => v + q[i] / h.length), [0, 0, 0]) : [0, 0, 0], mid = l0 ? l0.point(mid0) : mid0; this.bodies.set(id, new Body(id, mid)); this.bodies.get(id).placing = l0; pens.set(id, new Pen(look)); }
      const b = this.bodies.get(id), pen = pens.get(id), a0 = pen.pos.length, i0 = pen.a.length; const l = places ? places.built(t) : null; pen.at(l, !!t.placed); pen.begin(e.number, 'reading'); put(p, pen);
      const move = p.move && l ? { ...p.move, at: p.move.at && l.point(p.move.at), ...(p.move.kind === 'slide' ? { range: p.move.range.map(v => v * l.k) } : {}) } : p.move, part = { id: p.id, move, body: b, by: 0, wash: [a0, pen.pos.length], ink: [i0, pen.a.length], weight: null }; b.parts.push(part); if (p.move) this.parts.set(p.id, part);
    }
    for (const [id, b] of this.bodies) for (const o of pens.get(id).done(washes, lines)) { const g = o.geometry, pool = o.userData.pool; if (pool) { for (const [k, v] of [['aA', pool.a], ['aB', pool.b]]) { b.rest[k] = Float32Array.from(v); b.live[k] = { array: Float32Array.from(v) }; } b.lines = pool; } else for (const k of ['position']) { b.rest[k] = g.attributes[k].array.slice(); b.live[k] = g.attributes[k]; g.attributes[k].setUsage(THREE.DynamicDrawUsage); } add(o); (b.drawn ||= []).push(o); } for (const [id, b] of this.bodies) { const q = pens.get(id); b.home = { position: Float32Array.from(q.home), aA: Float32Array.from(q.homeA), aB: Float32Array.from(q.homeB) }; }      // aRest: where the painter saw each corner, so that the paint stays on (see looks/painted.js)
    for (const p of this.parts.values()) if (p.move.kind === 'stay') this.weigh(p);
  }
  /** how much of each point of a rope goes with its moving end: 1 there, 0 at the end that stays */
  weigh(p) { const pts = []; for (const k of ['aA', 'aB']) for (let i = p.ink[0]; i < p.ink[1]; i += 3) pts.push([p.body.rest[k][i], p.body.rest[k][i + 1], p.body.rest[k][i + 2]]); const a = p.move.at, d = pts.map(q => Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2])), far = Math.max(...d) || 1; p.weight = d.map(v => 1 - v / far); }
  /** The painter's view: the boats, and what hangs from the bridge, where he drew them (make.js, homeOf). It is always his own moment there. */
  seat(on) { if (!!this.seated === on) return; this.seated = on; for (const b of this.bodies.values()) { b.lines?.seat(on); this.set(b); } }
  list() { return [...this.parts.values()].map(p => ({ id: p.id, ...p.move, by: p.by })); }
  turn(id, degrees) { const p = this.parts.get(id); if (!p) throw new Error('no such moving part: ' + id); const [a, b] = p.move.range; p.by = Math.min(b, Math.max(a, degrees)); this.set(p.body); return p.by; }
  slide(id, metres) { return this.turn(id, metres); }
  boat(id, pose) { const b = this.bodies.get(id); if (!b) throw new Error('no such boat: ' + id); Object.assign(b.pose, pose); this.set(b); }
  rest() { for (const p of this.parts.values()) p.by = 0; for (const b of this.bodies.values()) { b.pose = { x: 0, z: 0, up: 0, yaw: 0 }; this.set(b); } }
  /** Where a point fixed to a part (or, with no part, to the boat) has gone. For hands that hold a pole. */
  carry(body, point, partId) { const o = [...point], p = partId && this.parts.get(partId); if (p && p.by && p.move.kind !== 'slide') rotate(point, o, 0, p.move.at, p.move.axis, Math.sin(p.by * Math.PI / 180), Math.cos(p.by * Math.PI / 180)); const b = this.bodies.get(body), q = [...o]; rotate(o, q, 0, b.middle, [0, 1, 0], Math.sin(b.pose.yaw * Math.PI / 180), Math.cos(b.pose.yaw * Math.PI / 180)); return [q[0] + b.pose.x, q[1] + b.pose.up, q[2] + b.pose.z]; }
  set(b) {
    const { x, z, up, yaw } = b.pose, still = !x && !z && !up && !yaw, ys = Math.sin(yaw * Math.PI / 180), yc = Math.cos(yaw * Math.PI / 180);
    for (const k in b.live) {
      const from = b.rest[k], to = b.live[k].array; to.set(from);
      for (const p of b.parts) {
        const [i0, i1] = k === 'position' ? p.wash : p.ink, m = p.move, stay = m && m.kind === 'stay';
        if (stay) {                                      // the two ends go different ways; between them the rope is shared out
          const lead = m.with && this.parts.get(m.with), end = lead && lead.by ? this.turned(m.at, lead) : m.at, off = k === 'aB' ? (p.ink[1] - p.ink[0]) / 3 : 0;
          for (let i = i0, j = off; i < i1; i += 3, j++) { const w = p.weight[j]; for (let n = 0; n < 3; n++) to[i + n] = from[i + n] + (end[n] - m.at[n]) * w; if (!still && !m.with) { const o = [to[i], to[i + 1], to[i + 2]], q = [0, 0, 0]; rotate(o, q, 0, b.middle, [0, 1, 0], ys, yc); to[i] += (q[0] + x - o[0]) * w; to[i + 1] += (q[1] + up - o[1]) * w; to[i + 2] += (q[2] + z - o[2]) * w; } }
          if (!m.with) continue;
        } else if (p.by) { if (m.kind === 'slide') for (let i = i0; i < i1; i += 3) for (let n = 0; n < 3; n++) to[i + n] = from[i + n] + m.axis[n] * p.by; else { const s = Math.sin(p.by * Math.PI / 180), c = Math.cos(p.by * Math.PI / 180); for (let i = i0; i < i1; i += 3) rotate(from, to, i, m.at, m.axis, s, c); } }
        if (!still) for (let i = i0; i < i1; i += 3) { const o = [to[i], to[i + 1], to[i + 2]]; rotate(o, o, 0, b.middle, [0, 1, 0], ys, yc); to[i] = o[0] + x; to[i + 1] = o[1] + up; to[i + 2] = o[2] + z; }
      }
      if (this.seated) to.set(b.home[k]);
      b.live[k].needsUpdate = true;
    }
    if (b.lines) b.lines.places(b.live.aA.array, b.live.aB.array);
    for (const o of b.drawn || []) { o.userData.yaw = yaw * Math.PI / 180; const box = o.userData.box, a = o.userData.pool ? ['aA', 'aB'] : ['position']; box.makeEmpty(); delete box.dots; const v = new THREE.Vector3(); for (const k of a) { const t = b.live[k].array; for (let i = 0; i < t.length; i += 3) box.expandByPoint(v.set(t[i], t[i + 1], t[i + 2])); } if (o.userData.pool) for (const c of o.userData.pool.list) c.box = box; }      // once it moves, the boat counts as one
  }
  turned(q, p) { const o = [0, 0, 0]; rotate(q, o, 0, p.move.at, p.move.axis, Math.sin(p.by * Math.PI / 180), Math.cos(p.by * Math.PI / 180)); return o; }
  /* as a mover on the world's clock: nothing moves by itself yet; the builder of behaviour gives it its orders */
  reset() { this.rest(); } step() {} state() { return [...this.parts.values()].filter(p => p.by).map(p => [p.id, p.by]).concat([...this.bodies.values()].filter(b => b.pose.x || b.pose.z || b.pose.up || b.pose.yaw).map(b => [b.id, b.pose])); }
}
