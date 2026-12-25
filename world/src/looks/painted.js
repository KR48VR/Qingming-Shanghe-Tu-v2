/* The painted look: ink lines, pale washes, silk tone. A look is a skin: it says how things are coloured, never what
   shape they are or where they stand. Another look (lifelike, or night) is another file with the same three materials
   and the same `tones`; world.js is given the look and asks nothing else of it.


   ==== FOR WHOEVER BUILDS A THING: HOW IT GETS ITS PAINT ====
   Mark each face `seen` if it faced the painter at the painted moment, else with its own mark. That is all.
     * pen.face(points, { mark: 'seen' }) is painted from the painting where the painter could see it. Where something
       stood in front of it, or it was turned away, it is treated as added, whatever its mark.
     * pen.face(points, { mark: 'reading' }) (or documented, uncertain) gets a wash in the middle colour of the painted
       part of the same entry, a little paler. Name a `tone` only as a fallback for a thing with nothing painted; with
       `fixed: true` the named tone is always used (when a rule book gives the colour). `shade` 0 to 0.9 darkens.
       A thing of several colours: give its faces part: 0, 1, 2 or 3 (say skin, robe, load) and each takes its own.
     * pen.ink lines of a thing vanish by themselves where the painter drew it: his own lines are there.
     * pen.face(points, { mark: 'uncertain', painted: true }) wears the paint and still keeps its own mark. It
       does not ask whether something stood before it: use it only for a patch known to show in the painting.
   Things that move, or are drawn many at once: use world.washes as the material, with the attributes
       position, aTag (entry number, place of the mark in MARKS, part), and, if wanted, aTone (look.toneIndex(name, fixed) + shade)
     put them where the painter put them, THEN call world.addObject(object). Their painted places are remembered there
     (the matrix of a Mesh, every instance's matrix of an InstancedMesh). Move, turn or re-pose them as you like after
     that: the paint stays on. If you bend the vertices yourself, or fill the instances later, give each vertex aRest
     (world X, Y, Z at the painted moment, and 2), or call world.rememberPlaces(object) once they stand as painted.
     look.washMaterial({ pars, pose, rest }) makes the same material with your own vertex sums: GLSL that sets
     `p` (now) and `q` (at the painted moment), both starting as vec4(position, 1.) before any matrix.
   When your things stand in for hand-drawn outlines: world.built('bridge', ['boat', 'people']) drops those outlines.

   Every material here can also draw other pictures of the same shapes, chosen by `shared.uShow`:
     0 the look;  1 the look tinted by mark (the evidence view);  2 plain numbers: the mark and which entry it is;
     3 the map of what the painter saw (see paint.js);  4 for the try-outs: the painting dot each place is painted from.
   Picture 2 is never shown. It is counted for the evidence view's shares, and read when a visitor taps. */
import * as THREE from 'three';
import { lens, LENS_GLSL } from './lens.js';
import { shade, SHADE_GLSL, DARK } from '../shade.js';
import { HATCH, HATCH_GLSL } from './patterns.js';
import { paint, PAINT_GLSL, DOT_GLSL, STAND_IN, TREE_IN } from './paint.js';
export { Paint, STAND_IN, TREE_IN } from './paint.js';

export const id = 'painted';
export const MARKS = ['none', 'seen', 'documented', 'reading', 'uncertain', 'disagree'];
export const MARK_COLOURS = { seen: '#2f6b4f', documented: '#2c5f94', reading: '#b98118', uncertain: '#8a8378', disagree: '#a23b2a' };
const rgb = h => new THREE.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));

export const MIST = '#dccba4';                       // bare silk, a little paler than the scroll: what lies beyond
export const tones = {                               // fallbacks: washes, by name. Kinds name a tone; only a look knows its colour
  plain: '#a98f69', wall: '#a98e66', wallShade: '#977d58', roof: '#806a50', roofLight: '#927b5c', earth: '#a68d60', earthShade: '#8d754c',
  wood: '#a5834f', woodShade: '#86683d', brick: '#a59069', brickShade: '#8c7852', bark: '#7d6a4b',
  timber: '#94775a', plank: '#a08a66', pale: '#a98f6a', mat: '#80694a', thatch: '#7d6646', reed: '#94805a', cloth: '#9c8564', clothDark: '#58503f', valance: '#a3765a', redwood: '#8f5f42', stone: '#9c8562', clay: '#7f6a4d', basket: '#8f7547', hull: '#8d7553', paper: '#d8c8a0', dark: '#4a3d2b', trodden: '#a08a66',      // what the bridge stretch is built of, read from the painting
};
const names = Object.keys(tones);
/** The number of a tone for aTone. fixed: always this tone, whatever the painting shows. Add a shade from 0 to 0.9. */
export const toneIndex = (n, fixed) => Math.max(0, names.indexOf(n)) + (fixed ? 64 : 0);

