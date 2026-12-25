/* Everything built in the bridge stretch: the great bridge, the boats, the buildings, sheds and stalls, and the loose
   things. Each PART of a thing is an entry of the world by itself, so that a tap can say which part it is, what mark it
   has and what it rests on. The shapes are made in rainbow.js, boats.js, houses.js, shades.js and goods.js. */
import { Craft } from './craft.js';
import { RULES, SOURCES } from './evidence.js';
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
import { shares, toPainting, toLevel, raised } from '../painter.js';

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
/** Five seats lie wholly behind a roof, an umbrella or a shop front in the painter's view, so no finger could reach them. There, and only there, a flat piece of HIS OWN paint, as large as the seat,
    lies before what hides it and answers for the seat: nothing of the picture changes by it (doubtful.js does the same). In metres along his line of sight: how far before the seat it lies. For his map
    it lies behind everything (BACK), so that no roof loses a dot of his brush to it. */
const COVERED = { 'bridge-p-024-seat/it': 14, 'bridge-p-100-seat/it': 14, 'bridge-p-129-seat/it': 7, 'bridge-p-144-seat/it': 9, 'bridge-p-183-seat/it': 5 }, BACK = -8;
function touch(p, pen) {
  const k = COVERED[p.id]; if (!k) return; const { depth, upright } = shares(), pts = p.faces.flatMap(f => f.rest || []), dots = pts.map(q => toPainting(...q)), xs = dots.map(q => q[0]), ys = dots.map(q => q[1]), Z = pts.reduce((m, q) => m + q[2] / pts.length, 0), X = pts.reduce((m, q) => m + q[0] / pts.length, 0), g = toPainting(X, 0, Z)[1];
  const at = n => [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)], [Math.min(...xs), Math.max(...ys)]].map(([x, y]) => [toLevel(x, g).X, raised(x, g, y) + depth * n, Z + upright * n]), top = p.faces.find(f => f.p.length === 4 && f.n[1] > .9);
  pen.face(top.p, { painted: true, mark: RULES[p.r].mark, rest: at(BACK), home: at(k) });
}
export function put(p, pen) {
  if (isCarried(p.id)) return;                           // in the hands of one of the figures, and drawn with them
  const test = pen.starts.length ? showsFrom(p) : null, from = test && { test, tri: [], seg: [] }, g = from && groups(p), mark = (list, n, v) => { while (list.length < n) list.push(v); }, t0 = pen.pos.length / 9, s0 = pen.a.length / 3; if (from) pen.starts.at(-1).from = from;      // from where it shows (inside.js), and to which group each triangle and each stroke belongs
  const none = hidden(p), home = homes(p); p.faces.forEach((f, k) => { if (none?.has(k)) return; pen.face(f.p, { home: home(f.rest), cut: f.cut, tone: f.tone, fixed: !!f.shades, shades: f.shades, shade: f.shade, mark: RULES[f.r].mark, out: f.n, rest: RULES[f.r].mark === 'seen' && !f.bare || !pen.placed || p.kept ? f.rest : undefined }); if (from) mark(from.tri, pen.pos.length / 9 - t0, g.face(k)); });      // a raised roof's under side too says where it would lie in the painting: left at its raised place it stood before the painted tiles in the painter's map, and they lost his brush
  const key = q => q.map(v => v.toFixed(3)).join(), on = new Map(); for (const f of p.faces) for (const q of f.p) on.set(key(q), (on.get(key(q)) || 0) | (RULES[f.r].mark === 'seen' ? 2 : 1));      // a line none of whose faces is seen has no painted line under it
  touch(p, pen);
  p.inks.forEach((l, k) => { pen.ink(l.p, { home: home(l.rest), rest: pen.placed ? undefined : l.rest, over: !l.back && RULES[l.r].mark !== 'seen' && l.p.every(q => on.get(key(q)) === 1), width: l.width, dark: l.dark, taper: l.taper, back: l.back, mark: RULES[l.r].mark }); if (from) mark(from.seg, pen.a.length / 3 - s0, g.line(k)); });
}
/** What a visitor is told: which part, and what stands behind the mark of the very face that was tapped. */
export function says(e, mark) {
  const p = e.part, cite = r => { const q = RULES[r]; return q.src ? [` Source: ${SOURCES[q.src][0]}, ${q.where}.`, `出处：${SOURCES[q.src][1]}（${q.where}）。`] : ['', '']; }, of = (r, bare) => ({ r, mark: RULES[r].mark, en: `${bare ? '' : p.name.en + '. '}${RULES[r].en}${cite(r)[0]}`, zh: `${bare ? '' : p.name.zh + '。'}${RULES[r].zh}${cite(r)[1]}`, src: RULES[r].src, where: RULES[r].where });
  const used = [...new Set([...p.faces.map(f => f.r), ...p.inks.map(f => f.r)])], hit = mark ? used.filter(r => RULES[r].mark === mark) : []; const first = hit[0] || p.r, out = [of(first)];
  for (const r of used) if (r !== first && !out.some(o => o.r === r) && out.length < 3) { const o = of(r); out.push({ ...o, en: RULES[r].en + cite(r)[0], zh: RULES[r].zh + cite(r)[1] }); }
  for (const r of [...p.also || [], ...e.thing.disputes || []]) if (!out.some(o => o.r === r)) out.push(of(r, true));      // where scholars differ on the whole thing: told on every one of its cards
  if (p.move) out.push({ mark: 'reading', en: 'This part can move. ' + p.move.en, zh: '这一部分可以活动。' + p.move.zh });
  return out;
}
