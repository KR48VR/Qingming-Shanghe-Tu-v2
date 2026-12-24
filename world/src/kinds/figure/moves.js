/* The movements, as stances and how they change with time. Each is a sum giving, for `s` seconds into it:

     turn   joint angles as in the records (bones.js); a joint left out hangs straight
     at     where the pelvis is over the ground, [x, y, z] in body lengths
     feet   where each foot wants to stand, [across, ahead, turned out in degrees], the right one first; or 'gait'
     hands  { R, L } places the hands reach for, [x, y, z] from the ground under the figure, turned with it
     hold   joints left as the painter put them (a rider's legs)

   Nothing here knows of the painted pose: mover.js starts every movement from it and brings every figure back to it. */
import { ease } from './shape.js';
const { sin, cos, PI } = Math, wave = (s, every, lag = 0) => sin(2 * PI * (s / every + lag));
const STAND = [[-.055, 0, -10], [.055, 0, 10]], STRIDE = a => [[-.06, -a, -14], [.06, a, 6]];
const hang = { armR: [-3, 0, -7], foreR: [-14, 12, 0], armL: [-3, 0, 7], foreL: [-14, -12, 0] };

/** Legs that go: the arms swing against the legs, the trunk leans a little. p: where in the two steps, 0 to 1. */
const going = (f, { lean = 4, swing = 1, arms = {} } = {}) => {
  const p = f.phase, q = 2 * PI * p, k = f.going, a = 20 * swing * k * Math.min(1.25, .6 + f.pace);
  return { at: [.010 * sin(q) * k, .512 - .010 * k + .006 * cos(2 * q) * k, .012 * k], feet: 'gait',
    turn: { pelvis: [2, 5 * sin(q) * k, 1.5 * sin(q) * k], spine: [lean * .4 * k, -4 * sin(q) * k, -1 * sin(q) * k], chest: [lean * .6 * k, -5 * sin(q) * k, 0], neck: [4 - lean * .4 * k, 2 * sin(q) * k, 0], head: [0, 2 * sin(q) * k, 0],
      armR: [-2 - a * sin(q), 0, -6], foreR: [-16 - 10 * k - 8 * k * sin(q), 14, 0], armL: [-2 + a * sin(q), 0, 6], foreL: [-16 - 10 * k + 8 * k * sin(q), -14, 0], ...arms } };
};