export const shared = {
  uShow: { value: 0 }, uAsked: { value: 0 }, uMist: { value: rgb(MIST) }, uMistFar: { value: new THREE.Vector2(60, 260) }, uEye: { value: new THREE.Vector3() },
  uSize: { value: new THREE.Vector2(1, 1) }, uMinInk: { value: 1 }, uTime: { value: 0 }, uFine: { value: 1 }, uGrain: { value: 1 }, uHatch: { value: 1 }, uInside: { value: 0 }, uGiveN: { value: 0 }, uGive: { value: Array.from({ length: 8 }, () => new THREE.Vector2(-1, 0)) }, uSheet: { value: new THREE.Matrix3() }, uSheetAt: { value: new THREE.Vector2() },
  uMarks: { value: [new THREE.Vector3(), ...MARKS.slice(1).map(m => rgb(MARK_COLOURS[m]))] },
  uTones: { value: names.map(n => rgb(tones[n])) }, uTurn: { value: 0 }, uEdge: { value: null }, uRiver: { value: null }, uRiverFar: { value: null },
};
const DRAWN_TONES = () => DRAWN.replace(/\b(PLAIN|ROOF|ROOFLIGHT|THATCH|REED|MAT|BASKET|HULL|BRICK|BRICKSHADE|STONE|CLOTH|VALANCE|CLOTHDARK|PLANK|PALE|TIMBER|WOOD|WOODSHADE|REDWOOD|WALL|WALLSHADE|BARK)\b/g, w => names.findIndex(n => n.toUpperCase() === w));
const EARTH = [.600, .490, .341];                       // the bank as it shows from above beside the bridge, measured on the screen
const ADDED_TONES = () => ADDED.replace(/\bTRODDEN\b/g, names.indexOf('trodden')).replace('EARTHY', `vec3(${EARTH.join(', ')})`);
const uniforms = extra => ({ ...lens, ...paint, ...shared, ...shade, ...extra });

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
/* the same for very fine grain: its squares are counted round, or far from the middle of the world the sums of hash run out of places and the grain turns into steps */
float grainy(vec2 p){ vec2 i = mod(floor(p), 289.), j = mod(i + 1., 289.), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(vec2(j.x, i.y)), f.x), mix(hash(vec2(i.x, j.y)), hash(j), f.x), f.y); }
`;
const SHOW0 = `
precision highp float; precision highp int;
uniform int uShow; uniform vec3 uMist; uniform vec2 uMistFar; uniform vec3 uMarks[6]; uniform float uLensOn; uniform vec4 uLensP; HATCHING
vec4 finish(vec3 c, float mark, float entry, float dist){
  int m = int(mark + .5);
  if (uShow == 2) return vec4(float(m) / 255., mod(entry, 256.) / 255., floor(entry / 256.) / 255., 1.);
  if (uShow == 1) { float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), uMarks[m] * (.55 + .9 * l), .62); c = mix(c, vec3(1.), gHatch * WHITE); }
  float far = smoothstep(uMistFar.x, uMistFar.y, dist) * (1. - uLensOn);
  return vec4(mix(c, uMist, far * (uShow == 1 ? .75 : 1.)), 1.);
}
`;

const SHOW = SHOW0.replace('HATCHING', 'float gHatch = 0.;').replace('WHITE', '0.'), SHOW_MARKED = SHOW0.replace('HATCHING', '').replace('vec4 finish', HATCH_GLSL + 'vec4 finish').replace('WHITE', HATCH.white.toFixed(2));      // thin ink keeps its colour alone

/* BRUSHWORK BY ANGLE. The painter's own pixels belong to his side. He looks along the level and a little down (his ground
   is laid back at .45 of its depth: 24 degrees). Within 20 degrees of that way his brush shows fully, beyond 50 not at
   all, and never from steeply above. turn: how far the thing itself has turned since the painted moment. */
export const BRUSH = `
uniform vec3 uEye;
float brushAt(vec3 w, float turn){
  if (uLensOn >= 1.) return 1.; vec3 v = normalize(uEye - w); if (turn != 0.) { float s = sin(-turn), c = cos(-turn); v.xz = vec2(c * v.x + s * v.z, -s * v.x + c * v.z); }
  float b = smoothstep(.6428, .9397, dot(v, vec3(0., .4104, .9119))) * (1. - smoothstep(.72, .85, v.y)); return mix(b, 1., uLensOn);      // the cosines of 50 and of 20 degrees
}
`;
/* THE DRAWN LOOK. Seen from anywhere else, a surface is drawn in the same hand: a wash in the painting's colour, and the
   pattern of what it is made of in thin dry ink. p: a place on the thing in true metres, n: its face. A pattern finer
   than the screen's dots gives way to its middle tone, so nothing shimmers. */
/* HIS PAINT, HOW NEAR. The picture holds so many dots to a metre and no more. Where the screen shows fewer than a dot of it for each of its own, his strokes
   fall apart into the grain of the scan: there his paint gives way, little by little, to our plain drawing. coarse: dots of the painting to one of the screen. */
export const BEARS = `
float bears(float coarse){ return uLensOn >= 1. ? 1. : smoothstep(.85, 1.6, coarse * uMinInk / 1.1); }
`;
const DRAWN = `
float inkLine(float x, float every, float wide){ float w = fwidth(x), d = abs(fract(x / every - .5) - .5) * every; return (1. - smoothstep(wide * .5, wide * .5 + w * 1.1, d)) * (1. - smoothstep(.16, .42, w / every)); }
float gGrain = 0.;                                        // which way the wood of this face runs (plain.js)
float drawnInk(int t, vec3 p, vec3 n){
  vec3 up = vec3(0., 1., 0.), s = up - n * n.y; s = dot(s, s) > .02 ? normalize(s) : vec3(0., 0., 1.); vec3 u = normalize(cross(s, n)); float a = dot(p, u), b = dot(p, s), k = 0., f0 = max(fwidth(a), fwidth(b)); if (f0 > .13 || (t >= PLAIN && t <= WOODSHADE && f0 > .022 && t != ROOF && t != ROOFLIGHT) || ((t == PLANK || t == PALE || t == TIMBER || t == REDWOOD) && f0 > .022)) return 0.;      // finer than the screen's dots: nothing to draw
  float wob = t == ROOF || t == ROOFLIGHT || t == HULL || t == STONE ? .012 * (noise(vec2(a * 3., b * 3.)) - .5) : 0.;
  if (t == ROOF || t == ROOFLIGHT) { float row = b / .19, col = a / .19, arc = (1. - 4. * pow(fract(col) - .5, 2.)) * .10; k = .42 * inkLine(a + wob, .19, .018) + .50 * inkLine(b + arc * .7 + wob, .19, .018) + .10 * smoothstep(.3, .0, fract(row)); }
  else if (t == THATCH || t == REED) { float w = fwidth(a) * 34.; k = (.55 * smoothstep(.52, .8, noise(vec2(a * 34., b * 2.6))) + .25 * smoothstep(.6, .8, noise(vec2(a * 17. + 9., b * 1.7)))) * (1. - smoothstep(.5, 1.6, w)) + .32 * inkLine(b + .05 * noise(vec2(a * 6., 2.)), .46, .022); }
  else if (t == MAT) { float q = .13; vec2 d = vec2(a + b, a - b) * .7071; float side = step(.5, fract((floor(d.x / q) + floor(d.y / q)) * .5)); float fine = smoothstep(.0, .012, f0); k = mix(.36, .17, fine) * mix(inkLine(d.x, q * .5, mix(.012, .02, fine)), inkLine(d.y, q * .5, mix(.012, .02, fine)), side) + .24 * inkLine(a, 1.05, .025); }      // from a few steps off the weave is a soft grain, not a net of lines
  else if (t == BASKET) { float q = .07; float side = step(.5, fract((floor(a / q) + floor(b / q)) * .5)); k = .5 * mix(inkLine(a, q * .5, .008), inkLine(b, q * .5, .008), side); }
  else if (t == HULL) k = .42 * inkLine(b + wob, .24, .014) + .16 * smoothstep(.6, .85, noise(vec2(a * 2.2, b * 30.)));
  else if (t == BRICK || t == BRICKSHADE) { float r = floor(b / .085); k = .34 * inkLine(b, .085, .008) + .30 * inkLine(a + mod(r, 2.) * .15, .30, .008) * step(.0, 1.); }
  else if (t == STONE) { float r = floor(b / .34); k = .40 * inkLine(b + wob, .34, .02) + .36 * inkLine(a + hash(vec2(r, 3.)) * .7, .78, .02); }
  else if (t == CLOTH || t == VALANCE || t == CLOTHDARK) k = .20 * smoothstep(.5, 1., noise(vec2(a * 6.5 + 1.6 * noise(vec2(b * 1.4, a)), b * .7)));
  else if (t == PLANK || t == PALE || t == TIMBER || t == WOOD || t == WOODSHADE || t == REDWOOD) { float e = cos(gGrain), o = sin(gGrain), along = a * e + b * o, over = b * e - a * o, g = max(fwidth(a), fwidth(b)), f = 1. - smoothstep(.4, 1.4, g * 64.);      // the grain, always along the piece: broad dry strokes, and close by finer ones between
    if (f > 0.) { k = f * .13 * smoothstep(.62, .84, grainy(vec2(along * 1.7, over * 64.))); float h = 1. - smoothstep(.4, 1.2, g * 190.); if (h > 0.) k += h * .20 * smoothstep(.64, .80, grainy(vec2(along * 1.1 + 7., over * 190.))); } }
  else if (t == BARK) k = .62 * smoothstep(.46, .66, noise(vec2(a * 7. + 1.5 * noise(vec2(a * 3., b * 3.)), b * 3.2))) + .3 * smoothstep(.6, .8, noise(vec2(a * 23., b * 9.)));
  else if (t == WALL || t == WALLSHADE) { k = .12 * smoothstep(.58, .85, noise(vec2(a * 1.1, b * .7))) + .10 * smoothstep(.7, .9, noise(vec2(a * 9., b * 2.))); if (f0 < .0042) k += (1. - smoothstep(.0022, .0042, f0)) * (.30 * smoothstep(.64, .78, noise(vec2(a * 2.6 + 2. * noise(vec2(b * 1.7, a * .4)), b * 62.))) * smoothstep(.40, .62, noise(vec2(a * 1.7 + 7., b * 3.1))) + .13 * smoothstep(.62, .8, noise(vec2(a * 8., b * 130.)))); }
  return k > 0. ? clamp(k * (.55 + .6 * noise(vec2(a * 5.3, b * 5.1))), 0., .62) : 0.;
}
`;
const ADDED = `
/* The one rule for added faces: the thing's own painted colour, a little paler, on silk that pools unevenly. */
/* bark, as the painter does it: blots of wet ink over bare silk, darker at their rims, and a dark lumpy edge where the trunk turns away. Drawn by the place alone, so no face of the shape shows. */
float noise3(vec3 p){ float f = floor(p.y), t = p.y - f; t = t * t * (3. - 2. * t); return mix(noise(p.xz + f * vec2(17.3, 5.9)), noise(p.xz + (f + 1.) * vec2(17.3, 5.9)), t); }
vec3 barkColour(vec3 p, vec3 n, vec3 eye){
  vec3 w = p + .13 * (vec3(noise3(p * 5.), noise3(p * 5. + 9.), noise3(p * 5. + 21.)) - .5); float big = noise3(w * vec3(3.1, 1.7, 3.1) + 4.), mid = noise3(w * vec3(9., 6., 9.)), dab = noise3(w * vec3(27., 21., 27.)), fine = noise3(p * 74.), f = fwidth(p.x) + fwidth(p.y) + fwidth(p.z);
  fine = mix(fine, .5, smoothstep(.008, .03, f)); dab = mix(dab, .5, smoothstep(.02, .09, f));
  float wet = big * .55 + mid * .45, turn = 1. - abs(dot(n, eye));                        // where the ink pools; how far the trunk turns away here
  float pool = smoothstep(.44, .60, wet + .34 * (dab - .5) + .16 * (fine - .5)), touch = smoothstep(.56, .70, dab + .5 * (mid - .5) + .2 * (fine - .5)), rim = smoothstep(.40, .46, wet + .3 * (dab - .5)) * (1. - smoothstep(.47, .56, wet + .3 * (dab - .5))), edge = smoothstep(.52, .86, turn + .5 * (dab - .5) + .25 * (mid - .5));
  vec3 c = mix(vec3(.680, .560, .390), vec3(.530, .425, .300), .7 * noise3(p * 2.7) + .25 * (fine - .5)); c = mix(c, vec3(.300, .262, .222), pool * (.62 + .36 * dab)); c = mix(c, vec3(.300, .255, .210), touch * .42 * (1. - .5 * pool));
  return mix(c, vec3(.150, .130, .115), clamp(.34 * rim * (.4 + dab) + .66 * edge, 0., .8));
}
vec3 plainTone(float entry, float part, int tone, float shade){ if (tone == TRODDEN + 64) return uTones[TRODDEN]; bool fixedTone = tone >= 64; vec4 t = vec4(0.); if (!fixedTone) { t = thingTone(entry, part); if (t.a < .5) t = thingTone(entry, 0.); } return (fixedTone || t.a < .5 ? uTones[fixedTone ? tone - 64 : tone] : t.rgb) * (1.05 - .42 * shade); }
vec3 addedColour(float entry, float part, int tone, float shade, vec3 where, vec4 beside, vec2 dot, float cone){      // cone: how far he looks at it from where we stand; the tone round about a patch is taken only there, or it lies about as a mosaic
  if (tone == TRODDEN + 64) {                                     // the ways up to the bridge: planks that give way to the bank's own trodden earth. shade: how far, 0 to .9
    float w = shade / .9, patchy = .6 * noise(where.xz * 1.6) + .4 * noise(where.xz * 6.); w = w <= 0. ? 0. : smoothstep(.34, .72, w + .5 * (patchy - .5));
    vec3 c = mix(uTones[TRODDEN], EARTHY, w); return c * (.955 + .09 * noise(where.xz * .9) + .05 * (noise(where.xz * 7.) - .5));
  }
  bool fixedTone = tone >= 64; vec4 t = vec4(0.); if (!fixedTone) { t = thingTone(entry, part); if (t.a < .5) t = thingTone(entry, 0.); }
  vec3 c = fixedTone || t.a < .5 ? uTones[fixedTone ? tone - 64 : tone] : mix(t.rgb, vec3(.86, .77, .60), .15);
  vec2 q = where.xz + where.y * vec2(.7, .9); float slow = noise(q * .9), quick = noise(q * 7.);
  if (cone > 0. && beside.a < .5) beside = t;                        // a scrap too small to have a tone round about it: the thing's own
  if (!fixedTone && beside.a > .5) {                          // an added patch in the middle of a painted surface: the tone round about it, a little paler, and the silk's threads
    float fine = 1. - smoothstep(.6, 2.4, max(fwidth(dot.x), fwidth(dot.y)));
    vec3 plain = c * (1.05 - .42 * shade) * (.955 + .09 * slow + .05 * (quick - .5)); c = mix(beside.rgb, vec3(.86, .79, .64), .10) * (1.04 - .3 * shade); return mix(plain, c, cone) * (1. + .05 * (slow - .5) + fine * .11 * (noise(dot * vec2(.09, .55)) + noise(dot * vec2(.55, .09)) - 1.));
  }
  return c * (1.05 - .42 * shade) * (.955 + .09 * slow + .05 * (quick - .5));
}
`;
/** Faces: painted where the painter saw them, else a wash. See the top of this file. */
export function washMaterial({ pars = '', pose = '', rest = '' } = {}) {
  return new THREE.ShaderMaterial({
    name: 'wash', uniforms: uniforms({ uRest: { value: new THREE.Matrix4() } }), side: THREE.DoubleSide,
    vertexShader: LENS_GLSL + DOT_GLSL + `
      attribute float aTone; attribute vec3 aTag; attribute vec4 aRest, aRest0, aRest1, aRest2, aRest3; uniform mat4 uRest; uniform int uShow; uniform vec3 uEye; flat varying vec2 vWear; flat varying vec3 vFace;
      varying float vShade; flat varying int vTone; flat varying vec3 vTag; varying vec3 vWorld, vNear; varying float vDist; varying vec2 vDot;
      ${pars}
      void main(){ vec4 p = vec4(position, 1.), q = p; ${pose} ${rest}
        #ifdef USE_INSTANCING
          q = (aRest0.w > .5 ? instanceMatrix : mat4(aRest0, aRest1, aRest2, aRest3)) * q; p = instanceMatrix * p;      // a missing attribute reads (0, 0, 0, 1)
        #endif
        p = modelMatrix * p; q = uRest * q; vWear = vec2(1., 1.); if (aRest.w > 1.5) { q = vec4(aRest.xyz, 1.); vWear = aRest.w < 3.99 ? vec2(1., 10. * (aRest.w - 2.)) : aRest.w < 5.99 ? vec2(0., 10. * (aRest.w - 4.)) : vec2(.7, 10. * (aRest.w - 6.)); }      // may it wear the painter's pixels; the size at which he drew it
        if (uShow == 3) p = q;
        vWorld = p.xyz; vNear = q.xyz - uEye; vDot = dotOf(q.xyz); vDist = distance(p.xyz, uEye); vTone = int(floor(aTone)); vShade = fract(aTone); vTag = vec3(aTag.xy, mod(aTag.z, 128.)); float code = floor(aTag.z / 128.) - 1.; vFace = vec3(0.); if (code >= 0.) { vec2 o = vec2(floor(code / 256.), mod(code, 256.)) / 127. - 1.; vFace = vec3(o, 1. - abs(o.x) - abs(o.y)); if (vFace.z < 0.) vFace.xy = (1. - abs(vFace.yx)) * vec2(vFace.x < 0. ? -1. : 1., vFace.y < 0. ? -1. : 1.); vFace = normalize(vFace); }      // the way the face looks (plain.js)
        gl_Position = uLensOn > .5 && uShow != 3 && vTone == ${64 + names.indexOf('bark')} || uLensOn < 1. && uShow != 3 && vTag.z > 7.5 && vTag.z < 15.5 ? vec4(2., 2., 2., 1.) : seeWorld(p.xyz); }`,      // in the painter's view his own trees stand there, not ours; and only there a doubtful mark is a flat piece of his paint (doubt.js)
    fragmentShader: SHOW_MARKED.replace(HATCH_GLSL, 'uniform vec3 uEye;' + HATCH_GLSL) + NOISE + PAINT_GLSL + BRUSH.replace('uniform vec3 uEye;', '') + BEARS + SHADE_GLSL + DRAWN_TONES() + `
      uniform sampler2D uEdge; uniform float uTurn; flat varying vec2 vWear; flat varying vec3 vFace; uniform vec3 uTones[${names.length}]; varying float vShade; flat varying int vTone; flat varying vec3 vTag; varying vec3 vWorld, vNear; varying float vDist; varying vec2 vDot;
      ` + ADDED_TONES() + `
      void main(){
        vec3 vRest = vNear + uEye;      // measured from the eye, or close up the numbers run out of places and the drawing breaks into specks
        float entry = floor(vTag.x + .5), part = floor(vTag.z + .5); gGrain = floor(part / 16.) * .39269908; part = mod(part, 16.); int mark = int(vTag.y + .5); bool wears = mark == 1, always = part > 7.5; if (always) { part -= 8.; wears = true; } if (vWear.x < .5 || vWear.x < .9 && uLensOn < 1.) wears = false;
        if (uShow == 3 && vWear.x < .5) discard;
        if (uShow == 3) { float d = clamp((nearness(vRest) + 200.) / 400., 0., 1.); d = floor(d * 16383. + .5) * 4. + part; gl_FragColor = vec4(floor(d / 256.), mod(d, 256.), floor(entry / 256.), mod(entry, 256.)) / 255.; return; }
        vec3 rx = dFdx(vNear), ry = dFdy(vNear); vec2 dx = dFdx(vDot), dy = dFdy(vDot);
        float dots = abs(dx.x * dy.y - dx.y * dy.x), coarse = max(length(dx), length(dy)), open = dots / max(length(cross(rx, ry)) * 7000., 1e-9);          // how squarely the face met the painter's eye
        vec4 t = vec4(0.); float his = wears && open > .07 ? brushAt(vWorld, uTurn) * (always ? 1. : bears(1.15 * dots / max(coarse, 1e-6))) : 0., much = wears && uPaint > .5 && open > .07 && (his > 0. || uShow > 0) ? always ? 1. : painterSaw(vDot, vRest, entry, .22) : 0.; bool seen = much > .5; much *= his; bool saw = much > .5; if (much > 0.) t = tileColour(vDot, coarse);
        if (uShow == 4) { vec2 g = floor(clamp(vDot, 0., 65535.) + .5); float x = mod(g.x, 4096.); gl_FragColor = vec4(floor(x / 16.), mod(x, 16.) * 16. + floor(g.y / 256.), mod(g.y, 256.), saw ? 255. : 0.) / 255.; return; }
        vec3 c = t.rgb; if (uShow == 1) { if (much < 1. || t.a < .5) c = mix(plainTone(entry, part, vTone, vShade), t.rgb, much * t.a); }      // with Evidence on, what we add is one flat wash: the pattern on it is the mark's alone
        else if (much < 1. || t.a < .5) {
          bool front = vTone < 64 && vWear.x > .9 && open > .07 && uPaint > .5 && vDot.y > 9. && vDot.y < 1748.; float cone = front ? uLensOn >= 1. ? 1. : brushAt(vWorld, uTurn) * smoothstep(.45, 1., coarse * uMinInk / 1.1) : 0.; if (cone <= 0.) front = false; if (front && mark != 1) { vec4 m = mapAt(vDot, ivec2(0)); front = abs(m.x - nearness(vRest)) < .6; }      // on the side the painter faced, and nothing much before it
          vec3 face = vFace == vec3(0.) ? normalize(floor(normalize(cross(rx, ry)) * 40. + .5)) : vFace; if (!front) cone = 0.; vec3 w = vTone == ${64 + names.indexOf('bark')} && vShade < .001 ? barkColour(vWorld, normalize(cross(dFdx(vWorld), dFdy(vWorld))), normalize(uEye - vWorld)) : addedColour(entry, part, vTone, vShade, vWorld, cone > 0. ? besideTone(vDot, entry) : vec4(0.), vDot, cone);
          w = mix(w, vec3(.17, .135, .095), vTone == ${64 + names.indexOf('bark')} && vShade < .001 ? 0. : drawnInk(vTone >= 64 ? vTone - 64 : vTone, vRest / max(vWear.y, .1), face)); c = mix(w, t.rgb, much * t.a); }
        if (vWorld.y < .02 && uLensOn < 1.) { vec2 e = texture2D(uEdge, vec2((vWorld.x + 40.) / 540., .5)).rg; c = mix(c, uMist, smoothstep(1.5, 9., max(max(e.r - vWorld.z, vWorld.z - e.g), max(3. - vWorld.x, vWorld.x - 423.)))); }      // the banks' sides thin into the silk with the ground
        vec3 up = cross(dFdx(vWorld), dFdy(vWorld)); float under = up.y * up.y > .36 * dot(up, up) ? shadeAt(vWorld, false) : 0.; if (under > 0.) c *= 1. - ${DARK} * under * vec3(1., 1., .86);
        bool ours = under > .3 && !saw;      // where his own strokes show, they are what is told of, shaded or not
        float told = ours ? 3. : mark == 1 && !seen ? 3. : vTag.y; if (uShow == 1) gHatch = hatch(int(told + .5), vDot);
        gl_FragColor = finish(c, told, ours ? uShadeNo : entry, vDist);
      }`,
  });
}

/** The painting's own trees, standing up: outlines cut from the painting, drawn only as far as their ink goes. They are
    seen only in the painter's own view; from anywhere else the drawn tree stands there (kinds/tree.js). */
export function cutMaterial(silk) {
  return new THREE.ShaderMaterial({
    name: 'cut', uniforms: uniforms({ uSilk: silk }), side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: LENS_GLSL + DOT_GLSL + `
      attribute vec3 aTag; attribute vec2 aFoot; uniform vec3 uEye; varying vec2 vDot; varying float vDist, vTurn; flat varying vec3 vTag; attribute vec3 aDrawn;
      void main(){ vDot = dotOf(aDrawn); vDist = distance(position, uEye); vTag = aTag; vTurn = uLensOn > .5 ? 1. : 0.; gl_Position = seeWorld(position); gl_Position.z -= .0002 * gl_Position.w; }`,
    fragmentShader: SHOW + PAINT_GLSL + `
      varying vec2 vDot; varying float vDist, vTurn; flat varying vec3 vTag; uniform sampler2D uSilk;
      void main(){
        if (vTurn < .02 || uPaint < .5) discard; vec4 t = tileColour(vDot, max(length(dFdx(vDot)), length(dFdy(vDot)))); if (t.a < .5) discard;
        vec3 silk = texture2D(uSilk, vDot / vec2(36824., 1757.)).rgb; float ink = smoothstep(.035, .17, dot(silk - t.rgb, vec3(.35, .5, .15))) * vTurn;
        if (uShow >= 2 && (ink < .45 || uShow > 2)) discard; if (ink < .02) discard;
        vec4 f = finish(t.rgb, 1., vTag.x, vDist); if (uShow != 2) f.a = ink * (1. - smoothstep(uMistFar.x, uMistFar.y, vDist) * (1. - uLensOn)); gl_FragColor = f;
      }`,
  });
}

/** The clouds of ink of doubt.js. */
export function doubtMaterial(n) {
  return new THREE.ShaderMaterial({
    name: 'doubt', uniforms: uniforms({ uGives: { value: new Array(n).fill(1) } }), side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: LENS_GLSL + `
      attribute vec2 aCorner; attribute vec3 aFoot; attribute vec4 aSize, aBox; attribute vec2 aTag; attribute float aNth; uniform float uGives[${n}]; uniform vec3 uEye; flat varying float vGives; varying vec2 vAt; flat varying vec4 vSize, vBox; flat varying vec2 vTag; varying vec3 vWorld; varying float vDist;
      void main(){
        vec3 heart = aFoot + vec3(0., aSize.y * .5, 0.), to = normalize(uEye - heart), right = normalize(abs(to.y) > .999 ? vec3(1., 0., 0.) : cross(vec3(0., 1., 0.), to)), up = normalize(mix(vec3(0., 1., 0.), cross(to, right), smoothstep(.35, .8, abs(to.y))));
        vAt = vec2(aCorner.x * (aSize.x + .1), aCorner.y * (aSize.y + .1)); vec3 w = heart + right * vAt.x + up * (vAt.y - aSize.y * .5); w += to * .06;
        vGives = uGives[int(aNth + .5)]; vSize = aSize; vBox = aBox; vTag = aTag; vWorld = w; vDist = distance(w, uEye); gl_Position = uLensOn >= 1. ? vec4(2., 2., 2., 1.) : seeWorld(w); }`,
    fragmentShader: SHOW_MARKED.replace(HATCH_GLSL, 'uniform vec3 uEye;' + HATCH_GLSL) + NOISE + PAINT_GLSL + BRUSH.replace('uniform vec3 uEye;', '') + BEARS + `
      varying vec2 vAt; flat varying float vGives; flat varying vec4 vSize, vBox; flat varying vec2 vTag; varying vec3 vWorld; varying float vDist;
      void main(){
        if (uShow > 2) discard; vec2 warp = vec2(noise(vAt * 4. + vTag.x), noise(vAt * 4. + vTag.x + 31.)) - .5, q = vAt + warp * .14; float mid = (vSize.y + .06) * .5, d = length(vec2(q.x / vSize.x, pow(abs(q.y - mid) / (vSize.y - mid), 1.7)));
        float cloud = (1. - smoothstep(.2, 1., d)) * smoothstep(.1, .75, q.y), trail = q.y < mid ? (1. - smoothstep(.1, .6, abs(q.x) / vSize.x)) * smoothstep(-.02, .4, q.y) * .3 : 0.;      // thickest half way up, thin down to the foot
        float ink = max(cloud, trail) * (.86 + .28 * (noise(vAt * 9. + vTag.x) - .5)) * .7;
        vec2 at = vec2(mix(vBox.x, vBox.z, .5 + .5 * vAt.x / vTag.y), mix(vBox.w, vBox.y, (vAt.y - vSize.z) / max(vSize.w - vSize.z, .01))); float coarse = max(length(dFdx(at)), length(dFdy(at)));
        float his = uPaint > .5 ? brushAt(vWorld, 0.) * bears(coarse) : 0.; his *= 1. - smoothstep(.72, 1.08, length((at - (vBox.xy + vBox.zw) * .5) / max((vBox.zw - vBox.xy) * .5, vec2(9.)))); vec4 t = vec4(0.);      // of his patch only the strokes, not the silk round them: no square
        if (his > 0.) { t = tileColour(at, coarse); vec3 L = vec3(.35, .5, .15); float silk = 0., w = 0.; for (int i = 0; i < 4; i++) { vec4 s = tileColour(at + vec2(i < 2 ? -11. : 11., (i & 1) == 0 ? -11. : 11.), 6.); silk += dot(s.rgb, L) * s.a; w += s.a; } his *= t.a * smoothstep(-.03, .09, silk / max(w, 1.) - dot(t.rgb, L)); }
        float a = mix(ink, .9, his) * vGives; if (a < .02 || uShow == 2 && a < .07) discard;      // even his own strokes come up faintly: nothing here is certain enough to be dark
        vec3 c = vec3(.235, .20, .155);
        if (uShow == 1) { a = max(a, smoothstep(.05, .2, ink) * .8); gHatch = hatch(4, at); }
        float there = a * (1. - smoothstep(uMistFar.x, uMistFar.y, vDist)); if (uShow == 0) { gl_FragColor = vec4(vec3(.36, .33, .27) * there, 1.); return; }      // a glaze: it takes this much of what lies behind away, and so can darken but never lighten (doubt.js)
        vec4 f = finish(c, 4., vTag.x, vDist); if (uShow != 2) f.a = there; gl_FragColor = f;
      }`,
  });
}

/** Ink lines: each a thin quad between two places that always faces the eye. A table holds the lines (pool.js), four
    dots to a line: [A, width in metres] [B, a seed] [how dark, taper, entry, mark] [did the painter draw it at A, at B]. */
export function inkMaterial() {
  return new THREE.ShaderMaterial({
    name: 'ink', uniforms: uniforms({ uLines: { value: null } }), side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `precision highp sampler2D;\n` + LENS_GLSL + `
      attribute float aStroke; uniform sampler2D uLines, uEdge; uniform vec2 uSize; uniform float uMinInk; uniform vec3 uEye;
      varying vec2 vAt; varying float vLong; flat varying vec4 vW; flat varying vec2 vTag; varying float vDist, vThin, vTurn, vSide, vDrew; varying vec2 vEdge; flat varying float vSlim; uniform int uShow; uniform float uTurn;
      ${BRUSH.replace('uniform vec3 uEye;', '')} ${BEARS}
      void main(){
        int i = int(aStroke + .5) * 4, r = i / ${1024 * 4}; i -= r * ${1024 * 4}; vec4 A = texelFetch(uLines, ivec2(i, r), 0), B = texelFetch(uLines, ivec2(i + 1, r), 0), C = texelFetch(uLines, ivec2(i + 2, r), 0), D = texelFetch(uLines, ivec2(i + 3, r), 0);
        vec3 aA = A.xyz, aB = B.xyz; vec4 aW = vec4(A.w, B.w, C.xy);
        vec4 a = seeWorld(aA), b = seeWorld(aB);
        const float N = .06; vAt = position.xy; vW = aW; vTag = vec2(C.z, mod(C.w, 8.)); float slim = floor(C.w / 8.) * .01; vSlim = 0.; vEdge = vec2(0.); vec3 here = mix(aA, aB, position.x); float past = 0.; if (here.y < .1) { vec2 e = texture2D(uEdge, vec2((here.x + 40.) / 540., .5)).rg; past = smoothstep(1.5, 9., max(max(e.r - here.z, here.z - e.g), max(3. - here.x, here.x - 423.))) * (1. - uLensOn); } vDist = distance(here, uEye); vDrew = uLensOn >= 1. ? mix(D.z, D.w, position.x) : mix(D.x, D.y, position.x);
        vSide = vDrew > 0. ? brushAt(here, uTurn) * bears(150. / (projectionMatrix[1][1] * uSize.y) * vDist) : 0.; vTurn = aW.y < 5. || uLensOn <= .5 ? past : 1.;      // a seed over 10: a tree's stroke, which gives way to the painted tree in the painter's view
        if (a.w < N && b.w < N) { gl_Position = vec4(2., 2., 2., 1.); return; }
        if (a.w < N) a = mix(a, b, (N - a.w) / (b.w - a.w)); else if (b.w < N) b = mix(b, a, (N - b.w) / (a.w - b.w));
        vec4 c = position.x < .5 ? a : b;
        vec2 sa = a.xy / a.w * uSize, sb = b.xy / b.w * uSize, d = sb - sa; float n = length(d); d = n > 1e-4 ? d / n : vec2(1., 0.);
        float perMetre = uLensOn >= 1. ? length(d) * n / max(distance(aA, aB), 1e-3) : projectionMatrix[1][1] * uSize.y / c.w;
        float px = aW.x * perMetre * .5; vThin = clamp(px / (uMinInk * .5), .25, 1.); px = clamp(px, uMinInk * .5, uMinInk * 2.6) + .5;      // a line drawn by hand: it does not grow into a slab as one walks up to it
        float w = aW.w > 0. ? mix(1., 1. - aW.w, position.x) : 1.;
        if (uShow == 1 && slim > 0. && vTag.y > 1.5) { float k = uMinInk / 1.1, wide = slim * perMetre, much = (1. - smoothstep(6. * k, 8. * k, wide)) * smoothstep(.7 * k, 1.4 * k, wide + aW.x * perMetre) * smoothstep(9. * k, 15. * k, n * .5); if (much > 0.) { vSlim = much; px = mix(px, 4.2 * k, much); w = 1.; vEdge = vec2(position.x * n * .5, position.y * px); } }      // a part too thin for a pattern: this one of its lines carries the mark (slim.js)
        c.xy += vec2(-d.y, d.x) * position.y * px * w / uSize * c.w; c.z -= uLensOn > 0. ? .0004 * c.w : -projectionMatrix[3][2] * (.08 + (vSlim > 0. ? slim : 0.)) / c.w;      // 8 centimetres nearer the eye, however far off: lines indoors must not show through a roof from high up
        vLong = n / max(px, 1.); gl_Position = c; }`,
    fragmentShader: SHOW_MARKED + NOISE + `
      uniform float uPaint; varying vec2 vEdge; flat varying float vSlim; varying vec2 vAt; varying float vLong; flat varying vec4 vW; flat varying vec2 vTag; varying float vDist, vThin, vTurn, vSide, vDrew;
      void main(){
        float his = uPaint > .5 && vW.y < 5. && vDrew > .5 ? vSide : 0.; if (uShow > 2 || his > .97) discard;                 // seen from his side, the painter's own line is there
        float dry = vThin < .8 ? .5 : noise(vec2(vAt.x * vLong * .16 + vW.y * 91., vAt.y * 1.3 + vW.y * 37.));      // thinner than a dot: no room for the brush to run dry
        float edge = 1. - smoothstep(.55, 1., abs(vAt.y) + (dry - .5) * .5);
        float a = edge * vW.z * mix(.62, 1., dry) * vThin * (1. - vTurn) * (1. - his);
        if (vSlim > 0.) { float k = uMinInk / 1.1, white = hatchEdge(int(vTag.y + .5), vEdge.x, vEdge.y), body = clamp(3.2 - abs(vEdge.y) / k, 0., 1.); a = mix(a, max(white, body * .85), vSlim); gHatch = white * vSlim; }
        if ((uShow == 2 && a < .3) || a < .004) discard;
        vec4 f = finish(vec3(.16, .125, .085), vTag.y, vTag.x, vDist);
        if (uShow != 2) f.a = a * (1. - .92 * smoothstep(uMistFar.x, uMistFar.y, vDist) * (1. - uLensOn));
        gl_FragColor = f;
      }`,
  });
}

/* THE RIVER'S LINES are the painter's own, traced from the painting (data/river.png, checks/make_river.py). At the painted moment they lie
   where he drew them. Once time runs they drift down the stream, slowly: two copies, each carried along and faded out before it has gone
   far, so that no whirl is ever torn. That they move is ours. Red: nearness to a stroke; green: his own (1), or filled in where the river is hidden (0). */
const RIVER = `
const float PACE = 9., SPAN = 13.;                                // dots a second (at most 14 with the water's own breath); seconds a copy lives
vec3 riverAt(vec2 d){ return uHatch < .25 ? vec3(.5, 0., 1.) : texture2D(uRiver, vec2((d.x - 15400.) / 5440., 1. - d.y / 1424.)).rgb; }      // uHatch 0: without its lines, for the checks
vec3 riverFar(vec2 d, float g){ return uHatch < .25 ? vec3(0., 0., 1.) : textureLod(uRiverFar, vec2((d.x - 15400.) / 5440., 1. - d.y / 1424.), log2(max(g * .5, .5))).rgb; }      // how fine is told by the way across the lines: along them nothing is lost
/* How much ink lies here. d: a dot of the painting; f: dots to one of the screen, the wider way; g: how many dots down one dot of the screen goes. A line is drawn from how far above or below it a
   place lies: always as thin, on the screen, as a hair of a brush, and smooth. As one rises, his strokes would run together: only the longest stay, and far up they give way to their middle tone. */
