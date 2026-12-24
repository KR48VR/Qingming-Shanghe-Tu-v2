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

/* small life: every `gap` seconds or so one little thing, drawn by number: 0 nothing, 1 to 4; `k` is how far into it we are, 0 to 1 and back */
const draw = n => { let t = Math.imul(n ^ 0x9E37, 0x5bd1e995); t ^= t >>> 13; t = Math.imul(t, 0x5bd1e995); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
const small = (s, q, gap, f = {}) => { const i = Math.floor(s / gap), u = s - i * gap, n = Math.floor(draw(i * 31 + Math.floor(q * 9973)) * 5), last = Math.min(gap - .4, 3.4), k = ease(.1, 1.1, u) * (1 - ease(last - 1.1, last, u)); f.brisk = k > .002 && n > 0 && (k < .998 || n === 3); return { n, k }; };
/* where the head and shoulders are turned: to one side or the other, and there for a while. (f.brisk, f.turns: a hand or the head is on its way, so life.js steps this figure more often.) */
const LOOKS = [-.9, .1, .8, -.45, .4];      // never twice the same way
const side = (s, q, gap, f = {}) => { const at = i => { const v = draw(i * 17 + 5 + Math.floor(q * 7919)); return LOOKS[(2 * i + Math.floor(2 * v) + Math.floor(q * 5)) % 5] * (.8 + .4 * v); }, i = Math.floor(s / gap), u = s - i * gap; f.turns = u > gap - 1.6; return at(i) + (at(i + 1) - at(i)) * ease(gap - 1.6, gap, u); };
/* how far the trunk must come down, in degrees at the shoulders, for the hands to reach a place h up and z ahead, the pelvis at `at(d)` = [height, place ahead]; the least from `lo` that does. An arm is .30 long, and the shoulders are .275 over the pelvis. */
const down = (o, h, z, lo, hi, at) => { if (o.d !== undefined) return o.d; for (let d = lo; ; d += 2) { const [y, x] = at(d), a = .70 * d * PI / 180; if (d >= hi || Math.hypot(y + .275 * cos(a) - h, x + .275 * sin(a) - z) < .288) return o.d = d; } };
/* ways of keeping the arms when standing at ease, as angles, and where the hands then are: 1 together at the waist, in the sleeves, 2 behind the back, 3 one on the hip, 4 folded */
const ARMS = { 1: { armR: [-16, 1, -3], foreR: [-47, -2, 41], armL: [-19, -2, 4], foreL: [-51, 5, -43] }, 2: { armR: [26, -4, -7], foreR: [-28, 5, 47], armL: [25, 2, 3], foreL: [-20, -10, -31] }, 3: { armL: [-5, -1, 38], foreL: [-45, 19, -83] }, 4: { armR: [-38, 0, 6], foreR: [-104, 62, 0], armL: [-34, 0, -4], foreL: [-100, -62, 0] } };
const HANDS = { 1: { R: [-.018, .575, .135], L: [.022, .588, .148] }, 2: { R: [-.020, .545, -.085], L: [.030, .530, -.100] }, 3: { L: [.105, .575, .065] }, 4: { R: [.035, .731, .122], L: [-.033, .712, .126] } };
/* one hand leaves what it was doing for another place, by k */
const hand = (m, s, to, k, from) => { if (!k) return; const w = m.hands?.[s]; if (!w) { m.hands = { ...m.hands }; const rest = from?.[s] || (s === 'R' ? [-.127, .492, .036] : [.127, .492, .036]); m.hands[s] = rest.map((v, i) => v + (to[i] - v) * k); return; } m.hands[s] = w.map((v, i) => v + (to[i] - v) * k); };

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

  /* ---- staying put, with a little life. All of these take o.seed (0 to 1), so that no two keep time together ---- */
  /** Standing at ease. o.v: how the arms are kept: 0 hanging, 1 hands together in the sleeves, 2 behind the back, 3 one hand at the belt, 4 arms folded, 5 where o.hands says { R, L }: things in the hands stay where they were held. */
  easy: (f, s, o) => {
    const q = o.seed ?? .5, k = ease(0, 2, s), w = wave(s, 10.5 + 5 * q, q) * k, g = small(s, q, 7.5 + 4 * q, f), v = o.v ?? 0, look = side(s, q, 7 + 5 * q, f) * k, nod = wave(s, 5.3 + 2 * q, q) * k, m = { at: [.016 * w, .515, 0], feet: [[-.058, -.012 + .02 * q, -12], [.058, .012 - .02 * q, 14]], elbow: [.6, -.7, -.35],
      turn: { ...hang, pelvis: [0, 2 * w + 4 * look, 2.4 * w], spine: [1, 4 * look, -2.4 * w], chest: [2 + .6 * wave(s, 4.1), 8 * look, -.8 * w], neck: [3, 8 * look, 0], head: [2 + 3 * nod, 22 * look, 1.5 * w] } };
    if (ARMS[v]) Object.assign(m.turn, ARMS[v]); else if (o.hands) { m.hands = {}; for (const n in o.hands) m.hands[n] = [o.hands[n][0], o.hands[n][1] + .004 * nod, o.hands[n][2]]; }
    if (o.hands?.R && g.n !== 2 || o.hands?.L && g.n === 2) return m; if (g.n === 1) hand(m, 'R', [-.03, .845, .115], g.k, HANDS[v]); else if (g.n === 2) hand(m, 'L', [.05, .60, .16], g.k, HANDS[v]); else if (g.n === 3) hand(m, 'R', [-.12, .66 + .03 * wave(s, 1.7) * g.k, .24], g.k * .9, HANDS[v]); else if (g.n === 4) hand(m, 'R', [-.045, .975, .03], g.k, HANDS[v]); return m;
  },
  /** At a rail: a forearm or both on it. rail: its height, reach: how far ahead, tilt: how much it rises toward the left, all in body lengths. Now and then a hand points, or the body comes up and the head turns to a neighbour. */
  'at-rail': (f, s, o) => {
    const q = o.seed ?? .5, h = o.rail ?? .56, z = o.reach ?? .26, T = o.tilt || 0, k = ease(0, 2, s), w = wave(s, 11 + 5 * q, q) * k, g = small(s, q, 10 + 5 * q, f), look = side(s, q, 8 + 5 * q, f) * k, up = g.n === 2 ? g.k : 0, low = Math.max(0, .60 - h), way = Math.floor(q * 97) % 5, d = down(o, h - .004, z + .005, [18, 8, 10, 30, 24][way], 70, () => [.505 - .3 * low, -.05 - .25 * low]) - 6 * up, x = .10;
    const m = { at: [.012 * w, .505 - .3 * low, -.05 - .25 * low], feet: [[-.062, -.06 - .1 * low, -12], [.062, .01, 12]], hands: { R: [-x + .05, h - T * (x - .05) - .004, z + .005], L: [x - .035, h + T * (x - .035) - .004, z - .01] }, elbow: [1, -.55, -.15], turn: { pelvis: [.24 * d, 2 * w, w], spine: [.36 * d, 2 * look, -w], chest: [.40 * d, 5 * look, 0], neck: [2, 9 * look, 0], head: [10 - 6 * up + 3 * wave(s, 7.3, q) * k, 24 * look, 0], armR: [-55, 0, -14], foreR: [-60, 40, 0], armL: [-55, 0, 14], foreL: [-60, -40, 0] } };
    if (way === 1) m.hands.L = [.125, .50, .03]; else if (way === 2) m.hands.R = [-.125, .50, .03];      // one arm on the rail, the other hanging
    if (g.n === 1 && way !== 1) hand(m, 'R', [-.10, .74 + .01 * wave(s, 2.1), z + .19], g.k); else if (g.n === 3 && way !== 2) hand(m, 'L', [.03, .80, z - .06], g.k); return m;
  },
  /** Seated: seat: its height under the hips; table: { h, z } the height and distance of what is before them, or none; at: 'eat', 'talk', 'work' or 'rest'; hang: the legs hang over an edge; foot: how much higher the floor is at the feet than under a seat that is one's own. */
  seated: (f, s, o) => {
    const q = o.seed ?? .5, h = (o.seat ?? .27) + .105, t = o.table, k = ease(0, 2, s), w = wave(s, 12 + 5 * q, q) * k, look = side(s, q, 8 + 5 * q, f) * k, g = small(s, q, o.at === 'eat' ? 6.5 + 2 * q : 7 + 4 * q, f), fz = Math.min(.24, .13 + .35 * Math.max(0, h - .28)), hy = t ? t.h + .022 : h + .075, hz = t ? Math.min(.33, t.z) : .17, on = t ? .9 : 1, d = t ? down(o, hy, hz, 12, 26, () => [h, -.02]) : 12;
    const m = { at: [.006 * w, h, -.02], feet: [[-.075, fz + .10, -12], [.075, fz + .08 + .03 * q, 14]], hands: { R: [-.075 * on, hy, hz], L: [.085 * on, hy, hz - .015] }, elbow: [.75, -.7, -.3], turn: { pelvis: [-3 + .2 * (d - 12), w, 0], spine: [5 + .4 * (d - 12), 2 * look, -w], chest: [7 + .7 * wave(s, 4.3) + .4 * (d - 12), 7 * look, 0], neck: [5, 9 * look, 0], head: [3 + 3 * wave(s, 6.1, q) * k, 22 * look, 0], armR: [-28, 0, -10], foreR: [-62, 28, 0], armL: [-28, 0, 10], foreL: [-62, -28, 0] } };
    if (o.foot !== undefined) {      // on a seat of one's own: the hips never leave it, and the legs are bent so that the feet come down on the floor, which lies `foot` higher (or lower) there than under the seat
      const y = h - .062 - o.foot, ahead = Math.min(fz + .11, Math.sqrt(Math.max(.0025, .452 ** 2 - y * y))), D = Math.min(.452, Math.hypot(y, ahead)), A = 180 / PI, bend = Math.acos((.228 ** 2 + D * D - .23 ** 2) / (2 * .228 * D)) * A, knee = 180 - Math.acos((.228 ** 2 + .23 ** 2 - D * D) / (2 * .228 * .23)) * A, thigh = Math.atan2(ahead, y) * A + bend, tip = m.turn.pelvis[0];
      m.feet = 'hang'; for (const [n, x] of [['R', -1], ['L', 1]]) Object.assign(m.turn, { ['thigh' + n]: [-thigh - tip, 5 * x, 4 * x], ['shin' + n]: [knee, 0, -2 * x], ['foot' + n]: [thigh - knee, 6 * x, 0] });
    } else if (o.hang) { m.feet = 'hang'; const l = 4 * wave(s, 3.7, q) * k; Object.assign(m.turn, { thighR: [-84, -6, -5], shinR: [76 + l, 0, 0], footR: [8, 0, 0], thighL: [-82, 6, 5], shinL: [72 - l, 0, 0], footL: [8, 0, 0] }); } if (o.at === 'eat') { hand(m, 'R', [-.03, h + .315, .115], g.n ? g.k : 0); m.turn.head[0] += 7 * (g.n ? g.k : 0); } else if (o.at === 'work') { m.hands.R[0] += .05 * wave(s, 2.3, q) * k; m.hands.R[2] += .025 * wave(s, 2.3, q + .3) * k; m.hands.L[0] -= .03 * wave(s, 3.1, q) * k; m.turn.head[0] += 10; } else if (g.n === 1) hand(m, 'R', [-.13, h + .17 + .03 * wave(s, 1.8) * g.k, .24], g.k); else if (g.n === 2) hand(m, 'L', [.04, h + .30, .11], g.k); return m;
  },
  /** On the ground: hips down, knees up and apart, the hands on the shins or at work. */
  'on-ground': (f, s, o) => {
    const q = o.seed ?? .5, k = ease(0, 2, s), w = wave(s, 12 + 5 * q, q) * k, look = side(s, q, 8 + 5 * q, f) * k, g = small(s, q, 7 + 4 * q, f), y = .105 + (o.up || 0), work = o.at === 'work' ? 1 : 0;
    const m = { at: [.004 * w, y, -.05], feet: [[-.095, .20, -28], [.095, .225, 28]], hands: work ? { R: [-.06 + .05 * wave(s, 2.4, q) * k, (o.low ?? .04) + .03, .30 + .02 * wave(s, 2.4, q + .25) * k], L: [.07 - .03 * wave(s, 3.1, q) * k, (o.low ?? .04) + .03, .31] } : { R: [-.085, .225, .165], L: [.085, .225, .18] }, elbow: [.9, -.3, -.3], turn: { pelvis: [work ? 5 : -1, 0, 0], spine: [work ? 16 : 5, 2 * look, -w], chest: [(work ? 20 : 6) + .7 * wave(s, 4.3), 7 * look, 0], neck: [4, 9 * look, 0], head: [(work ? 8 : 1) + 3 * wave(s, 6.7, q) * k, 20 * look, 0], armR: [-40, 0, -14], foreR: [-40, 20, 0], armL: [-40, 0, 14], foreL: [-40, -20, 0] } };
    if (g.n === 1 && !work) hand(m, 'R', [-.12, .36 + .02 * wave(s, 1.8) * g.k, .25], g.k); else if (g.n === 2) hand(m, 'L', [.04, y + .30, .10], g.k); return m;
  },
  /** Standing at a stall, a table or a cart, the hands busy on it. low: its height, reach: how far ahead. Now and then a look up, and something held out. */
  tend: (f, s, o) => {
    const q = o.seed ?? .5, h = o.low ?? .45, z = o.reach ?? .25, k = ease(0, 1.8, s), a = wave(s, 2.9 + 1.4 * q, q) * k, b = wave(s, 4.1 + q, q + .3) * k, look = side(s, q, 10 + 6 * q, f) * k, g = small(s, q, 8 + 4 * q, f), up = g.n === 1 || g.n === 3 ? g.k : 0, full = down(o, h + .022, z, 6, 84, d => [.505 - .0016 * d, -.012 - .0011 * d]), d = full * (1 - (full > 24 ? .06 : .8) * up), drop = .0016 * d;
    const m = { at: [.008 * wave(s, 8.7, q) * k, .505 - drop, -.012 - d * .0011], feet: [[-.068, -.03, -13], [.068, .03, 13]], hands: { R: [-.055 + .05 * a, h + .012, z + .02 * b], L: [.07 - .04 * b, h + .012, z - .015 + .02 * a] }, elbow: [.7, -.4, -.5], turn: { pelvis: [.24 * d, 0, 0], spine: [.36 * d, 2 * look, 0], chest: [.40 * d + 1.5 * a, 5 * look, 0], neck: [2 - 4 * up, 8 * look, 0], head: [9 - 14 * up, 18 * look, 0], armR: [-45, 0, -8], foreR: [-35, 10, 0], armL: [-45, 0, 8], foreL: [-35, -10, 0] } };
    if (g.n === 1) hand(m, 'R', [-.10, Math.max(h + .12, .58), z + .04], g.k); else if (up && full > 24) hand(m, 'R', [-.05, h + .16, z - .08], up); return m;      // (bent low, one hand stays down)
  },
  /** Giving orders: an arm goes out to point, comes down, and goes out again. */
  order: (f, s, o) => { const q = o.seed ?? .5, m = MOVES.easy(f, s, { ...o, v: 3 }), u = (s + 3 * q) % (7 + 3 * q), k = ease(0, .8, u) * (1 - ease(3.4, 4.4, u)) * ease(0, .6, s); f.brisk = f.brisk || k > 0 && k < 1; if (m.hands) delete m.hands.R; hand(m, 'R', [-.13, .80 + .012 * wave(s, 1.3), .29], k); m.turn.chest[1] += 8 * k; m.turn.head[1] *= 1 - .7 * k; return m; },
  /** Down on the heels, the hands at work on something low, or one set on the floor to steady oneself (at: 'duck'). low: its height. */
  crouch: (f, s, o) => {
    const q = o.seed ?? .5, k = ease(0, 1.6, s), a = wave(s, 2.6 + 1.2 * q, q) * k, look = side(s, q, 11 + 6 * q, f) * k, h = o.low ?? .02, duck = o.at === 'duck', g = small(s, q, 9 + 4 * q, f), one = !duck && h < .14, y = one ? .155 : .175, d = down(o, h + (one ? .055 : .03), .235, one ? 46 : 58, 110, () => [y, -.05]);      // low work: one hand at it, the forearm of the other on the knee, or he goes on all fours
    const m = { at: [0, y, -.05], feet: [[-.085, .02, -20], [.085, .05, 22]], hands: { R: [-.10 + (duck ? 0 : .05 * a), h + .030, .235], L: duck ? [.09, .30, .13] : one ? [.075, .275 + .012 * wave(s, 5.1, q) * k, .215] : [.09 - .03 * a, h + .030, .245] }, elbow: [.9, .1, -.4], turn: { pelvis: [.3 * d, 0, 0], spine: [.35 * d, 2 * look, 0], chest: [.35 * d + .7 * wave(s, 4.3), 5 * look + (one ? 10 : 0), one ? 9 : 0], neck: [duck ? 2 : -14, 7 * look, 0], head: [(duck ? 4 : -8) + 4 * a, 17 * look, 0], armR: [-60, 0, -14], foreR: [-30, 20, 0], armL: [-60, 0, 14], foreL: [-30, -20, 0] } };
    if (!duck && !one && g.n === 1) hand(m, 'L', [.06, .42, .16], g.k); return m;
  },
  /** With the back against a rail or a wall behind: rail: its height or none, back: how far behind the heels it is. */
  'back-rest': (f, s, o) => {
    const q = o.seed ?? .5, k = ease(0, 2, s), w = wave(s, 11 + 5 * q, q) * k, look = side(s, q, 7 + 4 * q, f) * k, g = small(s, q, 8 + 4 * q, f), b = o.back ?? .12, m = { at: [.006 * w, .505, -b + .075], feet: [[-.058, .02, -14], [.058, .05, 14]], elbow: [.9, -.3, -.8], turn: { pelvis: [-3, 0, 0], spine: [-2, 2 * look, 0], chest: [0, 6 * look, 0], neck: [6, 9 * look, 0], head: [4 + 2 * wave(s, 6.3, q) * k, 22 * look, 0], armR: [-38, 0, 6], foreR: [-104, 62, 0], armL: [-34, 0, -4], foreL: [-100, -62, 0] } };
    if (o.rail) m.hands = { R: [-.15, o.rail + .015, -b + .01], L: [.15, o.rail + .015, -b + .01] }; if (g.n === 1) hand(m, 'R', [-.10, .68 + .02 * wave(s, 1.9) * g.k, .20], g.k); return m;
  },
};
/** The same for animals: stand and walk. A loaded one goes lower in the head and shorter in the step. */
export const BEAST_MOVES = {
  stand: (f, s) => { const k = ease(0, 2, s); return { at: [0, .82, -.42], feet: [[-.10, .34], [.10, .30], [-.10, -.50], [.10, -.46]], turn: { neck: [16 + 2.5 * wave(s, 9) * k, 3 * wave(s, 15) * k, 0], head: [2, 2 * wave(s, 7) * k, 0], tail: [4, 9 * wave(s, 2.7) * k * (.4 + .6 * Math.abs(wave(s, 17))), 0], tailEnd: [6, 0, 6 * wave(s, 2.7, -.1) * k] } }; },
  walk: (f, s, o) => { const q = 2 * PI * f.phase, k = f.going, low = o.loaded ? 1 : 0; return { at: [.008 * sin(q) * k, .812 + .006 * cos(2 * q) * k - .01 * low, -.42], feet: 'gait', turn: { pelvis: [1.2 * sin(2 * q) * k, 1.5 * sin(q) * k, 1.5 * sin(q) * k], chest: [-1.6 * sin(2 * q) * k, -3 * sin(q) * k, -2 * sin(q) * k], neck: [14 + 14 * low + 4 * sin(2 * q + .8) * k, 1.5 * sin(q) * k, 0], head: [2 - 2 * sin(2 * q + .5) * k, 0, 0], tail: [6 + 3 * sin(2 * q) * k, 5 * sin(q) * k, 0], tailEnd: [4, 0, 4 * sin(q - .6) * k] } }; },
  /** An animal kept waiting: the head sinks and comes up again, turns to one side and the other, the weight goes from leg to leg, the tail switches. */
  waits: (f, s, o) => { const q = o.seed ?? .5, k = ease(0, 2.5, s), look = side(s, q, 9 + 6 * q, f) * k, g = small(s, q, 11 + 5 * q, f), w = wave(s, 12 + 5 * q, q) * k, low = (g.n === 1 || g.n === 2 ? g.k : 0) * 20 + 5 * wave(s, 23, q) * k, toss = g.n === 3 ? g.k * wave(s, .9) * 5 : 0, flick = g.n === 4 ? 1 : .4; return { at: [.010 * w, .82, -.42], feet: [[-.10, .33 + .03 * q, 0], [.10, .31, 0], [-.10, -.50, 0], [.10, -.45 - .03 * q, 0]], turn: { pelvis: [0, 0, 1.4 * w], chest: [0, 2 * look, -1.2 * w], neck: [17 + low + toss, 13 * look, 0], head: [2 + .3 * low - toss, 10 * look, 0], tail: [4, 13 * wave(s, 2.1, q) * k * flick, 0], tailEnd: [6, 0, 9 * wave(s, 2.1, q - .1) * k * flick] } }; },
  'walk-loaded': (f, s, o) => BEAST_MOVES.walk(f, s, { ...o, loaded: true }),
};
/** How a foot stands under each movement that goes along: width between the feet, and how much of the round it is on the ground. */
export const GAIT = { person: { wide: .046, down: .62, order: [0, .5], step: v => .20 + .30 * v, lift: .050 }, beast: { wide: .10, down: .66, order: [.75, .25, .5, 0], step: v => .22 + .22 * v, lift: .075 } };
/** Which going a carried thing asks for. */
export const goingWith = r => { const t = (r.loads || []).map(l => l.type || l); if (r.kind === 'animal') return t.some(l => l === 'sacks' || l === 'sack-across') ? 'walk-loaded' : 'walk'; return t.includes('shoulder-pole') ? 'walk-pole' : t.includes('pack') ? 'walk-pack' : 'walk'; };
