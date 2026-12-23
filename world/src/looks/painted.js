/* The painted look: ink lines, pale washes, silk tone. A look is a skin: it says how things are coloured, never what
   shape they are or where they stand. Another look (lifelike, or night) is another file with the same three materials
   and the same `tones`; world.js is given the look and asks nothing else of it.

   Every material here can also draw two other pictures of the same shapes, chosen by `shared.uShow`:
     0 the look;  1 the look tinted by mark (the evidence view);  2 plain numbers: the mark and which entry it is.
   Picture 2 is never shown. It is counted for the evidence view's shares, and read when a visitor taps. */
import * as THREE from 'three';
import { lens, LENS_GLSL } from './lens.js';

export const id = 'painted';
export const MARKS = ['none', 'seen', 'documented', 'reading', 'uncertain', 'disagree'];
export const MARK_COLOURS = { seen: '#2f6b4f', documented: '#2c5f94', reading: '#b98118', uncertain: '#8a8378', disagree: '#a23b2a' };
const rgb = h => new THREE.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));

export const MIST = '#dccba4';                       // bare silk, a little paler than the scroll: what lies beyond
export const tones = {                               // washes, by name. Kinds name a tone; only a look knows its colour
  wall: '#d9c9a3', wallShade: '#c0ab80', roof: '#8d7a58', roofLight: '#a08b66', earth: '#a68d60', earthShade: '#8d754c',
  wood: '#a5834f', woodShade: '#86683d', brick: '#a59069', brickShade: '#8c7852', bark: '#5d4c33', plain: '#cdb88d',
  timber: '#a57c52', plank: '#b39768', pale: '#c4ab7c', mat: '#80694a', thatch: '#7d6646', reed: '#94805a', cloth: '#a48b60', clothDark: '#58503f', valance: '#b5774c', redwood: '#8f5f42', stone: '#9c8562', clay: '#7f6a4d', basket: '#8f7547', hull: '#94754d', paper: '#d8c8a0', dark: '#4a3d2b',      // what the bridge stretch is built of, read from the painting
};
const names = Object.keys(tones);
export const toneIndex = n => Math.max(0, names.indexOf(n));

