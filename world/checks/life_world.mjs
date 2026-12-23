/* The world without a browser, for the try-outs of behaviour. */
import fs from 'node:fs'; import path from 'node:path';
globalThis.document ||= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({}) }) }) }; globalThis.Image ||= class {};
export const ROOT = path.join(import.meta.dirname, '../..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), S = 'world/data/sections/bridge/';
export const placeData = () => { const q = fs.existsSync(path.join(ROOT, S + 'place.json')) ? J(S + 'place.json') : null; return { moves: q?.moves || {}, sizes: q?.sizes || {}, parents: q?.parents || {}, heights: q?.heights || {}, frame: J(S + 'bridge-frame.json'), deck: J(S + 'painted-deck.json') }; };
export async function load({ people = true, life = false } = {}) {
  const { World, P } = await import('../src/world.js'), look = await import('../src/looks/painted.js'), { addFigures } = await import('../src/kinds/figure.js');
  const world = new World({ painter: J('world/data/painter.json'), ground: J('world/data/ground.json'), place: placeData(), look, tiles: '', onLoad() {} }), out = { world, P };
  if (people) out.crowd = addFigures(world, J(S + 'figures.json'), J(S + 'census.json'));
  if (life) { const { addLife } = await import('../src/life/life.js'); out.life = addLife(world, J(S + 'behaviour.json'), J(S + 'walk.json')); world.clock.paintedMoment(); }
  return out;
}
