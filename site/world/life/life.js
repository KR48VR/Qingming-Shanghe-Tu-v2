/* WHAT HAPPENS NEXT. When time runs on from the painted moment, everyone in the bridge stretch acts for themselves.
   Everything after t = 0 is an interpretation, and each person's card says what each step rests on
   (data/behaviour.json, made by world/checks/make_behaviour.py).

   THE RULES. They are the same for everyone; the scenes come from them and from the cards.
     1  Do the next thing on your card. When it is done, do the one after.
     2  Keep to ground one can walk on, and keep a body's width from others.
     3  Look a few steps ahead. Take the heading that brings you nearest to where you are going, and go no faster than you can stop.
        Keep a little to the right where there is room (our choice: no source speaks of it).
     4  Step aside for riders, chairs, barrows and loaded animals, and for anyone who cannot get past you.
     5  Whoever has waited long squeezes by; of two who block each other one steps back; whoever still cannot pass looks for another way.
     6  When a chair and a rider, or two riders, come head to head on the bridge, both stop and their people speak for them. A numbered draw says who waits.
     7  A boat in trouble draws the eye, and so do a chair and a rider who have stopped: heads turn, and those whose cards say so
        come to look. As the boat goes under, some cross to the other rail to see it come out. When it is through, each goes back to their day in their own time.
     8  Everyone keeps their own true size wherever they walk.
     9  Those who go together stay together: a file keeps its spaces, and its head waits for its tail.
    10  Nobody comes from nowhere or vanishes: whoever leaves walks on along the road into the next stretch.
    11  People who stand or sit together turn to each other now and then, for a word.
    12  The bridge stays peopled by coming and going. Whoever walks off turns back before long, and those who pass over stop a while
        at a rail or on the deck, in the part that is thinnest for its size and where fewest stand. Whoever has stopped goes on when their time is up,
        and stays a little longer, though not for ever, where the deck would grow thin without them; staying on, they stroll now and then to another place near by. What we aim at once time runs
        is about 36 staying on the near part, 20 over the middle and 29 on the far part, besides those who only pass; the painter has 52, 29 and 8. That is
        our reading: about one person on every 4 square metres of the far part, half the painter's own crowding on the near part.
    13  Nobody sets out over the top toward the far end while six or seven others are on their way: they go one by one, not in a column.
    14  A chair, a rider or a string of animals waits on its bank if it would meet another such party on the bridge; those who go the same way follow one another, up to three parties. Who has waited longest has the next turn. (At the painted moment several are on the bridge already.)
    15  Nobody stays as a statue. Within a few seconds everyone eases from the painted pose into one they could keep up: on the seat, the rail or the ground that holds them, at their work, or on their feet; and there they go on living a little.

     walkmap.js  where one can walk, and the way there     boat.js    the boat's passage under the bridge
     people.js   the people, the animals and their cards   life.js    this: the rules, the clock, and what a visitor is told */
import { WalkMap } from './walkmap.js';
import { Passage } from './boat.js';
import { People } from './people.js';
import { copyOf, setBack } from './keep.js';
import { RULES, SOURCES } from '../kinds/evidence.js';

const CALM = { rest: 6, stand: 6, sit: 6, squat: 6, lean: 6, 'stand-pole': 6, pull: 2, push: 2, bend: 2, call: 2, point: 2, lead: 2, easy: 9, 'at-rail': 9, seated: 9, 'on-ground': 9, tend: 5, crouch: 5, order: 9, waits: 5, 'back-rest': 9 };
/** Someone who only breathes, or works slowly on the spot: nothing of theirs moves fast enough to need every step of the clock. */
const calm = f => f.kind !== 'thing' && CALM[f.doing] && !f.job.length && !f.lag && f.sink - f.need < 1e-4 && f.faceTo === null && !f.goal && f.v < 1e-6 && !(f.mount && (f.mount.v > 1e-6 || f.mount.goal || f.mount.doing.startsWith('walk'))) && (f.mount || f.feet.every(q => !q.swing)) ? (f.b < 1 ? 2 : f.brisk ? min(3, CALM[f.doing]) : f.turns ? min(4, CALM[f.doing]) : CALM[f.doing]) : 1, min = Math.min, OUT = [180, 233];      // beyond the stretch by a few metres, people on foot are stepped every second time: they are far from whatever a visitor came to see