export const MOVES = {
  /** Standing easy: weight goes slowly from one leg to the other. */
  stand: (f, s) => { const w = wave(s, 9.3) * ease(0, 2, s); return { at: [.012 * w, .516, 0], feet: STAND, turn: { ...hang, pelvis: [0, 0, 1.6 * w], spine: [1, 0, -1.6 * w], chest: [2 + .6 * wave(s, 4.1), 1.5 * w, -.6 * w], neck: [3, 0, 0], head: [2, 5 * wave(s, 13.7), 0] } }; },
  walk: f => going(f),
  'walk-pole': (f, s, o) => ({ ...going(f, { lean: 7, swing: .7, arms: { [o.hand === 'L' ? 'armL' : 'armR']: [-70, 0, o.hand === 'L' ? 12 : -12], [o.hand === 'L' ? 'foreL' : 'foreR']: [-95, 0, 0] } }), hands: { [o.hand || 'R']: 'pole' } }),
  'walk-pack': f => going(f, { lean: 15, swing: .5, arms: { armR: [-28, 0, -6], foreR: [-118, 30, 0], armL: [-28, 0, 6], foreL: [-118, -30, 0] } }),
  'walk-chair': f => { const g = going(f, { lean: 21, swing: 0, arms: { armR: [4, 0, -11], foreR: [-16, 0, 0], armL: [4, 0, 11], foreL: [-16, 0, 0] } }); g.turn.neck = [-5, 0, 0]; g.turn.head = [-9, 0, 0]; for (const n of ['spine', 'chest', 'pelvis']) g.turn[n] = [g.turn[n][0], 0, 0]; return g; },      // the shoulders stay level and square under the poles; the hands go to them: Figure.holdPoles
  'walk-barrow': f => { const g = going(f, { lean: 24, swing: 0, arms: { armR: [-26, 0, -14], foreR: [-16, 0, 0], armL: [-26, 0, 14], foreL: [-16, 0, 0] } }); g.at[1] -= .035; g.at[2] -= .02; g.hands = { R: [-.17, .50, .24], L: [.17, .50, .24] }; g.elbow = [.5, -.2, -.9]; return g; },
  'walk-pull': f => { const g = going(f, { lean: 26, swing: 0, arms: { armR: [10, 0, -10], foreR: [-38, 0, 0], armL: [-34, 0, 8], foreL: [-96, -40, 0] } }); g.at[1] -= .04; return g; },
  'walk-lead': f => going(f, { swing: .8, arms: { armR: [14, 0, -24], foreR: [-46, -20, 0] } }),
  /** With a pole on the shoulder: standing, and going down by `by` body lengths till its loads touch the ground. */
  'stand-pole': (f, s, o) => { const m = MOVES.stand(f, s, o), L = o.hand === 'L' ? 'L' : 'R'; m.turn['arm' + L] = [-70, 0, L === 'L' ? 12 : -12]; m.turn['fore' + L] = [-95, 0, 0]; m.hands = { [L]: 'pole' }; m.turn.spine[0] += 2; m.turn.chest[0] += 3; return m; },
  lower: (f, s, o) => { const d = Math.min(.36, o.by ?? .3), m = MOVES['stand-pole'](f, s, o); m.at = [0, .516 - d, -.05 * d / .3]; m.feet = [[-.075, -.02, -20], [.075, .04, 20]]; m.turn.pelvis = [6, 0, 0]; return m; },
  /** Forearms on a rail in front, looking down over it. rail: its height, reach: how far ahead, in body lengths. */
  lean: (f, s, o) => { const h = o.rail ?? .52, z = o.reach ?? .27, w = wave(s, 11) * ease(0, 2, s); return { at: [.008 * w, .500, -.045], feet: [[-.06, -.05, -10], [.06, .02, 10]], hands: { R: [-.05, h + .035, z], L: [.07, h + .035, z - .02] }, elbow: [.9, .35, -.1], turn: { pelvis: [15, 0, w], spine: [19, 0, -w], chest: [20, 2 * w, 0], neck: [6, 0, 0], head: [12 + 3 * wave(s, 7.3), 9 * wave(s, 17), 0], armR: [-62, 0, -18], foreR: [-60, 60, 0], armL: [-62, 0, 18], foreL: [-60, -60, 0] } }; },
  /** seat: height of the seat in body lengths. */
  sit: (f, s, o) => { const h = (o.seat ?? .27) + .035; return { at: [0, h, -.02], feet: [[-.075, .235, -12], [.075, .235, 12]], turn: { pelvis: [-4, 0, 0], spine: [6, 0, 0], chest: [8 + .7 * wave(s, 4.3), 1.2 * wave(s, 12), 0], neck: [6, 0, 0], head: [2, 6 * wave(s, 15), 0], armR: [-28, 0, -10], foreR: [-62, 28, 0], armL: [-28, 0, 10], foreL: [-62, -28, 0] } }; },
  squat: (f, s) => ({ at: [0, .165, -.075], feet: [[-.085, .03, -22], [.085, .03, 22]], turn: { pelvis: [22, 0, 0], spine: [22, 0, 0], chest: [18 + .7 * wave(s, 4.3), 0, 0], neck: [-10, 0, 0], head: [-12, 6 * wave(s, 14), 0], armR: [-46, 0, -14], foreR: [-52, 34, 0], armL: [-46, 0, 14], foreL: [-52, -34, 0] } }),
  /** Bent over something low, the hands at work. low: the height of the work. */
  bend: (f, s, o) => { const h = o.low ?? .30, k = ease(0, 1.5, s); return { at: [0, .47, -.085], feet: [[-.075, -.02, -12], [.075, .05, 12]], hands: { R: [-.06 + .025 * wave(s, 1.9) * k, h + .02 * wave(s, 1.9, .25) * k, .30], L: [.07 - .02 * wave(s, 1.9) * k, h + .015 * wave(s, 1.9, .6) * k, .31] }, elbow: [.5, -.1, -.6], turn: { pelvis: [32, 0, 0], spine: [26, 0, 0], chest: [22 + 2 * wave(s, 1.9) * k, 0, 0], neck: [-4, 0, 0], head: [-2, 0, 0], armR: [-60, 0, -8], foreR: [-20, 0, 0], armL: [-60, 0, 8], foreL: [-20, 0, 0] } }; },
  /** Hauling on a rope that comes from ahead: lean back, draw in, hold. */
  pull: (f, s) => { const c = s / 2.6 % 1, d = (c < .55 ? ease(0, .55, c) : 1 - ease(.55, 1, c)) * ease(0, 1, s); return { at: [0, .455 - .012 * d, -.10 - .07 * d], feet: [[-.075, .15, -8], [.085, -.10, 34]], hands: { R: [-.03, .60, .30 - .16 * d], L: [.03, .575, .22 - .16 * d] }, elbow: [.7, -.5, -.6], turn: { pelvis: [2 - 9 * d, 14, 0], spine: [8 - 12 * d, 5 * d, 0], chest: [10 - 9 * d, 7 * d, 0], neck: [4, -8, 0], head: [0, -12, 0], armR: [-55, 0, -8], foreR: [-50, 10, 0], armL: [-50, 0, 8], foreL: [-70, -10, 0] } }; },
  /** Leaning on a long pole set in the ground or the water ahead. */
  push: (f, s) => { const c = s / 3.4 % 1, d = (c < .6 ? ease(0, .6, c) : 1 - ease(.6, 1, c)) * ease(0, 1, s); return { at: [0, .455 - .02 * d, .03 + .075 * d], feet: STRIDE(.13), hands: { R: [-.05, .74 - .03 * d, .20 + .05 * d], L: [.04, .60 - .05 * d, .25 + .08 * d] }, elbow: [.7, -.6, -.4], pole: 'hands', turn: { pelvis: [14 + 8 * d, -8, 0], spine: [12 + 6 * d, 0, 0], chest: [12 + 4 * d, 0, 0], neck: [-6, 0, 0], head: [-8, 0, 0], armR: [-70, 0, -10], foreR: [-75, 10, 0], armL: [-60, 0, 10], foreL: [-50, -10, 0] } }; },
  /** In the saddle: legs as painted or hanging, the body gives with the step. */
  ride: (f, s) => { const k = f.mount?.going || 0, p = 2 * PI * (f.mount?.phase || 0); return { at: f.r.rides ? null : [0, .07, 0], feet: 'hang', turn: { pelvis: [-3 + 2.5 * sin(2 * p) * k, 0, 2 * sin(p) * k], spine: [4 - 2 * sin(2 * p) * k, 0, -2 * sin(p) * k], chest: [5, 0, 0], neck: [3, 0, 0], head: [1, 7 * wave(s, 16), 0], armR: [-24, 0, -7], foreR: [-66, 34, 0], armL: [-24, 0, 7], foreL: [-66, -34, 0], thighR: [-62, -18, -30], shinR: [62, 0, 0], footR: [-6, 0, 0], thighL: [-62, 18, 30], shinL: [62, 0, 0], footL: [-6, 0, 0] } }; },
  lead: (f, s) => ({ ...MOVES.stand(f, s), hands: { R: [-.17, .56, .10] }, elbow: [.4, -.7, -.6] }),
  call: (f, s) => { const d = ease(0, .6, s), w = wave(s, 1.5) * d; return { at: [0, .512, .01], feet: [[-.06, -.03, -10], [.06, .05, 8]], turn: { ...hang, spine: [-3, 0, 0], chest: [-4, 6, 0], neck: [-2, 0, 0], head: [-10, 0, 0], armR: [-138 + 5 * w, 0, -26 + 8 * w], foreR: [-28 - 12 * w, 10, 0] } }; },
  point: (f, s) => ({ at: [0, .514, 0], feet: [[-.06, -.03, -10], [.06, .05, 8]], turn: { ...hang, spine: [1, 6, 0], chest: [2, 10, 0], neck: [2, -4, 0], head: [2, -8, 0], armR: [-84 + 1.5 * wave(s, 3), 0, -6], foreR: [-6, 0, 0], armL: [4, 0, 9], foreL: [-34, -20, 0] } }),
};
/** The same for animals: stand and walk. A loaded one goes lower in the head and shorter in the step. */
export const BEAST_MOVES = {
  stand: (f, s) => { const k = ease(0, 2, s); return { at: [0, .82, -.42], feet: [[-.10, .34], [.10, .30], [-.10, -.50], [.10, -.46]], turn: { neck: [16 + 2.5 * wave(s, 9) * k, 3 * wave(s, 15) * k, 0], head: [2, 2 * wave(s, 7) * k, 0], tail: [4, 9 * wave(s, 2.7) * k * (.4 + .6 * Math.abs(wave(s, 17))), 0], tailEnd: [6, 0, 6 * wave(s, 2.7, -.1) * k] } }; },
  walk: (f, s, o) => { const q = 2 * PI * f.phase, k = f.going, low = o.loaded ? 1 : 0; return { at: [.008 * sin(q) * k, .812 + .006 * cos(2 * q) * k - .01 * low, -.42], feet: 'gait', turn: { pelvis: [1.2 * sin(2 * q) * k, 1.5 * sin(q) * k, 1.5 * sin(q) * k], chest: [-1.6 * sin(2 * q) * k, -3 * sin(q) * k, -2 * sin(q) * k], neck: [14 + 14 * low + 4 * sin(2 * q + .8) * k, 1.5 * sin(q) * k, 0], head: [2 - 2 * sin(2 * q + .5) * k, 0, 0], tail: [6 + 3 * sin(2 * q) * k, 5 * sin(q) * k, 0], tailEnd: [4, 0, 4 * sin(q - .6) * k] } }; },
  'walk-loaded': (f, s, o) => BEAST_MOVES.walk(f, s, { ...o, loaded: true }),
};
/** How a foot stands under each movement that goes along: width between the feet, and how much of the round it is on the ground. */
export const GAIT = { person: { wide: .046, down: .62, order: [0, .5], step: v => .20 + .30 * v, lift: .050 }, beast: { wide: .10, down: .66, order: [.75, .25, .5, 0], step: v => .22 + .22 * v, lift: .075 } };
/** Which going a carried thing asks for. */
export const goingWith = r => { const t = (r.loads || []).map(l => l.type || l); if (r.kind === 'animal') return t.some(l => l === 'sacks' || l === 'sack-across') ? 'walk-loaded' : 'walk'; return t.includes('shoulder-pole') ? 'walk-pole' : t.includes('pack') ? 'walk-pack' : 'walk'; };
