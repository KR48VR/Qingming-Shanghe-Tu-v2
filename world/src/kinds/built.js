/* Everything built in the bridge stretch: the great bridge, the boats, the buildings, sheds and stalls, and the loose
   things. Each PART of a thing is an entry of the world by itself, so that a tap can say which part it is, what mark it
   has and what it rests on. The shapes are made in rainbow.js, boats.js, houses.js, shades.js and goods.js. */
import { Craft } from './craft.js';
import { RULES, SOURCES, BESIDE } from './evidence.js';
import * as rainbow from './rainbow.js';
import * as boats from './boats.js';
import * as houses from './houses.js';
import * as shades from './shades.js';
import * as goods from './goods.js';
import * as carts from './carts.js';
import * as seats from './seats.js';
import { isCarried } from './figure/carried.js';
import { unseen } from './unseen.js';
import { groups, showsFrom } from './inside.js';
import { about } from './about.js';
import { shares, toPainting, waterLevel } from '../painter.js';

export const name = { en: 'Part of a building', zh: '建筑的一部分' };
let made = null;

/** Build it all, once. P must be started. Gives { things, entries, replaced, floors, walls, parts }. */
export function make(P) {
  if (made && made.P === P) return made;
  const c = new Craft(P); for (const m of [rainbow, houses, shades, boats, goods, carts, seats]) m.build(c);
  const entries = [], replaced = new Set(), floors = [], walls = [], parts = new Map();
  for (const t of c.things) {
    for (const g of t.ground) replaced.add(g);
    t.about = about(t.id);                               // what the whole of it is (about.js)
    t.parts = t.parts.filter(p => p.faces.length || p.inks.length);
    for (const p of t.parts) { const [a, b, x, y] = t.box, e = { id: p.id, kind: 'built', thing: t, part: p, mark: RULES[p.r].mark, name: t.name, at: [(a + x) / 2, Math.min(y, 1750)], shape: [[a, b], [x, b], [x, y], [a, y]] }; parts.set(p.id, p); entries.push(e); }
    const first = entries.find(e => e.thing === t); for (const w of t.walls) walls.push({ e: first, b: w }); for (const f of t.floors) floors.push({ e: first, d: f, floor: true }); if (t.deck) floors.push({ e: first, d: t.deck });
  }
  return made = { P, craft: c, things: c.things, entries, replaced, floors, walls, parts };
}
export function draw(e, { pen }) {
  if (e.thing.boat || e.part.move) return;               // what can move is drawn by moving.js
  put(e.part, pen);
}
/** The faces no visitor can see from anywhere (unseen.js): built, but not drawn. A list made for another count of faces is out of date, and is not used. */
const hidden = p => { const [n, l] = (unseen[p.id] || '').split(':'); return +n === p.faces.length && l ? new Set(l.split(',').flatMap(r => { const [a, z = a] = r.split('-').map(Number); return Array.from({ length: z - a + 1 }, (_, i) => a + i); })) : null; };
/** In the painter's view ("The world from his side") these are brought that many metres nearer along his own line of sight: they stay on the very dots where he drew them, and hide the legs of
    those behind them, as he shows it. Where exactly people stand behind the rail and the boat's side is hidden, so the count had to guess their feet. */
const NEARER = { 'bridge-bridge': [/^(near-fence|edge-beam|outer-logs|plates|end-posts)$/, 2.2], 'bridge-b-03': [/^(hull|bow-beam|side-roofs?|side|stern-board|bow)/, 2.2] };
const homes = p => { const id = p.id.split('/')[0], n = NEARER[id]; if (!n || !n[0].test(p.key)) return q => q; const { depth, upright } = shares(), by = v => n[1] * (id === 'bridge-bridge' ? Math.min(1, Math.max(0, (640 - toPainting(...v)[1]) / 120)) : 1); return q => q && q.map(v => { const k = by(v); return [v[0], v[1] + depth * k, v[2] + upright * k]; }); };      // not at the near foot: there an umbrella and an awning stand before the rail
export function put(p, pen) {
  if (isCarried(p.id)) return;                           // in the hands of one of the figures, and drawn with them
  const test = pen.starts.length ? showsFrom(p) : null, from = test && { test, tri: [], seg: [] }, g = from && groups(p), mark = (list, n, v) => { while (list.length < n) list.push(v); }, t0 = pen.pos.length / 9, s0 = pen.a.length / 3; if (from) pen.starts.at(-1).from = from;      // from where it shows (inside.js), and to which group each triangle and each stroke belongs
  const none = hidden(p), home = homes(p); p.faces.forEach((f, k) => { if (none?.has(k)) return; pen.face(f.p, { home: home(f.rest), cut: f.cut, tone: f.tone, fixed: !!f.shades, shades: f.shades, shade: f.shade, mark: RULES[f.r].mark, out: f.n, rest: RULES[f.r].mark === 'seen' && !f.bare || !pen.placed || p.kept ? f.rest : undefined }); if (from) mark(from.tri, pen.pos.length / 9 - t0, g.face(k)); });      // a raised roof's under side too says where it would lie in the painting: left at its raised place it stood before the painted tiles in the painter's map, and they lost his brush
  const key = q => q.map(v => v.toFixed(3)).join(), on = new Map(); for (const f of p.faces) for (const q of f.p) on.set(key(q), (on.get(key(q)) || 0) | (RULES[f.r].mark === 'seen' ? 2 : 1));      // a line none of whose faces is seen has no painted line under it
  p.inks.forEach((l, k) => { pen.ink(l.p, { home: home(l.rest), rest: pen.placed ? undefined : l.rest, over: !l.back && RULES[l.r].mark !== 'seen' && l.p.every(q => on.get(key(q)) === 1), width: l.width, dark: l.dark, taper: l.taper, back: l.back, mark: RULES[l.r].mark }); if (from) mark(from.seg, pen.a.length / 3 - s0, g.line(k)); });
}
let his = null;
/** Where his own lower edge runs higher than ours, traced in dots of the painting: below it he has open water. The bank wall goes down to our water there, and the outermost log is a little thicker than his. */
const EDGE = { 'bridge-s-07/stone-face': [[18240, 552], [18485, 553], [18487, 565], [18700, 565], [18810, 560]], 'bridge-bridge/outer-logs': [[18205, 744], [18255, 694], [18330, 607], [18385, 547]] };
const below = (p, x, y) => { const l = EDGE[p.id], i = l ? l.findIndex((q, k) => k && x >= l[k - 1][0] && x < q[0]) : -1; return i > 0 && y > l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); };
/** What of all this the painter drew at a dot of the painting: the nearest face marked `seen` that lies there above the water, or a line of his within three dots; its part, or null. The bridge's walking surface is his too, though its planks are ours. of: only this thing.
    What we added (a far landing, a wall going on under water, the back of a fence) is not his, and does not answer. */