float gDown = 1.;                                                          // how much of the way across the lines goes down the screen: 1 or -1 when all of it does
float away(float o, float g){ float e = o / g * (gDown < 0. ? -1. : 1.); return abs(e + .06 * gDown * gDown * sin(6.2832 * (gl_FragCoord.y + e))); }      // in dots of the screen; a level line that would fall just between two rows leans to the nearer, or it would look twice as thick
float strokes(vec2 d, float f, float g){
  f = max(g, f * .5); float hair = .45 + .374 * uMinInk, all = 1. - smoothstep(1.2, 1.9, f), few = smoothstep(1., 1.7, f) * (1. - smoothstep(7., 12., f)), ink = 0.; g = max(g, 1e-3);
  if (all > 0.) { vec3 v = riverAt(d); ink = clamp(hair - away((v.b * 255. - 128.) / 48., g), 0., 1.) * (1. - smoothstep(1.1, 2.1, (1. - v.r * 1.0119) * 14. - g * .45)) * all; }
  if (few > 0.) { vec3 v = riverFar(d, g); ink = max(ink, clamp(hair - away((v.b * 255. - 128.) / 12., g), 0., 1.) * (1. - smoothstep(4., 9., (1. - v.r * 1.0119) * 70. - g)) * few); }
  return mix(ink, .15, smoothstep(6., 12., f)); }
