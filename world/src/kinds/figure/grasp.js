/* A hand put to something: closed round it, or laid on it. For the second kit (near.js), whose closed hand goes round the
   joint heldR or heldL, its thumb and fingers across that joint's Z. All in the lengths and turns of bones.js. */
import { add, sub, mul, dot, cross, unit, qRot, qMul, qInv, qBetween, reach } from './bones.js';
/** The turn that takes the body's front to `z` and its up as near as can be to `y`. */
export function facing(z, y) { const Z = unit(z), Y = unit(sub(y, mul(Z, dot(y, Z)))), a = qBetween([0, 0, 1], Z), has = qRot(a, [0, 1, 0]), s = dot(cross(has, Y), Z), c = dot(has, Y), h = Math.atan2(s, c) / 2; return qMul([Z[0] * Math.sin(h), Z[1] * Math.sin(h), Z[2] * Math.sin(h), Math.cos(h)], a); }
const names = side => ['arm', 'fore', 'hand'].map(n => n + side);
/** Close hand `side` round a rod: at: its middle where it is held, along: which way it runs. k: the hand's size (a child's .86). Returns how far short the arm falls. */
export function grasp(f, pose, now, side, { at, along, elbow, k = 1, flip }) {
  const J = names(side).map(n => f.index[n]), sx = side === 'R' ? -1 : 1, el = elbow || [.35 * sx, -.8, -.4]; let wrist = at, Q, short = 0, A = unit(along);
  for (let i = 0; i < 9; i++) {
    short = reach(f, pose, now, J, wrist, el); const fore = qRot(now.Q[J[1]], [0, -1, 0]), z = qRot(now.Q[J[1]], [0, 0, 1]); if (flip !== undefined ? (flip && i === 0) : i === 0 && dot(z, A) < 0) A = mul(A, -1);
    Q = facing(A, mul(fore, -1)); wrist = sub(at, qRot(Q, [0, -.047 * k, 0]));
  }
  turnHand(f, pose, now, J, Q); return short;
}
/** Lay hand `side` flat: at: a place on the surface, up: which way the surface looks, fingers: which way they point. */
export function rest(f, pose, now, side, { at, up, fingers, elbow, k = 1, on = .046 }) {
  const J = names(side).map(n => f.index[n]), sx = side === 'R' ? -1 : 1, N = unit(up), D = unit(sub(fingers, mul(N, dot(fingers, N)))), Y = mul(D, -1), X = mul(N, sx), Q = facing(cross(X, Y), Y), wrist = sub(at, qRot(Q, [-sx * .0106 * k, -on * k, 0]));
  const short = reach(f, pose, now, J, wrist, elbow || [.6 * sx, -.6, -.4]); turnHand(f, pose, now, J, Q); return short;
}
function turnHand(f, pose, now, J, Q) { pose.q[J[2]] = qMul(qInv(now.Q[J[1]]), Q); now.Q[J[2]] = Q; }
void add;
