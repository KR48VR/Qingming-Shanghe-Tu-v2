/* The skeleton: joints, their places on a standing body, and the sums that pose them. No three.js, no browser.

   Everything is in BODY LENGTHS: 1 is the height of the standing person to the top of the skull (a hat adds to it);
   for an animal, 1 is the height at the withers. +Y up, +Z the way the body faces, +X the body's own LEFT.
   The rest stance (every angle 0) stands straight with the arms hanging. A pose is

     { at: [x, y, z],  where the pelvis is, from the place the figure stands on, before it is turned to its heading
       turn: { joint: [pitch, yaw, roll] } in degrees, by name; a joint left out is at 0
       carry: { joint: { at, turn } } places of carried things that hang on no one joint (a shoulder pole, its loads) }

   Turning is yaw first, then pitch, then roll. Pitch + bends forward (spine, neck, head), swings an arm or a leg BACK
   (so an arm raised in front is minus), bends a knee; an elbow bends with minus. Yaw + turns to the body's left.
   Roll + leans to the body's right; lifts a left arm sideways; a right arm is lifted sideways with minus. */

export const RAD = Math.PI / 180;

/* name, parent, place on the standing body */
const PERSON = [
  ['pelvis', null, [0, .52, 0]], ['spine', 'pelvis', [0, .585, -.004]], ['chest', 'spine', [0, .69, -.008]], ['neck', 'chest', [0, .828, -.006]], ['head', 'neck', [0, .872, .004]],
  ['armR', 'chest', [-.098, .795, -.004]], ['foreR', 'armR', [-.098, .632, -.004]], ['handR', 'foreR', [-.098, .492, -.004]],
  ['armL', 'chest', [.098, .795, -.004]], ['foreL', 'armL', [.098, .632, -.004]], ['handL', 'foreL', [.098, .492, -.004]],
  ['thighR', 'pelvis', [-.052, .50, 0]], ['shinR', 'thighR', [-.052, .272, .004]], ['footR', 'shinR', [-.052, .042, -.004]],
  ['thighL', 'pelvis', [.052, .50, 0]], ['shinL', 'thighL', [.052, .272, .004]], ['footL', 'shinL', [.052, .042, -.004]],
  /* things carried: placed by `carry` in moves.js, not by a parent's turn alone */
  ['pole', null, [0, 0, 0]], ['loadA', null, [0, 0, 0]], ['loadB', null, [0, 0, 0]], ['heldR', 'handR', [-.098, .445, -.004]], ['heldL', 'handL', [.098, .445, -.004]],
  /* the lower part of a robe or a long skirt: it goes with the shin, but hangs down where a shin is thrown back in walking (Figure.drape) */
  ['clothR', 'shinR', [-.052, .272, .004]], ['clothL', 'shinL', [.052, .272, .004]],
];
const l4 = (n, x, z, hind) => hind
  ? [[n + 'Top', 'pelvis', [x, .74, z]], [n + 'Knee', n + 'Top', [x, .43, z - .06]], [n + 'Hoof', n + 'Knee', [x, .07, z - .02]]]
  : [[n + 'Top', 'chest', [x, .66, z]], [n + 'Knee', n + 'Top', [x, .36, z + .005]], [n + 'Hoof', n + 'Knee', [x, .07, z]]];
const BEAST = [
  ['pelvis', null, [0, .82, -.42]], ['chest', 'pelvis', [0, .82, .10]], ['neck', 'chest', [0, .88, .42]], ['head', 'neck', [0, 1.20, .68]],
  ...l4('fr', -.12, .34), ...l4('fl', .12, .34), ...l4('hr', -.12, -.46, 1), ...l4('hl', .12, -.46, 1),
  ['tail', 'pelvis', [0, .92, -.60]], ['tailEnd', 'tail', [0, .66, -.66]], ['load', 'pelvis', [0, .98, -.10]],
];

function frame(list) {
  const names = list.map(b => b[0]), index = Object.fromEntries(names.map((n, i) => [n, i]));
  return { names, index, n: list.length, parent: list.map(b => b[1] === null ? -1 : index[b[1]]), rest: list.map(b => b[2]), step: list.map(b => b[1] === null ? b[2] : b[2].map((v, i) => v - list[index[b[1]]][2][i])) };
}
/* a thing on its own: a sedan chair, a barrow. 1 is the body length of the people who move it. */
export const person = frame(PERSON), beast = frame(BEAST), thing = frame([['pelvis', null, [0, 0, 0]], ['wheel', 'pelvis', [0, .30, 0]], ['tail', 'pelvis', [0, .30, 0]]]);      // a chair's cross-pieces ride on the last two: they may slide a little along the poles
export const SLOTS = 24;                                 // room for one figure's joints on the graphics card

