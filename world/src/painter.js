/* The painter's view: the only way between painting dots and the world, in both directions.

   Painting dots [x, y]: the whole scroll at full size, 36,824 by 1,757, x from the left, y from the top.
   World: metres. X along the scroll, growing with x. Y up. Z toward the painter.

   The painter's view is a camera with no perspective, tilted down by one angle, whose scale (dots per metre)
   changes smoothly along the scroll and up the picture:

       scale(x, g) = a(x) * S(g)

   where g is the height in the picture at which a thing stands on level ground, S(g) is 1 at g = `ref`, and both
   curves come from the measurements in world/data/painter.json (figures shrink toward the top of the picture and
   stop growing below its middle). Then

       along the ground:   dX = dx / a(x)            (the same X all the way up the picture)
       into the ground:    dZ = dg / (scale * sin(tilt))
       upward:             a height Y shows as Y * scale * cos(tilt) dots above where the thing stands.

   So a standing figure is as tall as the painter made figures at that place. Lengths ALONG the scroll are only
   exact at the picture height `ref`: see `widthStretch`.

   Nothing here needs three.js or a browser, so the try-outs can run it alone. */

export const PAINTING = { w: 36824, h: 1757 };
export const STRETCHES = {   // left and right limits in dots, in the order the scroll is read
  opening: [28600, 36824], river: [19846, 28600], bridge: [15926, 19846],
  street: [8520, 15926], gate: [5040, 8520], city: [0, 5040],
};
export const ORDER = Object.keys(STRETCHES);
export const stretchAt = x => ORDER.find(s => x >= STRETCHES[s][0]) || 'city';

const STEP = 0.25, X_LEFT = -3000, X_RIGHT = 39800;     // the table along: one entry every quarter metre
const G_TOP = -1600, G_END = 3600, UP = 4;             // the table up the picture: one entry every 4 even steps of depth
let T = null, D = null;                                  // {x, a, n, X0} and {g, s, n, u0} once started
let sin = 0, cos = 1, REF = 0, H = PAINTING.h, WATER = 0;
let edges = null;                                        // the water's outline, sorted into columns

/* ---- starting ---- */

