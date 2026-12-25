/* Fits every painted person to a pose. In: world/data/sections/bridge/figure-marks.json (the joints of each painted
   figure, marked by eye on the painting at four to eight times its size) and census.json. Out: the poses, as joint
   angles, for make_figures.mjs. It works in the painter's view only: a body length is H dots, a place [X, Y, Z] on the
   body falls at [X * across, -Y + Z * deep] * H from the foot, with both numbers asked of painter.js at that place.

   The fit is a sum of squares made small step by step (Levenberg and Marquardt): the marked joints within about two
   dots where they are seen, the marked depths and facings, feet on the ground, and joints that bend as joints do. */
import fs from 'node:fs'; import path from 'node:path';
import * as P from '../src/painter.js';
import { person as F, beast as FB, place, qTurn, qMul, qInv, qRot, qBetween, qAngles, unit, add, sub, mul, dot, len, RAD, toRecord } from '../src/kinds/figure/bones.js';
const ROOT = path.join(import.meta.dirname, '../..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const I = F.index;

/** How a place's upright, across and toward-the-painter lengths show there, against its upright scale. */
export function view(x, g) {
  const p = P.toGround(x, g), q = P.toPainting(p.X, p.Y, p.Z), e = .2, a = P.toPainting(p.X + e, p.Y, p.Z), b = P.toPainting(p.X, p.Y + e, p.Z), c = P.toPainting(p.X, p.Y, p.Z + e), up = (q[1] - b[1]) / e;
  return { up, across: (a[0] - q[0]) / e / up, deep: (c[1] - q[1]) / e / up };
}
const PARAM = [ // name, start, how freely it moves, least, most   (degrees; `at` in body lengths)
  ['atX', 0, .5], ['atY', .5, .35, .02, .62], ['atZ', 0, .15], ['yaw', 0, 25], ['pelvis.0', 0, 14, -30, 70], ['pelvis.2', 0, 10, -35, 35],
  ['spine.0', 4, 16, -25, 50], ['spine.1', 0, 10, -30, 30], ['spine.2', 0, 9, -28, 28], ['chest.0', 6, 16, -20, 48], ['chest.1', 0, 10, -30, 30], ['chest.2', 0, 9, -28, 28],
  ['neck.0', 8, 16, -30, 48], ['neck.1', 0, 16, -40, 40], ['neck.2', 0, 12, -28, 28], ['head.0', 0, 18, -35, 35], ['head.1', 0, 20, -48, 48], ['head.2', 0, 12, -25, 25],
  ['armR.0', -8, 60, -185, 55], ['armR.2', -10, 45, -150, 35], ['foreR.0', -22, 45, -148, -1], ['foreR.1', 10, 45, -80, 100],
  ['armL.0', -8, 60, -185, 55], ['armL.2', 10, 45, -35, 150], ['foreL.0', -22, 45, -148, -1], ['foreL.1', -10, 45, -100, 80],
  ['thighR.0', -4, 45, -125, 42], ['thighR.1', -8, 14, -50, 30], ['thighR.2', -2, 14, -55, 22], ['shinR.0', 6, 45, .5, 148], ['footR.0', 0, 14, -45, 30],
  ['thighL.0', -4, 45, -125, 42], ['thighL.1', 8, 14, -30, 50], ['thighL.2', 2, 14, -22, 55], ['shinL.0', 6, 45, .5, 148], ['footL.0', 0, 14, -45, 30], ['size', 0, .14],
];
const NAMES = PARAM.map(p => p[0]), N = PARAM.length;
const pose = v => { const turn = {}; for (let i = 3; i < N - 1; i++) { if (NAMES[i] === 'yaw') { (turn.pelvis ||= [0, 0, 0])[1] = v[i]; continue; } const [n, k] = NAMES[i].split('.'); (turn[n] ||= [0, 0, 0])[+k] = v[i]; } return { at: [v[0], v[1], v[2]], q: F.names.map(n => qTurn(turn[n] || [0, 0, 0])) }; };
const JOINT = { neck: 'neck', shR: 'armR', elR: 'foreR', wrR: 'handR', shL: 'armL', elL: 'foreL', wrL: 'handL', hipR: 'thighR', knR: 'shinR', anR: 'footR', hipL: 'thighL', knL: 'shinL', anL: 'footL' };
const BEFORE = { elR: 'shR', wrR: 'elR', elL: 'shL', wrL: 'elL', knR: 'hipR', anR: 'knR', knL: 'hipL', anL: 'knL' };

/* A lean straight toward the painter, or straight away from him, his picture hardly shows: it only makes the trunk look short. A marked distance that is a little
   short, or a foot nobody sees, must not become a bow. So whoever the count has standing or walking is fitted freely first; where that gives more than LEAN degrees (SLANT in the legs) along his line of
   sight, in the trunk or from the feet to the hips, the fit is made again with the trunk held within UPRIGHT of it (STILL, for someone he hardly tilts across either) and the hips over the feet, at the size people have in that place, and what is left over goes to the legs. Not so where the painting does show the
   lean, by a head drawn at or below the line of the shoulders. The lean ACROSS the picture is his, and stays free. */
const LEAN = 14.5, SLANT = 11.5, UPRIGHT = 6, STILL = 2, SHOWN = {
  'bridge-p-030': 'bent over the roof edge: the head is sunk beyond the shoulders', 'bridge-p-058': 'hangs forward from the rail by both arms: the chin is drawn on the chest, below the shoulders',
  'bridge-p-097': 'bent away: only the top of the cap shows above a round back',
  'bridge-p-204': 'a small child who holds on to the robe of the grown-up beside: the hand bears part of the weight' };
/* Seen slanting in the world, with nothing to lean on: these stand plumb, trunk and legs, whichever way the lean went. */
const PLUMB = ['bridge-p-055', 'bridge-p-119', 'bridge-p-145', 'bridge-p-154'];
/* Whose posture the count now gives otherwise, but who are on their own two feet all the same. */
const ON_FEET = ['bridge-p-022', 'bridge-p-037'];
/* Who keeps the height of the free fit, and only stands up: the two heights lie within the reading of his brush, and the crowd's walk was settled with the first (p-113 made 6 cm shorter
   walks slower, and 24 instead of the 25 asked are then on the far part of the bridge after a minute: try_life D2). */
const KEEPS = ['bridge-p-113'];
const away = now => Math.atan2(now.P[I.neck][2] - now.P[I.pelvis][2], now.P[I.neck][1] - now.P[I.pelvis][1]) / RAD;
/** the same from the feet to the hips */
const slant = now => Math.atan2(now.P[I.pelvis][2] - (now.P[I.footR][2] + now.P[I.footL][2]) / 2, now.P[I.pelvis][1]) / RAD;
const whole = now => Math.atan2(Math.hypot(now.P[I.neck][0] - now.P[I.pelvis][0], now.P[I.neck][2] - now.P[I.pelvis][2]), now.P[I.neck][1] - now.P[I.pelvis][1]) / RAD, across = now => Math.atan2(now.P[I.neck][0] - now.P[I.pelvis][0], now.P[I.neck][1] - now.P[I.pelvis][1]) / RAD;
export { SHOWN, away };
export function fitOne(m, e, o = {}) {
  if (e.id === 'bridge-p-129') e = { ...e, posture: 'sitting' };      // the count cannot tell whether this person sits or stands; there is a seat behind the umbrella, and here the person sits on it: a guess
  const f = fitFree(m, e, o); const plumb = PLUMB.includes(e.id); if (!/^(standing|walking)$/.test(e.posture) && !ON_FEET.includes(e.id) || SHOWN[e.id] || !plumb && Math.abs(away(f.now)) <= LEAN && Math.abs(slant(f.now)) <= SLANT) return f;
  return { ...fitFree({ ...m, depth: { ...m.depth, neck: 0 } }, e, { ...o, upright: UPRIGHT, stands: Math.abs(across(f.now)) < 25, faces: f.v[3], plumb, tall: KEEPS.includes(e.id) ? f.v[N - 1] : null }), was: away(f.now) };
}
function fitFree(m, e, { child = false, upright = 0, stands = false, faces = null, plumb = false, tall = null } = {}) {
  const j = m.joints, seat = /^animal:/.test(e.on), seenLow = ['anR', 'anL', 'toR', 'toL'].filter(k => j[k]?.[2]);
  const H0 = 1.6 * view(...e.foot).up * P.localSize(...e.foot) * (child ? .62 : 1); // the painter's size for a grown person standing here
  /* the ground dot: under the middle of the marked feet; a rider's is the seat */
  const sole = [(j.anR[0] + j.anL[0]) / 2, Math.max(...['anR', 'anL'].map(k => j[k][1])) + .042 * H0];
  const g0 = seat ? e.foot : [sole[0], sole[1]], V = view(g0[0], Math.max(4, g0[1]));
  const brim = /round-hat|wide-hat|pointed-hat/.test(m.dress.head); if (brim) m = { ...m, head: { ...m.head, nod: Math.min(18, m.head.nod) } };
  const bulk = m.bulk || 1, headH = m.head.height, nod = (m.head.nod - .5 * Math.atan(V.deep) / RAD) * RAD /* the painter looks down on them by this angle; half of it, or they would all gaze at the sky */, faceF = [Math.sin(m.head.yaw * RAD) * Math.cos(nod), -Math.sin(nod), Math.cos(m.head.yaw * RAD) * Math.cos(nod)], chestF = [Math.sin(m.chest_yaw * RAD), 0, Math.cos(m.chest_yaw * RAD)];
  const sit = /sitting|squatting/.test(e.posture), prior = PARAM.map(p => p[1]), lean = { leaning: [10, 16, 19, 6], bending: [20, 24, 22, 4], squatting: [16, 18, 16, 0], pushing: [12, 14, 14, 0], pulling: [8, 10, 10, 0], 'carrying-pole': [3, 7, 9, 8], 'carrying-back': [6, 12, 12, 6] }[e.posture];
  if (lean) ['pelvis.0', 'spine.0', 'chest.0', 'neck.0'].forEach((n, i) => { prior[NAMES.indexOf(n)] = lean[i]; });
  const start = prior.slice(); start[3] = m.hips_yaw; if (seat) { start[1] = .06; }
  const err = (v, detail) => {
    const H = H0 * Math.exp(v[N - 1]), k = Math.min(1.75, Math.max(.8, headH / H / .146)), now = place(F, pose(v)), r = [], show = p => [g0[0] + p[0] * V.across * H, g0[1] + (-p[1] + p[2] * V.deep) * H];
    const pull = (p, at, s) => { const q = show(p); r.push((q[0] - at[0]) / s, (q[1] - at[1]) / s); return Math.hypot(q[0] - at[0], q[1] - at[1]); };
    const headAt = add(now.P[I.head], qRot(now.Q[I.head], [0, .864 - .872 + .073 * k, 0])), miss = pull(headAt, m.head.at, 1.4);
    for (const [n, b] of Object.entries(JOINT)) if (j[n]) pull(now.P[I[b]], j[n], j[n][2] ? (/hip|sh/.test(n) ? 3.6 : 2.4) : .075 * H);
    for (const x of ['R', 'L']) if (j['to' + x]) pull(add(now.P[I['foot' + x]], qRot(now.Q[I['foot' + x]], [0, -.032, .10])), j['to' + x], j['to' + x][2] ? 3.2 : .11 * H);
    for (const [n, b] of Object.entries(BEFORE)) { const s = m.depth?.[n] ?? 0, a = now.P[I[JOINT[b]]], c = now.P[I[JOINT[n]]], l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]); r.push(s ? Math.min(0, s * (c[2] - a[2]) / l - .5) / .22 : (c[2] - a[2]) / l / .55); }
    { const s = m.depth?.neck ?? 0, d = now.P[I.neck][2] - now.P[I.pelvis][2]; r.push(s ? Math.min(0, s * d - .10) / .05 : d / .14); }
    if (stands) r.push(Math.max(0, whole(now) - 14.6) / .5);      // whom he hardly tilts across either: a person on their own two feet, all in all under 15
    if (upright) r.push(Math.max(0, Math.abs(slant(now)) - 3) / .8);      // and the hips stand over the feet, not before or behind them
    if (faces !== null) r.push((v[3] - faces) / .05);      // which way they face is settled already
    if (plumb) { const m = mul(add(now.P[I.footR], now.P[I.footL]), .5), p = now.P[I.pelvis]; r.push(Math.max(0, whole(now) - 2) / .3, Math.max(0, Math.hypot(p[0] - m[0], p[2] - m[2]) - .018) / .004, Math.min(0, p[1] - .505) / .006); }
    if (upright) r.push(Math.min(0, now.P[I.pelvis][1] - .47) / .008);      // on legs nearly straight: nobody squats to fit
    if (upright) { const a = away(now); r.push(Math.max(0, Math.abs(a) - (stands ? STILL : upright)) / .8, Math.atan2(now.P[I.chest][2] - now.P[I.pelvis][2], now.P[I.chest][1] - now.P[I.pelvis][1]) / RAD / 12); }
    const f = qRot(now.Q[I.head], [0, 0, 1]), up = qRot(now.Q[I.head], [1, 0, 0]), c = qRot(now.Q[I.chest], [0, 0, 1]), cl = Math.hypot(c[0], c[2]) || 1;
    r.push((f[0] - faceF[0]) / .16, (f[1] - faceF[1]) / .15, (f[2] - faceF[2]) / .16, (up[1] + Math.sin((m.head.roll || 0) * RAD) * (Math.cos(m.head.yaw * RAD) >= 0 ? 1 : -1)) / .2, (c[0] / cl - chestF[0]) / .22, (c[2] / cl - chestF[2]) / .22);
    const turnOff = ((v[3] - m.hips_yaw + 540) % 360) - 180; r.push(turnOff / 16);
    { const to = { leaning: .17, bending: .24, 'carrying-back': .10, pulling: .10, pushing: .13 }[e.posture]; if (to) { const h = [Math.sin(v[3] * RAD), 0, Math.cos(v[3] * RAD)], l = dot(sub(now.P[I.neck], now.P[I.pelvis]), h); r.push(Math.min(0, l - to) / .035); } }      // the count says bent: the neck goes well ahead of the hips
    if (!seat) { const y = ['R', 'L'].map(x => { const a = now.P[I['foot' + x]], t = add(a, qRot(now.Q[I['foot' + x]], [0, -.032, .10])); return Math.min(a[1] - .042, t[1] - .010); }), lo = y[0] < y[1] ? 0 : 1; r.push(y[lo] / .006, (y[1 - lo] < 0 ? y[1 - lo] / .006 : y[1 - lo] / (seenLow.length ? .06 : .02)));
      const w = ['R', 'L'].map(x => { const o = qRot(now.Q[I['foot' + x]], [0, 0, 1]); return o[1]; }); r.push(w[0] / .18, w[1] / .18); const mid = (now.P[I.footR][2] + now.P[I.footL][2]) / 2; r.push(mid / .05); if (!sit) r.push((now.P[I.pelvis][2] - mid) / .09, (now.P[I.pelvis][0] - (now.P[I.footR][0] + now.P[I.footL][0]) / 2) / .16); } else r.push((v[0]) / .05, (v[1] - .06) / .02, v[2] / .04);
    if (upright) r.push(tall === null ? v[N - 1] / .04 : (v[N - 1] - tall) / .004);      // no shrinking someone to make them stand
    for (let i = 0; i < N; i++) { const [, , w, a, b] = PARAM[i], s = prior[i]; if (i === 3) continue; r.push((v[i] - (seat && i < 3 ? start[i] : s)) / w * (i < 3 ? .3 : .55)); if (a !== undefined) r.push(v[i] < a ? (v[i] - a) / (i < 3 ? .01 : 4) : v[i] > b ? (v[i] - b) / (i < 3 ? .01 : 4) : 0); }
    return detail ? { r, now, H, k, miss, show } : r;
  };
  const tries = [{}, { 'foreR.0': -80, 'foreL.0': -80, 'armR.0': -40, 'armL.0': -40 }, { 'foreR.1': 60, 'foreL.1': -60, 'foreR.0': -90, 'foreL.0': -90, 'armR.2': -60, 'armL.2': 60 }, { 'armR.0': -110, 'armL.0': -110 }]; if (sit) tries.push(...tries.map(t => ({ ...t, 'thighR.0': -80, 'thighL.0': -80, 'shinR.0': 80, 'shinL.0': 80, atY: .28 })).splice(0, 4));
  let best = null; for (const t of tries) { const v = start.slice(); for (const [n, x] of Object.entries(t)) v[NAMES.indexOf(n)] = x; const o = solve(err, v); if (!best || o.cost < best.cost) best = o; }
  const v = best.v; const d = err(v, true); let yaw = ((v[3] + 540) % 360) - 180;
  return { v, cost: best.cost, H: d.H, head: d.k, miss: d.miss, facing: yaw, ground: g0, now: d.now, view: V, pose: pose(v), bulk };
}
function solve(err, v) {
  let r = err(v), c = r.reduce((s, x) => s + x * x, 0), l = .01; const n = v.length;
  for (let it = 0; it < 70; it++) {
    const Jt = v.map((x, i) => { const h = i < 3 || i === n - 1 ? 1e-4 : .02, w = v.slice(); w[i] += h; return err(w).map((q, k) => (q - r[k]) / h); });
    const A = Jt.map((a, i) => Jt.map((b, k) => k < i ? 0 : a.reduce((s, x, m) => s + x * b[m], 0))), g = Jt.map(a => a.reduce((s, x, m) => s + x * r[m], 0)); for (let i = 0; i < n; i++) for (let k = 0; k < i; k++) A[i][k] = A[k][i];
    let better = false; for (let t = 0; t < 8 && !better; t++) { const M = A.map((a, i) => a.map((x, k) => i === k ? x * (1 + l) + 1e-9 : x)), d = gauss(M, g), w = v.map((x, i) => x - d[i]), q = err(w), e = q.reduce((s, x) => s + x * x, 0); if (e < c) { better = c - e > c * 1e-5; v = w; r = q; c = e; l = Math.max(1e-6, l / 4); if (!better) return { v, cost: c }; } else l *= 5; }
    if (!better) break;
  }
  return { v, cost: c };
}
function gauss(A, b) { const n = b.length; A = A.map((a, i) => [...a, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; if (f) for (let m = i; m <= n; m++) A[k][m] -= f * A[i][m]; } } const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let k = i + 1; k < n; k++) s -= A[i][k] * x[k]; x[i] = s / A[i][i]; } return x; }

