/* THE MARKS AS PATTERNS. With Evidence on, each mark has a colour and a pattern, the same as in the legend (app.css, .sw):
   seen is plain; documented has level lines; a reading has slanting lines; uncertain has dots; where scholars disagree the lines cross.

   A line belongs to the surface: it is one of a set of lines ruled once for all on the thing itself, so it stays put when the eye turns or
   moves, and goes along when the thing goes. The eye only chooses which of the ruled lines show:
     which way   twelve directions are ruled. Shown is the one that looks level (or slanting, 45 degrees) from where the eye stands;
     how close   lines a whole power of two apart are ruled. Shown are those that stand SPACE to twice SPACE dots of the screen apart, and as
                 one comes nearer a line between each two grows in;
     how thick   the same on the screen, near and far.
   All this is reckoned from where the eye IS and never from where it looks. */
export const HATCH = { wide: 1.5, space: 7, dot: 1.75, white: .82 };      // dots of an ordinary screen (a finer one takes more of its own, a line at most 1.9): a line's width, the least room between two, a dot's half width; how white

export const HATCH_GLSL = `
uniform mat4 projectionMatrix; uniform vec2 uSize; uniform float uMinInk, uHatch; float gHatch = 0.;
#define HATCH_SPACE (${HATCH.space.toFixed(2)} * uMinInk / 1.1)
#define HATCH_WIDE min(1.9, ${HATCH.wide.toFixed(2)} * uMinInk / 1.1)
#define HATCH_DOT (${HATCH.dot.toFixed(2)} * uMinInk / 1.1)
const float HATCH_STEP = 3.14159265 / 12.;
/* across the ruled direction nearest to d */
vec2 hatchRuled(vec2 d){ float turn = floor(atan(d.y, d.x) / HATCH_STEP + .5) * HATCH_STEP; return vec2(-sin(turn), cos(turn)); }
/* the ruled lines nearest in direction to d (both in the surface's own two measures). R, U: how far one dot of the screen to the right, and up, goes in them.
   Gives the dots of the screen to the nearest wide-set line, to the nearest between-line, and how far those have grown in. */
vec3 hatchLines(vec2 uv, vec2 d, vec2 R, vec2 U, float room){
  vec2 N = hatchRuled(d); float x = dot(N, uv), g = max(length(vec2(dot(N, R), dot(N, U))), 1e-7);
  float s = HATCH_SPACE * (room > 0. ? room : g); int e = floatBitsToInt(s) & 0x7f800000; float low = intBitsToFloat(e), every = 2. * low, at = fract(x / every); return vec3(min(at, 1. - at) * every / g, abs(at - .5) * every / g, 1. - smoothstep(.04, .37, s / low - 1.));
}
float hatchNear(vec2 uv, vec2 d, vec2 R, vec2 U, out vec2 N){      // the same for the dots: how far past the nearest line of the set, in the surface's measures
  N = hatchRuled(d); float x = dot(N, uv), g = max(length(vec2(dot(N, R), dot(N, U))), 1e-7), every = exp2(floor(log2(HATCH_SPACE * g) + .5)); return x - floor(x / every + .5) * every;
}
float hatchLine(vec3 h){ return max(clamp(HATCH_WIDE * .5 + .5 - h.x, 0., 1.), h.z * clamp(HATCH_WIDE * .5 + .5 - h.y, 0., 1.)); }
float hatchOf(int mark, vec2 uv, vec2 level, vec2 up, vec2 R, vec2 U){
  if (mark == 2) return hatchLine(hatchLines(uv, level, R, U, 0.));
  if (mark == 3) return hatchLine(hatchLines(uv, level + up, R, U, 0.));
  if (mark == 5) { vec2 N = hatchRuled(level + up), M = hatchRuled(level - up); float room = sqrt(length(vec2(dot(N, R), dot(N, U))) * length(vec2(dot(M, R), dot(M, U)))); return max(hatchLine(hatchLines(uv, level + up, R, U, room)), hatchLine(hatchLines(uv, level - up, R, U, room))); }      // both sets as far apart, or the closer one hides that they cross
  vec2 N, M; float a = hatchNear(uv, level, R, U, N), b = hatchNear(uv, up, R, U, M), d = N.x * M.y - N.y * M.x; if (abs(d) < .02) return 0.;       // the nearest crossing of two sets of lines: how far off, in the surface's measures, and then in dots of the screen
  vec2 off = vec2(M.y * a - N.y * b, N.x * b - M.x * a) / d; float q = R.x * U.y - R.y * U.x; if (abs(q) < 1e-14) return 0.; return clamp(HATCH_DOT + .5 - length(vec2(U.y * off.x - U.x * off.y, R.x * off.y - R.y * off.x) / q), 0., 1.);
}
/* the same for level ground and water: the shorter sum */
float hatchFlat(int mark, vec3 now, vec2 dot0){
  if (mark < 2 || mark > 5 || uHatch < .5) return 0.; if (uLensOn >= .5) { vec2 uv = dot0 * vec2(1., -1.); return hatchOf(mark, uv, vec2(1., 0.), vec2(0., 1.), vec2(length(dFdx(uv)), 0.), vec2(0., length(dFdy(uv)))); }
  vec3 v = now - uEye; float far = length(v), flat0 = max(length(v.xz), 1e-4), lean = abs(v.y) / far, per = far * 2. / (projectionMatrix[1][1] * uSize.y); if (lean < .04) return 0.; vec2 ahead = v.xz / flat0, level = vec2(-ahead.y, ahead.x), up = ahead * (v.y < 0. ? 1. : -1.) / lean; return hatchOf(mark, now.xz, level, up, level * per, up * per);
}
/* at: the place on the thing as it was painted; now: where that place is in the world; dot: the painting's dot, for the painter's own view */
float hatch(int mark, vec3 at, vec3 now, vec2 dot0){
  if (mark < 2 || mark > 5 || uHatch < .5) return 0.;
  vec2 uv, R, U, level, up;
  if (uLensOn >= .5) { uv = dot0 * vec2(1., -1.); vec2 a = dFdx(uv), b = dFdy(uv); R = vec2(length(a), 0.); U = vec2(0., length(b)); level = vec2(1., 0.); up = vec2(0., 1.); }
  else {
    vec3 ax = dFdx(at), ay = dFdy(at), nx = dFdx(now), ny = dFdy(now), n = cross(nx, ny), m = abs(cross(ax, ay)); float nn = dot(n, n); if (nn < 1e-24) return 0.; n /= sqrt(nn);
    vec3 ray = now - uEye; float far = length(ray); ray /= far; float lean = dot(ray, n); if (abs(lean) < .04) return 0.;                  // seen edge on
    vec3 r = normalize(cross(ray, abs(ray.y) > .999 ? vec3(0., 0., -1.) : vec3(0., 1., 0.))), u = cross(r, ray); r -= ray * dot(r, n) / lean; u -= ray * dot(u, n) / lean;      // the level and the upright of the eye, thrown on the surface
    float xx = dot(nx, nx), yy = dot(ny, ny), xy = dot(nx, ny), det = xx * yy - xy * xy; if (det <= 0.) return 0.;
    vec2 rs = vec2(dot(r, nx), dot(r, ny)), us = vec2(dot(u, nx), dot(u, ny)); rs = vec2(yy * rs.x - xy * rs.y, xx * rs.y - xy * rs.x) / det; us = vec2(yy * us.x - xy * us.y, xx * us.y - xy * us.x) / det;
    vec3 ra = ax * rs.x + ay * rs.y, ua = ax * us.x + ay * us.y;                                      // the same two, on the thing as it was painted
    if (m.y > m.x && m.y > m.z) { uv = at.xz; level = ra.xz; up = ua.xz; } else if (m.x > m.z) { uv = at.zy; level = ra.zy; up = ua.zy; } else { uv = at.xy; level = ra.xy; up = ua.xy; }
    float per = far * 2. / (projectionMatrix[1][1] * uSize.y); R = level * per; U = up * per;
  }
  return hatchOf(mark, uv, level, up, R, U);
}
`;