function smooth(knots, by, key) {      // a curve through the knots with no jump in height or slope (monotone cubic)
  const n = knots.length, x = knots.map(k => k[by]), y = knots.map(k => k[key]);
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return v => {
    if (v <= x[0]) return y[0];
    if (v >= x[n - 1]) return y[n - 1];
    let i = 0; while (v > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = (v - x[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/** Start the view from painter.json, and (for where water lies) ground.json. Call once, before anything else. */
export function start(painter, ground) {
  const v = painter.view, a = smooth(v.along, 'x', 'a'), S = smooth(v.up, 'g', 's');
  sin = Math.sin(v.tilt_degrees * Math.PI / 180); cos = Math.cos(v.tilt_degrees * Math.PI / 180);
  REF = v.ref; WATER = v.water_level_m;
  const xs = walk(X_LEFT, a, STEP, x => x < X_RIGHT);    // dx/dX = a(x), walked in small even steps
  T = { n: xs.length, x: xs, a: xs.map(a), X0: 0 };
  T.X0 = -indexOf(0) * STEP;                             // X = 0 is the scroll's left edge
  const down = walk(REF, S, UP, g => g < G_END), up = walk(REF, S, -UP, g => g > G_TOP), gs = [...up.slice(1).reverse(), ...down];
  D = { n: gs.length, g: gs, s: gs.map(S), u0: -(up.length - 1) * UP };                  // dg/du = S(g): u is depth in even dots
  edges = null;
  if (ground) setWater(ground.entries.filter(e => e.kind === 'water').map(e => e.outline));
}

function walk(from, rate, step, on) {                    // follow a curve given by its slope (Runge-Kutta, fourth order)
  const v = [from];
  while (on(v[v.length - 1])) { const x = v[v.length - 1], r1 = rate(x), r2 = rate(x + step * r1 / 2), r3 = rate(x + step * r2 / 2), r4 = rate(x + step * r3); v.push(x + step * (r1 + 2 * r2 + 2 * r3 + r4) / 6); }
  return v;
}
function find(list, v) {                                 // where v falls in a rising list, as a fraction
  let lo = 0, hi = list.length - 1; v = Math.min(Math.max(v, list[0]), list[hi]);
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m] <= v) lo = m; else hi = m; }
  return lo + (v - list[lo]) / (list[lo + 1] - list[lo]);
}
const indexOf = x => find(T.x, x);
const at = (list, i) => { const j = Math.min(Math.max(Math.floor(i), 0), list.length - 2), f = i - j; return list[j] + (list[j + 1] - list[j]) * f; };
const iOfX = X => Math.min(Math.max((X - T.X0) / STEP, 0), T.n - 1);

/* ---- the level ground (height 0): g is painting height on level ground ---- */

const S = g => at(D.s, find(D.g, g));                    // the scale's change up the picture
const depth = (a, g) => (D.u0 + find(D.g, g) * UP) / (a * sin);
const undepth = (a, Z) => at(D.g, Math.min(Math.max((Z * a * sin - D.u0) / UP, 0), D.n - 1));

/** Dots per metre for a thing standing at painting place (x, y), measured square to the painter's sight. */
export function scaleAt(x, y) { return at(T.a, indexOf(x)) * S(y); }
/** The painter's tilt, in degrees below level. */
export const tilt = () => Math.asin(sin) * 180 / Math.PI;
/** How much wider than its own scale x
/** Metres of upright height for `dots` of painted height, for a thing standing at (x, y). */
export const heightOf = (x, y, dots) => dots / (scaleAt(x, y) * cos);
/** Metres above the ground of a thing painted at height y, standing over ground painted at height g, at x. */
export const raised = (x, g, y) => (g - y) / (scaleAt(x, g) * cos);
export const waterLevel = () => WATER;

/** The world point on LEVEL ground (Y = 0) shown at painting dot (x, y), whatever is there. */
export function toLevel(x, y) { const i = indexOf(x); return { X: T.X0 + i * STEP, Y: 0, Z: depth(at(T.a, i), y) }; }

/** Any world point to painting dots. */
export function toPainting(X, Y, Z) {
  const i = iOfX(X), a = at(T.a, i), g = undepth(a, Z);
  return [at(T.x, i), g - Y * a * S(g) * cos];
}

/* ---- water: its painted outline, and the vertical bank between it and the land ---- */

const COL = 64;
function setWater(outlines) {
  edges = new Map();
  for (const o of outlines) for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length]; if (p[0] === q[0]) continue;
    const e = p[0] < q[0] ? [p[0], p[1], q[0], q[1]] : [q[0], q[1], p[0], p[1]];
    for (let c = Math.floor(e[0] / COL); c <= Math.floor(e[2] / COL); c++) { if (!edges.has(c)) edges.set(c, []); edges.get(c).push(e); }
  }
}
/** Painted water in the column at x: a list of [top, bottom] in dots. */
export function waterColumn(x) {
  const c = edges && edges.get(Math.floor(x / COL)); if (!c) return [];
  const ys = [];
  for (const e of c) if (x >= e[0] && x < e[2]) ys.push(e[1] + (e[3] - e[1]) * (x - e[0]) / (e[2] - e[0]));
  ys.sort((p, q) => p - q);
  const out = []; for (let i = 0; i + 1 < ys.length; i += 2) {
    if (out.length && ys[i] - out[out.length - 1][1] < 1e-6) out[out.length - 1][1] = ys[i + 1]; else out.push([ys[i], ys[i + 1]]);
  }
  return out;
}
/* A point at height Y seen at painted height y: the level-ground height g it stands over. */
const levelOf = (a, y, Y) => { let g = y; if (Y) for (let n = 0; n < 60; n++) { const q = y + Y * a * cos * S(g); if (Math.abs(q - g) < 1e-9) break; g = q; } return g; };

/** The world point at a KNOWN height Y (metres) that is painted at dot (x, y): a ridge, a table top, the water. */
export function atHeight(x, y, Y) {
  const i = indexOf(x), a = at(T.a, i);
  return { X: T.X0 + i * STEP, Y, Z: depth(a, levelOf(a, y, Y)) };
}

/** The same water as laid out on the level: [far edge of the land, near edge of the land] as level-ground heights.
    The far bank's face stands in front of the painter, so the land behind it ends a little higher up. */
