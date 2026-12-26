/* PEOPLE AND ANIMALS. This file is the way in; the rest is beside it in figure/.

     figure/bones.js   the skeleton and its sums          figure/body.js, beast.js, things.js   what bodies, dress and loads look like
     figure/moves.js   the movements                      figure/mover.js                       one figure, its feet and its doings
     figure/batch.js   many figures in three draws        figure/crowd.js                       the figures of a stretch in the world

   HOW TO DRIVE A FIGURE

     const f = world.figures.byId.get('bridge-p-160');      // the ids are the count's; world.figures.list has them all

     f.play(name, options)       begin a movement; it blends in from whatever the figure is doing
                                 people: stand, walk, stand-pole, lower, walk-pole, walk-pack, walk-chair, walk-barrow, walk-pull, walk-lead, lean, sit,
                                         squat, bend, pull, push, ride, lead, call, point     animals: stand, walk, walk-loaded
                                 'rest' is the painted pose with the smallest life in it; it is what everyone does until told otherwise
                                 options: over (seconds to blend, .7), speed (metres a second), spot: true (walk on the spot),
                                          rail and reach (lean), seat (sit), low (bend), all in body lengths; hand: 'L' (walk-pole)
     f.walkTo({ X, Z }, options) walk straight there, the feet planted as they go, and stand. options: speed; face (a place or degrees);
                                 after (a movement to do there); then(f) called on arriving; move (which way of walking).
                                 It takes the walk that fits the load by itself. It does NOT look for a way round things: give it
                                 the places of a path one after another, and ask world.canStand.
     f.face({ X, Z } | degrees)  turn there on the feet. 0 is toward the painter, 90 to the right of the picture
     f.setDown({ then }), f.pickUp({ then })   a painted porter goes down until the loads stand on the ground, leaves them there and is free
                                 to go anywhere; pickUp walks back to them, goes under the pole and rises. Costs nothing to draw
     f.hold(load, { mark, why }) give a figure something it was NOT painted with (figure/things.js has the words): { type: 'shoulder-pole',
                                 with: 'basket' }, { type: 'stick' }, { type: 'pack' } ...; hand: 'L' for the left; hold(null) takes it back.
                                 It draws the whole batch afresh, which stops the picture for a moment (see the figure in try_figures.mjs):
                                 do it while nobody looks, or at the start. Back at t = 0 it is gone
     f.follow(other, { behind, side, move })   go along with another figure: a led donkey, the second bearer. With no `side` the follower
                                 comes along like a trailer, facing the one ahead. Two who carry a chair must turn in a curve, not on the
                                 spot: give the front one { radius: 3 } (metres) in walkTo
     f.ride(animal, { then })    get up on an animal from beside it, and go where it goes; f.dismount({ side, then }) gets down. The
                                 painted riders sit from the start. Drive the ANIMAL: animal.walkTo(...)
     f.backToPainted({ now, then })   walk home if away, and take up the painted pose exactly, every joint as in figures.json. It then
                                 holds still until told otherwise; `now: true` does it at once
     The painted sedan chair (bridge-v-02) and barrows (bridge-v-01, bridge-v-03) are in the list too, of kind `thing`: they go where
                                 those who hold them go. thing.heldBy(front, back) or thing.heldBy(pusher), called while the holders stand
                                 to it as they should, gives them other hands. For the pair: front.play('walk-chair'), back.follow(front,
                                 { behind, move: 'walk-chair' }); for a barrow: pusher.play('walk-barrow').
     People on a boat or its roof go with it when world.moving.boat() moves it; their X, Y, Z stay as on the boat at rest.
     f.X, f.Y, f.Z, f.heading (radians), f.size (metres to a body length), f.v (metres a second), f.doing, f.exact (as painted now)
     f.now.P[i], f.now.Q[i]      every joint's place (body lengths from the foot) and turn, by f.f.index[name]

   Keep to the clock: tell figures things only from a mover on world.clock (its step, with its numbered draws), so that the
   same start gives the same events. Add your mover AFTER the figures, and undo nothing in reset: the figures put themselves
   back at t = 0. Order in a step: figures move first (animals before people), then yours.

   As a kind of thing: figures are not in ground.json. `addFigures(world, records, census)` gives each an entry of kind
   `figure`, so that tapping, the marks and the evidence view work as for everything else. */