export const shared = {
  uShow: { value: 0 }, uMist: { value: rgb(MIST) }, uMistFar: { value: new THREE.Vector2(60, 260) }, uEye: { value: new THREE.Vector3() },
  uSize: { value: new THREE.Vector2(1, 1) }, uMinInk: { value: 1 }, uTime: { value: 0 }, uFine: { value: 1 }, uGrain: { value: 1 },
  uMarks: { value: [new THREE.Vector3(), ...MARKS.slice(1).map(m => rgb(MARK_COLOURS[m]))] },
  uTones: { value: names.map(n => rgb(tones[n])) },
};
const uniforms = extra => ({ ...lens, ...shared, ...extra });

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
`;
const SHOW = `
precision highp float; precision highp int;
uniform int uShow; uniform vec3 uMist; uniform vec2 uMistFar; uniform vec3 uMarks[6]; uniform float uLensOn;
vec4 finish(vec3 c, float mark, float entry, float dist){
  int m = int(mark + .5);
  if (uShow == 2) return vec4(float(m) / 255., mod(entry, 256.) / 255., floor(entry / 256.) / 255., 1.);
  if (uShow == 1) { float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), uMarks[m] * (.55 + .9 * l), .62); }
  float far = smoothstep(uMistFar.x, uMistFar.y, dist) * (1. - uLensOn);
  return vec4(mix(c, uMist, far * (uShow == 1 ? .75 : 1.)), 1.);
}
`;

/** Flat washes: position, aTone (index of a tone, plus a shade 0 to 0.99), aTag (entry number, mark). */
export function washMaterial() {
  return new THREE.ShaderMaterial({
    name: 'wash', uniforms: uniforms(), side: THREE.DoubleSide,
    vertexShader: LENS_GLSL + `
      attribute float aTone; attribute vec2 aTag; varying float vShade; flat varying int vTone; flat varying vec2 vTag; varying vec3 vWorld; varying float vDist; uniform vec3 uEye;
      void main(){ vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        p = modelMatrix * p; vWorld = p.xyz; vDist = distance(p.xyz, uEye); vTone = int(floor(aTone)); vShade = fract(aTone); vTag = aTag; gl_Position = seeWorld(p.xyz); }`,
    fragmentShader: SHOW + NOISE + `
      uniform vec3 uTones[${names.length}]; varying float vShade; flat varying int vTone; flat varying vec2 vTag; varying vec3 vWorld; varying float vDist;
      void main(){
        vec3 c = uTones[vTone] * (1.06 - .5 * vShade);
        vec2 q = vWorld.xz + vWorld.y * vec2(.7, .9);
        c *= .955 + .09 * noise(q * .9) + .05 * (noise(q * 7.) - .5);      // the wash pools unevenly
        gl_FragColor = finish(c, vTag.y, vTag.x, vDist);
      }`,
  });
}

/** Ink lines: each a thin quad from aA to aB that always faces the eye. aW: width in metres, a seed, how dark, taper. */
export function inkMaterial() {
  return new THREE.ShaderMaterial({
    name: 'ink', uniforms: uniforms(), side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: LENS_GLSL + `
      attribute vec3 aA, aB; attribute vec4 aW; attribute vec2 aTag; uniform vec2 uSize; uniform float uMinInk; uniform vec3 uEye;
      varying vec2 vAt; varying float vLong; flat varying vec4 vW; flat varying vec2 vTag; varying float vDist; varying float vThin;
      void main(){
        vec4 a = seeWorld(aA), b = seeWorld(aB);
        const float N = .06; vAt = position.xy; vW = aW; vTag = aTag; vDist = distance(mix(aA, aB, position.x), uEye);
        if (a.w < N && b.w < N) { gl_Position = vec4(2., 2., 2., 1.); return; }
        if (a.w < N) a = mix(a, b, (N - a.w) / (b.w - a.w)); else if (b.w < N) b = mix(b, a, (N - b.w) / (a.w - b.w));
        vec4 c = position.x < .5 ? a : b;
        vec2 sa = a.xy / a.w * uSize, sb = b.xy / b.w * uSize, d = sb - sa; float n = length(d); d = n > 1e-4 ? d / n : vec2(1., 0.);
        float perMetre = uLensOn >= 1. ? length(d) * n / max(distance(aA, aB), 1e-3) : projectionMatrix[1][1] * uSize.y / c.w;
        float px = aW.x * perMetre * .5; vThin = clamp(px / (uMinInk * .5), .25, 1.); px = max(px, uMinInk * .5) + .5;
        float w = aW.w > 0. ? mix(1., 1. - aW.w, position.x) : 1.;
        c.xy += vec2(-d.y, d.x) * position.y * px * w / uSize * c.w; c.z -= .0004 * c.w;
        vLong = n / max(px, 1.); gl_Position = c; }`,
    fragmentShader: SHOW + NOISE + `
      varying vec2 vAt; varying float vLong; flat varying vec4 vW; flat varying vec2 vTag; varying float vDist; varying float vThin;
      void main(){
        float dry = noise(vec2(vAt.x * vLong * .16 + vW.y * 91., vAt.y * 1.3 + vW.y * 37.));
        float edge = 1. - smoothstep(.55, 1., abs(vAt.y) + (dry - .5) * .5);
        float a = edge * vW.z * mix(.62, 1., dry) * vThin;
        if (uShow == 2 && a < .3) discard;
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
    fragmentShader: SHOW + NOISE + `
      varying vec2 vDot, vLevel; varying vec3 vWorld; varying float vDist; uniform float uTime, uFine, uGrain;
      uniform sampler2D uTile, uMask, uSilk; uniform vec4 uBox, uMaskBox; uniform float uHas;
      void main(){
        ${isWater || isBank ? '' : 'if (texture2D(uMask, (vLevel - uMaskBox.xy) / uMaskBox.zw).r > .5) discard;'}
        vec2 dot0 = vDot;
        ${isWater ? `float stir = min(uTime * .25, 1.);
        dot0 += stir * vec2(3.2 * sin(vDot.y * .045 + uTime * .9 + 2. * noise(vDot * .01)), 1.6 * sin(vDot.x * .03 - uTime * .7 + 3. * noise(vDot * .013)));` : ''}
        float off = max(max(-vDot.y, vDot.y - ${1757}.), max(-vDot.x, vDot.x - ${36824}.));      // dots beyond the painting's edge
        float cover = off > 0. || vDot.x < 14. || vDot.x > 36798. || vDot.y < 9. || vDot.y > 1748. ? 1. : texture2D(uMask, (vDot - uMaskBox.xy) / uMaskBox.zw).g;
        cover = smoothstep(.2, .7, cover);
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
        float close = uGrain > 0. ? 1. - smoothstep(2.5, 11., vDist / uGrain) : 0.;
        if (close > 0.) {
          vec2 q = vWorld.xz / uGrain, s = q * 58.; float soft = 1. - smoothstep(.35, 1.1, max(fwidth(s.x), fwidth(s.y)));
          float over = step(.5, fract((floor(s.x) + floor(s.y)) * .5)), thread = mix(abs(fract(s.x) - .5), abs(fract(s.y) - .5), over);
          float slub = noise(vec2(q.x * 3., q.y * 46.)) + noise(vec2(q.x * 46., q.y * 3.)) - 1.;
          c *= 1. + close * (soft * (.10 - .42 * thread) + .11 * slub);
          vec2 g = q * 9., cell = floor(g); float h = hash(cell), r = .05 + .16 * hash(cell + 7.);
          float speck = (1. - smoothstep(r * .5, r, distance(fract(g), vec2(.25 + .5 * hash(cell + 3.), .25 + .5 * hash(cell + 5.))) + .06 * (noise(q * 60.) - .5))) * step(.86, h);
          float dry = smoothstep(.68, .8, noise(vec2(q.x * 1.7 + q.y * .4, q.y * 21.))) * smoothstep(.55, .75, noise(q * .8));
          c = mix(c, vec3(.27, .2, .13), close * (.42 * speck + .13 * dry));
        }
        c = mix(c, uMist, smoothstep(0., 620., off));
        float mark = off > 0. ? 4. : cover > .5 ? 3. : 1.;
        gl_FragColor = finish(c, mark, 0., vDist);
      }`,
  });
}