vec3 riverLines(vec2 d, float t, float f, float g){                        // how much ink, whose line, and how the ink lies round about
  if (t <= 0.) { vec3 A = riverAt(d); return vec3(strokes(d, f, g), A.g, .5); }
  vec2 sway = min(t * .2, 1.) * vec2(2.5 * sin(d.y * .031 + t * .21), 1.8 * sin(d.x * .017 - t * .27)); float a = fract(t / SPAN + .5) - .5, b = fract(t / SPAN) - .5, k = 1. - 2. * abs(a);
  return vec3(max(strokes(d + sway - vec2(PACE * SPAN * b, 0.), f, g) * smoothstep(.2, .65, 1. - k), strokes(d + sway - vec2(PACE * SPAN * a, 0.), f, g) * smoothstep(.2, .65, k)), 0., .5);      // one set of strokes gives way to the next: neither fades to a ghost on the way
}
`;
/** The ground and the water: the painting's own brushwork, seen through the painter's view.
    aDot is the painting dot each place shows; aLevel its place on the level ground, for the water's edge. */
export function groundMaterial({ silk, isWater, isBank }) {
  return new THREE.ShaderMaterial({
    name: isWater ? 'water' : 'ground', side: THREE.DoubleSide,
    uniforms: uniforms({ uTile: { value: null }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uHas: { value: 0 }, uMask: { value: null }, uMaskBox: { value: new THREE.Vector4() }, uSilk: silk }),
    vertexShader: LENS_GLSL + `
      attribute vec2 aDot, aLevel; varying vec2 vDot, vLevel; varying vec3 vWorld; varying float vDist; uniform vec3 uEye;
      void main(){ vDot = aDot; vLevel = aLevel; vWorld = position; vDist = distance(position, uEye); gl_Position = seeWorld(position); }`,
    fragmentShader: SHOW_MARKED.replace(HATCH_GLSL, 'uniform vec3 uEye;' + HATCH_GLSL) + NOISE + PAINT_GLSL + BRUSH.replace('uniform vec3 uEye;', '') + (isWater || isBank ? '' : SHADE_GLSL) + `
      uniform sampler2D uEdge; varying vec2 vDot, vLevel; varying vec3 vWorld; varying float vDist; uniform float uTime, uFine, uGrain, uAsked;
      uniform sampler2D uTile, uMask, uSilk${isWater ? ', uRiver, uRiverFar' : ''}; uniform vec4 uBox, uMaskBox; uniform float uHas;
      ${isWater ? RIVER : ''}
      void main(){
        ${isWater || isBank ? '' : 'if (texture2D(uMask, (vLevel - uMaskBox.xy) / uMaskBox.zw).r > .5) discard;'}
        vec2 dot0 = vDot;
        ${isWater ? `if (uLensOn > 0.) { float stir = min(uTime * .25, 1.);
        dot0 += stir * vec2(3.2 * sin(vDot.y * .045 + uTime * .9 + 2. * noise(vDot * .01)), 1.6 * sin(vDot.x * .03 - uTime * .7 + 3. * noise(vDot * .013))); }` : ''}
        float off = max(max(-vDot.y, vDot.y - ${1757}.), max(-vDot.x, vDot.x - ${36824}.));      // dots beyond the painting's edge
        bool ours = uLensOn < 1. && ${isWater ? 'true' : 'vDot.x > 15400. && vDot.x < 20900.'};      // the river is drawn by us, from his lines; so is the ground of the bridge stretch, where hardly a hand's breadth is left between those who stand on it
        float cover = ours || off > 0. || vDot.x < 14. || vDot.x > 36798. || vDot.y < 9. || vDot.y > 1748. ? 1. : texture2D(uMask, (vDot - uMaskBox.xy) / uMaskBox.zw).g, his = 0.;
        if (uShow >= 3) discard; if (!ours) { cover = smoothstep(.2, .7, cover); if (cover < 1.) cover = max(cover, 1. - brushAt(vWorld, 0.)); }                 // the mask holds the hand-drawn outlines and, round every built thing, a margin
        vec3 silk = texture2D(uSilk, clamp(vDot / vec2(36824., 1757.), vec2(.0008, .02), vec2(.9992, .98))).rgb;
        float near = 1. - smoothstep(6., 45., vDist * (1. - uLensOn));
        float fd = max(length(dFdx(vDot)), length(dFdy(vDot))), weave = uShow == 1 ? 0. : fd < ${isWater ? '1.2' : '2.6'} || uLensOn > 0. ? (1. - smoothstep(${isWater ? '.6, 1.2' : '1.3, 2.6'}, fd) * (1. - uLensOn)) * ((noise(vDot * vec2(.05, .55)) + noise(vDot * vec2(.55, .05)) - 1.) * .13 + ${isWater || isBank ? '(near > 0. ? (noise(vDot * vec2(.3, 1.1)) - .5) * .10 * near : 0.)' : '0.'}) * uFine : 0.;   // threads of the silk, where the screen can show them
        ${!isWater && !isBank ? 'if (uLensOn < 1. && uShow != 1) weave = weave * (.45 + .55 * smoothstep(.2, 1.2, fd)) + .045 * (noise(vWorld.xz * vec2(.31, .52) + 3.) - .5) * (.55 + .9 * noise(vWorld.xz * vec2(1.7, 2.6)));      // trodden ground is no even cloth: wetter and drier washes, a few steps across, and the threads fainter close by' : ''}
        ${isWater ? 'weave *= mix(1., .3 + .7 * smoothstep(.15, .7, fd), 1. - uLensOn);      // close by, the threads would lie coarser than the water’s own lines' : ''}
        silk = silk * (1. + weave${isWater ? '' : ' + (uShow == 1 ? 0. : .05 * (noise(vDot * .02) - .5))'});
        vec3 c = silk;
        if (uHas > .5 && cover < 1.) c = mix(texture2D(uTile, (dot0 - uBox.xy) / uBox.zw).rgb, silk, cover);
        ${isWater ? 'c *= mix(vec3(.80, .90, .93), vec3(.97, .99, .99), uLensOn);' : ''}
        if (cover > 0.${isWater ? ' && (uShow != 1 || uTime <= 0.)' : ' && uShow != 1'}) {                                         // DRAWN, not painted: the water's lines and the earth's dry strokes, in our own ink
          vec2 q = vWorld.xz; float f = max(fwidth(q.x), fwidth(q.y)); if (f < ${isWater ? '9.' : '.17'}) {
          ${isWater ? `vec2 down = vec2(dFdx(vDot.y), dFdy(vDot.y)); gDown = -down.y / max(length(down), 1e-6); vec3 r = riverLines(vDot, uTime, fd, length(down)); his = r.y * (1. - uLensOn); r.xz *= 1. - uLensOn; c *= 1. + .045 * (1. - uLensOn); c = mix(c, vec3(.25, .24, .20), cover * r.x * .50 * uFine);`
          : `float line = smoothstep(.55, .8, noise(q * .33)); if (line > 0.) line *= smoothstep(.70, .86, noise(vec2(q.x * .55 + q.y * .2, q.y * 5.5))) * (1. - smoothstep(.05, .18, f)); if (line > 0.) c = mix(c, vec3(.30, .235, .16), cover * line * .22 * uFine);`}
        } }
        ${isBank ? 'c *= .9;' : ''}
        // ADDED, not painted: close to a walker the painting runs out of dots, so the threads of the silk and small
        // specks of ink are drawn here to keep it silk and ink. uGrain is the walker's size, or 0 when not walking.
        float grain = 0., close = uGrain > 0. ? 1. - smoothstep(2.5, 11., vDist / uGrain) : 0.;
        if (close > 0. && (uShow != 1 || cover <= .5)) {
          vec2 q = vWorld.xz / uGrain, s = q * 58.; float soft = 1. - smoothstep(.35, 1.1, max(fwidth(s.x), fwidth(s.y)));
          float over = step(.5, fract((floor(s.x) + floor(s.y)) * .5)), thread = mix(abs(fract(s.x) - .5), abs(fract(s.y) - .5), over);
          float slub = noise(vec2(q.x * 3., q.y * 46.)) + noise(vec2(q.x * 46., q.y * 3.)) - 1.;
          float weave2 = close * (soft * (.10 - .42 * thread) + .11 * slub); c *= 1. + weave2;
          vec2 g = q * 9., cell = floor(g); float speck = 0.; if (hash(cell) >= .86) { float r = .05 + .16 * hash(cell + 7.);
          speck = (1. - smoothstep(r * .5, r, distance(fract(g), vec2(.25 + .5 * hash(cell + 3.), .25 + .5 * hash(cell + 5.))) + .06 * (noise(q * 60.) - .5))); }
          float dry = smoothstep(.55, .75, noise(q * .8)); if (dry > 0.) dry *= smoothstep(.68, .8, noise(vec2(q.x * 1.7 + q.y * .4, q.y * 21.)));
          c = mix(c, vec3(.27, .2, .13), close * (.42 * speck + .13 * dry)); grain = abs(weave2) + close * (.42 * speck + .13 * dry);
        }
        // THE EDGE OF THE WORLD: past the last painted thing the ground thins into bare silk
        vec2 edge = texture2D(uEdge, vec2((vWorld.x + 40.) / 540., .5)).rg; float past = max(max(edge.r - vWorld.z, vWorld.z - edge.g), max(3. - vWorld.x, vWorld.x - 423.)); c = mix(c, uMist, max(smoothstep(1.5, 12., past) * (1. - uLensOn), smoothstep(0., 620., max(-vDot.x, vDot.x - 36824.))));
        float before = step(.66, texture2D(uMask, (vDot - uMaskBox.xy) / uMaskBox.zw).g);      // whether something stands before this spot in the painting, whoever drew the surface that lies here: inside an outline, not in the rim spread round it (ground.js)
        ${isWater ? 'if (his > .5) cover = 0.;' : ''} float mark = off > 0. ? 4. : cover > .5 || grain > .05 ? 3. : 1.;             // where the added grain shows, it counts as added
        ${isWater || isBank ? 'const float under = 0., no = 0.;' : `float under = shadeAt(vWorld, true), no = 0.; if (under > 0.) { if (uShow != 1) under *= .9 + .1 * noise(vWorld.xz * 9.); if (under > .3) { no = uShadeNo; mark = 3.; } c *= 1. - ${DARK} * under * vec3(1., 1., .86); }`}
        if (uShow == 2 && uAsked > .5 && no < .5) mark = off > 0. ? 4. : before > .5 ? 3. : 1.;      // a tap asks that; the shares of the marks ask who drew it
        if (uShow == 1) gHatch = hatch(int(mark + .5), vDot);
        gl_FragColor = finish(c, mark, no, vDist);
      }`,
  });
}