/* ---- turns, as four numbers [x, y, z, w] ---- */
export const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qInv = a => [-a[0], -a[1], -a[2], a[3]];
export const qTurn = ([p, y, r]) => {                     // yaw, then pitch, then roll, in degrees
  const h = RAD / 2, sx = Math.sin(p * h), cx = Math.cos(p * h), sy = Math.sin(y * h), cy = Math.cos(y * h), sz = Math.sin(r * h), cz = Math.cos(r * h);
  const a = [cy * sx, sy * cx, -sy * sx, cy * cx];
  return [a[0] * cz + a[1] * sz, a[1] * cz - a[0] * sz, a[3] * sz + a[2] * cz, a[3] * cz - a[2] * sz];
};
export const qRot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export function qMix(a, b, t) {                           // the short way round
  if (t <= 0) return a.slice(); if (t >= 1) return b.slice();
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; }
  let p = 1 - t, q = t * s; if (d < .9995) { const o = Math.acos(d), n = Math.sin(o); p = Math.sin((1 - t) * o) / n; q = s * Math.sin(t * o) / n; }
  const r = [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q], n = Math.sqrt(r[0] * r[0] + r[1] * r[1] + r[2] * r[2] + r[3] * r[3]); r[0] /= n; r[1] /= n; r[2] /= n; r[3] /= n; return r;
}
export const qYaw = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
/** Back to degrees, in the same order as qTurn. */
export function qAngles([x, y, z, w]) {
  const s = Math.max(-1, Math.min(1, 2 * (w * x - y * z))), p = Math.asin(s);
  if (Math.abs(s) > .99999) return [p / RAD, 2 * Math.atan2(y, w) / RAD, 0];
  return [p / RAD, Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) / RAD, Math.atan2(2 * (x * y + w * z), 1 - 2 * (x * x + z * z)) / RAD];
}
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
export const unit = a => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** The turn that takes direction a to direction b the short way. */
export function qBetween(a, b) { const c = cross(a, b), w = 1 + dot(a, b); if (w < 1e-6) { const p = Math.abs(a[0]) < .9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]), u = unit(p); return [...u, 0]; } const n = Math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2] + w * w); return [c[0] / n, c[1] / n, c[2] / n, w / n]; }

/* ---- a pose worked out ---- */

/** A pose in the form it is kept in the records -> the form the sums use: { at, q: [a turn for each joint] }. */
export const fromRecord = (f, r) => ({ at: r.at.slice(), q: f.names.map(n => qTurn(r.turn[n] || [0, 0, 0])), carry: r.carry && Object.fromEntries(Object.entries(r.carry).map(([n, c]) => [n, { at: c.at, q: qTurn(c.turn || [0, 0, 0]) }])) });
export const toRecord = (f, p, places = 1) => ({ at: p.at.map(v => +v.toFixed(4)), turn: Object.fromEntries(f.names.map((n, i) => [n, qAngles(p.q[i]).map(v => +v.toFixed(places) + 0)]).filter(([, v]) => v.some(a => a))) });
export const copy = p => ({ at: p.at.slice(), q: p.q.map(q => q.slice()) });

/** Every joint's place and turn, in body lengths from where the figure stands. */
export function place(f, pose) {
  const P = new Array(f.n), Q = new Array(f.n);
  for (let i = 0; i < f.n; i++) {
    const p = f.parent[i]; if (i > 21 && f === person && !pose.cloth) { P[i] = P[p]; Q[i] = Q[p]; continue; }
    if (p < 0) { const c = i && pose.carry?.[f.names[i]]; P[i] = i ? (c ? c.at : [0, 0, 0]) : pose.at; Q[i] = c ? c.q : pose.q[i]; } else {                                               // P + (Q turns step), Q times q: written out, since this runs many thousands of times a second
      const o = P[p], a = Q[p], x = a[0], y = a[1], z = a[2], w = a[3], v = f.step[i], b = pose.q[i], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
      P[i] = [o[0] + (v[0] + w * tx + y * tz - z * ty), o[1] + (v[1] + w * ty + z * tx - x * tz), o[2] + (v[2] + w * tz + x * ty - y * tx)];
      Q[i] = [w * b[0] + x * b[3] + y * b[2] - z * b[1], w * b[1] - x * b[2] + y * b[3] + z * b[0], w * b[2] + x * b[1] - y * b[0] + z * b[3], w * b[3] - x * b[0] - y * b[1] - z * b[2]];
    }
  }
  return { P, Q };
}

/** Bend a leg or an arm so that its end comes to `want`. a, b, c: joint numbers from the body out. `knee`: the way the
    middle joint should point. Works on the placed joints and writes the turns back into the pose. */
export function reach(f, pose, now, [a, b, c], want, knee, stretch = .9995) {
  const root = now.P[a], l1 = len(f.step[b]), l2 = len(f.step[c]), to = sub(want, root), d = Math.min(Math.max(len(to), Math.abs(l1 - l2) + 1e-4), (l1 + l2) * stretch), dir = unit(to);
  let side = sub(knee, mul(dir, dot(knee, dir))); if (len(side) < 1e-4) side = cross(dir, [1, 0, 0]); side = unit(side);
  const h = (d * d + l1 * l1 - l2 * l2) / (2 * d), r = Math.sqrt(Math.max(0, l1 * l1 - h * h)), mid = add(root, add(mul(dir, h), mul(side, r))), end = add(root, mul(dir, d));
  const set = (i, from, target) => { const p = f.parent[i], q0 = qMul(now.Q[p], pose.q[i]), has = unit(qRot(q0, f.step[from])), q1 = qMul(qBetween(has, unit(target)), q0); pose.q[i] = qMul(qInv(now.Q[p]), q1); now.Q[i] = q1; };
  set(a, b, sub(mid, root)); now.P[b] = mid; set(b, c, sub(end, mid)); now.P[c] = end; now.Q[c] = qMul(now.Q[b], pose.q[c]);
  return len(sub(want, end));
}

/** The nine numbers of a turn, row by row. */
export const rows = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
