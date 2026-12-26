/* WHAT HE PAINTED IN FRONT, for a tap on the painting itself (main.js, whatPainted).
   The page finds what lies under a finger in a picture of our own shapes, set where he drew them. That is nearly always right, but our shapes are not his strokes to the dot, and then the answer slips to what lies behind.
   Here the first answer is held against what is known of the painting at that very dot: the outlines traced from it (ground.json), the close boxes of the count, and the faces he drew himself (kinds/built.js, paintedAt).
     1  what someone carries is drawn with whoever carries it, so that our picture cannot answer it: where its own painted faces lie at the dot, clear of the body that bears it, it is that thing
     2  a tree trunk in front of a house or a fence: the trunks are traced below by eye
     3  the bridge, or the walkway under it, answered within the traced outline of a boat: the boat, which lies in front
     4  bare ground, river, road, or the way over the bridge, where he drew something: the loose thing in whose close box the dot lies, if something of it is drawn within 20 dots; then a person or an animal; then a boat;
        then the house within whose outline the dot lies: through its open front one sees the inside of the shop
   Open water beside a boat is outside its outline, and stays the river. Nothing here needs the page. */
import { paintedAt } from './kinds/built.js';
import { isCarried } from './kinds/figure/carried.js';

const inside = (o, x, y) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [a, b] = o[i], [d, e] = o[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
/* Traced by eye on the painting at full size, in its dots. */
const TRUNKS = { 'bridge-tree-1': [[16326, 75], [16350, 75], [16352, 110], [16372, 140], [16384, 170], [16400, 200], [16374, 202], [16364, 180], [16350, 155], [16340, 130], [16330, 100]], 'bridge-tree-9': [[16398, 90], [16420, 85], [16410, 115], [16408, 140], [16400, 170], [16390, 170], [16390, 110]],
  'bridge-tree-2': [[19740, 100], [19770, 110], [19783, 130], [19800, 135], [19802, 160], [19796, 205], [19785, 215], [19790, 225], [19770, 262], [19725, 260], [19745, 225], [19752, 200], [19744, 160], [19735, 130]] };
/** The long oar of the boat on the near side: in no outline of ground.json. */
const OARS = { 'bridge-b-06': [[16715, 865], [16750, 847], [16800, 833], [16850, 811], [16875, 800], [16900, 787], [16915, 782], [16910, 801], [16880, 813], [16840, 828], [16800, 851], [16760, 863], [16715, 870]] };
/** Two boats whose outline in ground.json takes in some open water: traced again, close to his line. */
const CLOSE = { 'bridge-b-01': [[19590, 278], [19625, 258], [19700, 264], [19846, 284], [19846, 449], [19800, 444], [19750, 436], [19720, 427], [19680, 424], [19660, 400], [19600, 330]],
  'bridge-b-02': [[18940, 1141], [18960, 1100], [18985, 1066], [19050, 1058], [19130, 1060], [19200, 1068], [19290, 1080], [19310, 1056], [19330, 1058], [19336, 1078], [19480, 1078], [19550, 1066], [19600, 1076], [19700, 1073], [19780, 1061], [19846, 1058], [19846, 1195], [19640, 1190], [19500, 1165], [19400, 1152], [19200, 1146]] };
const FLAT = new Set(['water', 'bank', 'road', 'path', 'square', 'field', 'land']), WAY = /^(bare-)?deck$|^(far-)?ramp$/;
const within = (t, [x, y]) => { const [a, b, c, d] = t.box; return x >= a && x <= c && y >= b && y <= d; };
/** The part of a thing that he drew at the dot, or the nearest one at most so many dots off. */
const partAt = (dot, t, most) => { let p = paintedAt(dot, t); for (let r = 4; !p && r <= most; r += r < 20 ? 4 : 10) for (let k = 0; !p && k < 12; k++) p = paintedAt([dot[0] + r * Math.cos(k * Math.PI / 6), dot[1] + r * Math.sin(k * Math.PI / 6)], t); return p; };

/** e: the first answer, or null for bare ground. -> the entry of what is painted in front, or e. */
export function inFront(world, dot, e) {
  const things = world.made.things, [x, y] = dot, entry = p => p && world.byId.get(p.id), first = t => world.entries.find(q => q.thing === t), whole = q => ({ ...q, part: { ...q.part, name: q.thing.name } });      // whole: which part of it lies there cannot be told, so the card names none
  const load = things.find(t => isCarried(t.id) && within(t, dot) && paintedAt(dot, t)); if (load && (e?.kind !== 'figure' || e.figure.r.loads?.length && !(e.count.head && Math.abs(x - e.count.head[0]) < .22 * e.figure.r.dots))) return entry(paintedAt(dot, load));
  if (!e || e.kind === 'built' || e.kind === 'tree' || FLAT.has(e.kind)) for (const id in TRUNKS) if (inside(TRUNKS[id], x, y)) return world.byId.get(id);
  const under = e && e.kind === 'built' && ['bridge-bridge', 'bridge-s-07'].includes(e.thing.id), open = !e || FLAT.has(e.kind) || under && WAY.test(e.part.key); if (!open && !under) return e;
  const traced = of => world.entries.some(q => q.kind === 'cover' && of.includes(q.of) && inside(q.shape, x, y));
  if (open) {
    for (const t of things) if (t.kind === 'object' && within(t, dot)) { const p = partAt(dot, t, 20); if (p) return entry(p); }
    const folk = world.entries.filter(q => q.kind === 'figure' && q.figure.kind !== 'thing').map(q => { const [[a, b], , [c, d]] = q.shape; return { q, n: Math.hypot((x - (a + c) / 2) / (c - a) * 2, (y - (b + d) / 2) / (d - b) * 2) }; }).sort((p, q) => p.n - q.n)[0]; if (folk && (folk.n < .8 || folk.n < 1.2 && traced(['people', 'person', 'animal']))) return folk.q;
  }
  const boats = things.filter(t => t.boat), oar = boats.find(t => OARS[t.id] && inside(OARS[t.id], x, y)); if (oar) return world.entries.find(q => q.thing === oar && q.part.key === 'oar') || first(oar);
  const near = boats.filter(t => within(t, dot) && (!CLOSE[t.id] || inside(CLOSE[t.id], x, y))); if (traced(['boat'])) { for (const r of [0, 20, 60]) for (const t of near) { const p = partAt(dot, t, r); if (p) return r ? whole(entry(p)) : entry(p); } if (near[0]) return whole(first(near[0])); }
  if (!open || under) return e; const house = world.entries.filter(q => ['building', 'wall'].includes(q.kind) && q.shape && world.made.replaced.has(q.id) && inside(q.shape, x, y)).map(q => things.find(t => t.ground.includes(q.id))).find(Boolean);
  return house ? whole(entry(partAt(dot, house, 40)) || first(house)) : e;
}
