/* PEOPLE AND ANIMALS. This file is the way in; the rest is beside it in figure/.

     figure/bones.js   the skeleton and its sums          figure/body.js, beast.js, things.js   what bodies, dress and loads look like
     figure/moves.js   the movements                      figure/mover.js                       one figure, its feet and its doings
     figure/batch.js   many figures in three draws        figure/crowd.js                       the figures of a stretch in the world

   HOW TO DRIVE A FIGURE (for the builder of behaviour)

     const f = world.figures.byId.get('bridge-p-160');      // the ids are the count's; world.figures.list has them all

     f.play(name, options)       begin a movement; it blends in from whatever the figure is doing
                                 people: stand, walk, walk-pole, walk-pack, walk-chair, walk-barrow, walk-pull, walk-lead, lean, sit,
                                         squat, bend, pull, push, ride, lead, call, point     animals: stand, walk, walk-loaded
                                 'rest' is the painted pose with the smallest life in it; it is what everyone does until told otherwise
                                 options: over (seconds to blend, .7), speed (metres a second), spot: true (walk on the spot),
                                          rail and reach (lean), seat (sit), low (bend), all in body lengths; hand: 'L' (walk-pole)
     f.walkTo({ X, Z }, options) walk straight there, the feet planted as they go, and stand. options: speed; face (a place or degrees);
                                 after (a movement to do there); then(f) called on arriving; move (which way of walking).
                                 It takes the walk that fits the load by itself. It does NOT look for a way round things: give it
                                 the places of a path one after another, and ask world.canStand.
     f.face({ X, Z } | degrees)  turn there on the feet. 0 is toward the painter, 90 to the right of the picture
     f.hold(load, { mark, why }) put a thing in the hands or on the shoulder (figure/things.js has the words); f.hold(null) puts all down.
                                 This makes the batch again (some tens of thousandths of a second): do it seldom
     f.follow(other, { behind, side, move })   go along with another figure or thing: a led donkey, the second bearer
     f.ride(animal)              sit on it and go where it goes (the painted riders do so from the start)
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
import { THINGS } from './figure/things.js';
import { Figure } from './figure/mover.js';

export const name = { en: 'A person', zh: '人物' };
export function draw() { /* drawn by the crowd */ }

/** What a visitor is told on tapping a figure: what the count says is seen, the guessed role as a reading, then each part. */
export function says(e) {
  const r = e.figure.r, c = e.count, out = []; const src = l => l.length ? ` [${l.join(', ')}]` : '';
  if (r.kind === 'person') out.push({ mark: 'seen', en: c.doing.en, zh: c.doing.zh }); else if (r.kind === 'thing') out.push({ mark: 'seen', en: `Painted here: ${c.wheels === 'none' ? '' : c.wheels + '; '}${c.load}.`, zh: `画中可见：${r.name[1]}。` }); else out.push({ mark: 'seen', en: `Painted here: ${c.seen}.`, zh: `画中可见：${r.name[1]}${r.loads.length ? '，带有驮具或鞍具' : ''}。` });
  if (c.role) out.push({ mark: 'reading', en: `Perhaps: ${c.role.guess}. Why: ${c.role.why}.`, zh: `可能是：${roleZh(c.role.guess)}（据画面推测）。` });
  const word = { reading: ['a reading', '推定'], uncertain: ['uncertain', '存疑'], documented: ['documented', '有据'] };
  for (const p of r.parts) {
    const w = word[p.rest.mark] || word.reading, why = p.rest.sources ? src(p.rest.sources) : '', en = p.part === 'armR' ? ' (right)' : p.part === 'armL' ? ' (left)' : '', zh = p.part === 'armR' ? '（右）' : p.part === 'armL' ? '（左）' : '';
    if (p.seen) out.push({ mark: 'seen', part: p.part, en: `${p.en}${en}. What the painter does not show of it: ${w[0]}${why || '; ' + lower(p.rest.why)}`, zh: `${p.zh}${zh}。画中未显示的部分：${w[1]}${why || '，按可见部分补成'}` });
    else out.push({ mark: p.rest.mark, part: p.part, en: `${p.en}${en}: not seen in the painting${why ? ', made by the rule' + why : '; ' + lower(p.rest.why)}`, zh: `${p.zh}${zh}：画中不见，${why ? '据规则补成' + why : '取最朴素的样式补成'}` });
  }
  if (r.kind === 'thing') return out; const guess = r.sure === 'poor'; out.push({ mark: guess ? 'uncertain' : 'reading', part: 'pose', en: `How the hidden limbs are placed is our fit to the painted figure${guess ? ', and little of this one shows' : ''}. Movement is an addition.`, zh: `被遮挡的肢体姿势是我们依画中人物拟合的${guess ? '，此人可见部分很少' : ''}。动作为后加。` });
  return out;
}
const lower = s => s[0].toLowerCase() + s.slice(1);

export function addFigures(world, records, census) {
  const crowd = world.figures = new Crowd(world, records, census);
  /** Put a thing in a figure's hands or on its shoulder. */
  Figure.prototype.hold = function (load, { mark = 'uncertain', why = 'Given for the movement; not in the painting.' } = {}) {
    const r = this.r = { ...this.r }; if (load === null) { r.loads = []; r.parts = r.parts.filter(p => p.part !== 'load'); } else { if (!THINGS[load.type]) throw new Error('no thing called ' + load.type); r.loads = [...(r.loads || []), load]; r.parts = [...r.parts, { part: 'load', type: load.type, seen: false, en: THINGS[load.type][0], zh: THINGS[load.type][1], rest: { mark, why } }]; }
    const now = { X: this.X, Y: this.Y, Z: this.Z, heading: this.heading, pose: this.pose, now: this.now, doing: this.doing, exact: this.exact, feet: this.feet, s: this.s, b: this.b, from: this.from }; crowd.remake(this); Object.assign(this, now, { changed: true }); return this;
  };
  world.clock.add('figures', crowd); return crowd;
}
