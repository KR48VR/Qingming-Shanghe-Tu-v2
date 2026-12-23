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
import { paint, PAINT_GLSL, DOT_GLSL, STAND_IN } from './paint.js';
export { Paint, STAND_IN } from './paint.js';

export const id = 'painted';
export const MARKS = ['none', 'seen', 'documented', 'reading', 'uncertain', 'disagree'];
export const MARK_COLOURS = { seen: '#2f6b4f', documented: '#2c5f94', reading: '#b98118', uncertain: '#8a8378', disagree: '#a23b2a' };
const rgb = h => new THREE.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));

export const MIST = '#dccba4';                       // bare silk, a little paler than the scroll: what lies beyond
export const tones = {                               // fallbacks: washes, by name. Kinds name a tone; only a look knows its colour
  plain: '#b9a27a', wall: '#bda77f', wallShade: '#a8926b', roof: '#8d7a58', roofLight: '#a08b66', earth: '#a68d60', earthShade: '#8d754c',
  wood: '#a5834f', woodShade: '#86683d', brick: '#a59069', brickShade: '#8c7852', bark: '#5d4c33',
  timber: '#94775a', plank: '#a08a66', pale: '#b5a27c', mat: '#80694a', thatch: '#7d6646', reed: '#94805a', cloth: '#a08d6a', clothDark: '#58503f', valance: '#a3765a', redwood: '#8f5f42', stone: '#9c8562', clay: '#7f6a4d', basket: '#8f7547', hull: '#8d7553', paper: '#d8c8a0', dark: '#4a3d2b',      // what the bridge stretch is built of, read from the painting
};
const names = Object.keys(tones);
/** The number of a tone for aTone. fixed: always this tone, whatever the painting shows. Add a shade from 0 to 0.9. */
export const toneIndex = (n, fixed) => Math.max(0, names.indexOf(n)) + (fixed ? 64 : 0);