export function waterLevelColumn(x) {
  const w = waterColumn(x); if (!w.length) return w;
  const i = indexOf(x), a = at(T.a, i);
  const out = [];
  for (const [t, b] of w) { const top = levelOf(a, t, WATER); if (out.length && top <= out[out.length - 1][1]) out[out.length - 1][1] = b; else out.push([top, b]); }
  return out;
}

/** The point on the ground that a painting dot shows: land, the water's surface, or the face of the bank. */
export function toGround(x, y) {
  const i = indexOf(x), a = at(T.a, i), X = T.X0 + i * STEP;
  for (const [t, b] of waterColumn(x)) {
    if (y >= t && y <= b) return { X, Y: WATER, Z: depth(a, levelOf(a, y, WATER)), on: 'water' };
    if (y < t) {
      const g = levelOf(a, t, WATER);
      if (y > g) return { X, Y: -(y - g) / (a * S(g) * cos), Z: depth(a, g), on: 'bank' };
      break;
    }
  }
  return { X, Y: 0, Z: depth(a, y), on: 'land' };
}

/** What the ground is at a world place, seen from above: {Y, on, x, g}. x and g are the level painting place. */
export function groundAt(X, Z) {
  const i = iOfX(X), x = at(T.x, i), g = undepth(at(T.a, i), Z);
  for (const [t, b] of waterLevelColumn(x)) if (g > t && g < b) return { Y: WATER, on: 'water', x, g };
  return { Y: 0, on: 'land', x, g };
}

/* ---- cameras ---- */

/** Set a three.js camera to the painter's view of a stretch, or of a box of the painting {x0, x1, y0, y1}.
    An OrthographicCamera is the painter's own kind; a PerspectiveCamera is put very far off with a long lens.
    An ordinary camera has one scale, so where the painter's scale changes inside the box it can only be fitted;
    `lens` below bends the last part and is exact. Returns the box used. */
export function setCamera(camera, view, far = 4000) {
  const s = typeof view === 'string' ? { x0: STRETCHES[view][0], x1: STRETCHES[view][1], y0: 0, y1: H } : view;
  const n = 12; let N = 0, sX = 0, sx = 0, sXX = 0, sXx = 0, sv = 0, sy = 0, svv = 0, svy = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const x = s.x0 + (s.x1 - s.x0) * i / n, y = s.y0 + (s.y1 - s.y0) * j / n, p = toLevel(x, y), v = -p.Z * sin;
    N++; sX += p.X; sx += x; sXX += p.X * p.X; sXx += p.X * x; sv += v; sy += y; svv += v * v; svy += v * y;
  }
  const mx = (N * sXx - sX * sx) / (N * sXX - sX * sX), bx = (sx - mx * sX) / N;    // x = mx X + bx
  const my = (N * svy - sv * sy) / (N * svv - sv * sv), by = (sy - my * sv) / N;    // y = my v + by  (my < 0)
  const X = ((s.x0 + s.x1) / 2 - bx) / mx, v = ((s.y0 + s.y1) / 2 - by) / my, w = (s.x1 - s.x0) / mx, h = (s.y1 - s.y0) / -my;
  const Z = -v / sin;                                    // the ground point in the middle of the box
  camera.up.set(0, 1, 0);
  const back = camera.isOrthographicCamera ? 300 : far;
  camera.position.set(X, back * sin, Z + back * cos);
  camera.lookAt(X, 0, Z);
  if (camera.isOrthographicCamera) { camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2; camera.near = 1; camera.far = 700; camera.zoom = 1; }
  else { camera.fov = 2 * Math.atan(h / 2 / far) * 180 / Math.PI; camera.aspect = w / h; camera.near = far - 300; camera.far = far + 500; }
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  return s;
}

/** For drawing exactly as the painter saw: the same sums as toPainting, for the graphics card (see looks/lens.js). */
export function lensTable() {
  const n = Math.max(T.n, D.n), d = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const t = Math.min(i, T.n - 1), g = Math.min(i, D.n - 1); d.set([T.x[t], T.a[t], D.g[g], D.s[g]], 4 * i); }
  return { data: d, n, along: T.n, up: D.n, X0: T.X0, step: STEP, u0: D.u0, ustep: UP, sin, cos };
}
/** Limits of the painted ground, in metres along X. */
export const reach = () => ({ left: toLevel(0, REF).X, right: toLevel(PAINTING.w, REF).X });
