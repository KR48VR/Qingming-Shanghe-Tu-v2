/* THE MARKS AS PATTERNS. With Evidence on, each mark has a colour and a pattern, the same as in the legend (app.css, .sw):
   seen is plain; documented has level lines; a reading has slanting lines; uncertain has dots; where scholars disagree the lines cross.

   The patterns are ruled on the picture and not on each thing: one sheet of level lines and one of slanting lines lie before the eye, and every
   surface shows the piece of the sheet that falls on it. So a slant is the same slant on a roof, on a wall and on the ground, from any height.
   The sheet hangs before the eye where the eye looked when it was hung: turn the head a little, and it stays with the things. Turned so far that a
   line would lean more than LEAN from its due, or slants would differ by more than SPREAD, or when the eye leaps to another place, a new sheet is hung square to the eye, and what is in the middle of the picture keeps its place in
   the pattern. When the eye goes from place to place, the things pass behind the sheet.   Parts too thin for a pattern: looks/slim.js. */
import * as THREE from 'three';
export const HATCH = { wide: 1.5, space: 8, dot: 1.75, white: .82 };      // dots of an ordinary screen (a finer one takes more of its own, a line at most 1.9): a line's width, from one line to the next, a dot's half width; how white
const LEAN = 17, SPREAD = 9.5;                           // degrees

export const HATCH_GLSL = `
uniform mat4 projectionMatrix; uniform vec2 uSize; uniform float uMinInk, uHatch; uniform mat3 uSheet; uniform vec2 uSheetAt; uniform vec4 uLensV; float gHatch = 0.;
#define HATCH_SPACE (${HATCH.space.toFixed(2)} * uMinInk / 1.1)
#define HATCH_WIDE min(1.9, ${HATCH.wide.toFixed(2)} * uMinInk / 1.1)
#define HATCH_DOT (${HATCH.dot.toFixed(2)} * uMinInk / 1.1)
float hatchRule(float x){ return clamp(HATCH_WIDE * .5 + .5 - abs(fract(x / HATCH_SPACE + .5) - .5) * HATCH_SPACE, 0., 1.); }
/* dot0: the painting's dot. In the painter's view the sheet lies on the painting. */
float hatch(int mark, vec2 dot0){
  if (mark < 2 || mark > 5 || uHatch < .5) return 0.; vec2 q;
  if (uLensOn >= .5) q = dot0 * vec2(uLensV.z * uSize.x, -uLensV.w * uSize.y) * .5;
  else { vec3 s = uSheet * vec3(gl_FragCoord.xy / uSize * 2. - 1., 1.); q = s.xy / s.z * (.5 * projectionMatrix[1][1] * uSize.y) + uSheetAt; }
  if (mark == 2) return hatchRule(q.y);
  float up = hatchRule((q.y - q.x) * .70711); if (mark == 3) return up; if (mark == 5) return max(up, hatchRule((q.y + q.x) * .70711));
  return clamp(HATCH_DOT + .5 - length((fract(q / HATCH_SPACE + .5) - .5) * HATCH_SPACE), 0., 1.);
}
float hatch(int mark, vec3 at, vec3 now, vec2 dot0){ return hatch(mark, dot0); }      // as the figures ask for it
/* (uHatch, for the checks: 0 no patterns, 2 no edges.) A thin part's edge, white on ink. s: dots of the screen along it; t: dots across from its middle */
float hatchEdge(int mark, float s, float t){
  if (uHatch < .5 || uHatch > 1.5) return 0.; float k = uMinInk / 1.1, a = abs(t); s /= k; a /= k; t /= k;
  if (mark == 2) return clamp(1.7 - a, 0., 1.);
  if (mark == 3) { float x = (fract((s - t) / 12.) - .5) * 12.; return clamp(1.6 - a, 0., 1.) * clamp(4.2 - abs(x), 0., 1.); }
  if (mark == 4) { float x = (fract(s / 6.) - .5) * 6.; return clamp(2.1 - length(vec2(x, t)), 0., 1.); }
  if (mark == 5) { float x = (fract(s / 8.) - .5) * 8.; return clamp(1.2 - abs(abs(x) - a), 0., 1.) * clamp(3.3 - a, 0., 1.); }
  return 0.;
}
`;
const now = new THREE.Matrix3(), hung = new THREE.Matrix3(), turn = new THREE.Matrix3(), see = new THREE.Matrix3(), back = new THREE.Matrix3(), v = new THREE.Vector3(), m4 = new THREE.Matrix4(); let across = 0, tall = 0; const stood = new THREE.Vector3();
const at = (M, x, y) => { v.set(x, y, 1).applyMatrix3(M); return [v.x / v.z, v.y / v.z]; };
/** Whether the sheet still hangs well enough: on the whole screen no line leans more than LEAN from its due, and none of a set more than SPREAD from another of the same set. */
function good(sheet, tx, ty) {
  back.copy(sheet).invert(); const lo = [99, 99, 99], hi = [-99, -99, -99], e = 1e-3; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) { v.set(x, y, 1).applyMatrix3(sheet); if (v.z < .2) return false; const a = v.x / v.z, b = v.y / v.z, p = at(back, a, b); [[1, 0, 0], [1, 1, 45], [1, -1, -45]].forEach(([dx, dy, due], k) => { const q = at(back, a + dx * e, b + dy * e), d = Math.atan2((q[1] - p[1]) * ty, (q[0] - p[0]) * tx) * 180 / Math.PI, off = ((d - due + 270) % 180) - 90; lo[k] = Math.min(lo[k], off); hi[k] = Math.max(hi[k], off); }); }
  return lo.every((l, k) => l > -LEAN && hi[k] < LEAN && hi[k] - l < (k ? SPREAD : SPREAD + 3));
}
/** Before each picture: how the sheet hangs for this eye. shared: the uniforms of painted.js. */
export function hang(shared, camera) {
  const e = camera.projectionMatrix.elements, tx = 1 / e[0], ty = 1 / e[5], f = shared.uSize.value.y / 2 / ty, S = shared.uSheet.value, A = shared.uSheetAt.value; const leap = stood.distanceTo(camera.position) > 1.5; stood.copy(camera.position); now.setFromMatrix4(camera.matrixWorld); see.set(tx, 0, 0, 0, ty, 0, 0, 0, -1);
  const rule = () => { back.copy(hung).transpose(); turn.set(1, 0, 0, 0, 1, 0, 0, 0, -1).multiply(back).multiply(now).multiply(see); return turn; };
  if (!leap && tall && f === tall && tx === across && good(rule(), tx, ty)) { S.copy(turn); return; }
  if (tall) v.set(0, 0, 1).applyMatrix3(rule()); const same = tall && f === tall && v.z > .2 ? [v.x / v.z * f + A.x, v.y / v.z * f + A.y] : [0, 0];
  hung.copy(now); S.copy(rule()); A.set(...same); tall = f; across = tx;
}
