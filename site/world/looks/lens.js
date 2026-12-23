/* The painter's view on the graphics card: the same sums as toPainting in painter.js, read from the same table,
   so that a thing drawn through it lands exactly where toPainting says. It works by itself in every three.js
   material: the shared piece of shader that places a point on the screen (`project_vertex`) is replaced here, once.
   A material that sets its own onBeforeCompile must call withLens(shader) inside it. */
import * as THREE from 'three';
import { lensTable } from '../painter.js';
import { backGLSL, farFoot } from '../place.js';

export const lens = {
  uLensOn: { value: 0 },                          // 0 the ordinary camera, 1 the painter's view, between: a blend
  uLensTab: { value: null },
  uLensT: { value: new THREE.Vector4() },         // length of the table, spare, first X, step of X
  uLensP: { value: new THREE.Vector4() },         // depth, upright, reference height
  uLensFar: { value: new THREE.Vector2() },       // how far the bridge's far foot was moved (place.js)
  uLensBack: { value: 1 },                        // 1: what is drawn stands in its place, and is first taken back to the painter's layout; 0: it is given in the layout
  uLensV: { value: new THREE.Vector4() },         // the box in view: middle x, middle y, 2 / width, 2 / height, in dots
};
export const withLens = shader => { Object.assign(shader.uniforms, lens); };

export const LENS_GLSL = `
uniform float uLensOn; uniform highp sampler2D uLensTab; uniform vec4 uLensT, uLensP, uLensV; uniform float uLensBack;
${backGLSL()}
vec4 lensAt(float i, float n){ i = clamp(i, 0., n - 1.001); float j = floor(i);
  return mix(texelFetch(uLensTab, ivec2(int(j), 0), 0), texelFetch(uLensTab, ivec2(int(j) + 1, 0), 0), i - j); }
vec4 lensClip(vec3 w){ if (uLensBack > .5) w.xz = placeBack(w.xz);
  vec4 p = lensAt((w.x - uLensT.z) / uLensT.w, uLensT.x);
  float y = uLensP.z + w.z * p.y * uLensP.x - w.y * p.y * uLensP.y;
  return vec4((p.x - uLensV.x) * uLensV.z, (uLensV.y - y) * uLensV.w, clamp(-(w.z * uLensP.y + w.y * uLensP.x) / 400., -1., 1.), 1.);
}
vec4 seeWorld(vec3 w){
  if (uLensOn >= 1.) return lensClip(w);
  vec4 c = projectionMatrix * viewMatrix * vec4(w, 1.);
  if (uLensOn <= 0.) return c;
  return vec4(mix(c.xyz / c.w, lensClip(w).xyz, uLensOn), 1.);
}
`;

let done = false;
export function startLens() {
  const t = lensTable();
  const tex = new THREE.DataTexture(t.data, t.n, 1, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  lens.uLensTab.value = tex;
  lens.uLensT.value.set(t.n, 0, t.X0, t.step); lens.uLensP.value.set(t.back, t.upright, t.ref, 0); lens.uLensFar.value.set(...farFoot());
  if (done) return; done = true;
  THREE.ShaderChunk.project_vertex = `
    vec4 mvPosition = vec4( transformed, 1.0 );
    #ifdef USE_BATCHING
      mvPosition = batchingMatrix * mvPosition;
    #endif
    #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
    #endif
    vec4 lensWorld = modelMatrix * mvPosition;
    mvPosition = viewMatrix * lensWorld;
    gl_Position = seeWorld( lensWorld.xyz );`;
  THREE.ShaderChunk.uv_pars_vertex = LENS_GLSL + THREE.ShaderChunk.uv_pars_vertex;   // every built-in vertex shader includes this, and only vertex shaders do
  THREE.Material.prototype.onBeforeCompile = withLens;
}
