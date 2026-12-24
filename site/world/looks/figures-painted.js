/* The painted look for people and animals: flat washes, a firm ink outline that swells and thins, a few ink strokes.
   Like looks/painted.js it says how things are coloured, never what shape they are, and it can draw the same three
   pictures (uShow): the look, the look tinted by mark, and the plain numbers a tap reads.

   Every figure in one batch is one mesh. A texture holds each figure's joints (uBones: one row a figure, three dots a
   joint), so moving a figure moves no geometry. Corners carry aHome, their place in the world at the painted moment:
   a face marked `seen` finds the painting dot it covered then and wears it (paint.js), and it stays on as it bends.  */
import * as THREE from 'three';
import { lens, LENS_GLSL } from './lens.js';
import { shared, BRUSH } from './painted.js';
import { paint, PAINT_GLSL, DOT_GLSL } from './paint.js';
import { HATCH, HATCH_GLSL } from './patterns.js';
/** How far the figures wear the painting itself on every face the painter saw: 0 not at all, 1 fully. Only at a distance:
    where the screen shows fewer dots than the painting has, the painter's own strokes make the person; closer than that
    the weave of the scan would cover the few lines that do, so they give way, little by little, to the drawn look. From the
    painter's own view they always wear it: there everything about them does, and each stands on its painted self. */
export const clothed = { value: 1 };

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
`;
export const BROAD = 1.1, REACH = [1.35, 1.95];                       // metres: nearer than the first a person is not drawn, beyond the second they are whole
const POSE = `
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uBones; uniform vec3 uEye; uniform vec2 uSize; uniform float uMinInk;
mat4 joint(float b, float fig){ int x = int(b + .5) * 3, y = int(fig + .5);
  vec4 r = texelFetch(uBones, ivec2(x, y), 0), s = texelFetch(uBones, ivec2(x + 1, y), 0), t = texelFetch(uBones, ivec2(x + 2, y), 0);
  return transpose(mat4(r, s, t, vec4(0., 0., 0., 1.))); }
mat4 posed(vec3 b, float fig){ mat4 m = joint(b.x, fig); return b.z > .001 ? m * (1. - b.z) + joint(b.y, fig) * b.z : m; }
float size(mat4 m){ return length(m[1].xyz); }
/* Someone right before a walker's eye would shut out everything: they give way as one comes within reach of them. 1: gone. By how far off the middle of the body is, on the level, so that all of a person goes at once. A phone held upright shows a narrow slice of the place, and one person fills it from farther off: there they give way up to .65 m sooner. */
uniform float uGrain;
uniform vec3 uBroad;      // the entries of the sedan chair and the barrows: half a chair broader than a person, so they give way from farther off
float givesWay(float fig, vec3 w, float entry){ if (uGrain <= 0. || uLensOn > 0. || distance(w, uEye) > 6.) return 0.; vec2 at = vec2(texelFetch(uBones, ivec2(0, int(fig + .5)), 0).w, texelFetch(uBones, ivec2(2, int(fig + .5)), 0).w); float more = any(lessThan(abs(uBroad - entry), vec3(.5))) ? ${BROAD.toFixed(2)} : 0.; more += clamp((.4 - 1. / projectionMatrix[0][0]) * 4.5, 0., .65); return 1. - smoothstep(${REACH[0].toFixed(2)} + more, ${REACH[1].toFixed(2)} + more, distance(at, uEye.xz)); }
/* the steady line: dots wide on the screen (times uMinInk), by how many dots tall the figure stands there */
float weight(float tall){ return mix(.88, 1.6, smoothstep(90., 520., tall / uMinInk)); }
/* metres that one dot of the screen covers at a place */
float dotAt(vec3 w){ if (uLensOn >= 1.) { vec4 p = lensClip(w), q = lensClip(w + vec3(0., 1., 0.)); return 2. / max(1e-6, abs(q.y - p.y) * uSize.y); }
  vec4 c = projectionMatrix * viewMatrix * vec4(w, 1.); return 2. * c.w / (projectionMatrix[1][1] * uSize.y); }
