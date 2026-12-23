/* WHAT HAPPENS NEXT. When time runs on from the painted moment, everyone in the bridge stretch acts for themselves.
   Everything after t = 0 is an interpretation, and each person's card says what each step rests on
   (data/behaviour.json, made by world/checks/make_behaviour.py).

   THE RULES. They are the same for everyone; the scenes come from them and from the cards.
     1  Do the next thing on your card. When it is done, do the one after.
     2  Keep to ground one can walk on, and keep a body's width from others.
     3  Look a few steps ahead. Take the heading that brings you nearest to where you are going, and go no faster than you can stop.
     4  Step aside for riders, chairs, barrows and loaded animals, and for anyone who cannot get past you.
     5  Whoever has waited long squeezes by; whoever still cannot pass looks for another way.
     6  When a chair and a rider come head to head, both stop and their people speak for them. A numbered draw says who waits.
     7  A boat in trouble draws the eye: those whose cards say so come to look. When it is through, each goes back to their day in their own time.
     8  Whoever walks takes the size of the place they stand in, as the painter draws it.
     9  Those who go together stay together: a file keeps its spaces, and its head waits for its tail.
    10  Nobody comes from nowhere or vanishes: whoever leaves walks on along the road into the next stretch.

     walkmap.js  where one can walk, and the way there     boat.js    the boat's passage under the bridge
     people.js   the people, the animals and their cards   life.js    this: the rules, the clock, and what a visitor is told */
import { WalkMap } from './walkmap.js';
import { Passage } from './boat.js';
import { People } from './people.js';

const CALM = { rest: 5, stand: 5, sit: 5, squat: 5, lean: 5, 'stand-pole': 5, pull: 2, push: 2, bend: 2, call: 2, point: 2, lead: 2 };
/** Someone who only breathes, or works slowly on the spot: nothing of theirs moves fast enough to need every step of the clock. */
const calm = f => f.kind !== 'thing' && CALM[f.doing] && f.b >= 1 && !f.job.length && !f.lag && f.sink - f.need < 1e-4 && f.faceTo === null && !f.goal && f.v < 1e-6 && !(f.mount && (f.mount.v > 1e-6 || f.mount.goal || f.mount.doing.startsWith('walk'))) && (f.mount || f.feet.every(q => !q.swing)) ? CALM[f.doing] : 1;

export function addLife(world, data, walk) {
  const crowd = world.figures, boat = new Passage(world), people = new People(world, data, new WalkMap(world, walk), boat); let n = 0;
  /* those who stand still take their steps a few at a time, in turn, so that one step of the clock stays short */
  const list = crowd.list.map(f => ({ f, left: 0 }));
  crowd.step = (dt, t, draw) => { n++; for (let i = 0; i < list.length; i++) { const q = list[i], f = q.f; if (f.exact && f.doing === 'painted' && !f.mount?.moved) { q.left = 0; continue; } q.left++; const every = calm(f); if (every > 1 && (n + i) % every) continue; const k = every > 1 ? q.left : 1; q.left = 0; f.step(dt * k, t, draw); } for (const h of crowd.after || []) h(dt, t); };
  const life = {
    boat, people, speed: 1,
    reset(draw) { n = 0; for (const q of list) q.left = 0; for (const a of people.list) a.f.size = a.size0; people.reset(draw); for (const { t } of people.things) { t.reset(); t.heldBy(...t.by); } crowd.reset(); boat.reset(); },
    step(dt, t, draw) { boat.step(dt, t); people.step(dt, t, draw); },
    state() { return [boat.state(), people.state()]; },
    /** What this person or animal is doing now, what comes next, and what each rests on; then what the painting tells of them. */
    says(e, rest) {
      const id = e.kind === 'figure' ? (e.figure.kind === 'thing' ? e.figure.by.at(-1).id : e.id) : null, a = id && people.byId.get(id);
      if (e.thing?.id === 'bridge-b-03' && world.clock.steps) { const [en, zh] = boat.says(), b = data.because.trouble; return [line({ en, zh, because: 'trouble' }, NOW()), ...rest]; }
      if (!a) return rest; const out = [line(people.now(a), NOW())], next = people.after(a); if (next) out.push(line(next, ['Next: ', '接着：'])); const r = a.c.role; if (world.clock.steps || e.figure.kind === 'thing') out.push({ mark: r.mark, en: `We take them to be ${/^(a|an) /.test(r.en) ? '' : /^[aeiou]/.test(r.en) ? 'an ' : 'a '}${r.en}.`, zh: `我们认为是${r.zh}。` }); return [...out, ...(e.figure.kind === 'thing' ? rest : rest.slice(1))];
    },
  };
  const NOW = () => { const s = Math.round(world.clock.t); return s ? [`Now, ${s} seconds after the painted moment: `, `现在（画中一刻之后 ${s} 秒）：`] : ['At the painted moment: ', '画中的一刻：']; };
  const line = (s, [en, zh]) => { const b = data.because[s.because], src = (b.sources || []).map(q => `${q.id}, ${q.where}`).join('; '); return { mark: b.mark, en: `${en}${s.en}${s.because === 'seen' ? '' : ` Why: ${b.en}`}${src && s.because !== 'seen' ? ` [${src}]` : ''}`, zh: `${zh}${s.zh}${s.because === 'seen' ? '' : `依据：${b.zh}`}${src && s.because !== 'seen' ? `［${src}］` : ''}` }; };
  const before = world.prepare; world.prepare = function (view) { boat.flush(); before.call(world, view); };
  world.clock.add('life', life); world.life = life; return life;
}
