/* Smooth edges, where the device can afford them. They are on to begin with, everywhere. The first two and a half seconds
   of real drawing are timed; if the device cannot hold about thirty pictures a second they go off, once, and stay off. */
import * as THREE from 'three';

export const HOLD = 28, LONG = 2.5;                       // pictures a second to be held ("about thirty"); seconds of drawing that are timed

export class Smooth {
  constructor() { this.on = true; this.done = false; this.time = 0; this.n = 0; this.changes = 0; }
  /** One picture was drawn, so many seconds after the one before it. Pauses, and pictures waiting for tiles, are not to be told. */
  note(dt) {
    if (this.done || !(dt > 0) || dt > 1) return false; this.time += dt; this.n++; if (this.time < LONG) return false;
    this.done = true; if (this.n / this.time >= HOLD) return false; this.on = false; this.changes++; return true;
  }
  /** Draw a scene on the page: smoothed, by way of a finer picture the size of the page, or straight. mist: the colour behind everything. */
  render(renderer, scene, camera, mist) {
    if (!this.on) { if (this.target) { this.target.dispose(); this.sheet.geometry.dispose(); this.sheet.material.dispose(); this.target = null; } renderer.setClearColor(mist, 1); renderer.render(scene, camera); return; }
    const s = renderer.getDrawingBufferSize(size); if (!this.target) this.make(s, mist); if (this.target.width !== s.x || this.target.height !== s.y) this.target.setSize(s.x, s.y);
    renderer.setRenderTarget(this.target); renderer.setClearColor(this.raw, 1); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.setClearColor(mist, 1); renderer.render(this.sheet, flat);
  }
  make(s, mist) {
    this.target = new THREE.WebGLRenderTarget(s.x, s.y, { samples: 4, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.raw = mist.clone().convertLinearToSRGB();      // the materials here write the page's own colours; so must the colour behind them
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ name: 'sheet', uniforms: { uPicture: { value: this.target.texture } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D uPicture; void main(){ gl_FragColor = vec4(texture2D(uPicture, v).rgb, 1.); }' })); this.sheet.frustumCulled = false;
  }
}
const size = new THREE.Vector2(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