import { Crowd, roleZh } from './figure/crowd.js';
import * as P from '../painter.js';
import { THINGS } from './figure/things.js';
import { Figure } from './figure/mover.js';

export const name = { en: 'A person', zh: '人物' };
export function draw() { /* drawn by the crowd */ }

const zhOf = q => (q.why_zh || '按可见部分，取最朴素的样式补成。').replace(/。$/, '');
/** An animal at the painted moment: its use and what is seen of it, both from the count and with the count's mark. Whether the kind is certain is a line of its own. */
const beastSay = (q, mark) => ({ mark: mark || 'seen', en: `Painted here: ${q.use}. ${q.seen[0].toUpperCase()}${q.seen.slice(1)}.`, zh: `画中可见：${q.use_zh}。${q.seen_zh}。` });
/** What a visitor is told on tapping a figure: what the count says is seen, the guessed role as a reading, then each part. */
export function says(e) {
  const r = e.figure.r, c = e.count, out = []; const src = l => l.length ? ` [${l.join(', ')}]` : '';
  if (r.kind === 'person') out.push({ mark: c.doing_mark || 'seen', en: c.doing.en, zh: c.doing.zh }); else if (r.kind === 'thing') out.push({ mark: 'seen', en: `Painted here: ${c.wheels === 'none' ? '' : c.wheels + '; '}${c.load}.`, zh: `画中可见：${r.name[1]}。${r.seen_zh ? r.seen_zh + '。' : ''}` }); else out.push(beastSay(r.told, c.use_mark)), r.told.doubt && out.push({ ...r.told.doubt });
  if (c.role) out.push({ mark: 'reading', en: `Perhaps: ${c.role.guess}. Why: ${c.role.why}.`, zh: `可能是：${roleZh(c.role.guess)}（据画面推测）。` });
  const word = { reading: ['a reading', '推定'], uncertain: ['uncertain', '存疑'], documented: ['documented', '有据'] };
  for (const p of r.parts) {
    const w = word[p.rest.mark] || word.reading, why = p.rest.sources ? src(p.rest.sources) : '', en = p.part === 'armR' ? ' (right)' : p.part === 'armL' ? ' (left)' : '', zh = p.part === 'armR' ? '（右）' : p.part === 'armL' ? '（左）' : '';
    if (p.seen) out.push({ mark: 'seen', part: p.part, en: `${p.en}${en}. What the painter does not show of it: ${w[0]}${why || '; ' + lower(p.rest.why)}`, zh: `${p.zh}${zh}。画中未显示的部分：${w[1]}${why || '；' + zhOf(p.rest)}` });
    else out.push({ mark: p.rest.mark, part: p.part, en: `${p.en}${en}: not seen in the painting${why ? ', made by the rule' + why : '; ' + lower(p.rest.why)}`, zh: `${p.zh}${zh}：画中不见，${why ? '据规则补成' + why : zhOf(p.rest)}` });
  }
  if (r.kind === 'thing') return out; const guess = r.sure === 'poor', beast = r.kind === 'animal', size = sizeSay(e); if (size) out.push(size);
  out.push({ mark: guess ? 'uncertain' : 'reading', part: 'pose', en: `The painting does not show every limb. We placed the hidden ones ourselves, to go with what is seen${guess ? '; little of this ' + (beast ? 'animal' : 'person') + ' shows' : ''}. Movement is an addition.`, zh: beast ? `画中没有画出全部肢体。看不见的部分，是我们照看得见的部分摆的${guess ? '；这头牲口露出得很少' : ''}。动作是后加的。` : `画中没有画出全部肢体。看不见的部分，是我们照看得见的部分摆的${guess ? '；此人露出得很少' : ''}。动作是后加的。` });
  return out;
}
/** This one's own painted size beside the size they are built at, to a tenth. Where the feet are hidden the count estimates them, and the line says so. */
function sizeSay(e) {
  const k = e.drawn; if (!k) return null; const hid = e.count.foot_hidden, n = Math.round(k * 10), far = k < .95 && P.localSize(...e.figure.r.foot) < .95, near = k > 1.05 && P.localSize(...e.figure.r.foot) > 1.05;
  const en = n === 10 ? 'Painted at about the same size as it is built here' : n < 10 ? `Painted at about ${n} tenths of the size it is built here` : n < 20 ? `Painted about ${n - 10} ${n === 11 ? 'part' : 'parts'} in ten larger than it is built here` : `Painted at about ${k.toFixed(1)} times the size it is built here`;
  const zh = n === 10 ? '画中的大小与这里搭建的差不多' : n < 10 ? `画中的大小约为这里搭建的十分之${ZH[n]}` : n < 20 ? `画中的比这里搭建的约大十分之${ZH[n - 10]}` : `画中的大小约为这里搭建的${k.toFixed(1)}倍`, animal = e.figure.r.kind === 'animal';
  return { mark: hid ? 'uncertain' : 'reading', en: `${animal ? en : en.replace('it is built', 'they are built')}${far ? ': far things are drawn small in this painting' : near ? ': near things are drawn large in this painting' : ''}.${hid ? ' The feet are hidden, so this is an estimate.' : ''}`, zh: `${zh}${far ? '：这幅画里远处的东西画得小' : near ? '：这幅画里近处的东西画得大' : ''}。${hid ? '脚被遮住，所以只是估计。' : ''}` };
}
const ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const lower = s => s[0].toLowerCase() + s.slice(1);