export const shared = {
  uShow: { value: 0 }, uMist: { value: rgb(MIST) }, uMistFar: { value: new THREE.Vector2(60, 260) }, uEye: { value: new THREE.Vector3() },
  uSize: { value: new THREE.Vector2(1, 1) }, uMinInk: { value: 1 }, uTime: { value: 0 }, uFine: { value: 1 }, uGrain: { value: 1 },
  uMarks: { value: [new THREE.Vector3(), ...MARKS.slice(1).map(m => rgb(MARK_COLOURS[m]))] },
  uTones: { value: names.map(n => rgb(tones[n])) },
};
const uniforms = extra => ({ ...lens, ...paint, ...shared, ...extra });

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
`;
const SHOW = `
precision highp float; precision highp int;
uniform int uShow; uniform vec3 uMist; uniform vec2 uMistFar; uniform vec3 uMarks[6]; uniform float uLensOn; uniform vec4 uLensP;
vec4 finish(vec3 c, float mark, float entry, float dist){
  int m = int(mark + .5);
  if (uShow == 2) return vec4(float(m) / 255., mod(entry, 256.) / 255., floor(entry / 256.) / 255., 1.);
  if (uShow == 1) { float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), uMarks[m] * (.55 + .9 * l), .62); }
  float far = smoothstep(uMistFar.x, uMistFar.y, dist) * (1. - uLensOn);
  return vec4(mix(c, uMist, far * (uShow == 1 ? .75 : 1.)), 1.);
}
`;

const ADDED = `
/* The one rule for added faces: the thing's own painted colour, a little paler, on silk that pools unevenly. */
vec3 addedColour(float entry, float part, int tone, float shade, vec3 where, vec4 beside, vec2 dot, bool front){
  bool fixedTone = tone >= 64; vec4 t = thingTone(entry, part); if (t.a < .5) t = thingTone(entry, 0.);
  vec3 c = fixedTone || t.a < .5 ? uTones[fixedTone ? tone - 64 : tone] : mix(t.rgb, vec3(.86, .79, .64), .24);
  vec2 q = where.xz + where.y * vec2(.7, .9);
  if (front && beside.a < .5) beside = t;                        // a scrap too small to have a tone round about it: the thing's own
  if (!fixedTone && beside.a > .5) {                          // an added patch in the middle of a painted surface: the tone round about it, a little paler, and the silk's threads
    float fine = 1. - smoothstep(.6, 2.4, max(fwidth(dot.x), fwidth(dot.y)));
    c = mix(beside.rgb, vec3(.86, .79, .64), .10) * (1.04 - .3 * shade); return c * (1. + .05 * (noise(q * .9) - .5) + fine * .11 * (noise(dot * vec2(.09, .55)) + noise(dot * vec2(.55, .09)) - 1.));
  }
  return c * (1.05 - .42 * shade) * (.955 + .09 * noise(q * .9) + .05 * (noise(q * 7.) - .5));
}
`;
/** Faces: painted where the painter saw them, else a wash. See the top of this file. */
export function washMaterial({ pars = '', pose = '', rest = '' } = {}) {
  return new THREE.ShaderMaterial({
    name: 'wash', uniforms: uniforms({ uRest: { value: new THREE.Matrix4() } }), side: THREE.DoubleSide,
    vertexShader: LENS_GLSL + DOT_GLSL + `
      attribute float aTone; attribute vec3 aTag; attribute vec4 aRest, aRest0, aRest1, aRest2, aRest3; uniform mat4 uRest; uniform int uShow; uniform vec3 uEye;
      varying float vShade; flat varying int vTone; flat varying vec3 vTag; varying vec3 vWorld, vRest; varying float vDist; varying vec2 vDot;
      ${pars}
      void main(){ vec4 p = vec4(position, 1.), q = p; ${pose} ${rest}
        #ifdef USE_INSTANCING
          q = (aRest0.w > .5 ? instanceMatrix : mat4(aRest0, aRest1, aRest2, aRest3)) * q; p = instanceMatrix * p;      // a missing attribute reads (0, 0, 0, 1)
        #endif
        p = modelMatrix * p; q = uRest * q; if (aRest.w > 1.5) q = vec4(aRest.xyz, 1.);
        if (uShow == 3) p = q;
        vWorld = p.xyz; vRest = q.xyz; vDot = dotOf(q.xyz); vDist = distance(p.xyz, uEye); vTone = int(floor(aTone)); vShade = fract(aTone); vTag = aTag; gl_Position = seeWorld(p.xyz); }`,
    fragmentShader: SHOW + NOISE + PAINT_GLSL + `
      uniform vec3 uTones[${names.length}]; varying float vShade; flat varying int vTone; flat varying vec3 vTag; varying vec3 vWorld, vRest; varying float vDist; varying vec2 vDot;
      ` + ADDED + `
      void main(){
        float entry = floor(vTag.x + .5), part = floor(vTag.z + .5); int mark = int(vTag.y + .5); bool wears = mark == 1, always = part > 7.5; if (always) { part -= 8.; wears = true; }
        if (uShow == 3) { float d = clamp((nearness(vRest) + 200.) / 400., 0., 1.); d = floor(d * 16383. + .5) * 4. + part; gl_FragColor = vec4(floor(d / 256.), mod(d, 256.), floor(entry / 256.), mod(entry, 256.)) / 255.; return; }
        vec3 rx = dFdx(vRest), ry = dFdy(vRest); vec2 dx = dFdx(vDot), dy = dFdy(vDot);
        float open = abs(dx.x * dy.y - dx.y * dy.x) / max(length(cross(rx, ry)) * 7000., 1e-9);          // how squarely the face met the painter's eye
        vec4 t = vec4(0.); float much = wears && uPaint > .5 && open > .07 ? always ? 1. : painterSaw(vDot, vRest, entry, .22) : 0.; bool saw = much > .5; if (much > 0.) t = tileColour(vDot);
        if (uShow == 4) { vec2 g = floor(clamp(vDot, 0., 65535.) + .5); float x = mod(g.x, 4096.); gl_FragColor = vec4(floor(x / 16.), mod(x, 16.) * 16. + floor(g.y / 256.), mod(g.y, 256.), saw ? 255. : 0.) / 255.; return; }
        vec3 c = t.rgb; if (much < 1. || t.a < .5) {
          bool front = open > .07 && uPaint > .5; if (front) { vec4 m = mapAt(vDot, ivec2(0)); front = abs(m.x - nearness(vRest)) < .6; }      // on the side the painter faced, and nothing much before it
          c = mix(addedColour(entry, part, vTone, vShade, vWorld, front ? besideTone(vDot, entry) : vec4(0.), vDot, front), t.rgb, much * t.a); }
        gl_FragColor = finish(c, mark == 1 && !saw ? 3. : vTag.y, entry, vDist);
      }`,
  });
}

/** The painting's own trees, standing up: outlines cut from the painting, drawn only as far as their ink goes. They are
    right from the painter's side; as the visitor walks round, they give way to the drawn branches. */
export function cutMaterial(silk) {
  return new THREE.ShaderMaterial({
    name: 'cut', uniforms: uniforms({ uSilk: silk }), side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: LENS_GLSL + DOT_GLSL + `
      attribute vec3 aTag; attribute vec2 aFoot; uniform vec3 uEye; varying vec2 vDot; varying float vDist, vTurn; flat varying vec3 vTag; attribute vec3 aDrawn;
      void main(){ vDot = dotOf(aDrawn); vDist = distance(position, uEye); vTag = aTag; vec2 v = uEye.xz - aFoot; vTurn = uLensOn > .5 ? 1. : smoothstep(.62, .86, v.y / max(length(v), .01)); gl_Position = seeWorld(position); gl_Position.z -= .0002 * gl_Position.w; }`,
    fragmentShader: SHOW + PAINT_GLSL + `
      varying vec2 vDot; varying float vDist, vTurn; flat varying vec3 vTag; uniform sampler2D uSilk;
      void main(){
        if (vTurn < .02 || uPaint < .5) discard; vec4 t = tileColour(vDot); if (t.a < .5) discard;
        vec3 silk = texture2D(uSilk, vDot / vec2(36824., 1757.)).rgb; float ink = smoothstep(.035, .17, dot(silk - t.rgb, vec3(.35, .5, .15))) * vTurn;
        if (uShow >= 2 && (ink < .45 || uShow > 2)) discard; if (ink < .02) discard;
        vec4 f = finish(t.rgb, 1., vTag.x, vDist); if (uShow != 2) f.a = ink * (1. - smoothstep(uMistFar.x, uMistFar.y, vDist) * (1. - uLensOn)); gl_FragColor = f;
      }`,
  });
}

/** Ink lines: each a thin quad between two places that always faces the eye. A table holds the lines (pool.js), four
    dots to a line: [A, width in metres] [B, a seed] [how dark, taper, entry, mark] [did the painter draw it at A, at B]. */
export function inkMaterial() {
  return new THREE.ShaderMaterial({
    name: 'ink', uniforms: uniforms({ uLines: { value: null } }), side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `precision highp sampler2D;\n` + LENS_GLSL + `
      attribute float aStroke; uniform sampler2D uLines; uniform vec2 uSize; uniform float uMinInk; uniform vec3 uEye;
      varying vec2 vAt; varying float vLong; flat varying vec4 vW; flat varying vec2 vTag; varying float vDist, vThin, vTurn, vSide, vDrew;
      void main(){
        int i = int(aStroke + .5) * 4, r = i / ${1024 * 4}; i -= r * ${1024 * 4}; vec4 A = texelFetch(uLines, ivec2(i, r), 0), B = texelFetch(uLines, ivec2(i + 1, r), 0), C = texelFetch(uLines, ivec2(i + 2, r), 0), D = texelFetch(uLines, ivec2(i + 3, r), 0);
        vec3 aA = A.xyz, aB = B.xyz; vec4 aW = vec4(A.w, B.w, C.xy);
        vec4 a = seeWorld(aA), b = seeWorld(aB);
        const float N = .06; vAt = position.xy; vW = aW; vTag = C.zw; vec3 here = mix(aA, aB, position.x); vDist = distance(here, uEye); vDrew = mix(D.x, D.y, position.x);
        vec2 v = uEye.xz - here.xz; float side = uLensOn > .5 ? 1. : v.y / max(length(v), .01); vSide = side; vTurn = aW.y < 5. ? 0. : uLensOn > .5 ? 1. : smoothstep(.62, .86, side);      // a seed over 10: a tree's branch, which gives way to the painted tree
        if (a.w < N && b.w < N) { gl_Position = vec4(2., 2., 2., 1.); return; }
        if (a.w < N) a = mix(a, b, (N - a.w) / (b.w - a.w)); else if (b.w < N) b = mix(b, a, (N - b.w) / (a.w - b.w));
        vec4 c = position.x < .5 ? a : b;
        vec2 sa = a.xy / a.w * uSize, sb = b.xy / b.w * uSize, d = sb - sa; float n = length(d); d = n > 1e-4 ? d / n : vec2(1., 0.);
        float perMetre = uLensOn >= 1. ? length(d) * n / max(distance(aA, aB), 1e-3) : projectionMatrix[1][1] * uSize.y / c.w;
        float px = aW.x * perMetre * .5; vThin = clamp(px / (uMinInk * .5), .25, 1.); px = max(px, uMinInk * .5) + .5;
        float w = aW.w > 0. ? mix(1., 1. - aW.w, position.x) : 1.;
        c.xy += vec2(-d.y, d.x) * position.y * px * w / uSize * c.w; c.z -= uLensOn > 0. ? .0004 * c.w : -projectionMatrix[3][2] * .08 / c.w;      // 8 centimetres nearer the eye, however far off: lines indoors must not show through a roof from high up
        vLong = n / max(px, 1.); gl_Position = c; }`,
    fragmentShader: SHOW + NOISE + `
      uniform float uPaint; varying vec2 vAt; varying float vLong; flat varying vec4 vW; flat varying vec2 vTag; varying float vDist, vThin, vTurn, vSide, vDrew;
      void main(){
        if (uShow > 2 || (uPaint > .5 && vW.y < 5. && vSide > .3 && vDrew > .5)) discard;                 // seen from his side, the painter's own line is there
        float dry = noise(vec2(vAt.x * vLong * .16 + vW.y * 91., vAt.y * 1.3 + vW.y * 37.));
        float edge = 1. - smoothstep(.55, 1., abs(vAt.y) + (dry - .5) * .5);
        float a = edge * vW.z * mix(.62, 1., dry) * vThin * (1. - vTurn);
        if ((uShow == 2 && a < .3) || a < .004) discard;
        vec4 f = finish(vec3(.16, .125, .085), vTag.y, vTag.x, vDist);
        if (uShow != 2) f.a = a * (1. - .92 * smoothstep(uMistFar.x, uMistFar.y, vDist) * (1. - uLensOn));
        gl_FragColor = f;
      }`,
  });
}

/** The ground and the water: the painting's own brushwork, seen through the painter's view.
    aDot is the painting dot each place shows; aLevel its place on the level ground, for the water's edge. */
export function groundMaterial({ silk, isWater, isBank }) {
  return new THREE.ShaderMaterial({
    name: isWater ? 'water' : 'ground', side: THREE.DoubleSide,
    uniforms: uniforms({ uTile: { value: null }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uHas: { value: 0 }, uMask: { value: null }, uMaskBox: { value: new THREE.Vector4() }, uSilk: silk }),
    vertexShader: LENS_GLSL + `
      attribute vec2 aDot, aLevel; varying vec2 vDot, vLevel; varying vec3 vWorld; varying float vDist; uniform vec3 uEye;
      void main(){ vDot = aDot; vLevel = aLevel; vWorld = position; vDist = distance(position, uEye); gl_Position = seeWorld(position); }`,
    fragmentShader: SHOW + NOISE + PAINT_GLSL + `
      varying vec2 vDot, vLevel; varying vec3 vWorld; varying float vDist; uniform float uTime, uFine, uGrain;
      uniform sampler2D uTile, uMask, uSilk; uniform vec4 uBox, uMaskBox; uniform float uHas;
      void main(){
        ${isWater || isBank ? '' : 'if (texture2D(uMask, (vLevel - uMaskBox.xy) / uMaskBox.zw).r > .5) discard;'}
        vec2 dot0 = vDot;
        ${isWater ? `float stir = min(uTime * .25, 1.);
        dot0 += stir * vec2(3.2 * sin(vDot.y * .045 + uTime * .9 + 2. * noise(vDot * .01)), 1.6 * sin(vDot.x * .03 - uTime * .7 + 3. * noise(vDot * .013)));` : ''}
        float off = max(max(-vDot.y, vDot.y - ${1757}.), max(-vDot.x, vDot.x - ${36824}.));      // dots beyond the painting's edge
        float cover = off > 0. || vDot.x < 14. || vDot.x > 36798. || vDot.y < 9. || vDot.y > 1748. ? 1. : texture2D(uMask, (vDot - uMaskBox.xy) / uMaskBox.zw).g;
        cover = smoothstep(.2, .7, cover); if (uShow >= 3) discard;                 // the mask holds the hand-drawn outlines and, round every built thing, a margin
        vec3 silk = texture2D(uSilk, clamp(vDot / vec2(36824., 1757.), vec2(.0008, .02), vec2(.9992, .98))).rgb;
        float near = 1. - smoothstep(6., 45., vDist * (1. - uLensOn));
        float weave = ((noise(vDot * vec2(.05, .55)) + noise(vDot * vec2(.55, .05)) - 1.) * .13 + (noise(vDot * vec2(.3, 1.1)) - .5) * .10 * near) * uFine;   // threads of the silk
        silk = silk * (1. + weave + .05 * (noise(vDot * .02) - .5));
        vec3 c = silk;
        if (uHas > .5 && cover < 1.) c = mix(texture2D(uTile, (dot0 - uBox.xy) / uBox.zw).rgb, silk, cover);
        ${isWater ? 'c *= mix(vec3(.80, .90, .93), vec3(.97, .99, .99), uLensOn);' : ''}
        ${isBank ? 'c *= .9;' : ''}
        // ADDED, not painted: close to a walker the painting runs out of dots, so the threads of the silk and small
        // specks of ink are drawn here to keep it silk and ink. uGrain is the walker's size, or 0 when not walking.
        float grain = 0., close = uGrain > 0. ? 1. - smoothstep(2.5, 11., vDist / uGrain) : 0.;
        if (close > 0.) {
          vec2 q = vWorld.xz / uGrain, s = q * 58.; float soft = 1. - smoothstep(.35, 1.1, max(fwidth(s.x), fwidth(s.y)));
          float over = step(.5, fract((floor(s.x) + floor(s.y)) * .5)), thread = mix(abs(fract(s.x) - .5), abs(fract(s.y) - .5), over);
          float slub = noise(vec2(q.x * 3., q.y * 46.)) + noise(vec2(q.x * 46., q.y * 3.)) - 1.;
          float weave2 = close * (soft * (.10 - .42 * thread) + .11 * slub); c *= 1. + weave2;
          vec2 g = q * 9., cell = floor(g); float h = hash(cell), r = .05 + .16 * hash(cell + 7.);
          float speck = (1. - smoothstep(r * .5, r, distance(fract(g), vec2(.25 + .5 * hash(cell + 3.), .25 + .5 * hash(cell + 5.))) + .06 * (noise(q * 60.) - .5))) * step(.86, h);
          float dry = smoothstep(.68, .8, noise(vec2(q.x * 1.7 + q.y * .4, q.y * 21.))) * smoothstep(.55, .75, noise(q * .8));
          c = mix(c, vec3(.27, .2, .13), close * (.42 * speck + .13 * dry)); grain = abs(weave2) + close * (.42 * speck + .13 * dry);
        }
        c = mix(c, uMist, smoothstep(0., 620., off));
        float mark = off > 0. ? 4. : cover > .5 || grain > .05 ? 3. : 1.;             // where the added grain shows, it counts as added
        gl_FragColor = finish(c, mark, 0., vDist);
      }`,
  });
}