export function startView() { P.start(J('world/data/painter.json'), J('world/data/ground.json')); }

/* ---- animals ---- */
const BP = [['atX', 0, .5], ['atY', .82, .10, .5, 1.0], ['atZ', -.42, .3], ['yaw', 0, 14], ['pelvis.0', 0, 7, -20, 20], ['chest.0', 0, 7, -14, 14], ['chest.1', 0, 9, -20, 20], ['neck.0', 10, 32, -45, 100], ['neck.1', 0, 18, -50, 50], ['head.0', 0, 25, -50, 55], ['head.1', 0, 18, -40, 40],
  ...['fr', 'fl', 'hr', 'hl'].flatMap(n => [[n + 'Top.0', 0, 22, -60, 50], [n + 'Knee.0', n[0] === 'f' ? 4 : -2, 24, n[0] === 'f' ? 0 : -45, n[0] === 'f' ? 95 : 30], [n + 'Hoof.0', 0, 14, -30, 40]]), ['tail.0', 0, 20, -70, 25], ['size', 0, .22]];
const BN = BP.map(p => p[0]);
const beastPose = v => { const turn = {}; for (let i = 3; i < BN.length - 1; i++) { if (BN[i] === 'yaw') { (turn.pelvis ||= [0, 0, 0])[1] = v[i]; continue; } const [n, k] = BN[i].split('.'); (turn[n] ||= [0, 0, 0])[+k] = v[i]; } return { at: [v[0], v[1], v[2]], q: FB.names.map(n => qTurn(turn[n] || [0, 0, 0])) }; };
const TALL = { donkey: .66, mule: .74, horse: .86, ox: .8, pig: .45, dog: .4 };
export function fitBeast(m, e) {
  const J = m.joints, IB = FB.index, hoof = ['fr', 'fl', 'hr', 'hl'].map(n => J[n + 'Hoof']), H0 = 1.6 * TALL[e.animal] * view(...e.foot).up * P.localSize(...e.foot);
  const g0 = [hoof.reduce((s, p) => s + p[0], 0) / 4, hoof.reduce((s, p) => s + p[1], 0) / 4], V = view(...g0), start = BP.map(p => p[1]); start[3] = m.yaw; start[0] = -.42 * Math.sin(m.yaw * RAD); start[2] = -.42 * Math.cos(m.yaw * RAD);
  const err = (v, detail) => {
    const H = H0 * Math.exp(v[BN.length - 1]), now = place(FB, beastPose(v)), r = [], at = (b, p) => add(now.P[IB[b]], qRot(now.Q[IB[b]], sub(p, FB.rest[IB[b]]))), show = p => [g0[0] + p[0] * H, g0[1] + (-p[1] + p[2] * V.deep) * H], pull = (p, a, s) => { const q = show(p); r.push((q[0] - a[0]) / s, (q[1] - a[1]) / s); };
    const w = (n, s = 3) => J[n][2] ? s : .16 * H;
    pull(at('chest', [0, 1.02, .30]), J.withers, w('withers')); pull(at('pelvis', [0, 1.02, -.42]), J.rump, w('rump')); pull(at('head', [0, 1.26, .69]), J.poll, w('poll')); pull(at('head', [0, .96, .95]), J.muzzle, w('muzzle')); pull(at('tail', [0, .60, -.68]), J.tail, w('tail', 5));
    const low = []; for (const n of ['fr', 'fl', 'hr', 'hl']) { pull(at(n + 'Top', add(FB.rest[IB[n + 'Top']], [0, -.10, 0])), J[n + 'Top'], w(n + 'Top', 5)); pull(now.P[IB[n + 'Knee']], J[n + 'Knee'], w(n + 'Knee')); const h = at(n + 'Hoof', add(FB.rest[IB[n + 'Hoof']], [0, -.07, .01])); pull(h, J[n + 'Hoof'], w(n + 'Hoof')); low.push(h[1]); }
    const lo = Math.min(...low); r.push(lo / .008, ...low.map(y => (y - lo) / .09), (((v[3] - m.yaw + 540) % 360) - 180) / 14); const mid = add(now.P[IB.pelvis], now.P[IB.chest]); r.push(mid[2] / .2);
    for (let i = 0; i < BP.length; i++) { const [, s, q, a, b] = BP[i]; if (i > 2 && i !== 3) r.push((v[i] - s) / q * .6); if (a !== undefined) r.push(v[i] < a ? (v[i] - a) / (i < 3 ? .02 : 4) : v[i] > b ? (v[i] - b) / (i < 3 ? .02 : 4) : 0); }
    return detail ? { r, now, H, show } : r;
  };
  let best = null; for (const t of [0, 40, 80]) { const v = start.slice(); v[BN.indexOf('neck.0')] = t; const o = solve(err, v); if (!best || o.cost < best.cost) best = o; }
  const d = err(best.v, true); return { v: best.v, cost: best.cost, H: d.H, head: 1, facing: ((best.v[3] + 540) % 360) - 180, ground: g0, now: d.now, view: V, pose: beastPose(best.v), show: d.show };
}