/* No joint turns faster than a body can. The figures' walk straightens a knee by up to 27 degrees in one step of the clock; what is
   over the limit is made up in the next step or two. Nor does a body drop at once: on a slope an animal's back comes down as its legs do. (LIMIT is a little under the 12 degrees of the pass mark.) */
const LIMIT = Math.cos(11.4 * Math.PI / 360);
function gently(f, { at, q: was }, k) {
  const q = f.pose.q = f.exact ? f.pose.q.slice() : f.pose.q; let over = false; const y = f.pose.at[1] - at[1], most = .022 * k; if (Math.abs(y) > most && !f.mount) { over = true; f.pose.at = [f.pose.at[0], at[1] + Math.sign(y) * most, f.pose.at[2]]; } for (let i = 0; i < q.length; i++) { const a = was[i], b = q[i]; let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } if (d >= LIMIT) continue; over = true; const all = Math.acos(d), k = 11.4 * Math.PI / 360 / all, S = Math.sin(all), u = Math.sin((1 - k) * all) / S, v = s * Math.sin(k * all) / S; q[i] = [a[0] * u + b[0] * v, a[1] * u + b[1] * v, a[2] * u + b[2] * v, a[3] * u + b[3] * v]; }
  if (!over) return; if (f.exact) { f.exact = false; const l = f.painted.load; if (l) f.now.carried = Object.fromEntries(Object.keys(l).map(n => [n, { at: f.now.P[f.f.index[n]], q: f.now.Q[f.f.index[n]] }])); }      // not quite home yet: the last bit comes with the next step
  f.now = f.redo(f.pose, f.now);
}