export function addFigures(world, records, census) {
  const crowd = world.figures = new Crowd(world, records, census);
  /** Give a figure something it was not painted with, or take back what was given (null). A pole comes with its loads. */
  Figure.prototype.hold = function (load, { mark = 'uncertain', why = 'Given for the movement; not in the painting.' } = {}) {
    if (load && !THINGS[load.type]) throw new Error('no thing called ' + load.type); if (this.r.loads?.length && !this.first) throw new Error(`${this.id} has a painted load; use setDown and pickUp`);
    this.first ||= this.r; this.firstLoad ??= this.painted.load; const base = this.first, list = [], free = {}, I = this.f.index, chest = this.f.rest[I.chest], L = load?.hand === 'L' ? 'L' : 'R';
    if (load?.type === 'shoulder-pole') {
      const at = this.f.rest[I['arm' + L]], c = [at[0] - chest[0], at[1] + .05 - chest[1], at[2] - chest[2] + .02], end = .56, kind = load.with || 'basket', size = load.size || [.30, .20], drop = load.drop ?? .16; list.push({ type: 'shoulder-pole', on: 'pole', len: [end + .02, end + .02] }, { type: kind, on: 'loadA', size, drop }, { type: kind, on: 'loadB', size, drop });
      free.pole = { rel: c, q: [0, 0, 0, 1] }; free.loadA = { rel: [c[0], c[1], c[2] + end], q: [0, 0, 0, 1] }; free.loadB = { rel: [c[0], c[1], c[2] - end], q: [0, 0, 0, 1] };
    } else if (load?.type === 'pack') list.push({ size: [.24, .34], ...load, on: 'chest' }); else if (load) list.push({ len: [.12, .5], size: [.16, .18], drop: .02, upright: !['stick', 'boat-pole'].includes(load.type), ...load, on: 'held' + L });
    this.r = load ? { ...base, loads: list, parts: [...base.parts, ...list.map(l => ({ part: 'load', type: l.type, seen: false, en: THINGS[l.type][0], zh: THINGS[l.type][1], rest: { mark, why } }))] } : base; this.painted.load = load ? (Object.keys(free).length ? free : this.firstLoad) : this.firstLoad; this.down = null; if (!load) this.first = null;
    if (this.exact || this.doing === 'painted' || this.doing === 'rest') this.play(free.pole ? 'stand-pole' : 'stand'); crowd.remake(this); return this;
  };
  world.clock.add('figures', crowd); return crowd;
}