`;
const YIELD = `
flat varying float vWay;
void yield_(){ if (vWay >= 1. || uShow >= 2 && vWay > .5) discard; }
#define STAY (1. - vWay)      // given as how solid the dot is: the finer picture (smooth.js) turns it into so many of its samples, a clean seeing-through; on a device too slow for that a person goes at once
`;
const SHOW = `
precision highp float; precision highp int;
uniform int uShow; uniform vec3 uMist; uniform vec2 uMistFar; uniform vec3 uMarks[6]; uniform float uLensOn; uniform vec4 uLensP;
vec4 finish(vec3 c, float mark, float entry, float dist, bool ink){
  int m = int(mark + .5);
  if (uShow == 2) return vec4(float(m) / 255., mod(entry, 256.) / 255., floor(entry / 256.) / 255., 1.);
  if (uShow == 1 && !ink) { float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), uMarks[m] * (.55 + .9 * l), .62); }
  float far = smoothstep(uMistFar.x, uMistFar.y, dist) * (1. - uLensOn);
  return vec4(mix(c, uMist, far * (uShow == 1 ? .75 : 1.)), 1.);
}
`;
export const INK = [.15, .115, .08];

/** The materials for one batch. bones: the joints' texture. strokes: the strokes' texture. */
export function figureMaterials({ bones, strokes, strokesWide, steady = false }) {
  const STEADY = steady ? '#define STEADY\n' : '';      // the second kit (figure/near.js): a line of one weight on the screen, near or far
  const u = extra => ({ ...lens, ...paint, ...shared, uClothed: clothed, uBones: { value: bones }, ...extra });
  const wash = new THREE.ShaderMaterial({
    name: 'figure wash', alphaToCoverage: true, uniforms: u(), side: THREE.DoubleSide,
    vertexShader: LENS_GLSL + DOT_GLSL + POSE + `
      attribute vec4 aBone; attribute vec4 aColour; attribute vec2 aTag; attribute float aHang; attribute vec3 aHome;
      varying vec3 vColour, vHome, vWorld; varying float vShade, vDist; varying vec3 vRest; flat varying vec2 vTag; varying vec2 vDot; flat varying float vWay;
      void main(){ mat4 m = posed(aBone.xyz, aBone.w); vec3 w = (m * vec4(position, 1.)).xyz; float z = size(m); vec3 n = normalize(mat3(m) * normal);
        w.y -= aHang * z * smoothstep(-.1, 1., -n.y);
        vColour = aColour.rgb; vShade = aColour.a; vRest = position + aBone.w * .37; vTag = aTag; vHome = aHome; vDot = dotOf(aHome); vDist = distance(w, uEye); vWorld = w; vWay = givesWay(aBone.w, w, aTag.x); gl_Position = vWay >= 1. ? vec4(2., 2., 2., 1.) : seeWorld(w); }`,
    fragmentShader: SHOW.replace('vec4 finish', 'uniform vec3 uEye;' + HATCH_GLSL + 'vec4 finish').replace('.9 * l), .62); }', `.9 * l), .62); c = mix(c, vec3(1.), gHatch * ${HATCH.white.toFixed(2)}); }`) + NOISE + PAINT_GLSL + BRUSH.replace('uniform vec3 uEye;', '') + YIELD + `
      uniform float uClothed; varying vec3 vWorld; varying vec3 vColour, vHome; varying float vShade, vDist; varying vec3 vRest; flat varying vec2 vTag; varying vec2 vDot;
      void main(){
        yield_(); if (uShow == 3) { gl_FragColor = vec4(0.); return; } bool saw = false; float mark = vTag.y;                              // picture 3, the painter's map, has a still copy of them all: see crowd.js
        vec2 q = vec2(vRest.x + vRest.z * .8, vRest.y - vRest.z * .3); float dots = max(length(dFdx(q)), length(dFdy(q))), near = (1. - smoothstep(4., 22., vDist * (1. - uLensOn))) * (1. - smoothstep(.004, .009, dots));      // dots: metres to one dot of the screen; threads finer than that only flicker
        vec3 c = vColour * (1.05 - .62 * vShade);
        if (uShow != 1) c *= .93 + .13 * noise(q * 9.) + (dots < .016 ? .06 * (noise(q * 31.) - .5) : 0.);                                   // the wash pools unevenly
        if (near > 0. && uShow != 1) c *= 1. + near * (.09 * (noise(q * vec2(40., 260.)) - .5) + .09 * (noise(q * vec2(260., 40.)) - .5));   // threads of the silk
        if (!gl_FrontFacing) c *= .76;
        float afar = uClothed * (uLensOn >= 1. ? 1. : smoothstep(.95, 1.9, max(length(dFdx(vDot)), length(dFdy(vDot)))));
        if (afar > 0. && uPaint > .5) { vec4 k = thingTone(vTag.x, 0.); if (k.a > .5) c = mix(c, k.rgb * (1.04 - .5 * vShade), .6 * afar); }      // what the painter does not show of a figure leans to the tone of what he does, ink and all, so that it does not stand out beside the painted parts
        if (uClothed > 0. && uPaint > .5 && vTag.y < 1.5 && gl_FrontFacing) {                              // the painter saw this face: his own strokes
          vec3 rx = dFdx(vHome), ry = dFdy(vHome); vec2 dx = dFdx(vDot), dy = dFdy(vDot); float open = abs(dx.x * dy.y - dx.y * dy.x) / max(length(cross(rx, ry)) * 7000., 1e-9);
          float coarse = uLensOn >= 1. ? 2. : max(length(dx), length(dy)), much = smoothstep(.95, 1.9, coarse) * smoothstep(.10, .34, open); if (much > 0.) much *= brushAt(vWorld, 0.); if (much > 0. || uShow > 0) { float k = open > .07 ? painterSaw(vDot, vHome, vTag.x, .30) : 0.; much *= k; if (k <= .5) mark = 3.; }      // marked seen, but something stood before it: a reading, as in painted.js
           saw = much * uClothed > .5; if (much > 0.) { vec4 t = tileColour(vDot, coarse); c = mix(c, t.rgb, much * t.a * uClothed); }
        }
        if (uShow == 4) { vec2 g = floor(clamp(vDot, 0., 65535.) + .5); float x = mod(g.x, 4096.); gl_FragColor = vec4(floor(x / 16.), mod(x, 16.) * 16. + floor(g.y / 256.), mod(g.y, 256.), saw ? 255. : 0.) / 255.; return; }
        if (uShow == 1) gHatch = hatch(int(mark + .5), vHome, vWorld, vDot);      // the marks' patterns (patterns.js)
        gl_FragColor = finish(c, mark, vTag.x, vDist, false); if (uShow < 2) gl_FragColor.a = STAY;
      }`,
  });
  /* the outline: the same skin a little fatter, only its far side drawn, in ink */
  const outline = new THREE.ShaderMaterial({
    name: 'figure outline', alphaToCoverage: true, uniforms: u(), side: THREE.BackSide,
    vertexShader: STEADY + LENS_GLSL + POSE + NOISE + BRUSH.replace('uniform vec3 uEye;', '') + `
      uniform float uClothed;
      attribute vec4 aBone; attribute vec4 aColour; attribute vec2 aTag; attribute float aHang;
      varying float vDist, vThin; flat varying vec2 vTag; varying vec3 vColour; flat varying float vWay;
      void main(){ mat4 m = posed(aBone.xyz, aBone.w); vec3 w = (m * vec4(position, 1.)).xyz; float z = size(m); vec3 n = normalize(mat3(m) * normal);
        w.y -= aHang * z * smoothstep(-.1, 1., -n.y);
        float d = dotAt(w), line = .0064 * z * (.55 + .9 * noise(vec2(position.x + position.z, position.y) * 17. + aBone.w)), least = .62 * uMinInk * d;
        #ifdef STEADY
        line = least = max(uMinInk * d * weight(z / d), .0024 * z) * (.92 + .16 * noise(vec2(position.x + position.z, position.y) * 9. + aBone.w));
        #endif
        float worn = uClothed * (uLensOn >= 1. ? 1. : smoothstep(1.1, 1.85, d * 82.) * brushAt(w, 0.));      // where the figure wears the painting, the painter's own outline is on it
        vThin = clamp(line / least, .30, 1.); w += n * min(max(line, least), 4. * uMinInk * d) * (1. - worn);
        vTag = aTag; vColour = aColour.rgb; vDist = distance(w, uEye); vWay = givesWay(aBone.w, w, aTag.x); gl_Position = vWay >= 1. ? vec4(2., 2., 2., 1.) : seeWorld(w); }`,
    fragmentShader: SHOW + YIELD + `
      varying float vDist, vThin; flat varying vec2 vTag; varying vec3 vColour;
      void main(){ yield_(); if (uShow > 2) { gl_FragColor = vec4(0.); return; } gl_FragColor = finish(mix(vColour * .8, vec3(${INK}), .25 + .75 * vThin), vTag.y, vTag.x, vDist, true); if (uShow < 2) gl_FragColor.a = STAY; }`,
  });
  const stroke = new THREE.ShaderMaterial({
    name: 'figure strokes', uniforms: u({ uStrokes: { value: strokes } }), side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: STEADY + LENS_GLSL + POSE + `
      #ifdef STEADY
      #define LIFT .0045
      #else
      #define LIFT .009
      #endif
      attribute float aStroke; uniform sampler2D uStrokes;
      varying vec2 vAt; varying float vLong, vDist, vThin; flat varying vec4 vW; flat varying vec2 vTag; flat varying float vWay;
      vec4 get(int k){ int i = int(aStroke + .5) * 6 + k; return texelFetch(uStrokes, ivec2(i % ${strokesWide}, i / ${strokesWide}), 0); }
      vec3 bone(float v){ float w = floor(v / 1024.), r = v - w * 1024., b = floor(r / 32.); return vec3(r - b * 32., b, w / 63.); }
      vec3 put(vec4 p, vec4 n, float fig, out float z, out vec3 nn){ mat4 m = posed(bone(p.w), fig); z = size(m); vec3 w = (m * vec4(p.xyz, 1.)).xyz; nn = length(n.xyz) > .01 ? normalize(mat3(m) * n.xyz) : vec3(0.); w.y -= n.w * z * smoothstep(-.1, 1., -nn.y); return w + (uLensOn >= 1. ? vec3(0., 0., 1.) : normalize(uEye - w)) * LIFT * z; }
      void main(){
        vec4 A = get(0), B = get(1), W = get(2), G = get(3), Na = get(4), Nb = get(5); float z; vec3 na, nb; vec3 wa = put(A, Na, G.x, z, na), wb = put(B, Nb, G.x, z, nb);
        vec4 a = seeWorld(wa), b = seeWorld(wb); const float N = .06; vAt = position.xy; vW = W; vTag = G.yz; vDist = distance(mix(wa, wb, position.x), uEye); vWay = givesWay(G.x, wa, G.y); if (vWay >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
        if (a.w < N || b.w < N) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec4 c = position.x < .5 ? a : b; vec2 sa = a.xy / a.w * uSize, sb = b.xy / b.w * uSize, d = sb - sa; float n = length(d); d = n > 1e-4 ? d / n : vec2(1., 0.);
        float px = W.x * z / dotAt(position.x < .5 ? wa : wb) * .5; vThin = clamp(px / (uMinInk * .5), .12, 1.); px = max(px, uMinInk * .5) + .5;
        #ifdef STEADY
        if (G.w < .5) { float tall = z / dotAt(position.x < .5 ? wa : wb), want = max(uMinInk * weight(tall), .0026 * tall) * clamp(W.x / .0082, .72, 1.15); px = max(want, uMinInk) * .5 + .30; vThin = clamp(want / uMinInk, .4, 1.); } else { px = max(W.x * z / dotAt(wa) * .5, .55) + .45; vThin = 1.; }
        c.xy += d * (position.x < .5 ? -1. : 1.) * px * .45 / uSize * c.w;      // the pieces of one stroke run into each other: no gap where a joint bends
        #endif

        c.xy += vec2(-d.y, d.x) * position.y * px * (W.w > 0. ? mix(1., 1. - W.w, position.x) : 1.) / uSize * c.w;
        vLong = n / max(px, 1.); gl_Position = c; }`,
    fragmentShader: STEADY + SHOW + YIELD + NOISE + `
      #ifdef STEADY
      #define EDGE .75
      #else
      #define EDGE .5
      #endif
      varying vec2 vAt; varying float vLong, vDist, vThin; flat varying vec4 vW; flat varying vec2 vTag;
      void main(){
        float dry = noise(vec2(vAt.x * vLong * .16 + vW.y * 91., vAt.y * 1.3 + vW.y * 37.)), edge = 1. - smoothstep(EDGE, 1., abs(vAt.y) + (dry - .5) * .4), a = edge * vW.z * (vW.z > .99 ? 1. : mix(.7, 1., dry)) * vThin;
        yield_(); if (uShow >= 2) discard;
        vec4 f = finish(vec3(${INK}), vTag.y, vTag.x, vDist, true); f.a = a * STAY * (1. - .92 * smoothstep(uMistFar.x, uMistFar.y, vDist) * (1. - uLensOn)); gl_FragColor = f;
      }`,
  });
  return { wash, outline, stroke };
}
