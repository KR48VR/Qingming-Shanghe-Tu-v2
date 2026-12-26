/* WHAT STANDS BEFORE A SPOT IN THE PAINTING. Asked when a visitor taps bare ground or open water: did the painter leave that very dot open, or did he draw something there, so that our ground is filled in?
   It is answered from the shapes of the things themselves, never from the map ground.js draws by: that map holds the plain box round every counted thing, and a margin, so that no ghost of paint is left lying,
   and the box round the great bridge holds the open river too. What counts, in the order in which it gives its name:
     1. the outlines traced from the painting, the smallest first (ground.json, `cover`); whoever stands on a boat is called a person, not the boat;
     2. the faces and lines of a built thing that he drew himself (kinds/built.js, paintedAt);
     3. a person or animal that no traced outline holds: the round of the body inside its own close box;
     4. the larger outlines of ground.json: a house, a wall, a tree, a bridge;
     5. an outline traced round something that nobody has put a name to.
   In 4 and 5 the outline says that something is there, and the nearest thing he drew beside the dot gives the name: between the poles of the frame before the wineshop it is the frame, not the house behind it.
   Nothing here needs the page. */
import { paintedAt } from './kinds/built.js';

const inside = (o, x, y) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [a, b] = o[i], [d, e] = o[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const area = o => { let s = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s); };
/** The word (words.js) for a built thing, by what it was begun as. */
const CALLED = { bridge: 'rainbow', shed: 'stall', awning: 'stall', house: 'building', fence: 'wall', object: 'goods', 'gate-frame': 'frame', banner: 'flag' };
export const called = t => t.kind === 'object' && /table|bench|stool|seat|stand\b/i.test(t.name.en) ? 'table' : CALLED[t.kind] || t.kind;

export class Before {
  constructor(entries, things) {
    this.things = new Map(things.map(t => [t.id, t]));
    const o = entries.filter(e => e.shape && ['cover', 'building', 'wall', 'tree', 'bridge'].includes(e.kind)).map(e => { const xs = e.shape.map(p => p[0]); return { s: e.shape, of: e.of || CALLED[e.kind] || e.kind, big: e.kind !== 'cover', a: area(e.shape), x0: Math.min(...xs), x1: Math.max(...xs) }; }).sort((a, b) => a.a - b.a);
    this.traced = o.filter(q => !q.big && q.of !== 'other'); this.big = o.filter(q => q.big); this.unnamed = o.filter(q => q.of === 'other'); this.bodies = entries.filter(e => ['figure', 'doubtful'].includes(e.kind) && e.shape);
  }
  hit(list, x, y) { return list.find(q => x >= q.x0 && x <= q.x1 && inside(q.s, x, y))?.of || null; }
  /** Every body, as the round inside its box; n: how much of it, in 64 parts, the traced outlines hold. */
  all() {
    return this.rounds ||= this.bodies.map(e => { const [[a, b], , [c, d]] = e.shape; let n = 0; for (let i = 0; i < 64; i++) if (this.hit(this.traced, a + (i % 8 + .5) * (c - a) / 8, b + ((i >> 3) + .5) * (d - b) / 8)) n++; return { n, x: (a + c) / 2, y: (b + d) / 2, w: (c - a) / 2, h: (d - b) / 2, of: /-a-\d+$/.test(e.id) ? 'animal' : 'person' }; });
  }
  body(x, y, alone) { return this.all().find(q => (!alone || q.n < 32) && ((x - q.x) / q.w) ** 2 + ((y - q.y) / q.h) ** 2 < 1)?.of || null; }
  /** The built thing he drew nearest to a dot, at most 60 dots off, by its word. */
  near(x, y) { for (const r of [6, 12, 20, 30, 45, 60]) for (let k = 0; k < 12; k++) { const w = this.drawn(x + r * Math.cos(k * Math.PI / 6), y + r * Math.sin(k * Math.PI / 6)); if (w) return w; } return null; }
  drawn(x, y) { const p = paintedAt([x, y]); return p ? called(this.things.get(p.id.split('/')[0])) : null; }
  /** The word for what stands before a dot of the painting, or null where he left it open. */
  at([x, y]) {
    const t = this.hit(this.traced, x, y); if (t) return t === 'boat' && this.body(x, y) || t; const d = this.drawn(x, y); if (d) return d;
    const alone = this.body(x, y, true); if (alone) return alone;
    const big = this.hit(this.big, x, y); if (big) return big === 'building' && this.near(x, y) || big; const some = this.hit(this.unnamed, x, y); return some && (this.near(x, y) || some);
  }
}