export function addLife(world, data, walk) {
  const crowd = world.figures, boat = new Passage(world), people = new People(world, data, new WalkMap(world, walk), boat); let n = 0;
  /* those who stand still take their steps a few at a time, in turn, so that one step of the clock stays short */
  const list = crowd.list.map(f => ({ f, a: people.byId.get(f.id), left: 0 }));
  crowd.step = (dt, t, draw) => { n++; for (let i = 0; i < list.length; i++) { const q = list[i], f = q.f; if (f.exact && f.doing === 'painted' && !f.mount?.moved) { q.left = 0; continue; } q.left++; const c = calm(f), every = q.a?.glide ? 1 : q.a && Math.abs(q.a.wants - q.a.turned) > .03 && c > 1 ? 2 : f.mount ? (f.mount.stepped === n ? 1 : c) : Math.max(c, f.kind === 'person' && (f.X < OUT[0] || f.X > OUT[1]) ? 2 : 1); if (every > 1 && (n + i) % every) continue; const k = every > 1 ? q.left : 1; q.left = 0; f.stepped = n; if (f.kind === 'thing' || f.exact) { f.step(dt * k, t, draw); continue; } const was = f.pose; f.step(dt * k, t, draw); if (q.a && f.kind === 'person') people.head(q.a, dt * k); gently(f, was, k); } for (const h of crowd.after || []) h(dt, t); };
  const life = {
    boat, people, speed: 1,
    reset(draw) { n = 0; for (const q of list) { q.left = 0; q.f.stepped = q.f.brisk = q.f.turns = q.f.spin = q.f.spinAt = q.f.moved = q.f.T = undefined; } for (const a of people.list) a.f.size = a.size0; people.reset(draw); for (const { t } of people.things) { t.reset(); t.heldBy(...t.by); } crowd.reset(); boat.reset(); },
    step(dt, t, draw) { boat.step(dt, t); people.step(dt, t, draw); },
    state() { return [boat.state(), people.state()]; },
    /** the world as it is now, put by; and set back again, held (keep.js) */
    keep() {
      const c = world.clock, map = people.map, W = world.water, M = world.moving, never = new Set([world, crowd, c, people.data, people.places, people.world, map.open, map.Y, map.far, map.next, map.fine, map.steps, M, boat.moving, boat.body, boat.plan, boat.ropes, life]);
      for (const f of crowd.list) for (const k of ['r', 'f', 'painted', 'moves', 'gait', 'sole', 'limbs', 'layout', 'entry', 'asPainted']) if (f[k]) never.add(f[k]); for (const a of people.list) never.add(a.c);
      const poses = [...M.bodies.values()].map(b => [b, { ...b.pose }]), by = [...M.parts.values()].map(p => [p, p.by]); never.add(boat.mast);
      return { steps: c.steps, left: c.left, n, water: [W.phase, W.pace], draws: [...c.movers].map(([k, m]) => [k, m.draw.state()[1]]), poses, by, hull: boat.hull && boat.hull.b, all: copyOf([...crowd.list, people, boat, ...list], never.add(boat.hull), new Set([map.cost, map.from, map.seen, map.shut, map.crowd])) };
    },
    back(k) {
      const c = world.clock; c.running = false; setBack(k.all); c.steps = k.steps; c.left = k.left; n = k.n; [world.water.phase, world.water.pace] = k.water; for (const [name, m] of k.draws) { const d = c.movers.get(name).draw; d.restart(); for (let i = 0; i < m; i++) d(); }      // each list of numbers goes on from where it was
      for (const [b, pose] of k.poses) { b.pose = { ...pose }; world.moving.set(b); } for (const [p, v] of k.by) p.by = v; if (k.hull) boat.shut(k.hull); boat.dirty = true; for (const f of crowd.list) f.changed = true;
    },
    /** What this person or animal is doing now, what comes next, and what each rests on; then what the painting tells of them. */
    says(e, rest) {
      if (e.kind === 'figure' && e.figure.kind === 'thing') return [...itself(e.figure), ...rest];
      const a = e.kind === 'figure' ? people.byId.get(e.id) : null;
      if (e.thing?.id === 'bridge-b-03' && world.clock.steps) { const [en, zh] = boat.says(), b = data.because.trouble; return [line({ en, zh, because: 'trouble' }, NOW()), ...rest]; }
      if (!a) return rest; const out = [line(people.now(a), NOW())], next = people.after(a); if (next) out.push(line(next, ['Next: ', '接着：'])); const r = a.c.role, animal = a.f.kind !== 'person', who = /^(a|an) /.test(r.en) ? r.en : (/^[aeiou]/.test(r.en) ? 'an ' : 'a ') + r.en;
      const role = animal ? { mark: r.mark, en: `${who[0].toUpperCase()}${who.slice(1)}.`, zh: `${r.zh}。` } : r.none ? { mark: r.mark, en: `${r.why[0].toUpperCase()}${r.why.slice(1)}.`, zh: `${r.why_zh}。` } : r.because ? line({ en: `Perhaps ${who}.`, zh: `可能是${r.zh}。`, because: r.because }, ['', '']) : { mark: r.mark, en: `Perhaps ${who}. Why: ${r.why}.`, zh: `可能是${r.zh}。依据：${r.why_zh}。` };
      if (world.clock.steps || !animal) out.push(role);      // the painted-moment line of an animal holds its use and what is seen of it, in both languages (behaviour.json)
      for (const k of a.c.tells || []) { const q = RULES[k], s = SOURCES[q.src]; out.push({ mark: q.mark, src: q.src, where: q.where, en: `${q.en} Source: ${s[0]}, ${q.where}.`, zh: `${q.zh}出处：${s[1]}（${q.where}）。` }); }      // where scholars differ on the boat they are in: each side, as the boat's own card has it
      rest = rest.filter(l => !/^可能是：/.test(l.zh || '')); return [...out, ...rest.slice(1)];
    },
  };
  const NOW = () => { const s = Math.round(world.clock.t); return s ? [`Now, ${s} seconds after the painted moment: `, `现在（画中一刻之后 ${s} 秒）：`] : ['At the painted moment: ', '画中的一刻：']; };
  const line = (s, [en, zh]) => { const b = data.because[s.because], cite = s.because === 'seen' ? [] : b.sources || [], ids = [...new Set(cite.map(q => q.id))].join(', '), where = cite.map(q => q.where).join('; '); return { mark: s.mark || b.mark, en: `${en}${s.en}${s.because === 'seen' ? '' : ` Why: ${b.en}`}${ids ? ` [${ids}] There: ${where}.` : ''}`, zh: `${zh}${s.zh}${s.because === 'seen' ? '' : `依据：${b.zh}`}${ids ? ` [${ids}]（${where}）` : ''}` }; };
  /** A sedan chair or a barrow speaks for itself: what it is doing now, and what comes next. Its party goes by the card of whoever is at its head; the reason is that of the chair or the barrow, or of whatever holds them up. */
  const OWN = {
    chair: { why: 'chair', painted: ['The chair is on the bridge, borne on the shoulders of two men.', '轿子正在桥上，由两人用肩抬着。'], to: ['is being carried to', '轿子正被抬往'], along: ['is being carried off by', '轿子正沿', '抬去'], next: ['is carried to', '被抬往'], nextAlong: ['is carried off by', '沿', '抬去'], stands: ['still on its bearers’ shoulders', '仍由轿夫扛在肩上'], name: ['The chair', '轿子'] },
    barrow: { why: 'barrow', painted: ['The barrow is loaded and on its way, hauled in front and pushed from behind.', '独轮车满载着货正在路上，前面有拉的，后面有推的。'], to: ['is rolling to', '独轮车正推往'], along: ['is rolling off by', '独轮车正沿', '推去'], next: ['goes on to', '推往'], nextAlong: ['goes off by', '沿', '推去'], stands: ['resting', '歇着'], name: ['The barrow', '独轮车'] },
  };
  const itself = t => {
    const w = OWN[t.r.type], a = people.byId.get(t.by[0].id).head, s = a.c.then[a.i], m = a.head.meet, at = q => data.places[q.by || q.to], going = (q, near, far) => { const p = at(q); return p.within || q.do === 'go' ? { en: `${w.name[0]} ${near[0]} ${p.en}.`, zh: `${near[1]}${p.zh}。` } : { en: `${w.name[0]} ${far[0]} ${p.en}.`, zh: `${far[1]}${p.zh}${far[2]}。` }; };
    let now; if (!world.clock.steps) now = { en: w.painted[0], zh: w.painted[1], because: 'seen' };
    else if (m && !m.done) now = m.wait === a ? { en: `${w.name[0]} waits while the other party goes by.`, zh: `${w.name[1]}停着，等对方一行先过去。`, because: 'way' } : { en: `${w.name[0]} has stopped, face to face with a rider and his men. Neither side gives way yet.`, zh: `${w.name[1]}停了下来，与骑马的一行人迎面相持，谁也没让。`, because: 'way' };
    else if (a.trip) now = { ...going(s, w.to, w.along), because: w.why };
    else if (!a.s.to) now = { en: `${w.name[0]} stands ${w.stands[0]}, until it is its turn to go over the bridge.`, zh: `${w.name[1]}${w.stands[1]}，等轮到它过桥。`, because: a.asked != null ? 'turn' : w.why };
    else now = { en: `${w.name[0]} has come to ${at(s).en}, and stands there a while, ${w.stands[0]}.`, zh: `${w.name[1]}已到${at(s).zh}，停一会儿，${w.stands[1]}。`, because: w.why };
    if (now.because === w.why && !a.trip && !a.s.to) now = { en: `${w.name[0]} stands a moment, ${w.stands[0]}.`, zh: `${w.name[1]}停一停，${w.stands[1]}。`, because: w.why };
    const n = world.clock.steps && !(m && !m.done) && !(a.asked != null && !a.trip && !a.s.to) ? a.c.then[a.i + 1 < a.c.then.length ? a.i + 1 : a.c.again] : s, next = going(n, [w.next[0], w.name[1] + w.next[1]], [w.nextAlong[0], w.name[1] + w.nextAlong[1], w.nextAlong[2]]);
    return [line(now, NOW()), line({ ...next, because: w.why }, ['Next: ', '接着：'])];
  };
  const before = world.prepare; world.prepare = function (view) { boat.flush(); before.call(world, view); };
  world.clock.add('life', life); world.life = life; return life;
}