/* ---- what they carry, laid out from the marked ends and boxes ---- */
function carried(m, f) {
  const H = f.H, D = f.view.deep, g = f.ground, loads = [], left = [], carry = {}, turn = {}, at3 = ([u, v], Z) => [(u - g[0]) / H, -(v - g[1]) / H + Z * D, Z], front = [Math.sin(f.facing * RAD), 0, Math.cos(f.facing * RAD)], home = p => qRot(qTurn([0, -f.facing, 0]), p), r3 = p => p.map(v => +v.toFixed(4)), all = m.setDown ? [] : m.loads || []; if (m.setDown) left.push({ type: 'shoulder-pole', why: 'Looked at again at six times its size: the pole lies in the ropes of a load that stands on the ground, his arm is laid over it, and no pole shows beyond his body. It is set down beside him, not carried (bridge-o-34).' });
  const pole = all.find(l => l.type === 'shoulder-pole'); let ends = null;
  if (pole) {
    const side = /L$/.test(pole.held_by) ? 'L' : 'R', S = add(f.now.P[I['arm' + side]], [0, .050, 0]), low = m.dress && pole.held_by === 'L' ? f.now.P[I['hand' + side]] : S;
    const zOf = p => Math.max(-.62, Math.min(.62, ((p[1] - g[1]) / H + low[1]) / D)); let a = at3(pole.from, zOf(pole.from)), b = at3(pole.to, zOf(pole.to)); if (dot(sub(b, a), front) < 0) [a, b] = [b, a];
    let d = unit(sub(b, a)); const c = add(a, mul(d, dot(sub(low, a), d))); let back = dot(sub(c, a), d), ahead = dot(sub(b, c), d); if (back < .30) back = Math.max(.30, Math.min(ahead, .60)); if (ahead < .30) ahead = Math.max(.30, Math.min(back, .60)); back = Math.min(back, .85); ahead = Math.min(ahead, .85);
    loads.push({ type: 'shoulder-pole', on: 'pole', len: [+back.toFixed(3), +ahead.toFixed(3)] }); const hd = home(d); carry.pole = { at: r3(home(c)), turn: qAngles(qBetween([0, 0, 1], hd)).map(v => +v.toFixed(2)) };
    ends = { A: add(c, mul(d, ahead - .02)), B: add(c, mul(d, -back + .02)) };
  }
  for (const l of all) {
    if (l === pole) continue; if (m.withBridge && l.type === 'rope') { left.push({ type: 'rope', why: 'made with the bridge, from which it hangs' }); continue; } const hand = { R: 'R', L: 'L', both: 'R', shoulderR: 'R', shoulderL: 'L' }[l.held_by], w = l.box && (l.box[2] - l.box[0]) / H, h = l.box && (l.box[3] - l.box[1]) / H;
    if (l.type === 'chair-pole') { left.push({ type: l.type, why: 'drawn once, with the sedan chair (bridge-v-02), which both bearers share' }); continue; }
    if (l.type === 'pack' || l.held_by === 'back') { loads.push({ type: 'pack', on: 'chest', size: [+w.toFixed(3), +h.toFixed(3)], at: [0, +(.80 + Math.max(0, h * .5 - .14)).toFixed(3), -.13] }); continue; }
    if (ends && l.box && !['stick'].includes(l.type) && l.held_by !== 'L') {
      const mid = (l.box[0] + l.box[2]) / 2, x = k => g[0] + ends[k][0] * H, k = carry.loadA ? 'B' : carry.loadB ? 'A' : Math.abs(mid - x('A')) < Math.abs(mid - x('B')) ? 'A' : 'B'; if (carry['load' + k]) { left.push({ type: l.type, why: 'a third thing on the same pole; two are drawn' }); continue; }
      const top = g[1] + (-ends[k][1] + ends[k][2] * D) * H, whole = Math.max(.10, (l.box[3] - top) / H), size = [Math.max(.07, w), Math.max(.06, Math.min(whole, l.type === 'tray' ? .09 : l.type === 'basket' ? w * .66 : l.type === 'sack' || l.type === 'bundle' ? Math.max(h, .1) : w * .95))];
      loads.push({ type: l.type, on: 'load' + k, size: size.map(v => +v.toFixed(3)), drop: +Math.max(.01, whole - size[1]).toFixed(3) }); carry['load' + k] = { at: r3(home(ends[k])), turn: [0, 0, 0] }; continue;
    }
    if (!hand) { left.push({ type: l.type, why: 'painted near this person but held by no one: ' + (l.note || 'no hand on it') }); continue; }
    const held = 'held' + hand, HP = f.now.P[I[held]], HQ = f.now.Q[I['hand' + hand]];
    if (l.from && l.to && !['rope', 'bundle'].includes(l.type)) { const a = at3(l.from, HP[2]), b = at3(l.to, HP[2]), d = unit(sub(b, a)), t = dot(sub(HP, a), d); loads.push({ type: l.type, on: held, len: [+Math.max(.03, t).toFixed(3), +Math.max(.06, len(sub(b, a)) - t).toFixed(3)] }); turn[held] = qAngles(qMul(qInv(HQ), qBetween([0, 0, 1], d))).map(v => +v.toFixed(2)); continue; }
    const up = qAngles(qMul(qInv(HQ), qTurn([0, f.facing, 0]))).map(v => +v.toFixed(2));
    if (l.type === 'rope') { loads.push({ type: 'rope', on: held, drop: +((l.to[1] - l.from[1]) / H).toFixed(3), curl: /curl/.test(l.note), upright: true }); turn[held] = up; continue; }
    if (l.held_by === 'both') { const mid = at3([(l.box[0] + l.box[2]) / 2, (l.box[1] + l.box[3]) / 2], (f.now.P[I.heldR][2] + f.now.P[I.heldL][2]) / 2); loads.push({ type: l.type, on: 'loadA', size: [+w.toFixed(3), +h.toFixed(3)], drop: 0, mid: true, upright: true }); carry.loadA = { at: r3(home(add(mid, [0, l.type === 'coil' ? h / 2 : 0, 0]))), turn: [0, 0, 0], hands: true }; continue; }
    loads.push({ type: l.type, on: held, size: [+w.toFixed(3), +h.toFixed(3)], drop: .02, upright: true }); turn[held] = up;
  }
  return { loads, left, carry, turn };
}
export { carried, I, J as readJson, ROOT, toRecord };