export function paintedAt([x, y], of) {
  const wet = waterLevel() - .01, sh = shares(); his ||= made.things.map(t => ({ t, list: t.parts.flatMap(p => [...p.faces.map(o => [o, false]), ...p.inks.map(o => [o, true])].filter(([o]) => RULES[o.r].mark === 'seen' || /^(bare-)?deck$/.test(o.r)).map(([o, line]) => { const at = o.rest || o.p, d = at.map(q => toPainting(...q)); return { p, line, at, d, x0: Math.min(...d.map(q => q[0])) - 3, x1: Math.max(...d.map(q => q[0])) + 3, y0: Math.min(...d.map(q => q[1])) - 3, y1: Math.max(...d.map(q => q[1])) + 3 }; })) }));
  let best = null; const take = (p, q) => { if (q[1] < wet) return; const n = q[1] * sh.depth + q[2] * sh.upright; if (!best || n > best.n) best = { p, n }; }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  for (const { t, list } of his) { if (of && t !== of) continue; for (const { p, line, at, d, x0, x1, y0, y1 } of list) { if (x < x0 || x > x1 || y < y0 || y > y1 || below(p, x, y)) continue;
    if (line) { for (let i = 0; i + 1 < d.length; i++) { const [a, b] = [d[i], d[i + 1]], u = b[0] - a[0], v = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); if (Math.hypot(a[0] + u * k - x, a[1] + v * k - y) < 3) take(p, mix(at[i], at[i + 1], k)); } continue; }
    for (let i = 1; i + 1 < d.length; i++) { const [a, b, c] = [d[0], d[i], d[i + 1]], whole = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(whole) < 1e-9) continue; const v = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / whole, w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / whole; if (v < 0 || w < 0 || v + w > 1) continue; take(p, at[0].map((q, k) => q * (1 - v - w) + at[i][k] * v + at[i + 1][k] * w)); break; } } }
  return best && best.p;
}
/** What a visitor is told: which part, and what stands behind the mark of the very face that was tapped. */
export function says(e, mark) {
  const p = e.part, cite = r => { const q = RULES[r]; return q.src ? [` Source: ${SOURCES[q.src][0]}, ${q.where}.`, `出处：${SOURCES[q.src][1]}（${q.where}）。`] : ['', '']; }, of = (r, bare) => ({ r, mark: RULES[r].mark, en: `${bare ? '' : p.name.en + '. '}${RULES[r].en}${cite(r)[0]}`, zh: `${bare ? '' : p.name.zh + '。'}${RULES[r].zh}${cite(r)[1]}`, src: RULES[r].src, where: RULES[r].where });
  const used = [...new Set([...p.faces.map(f => f.r), ...p.inks.map(f => f.r)])], hit = mark ? used.filter(r => RULES[r].mark === mark) : []; const first = hit[0] || p.r, out = [of(first)];
  for (const r of used) if (r !== first && !out.some(o => o.r === r) && out.length < 3) { const o = of(r); out.push({ ...o, en: RULES[r].en + cite(r)[0], zh: RULES[r].zh + cite(r)[1] }); }
  for (const r of [...used.map(r => BESIDE[r]).filter(Boolean), ...p.also || [], ...e.thing.disputes || []]) if (!out.some(o => o.r === r)) out.push(of(r, true));      // where scholars differ on the whole thing: told on every one of its cards
  if (p.move) out.push({ mark: 'reading', en: 'This part can move. ' + p.move.en, zh: '这一部分可以活动。' + p.move.zh });
  return out;
}
