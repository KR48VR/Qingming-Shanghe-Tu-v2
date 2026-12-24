/* The world without a browser, for the try-outs of behaviour. */
import fs from 'node:fs'; import path from 'node:path';
globalThis.document ||= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({}) }) }) }; globalThis.Image ||= class {};
export const ROOT = path.join(import.meta.dirname, '../..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), S = 'world/data/sections/bridge/';
export const placeData = () => { const q = fs.existsSync(path.join(ROOT, S + 'place.json')) ? J(S + 'place.json') : null; return { moves: q?.moves || {}, sizes: q?.sizes || {}, parents: q?.parents || {}, heights: q?.heights || {}, frame: J(S + 'bridge-frame.json'), deck: J(S + 'painted-deck.json') }; };
/** A world that differs from the built one as a fresh fit of the bodies would make it: heights of people by up to 6 cm, the places they start from by up to 5 cm, paces by up to
    3 parts in 100, all from a numbered list, so that world 7 is world 7 at every run. 0 is the built world. Whoever rides, or bears or pushes something, is moved together with it. As when places are
    made (make_place.mjs), nobody is put nearer to a neighbour than half a metre, or than they already are; such a move is drawn again, and at last left out. Seats, rails and stalls stay where they are,
    and so does the spot each person rests on. taller: { id: metres, .. } sets a height apart (and the pace with it, as in life/people.js pace goes with height). */
export function vary(crowd, cards, seed, taller = {}) {
  let s = (seed * 2654435761 + 1186) >>> 0; const draw = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, about = v => (2 * draw() - 1) * v;
  const W = crowd.world, folk = crowd.list.filter(f => f.kind !== 'thing'), set = new Map(folk.map(f => [f, f])), root = f => set.get(f) === f ? f : root(set.get(f)), join = (a, b) => set.set(root(a), root(b)); for (const f of folk) if (f.mount) join(f, f.mount); for (const t of crowd.list) if (t.kind === 'thing' && t.by) for (const f of t.by) join(f, t.by[0]);
  const by = new Map(cards.map(c => [c.id, c])), was = new Map(crowd.list.map(f => [f, [f.painted.X, f.painted.Z]])), at = f => [f.painted.X, f.painted.Z], gap = (a, b) => Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1]), gap0 = (a, b) => Math.hypot(was.get(a)[0] - was.get(b)[0], was.get(a)[1] - was.get(b)[1]);
  const shift = (f, x, z) => { const p = f.painted, y = f.kind === 'thing' || f.mount ? 0 : W.standAt(p.X + x, p.Z + z, p.Y).Y - W.standAt(p.X, p.Z, p.Y).Y; p.X += x; p.Z += z; if (Math.abs(y) < .1) p.Y += y; };
  const groups = new Map(); for (const f of folk) { const r = root(f); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(f); }
  if (seed) for (const g of groups.values()) { const all = [...g, ...crowd.list.filter(t => t.kind === 'thing' && t.by?.some(f => g.includes(f)))]; if (g.some(f => /^(boat|roof)/.test(f.r.on))) continue; for (let n = 0; n < 6; n++) { const a = draw() * 2 * Math.PI, d = .05 * Math.sqrt(draw()), x = d * Math.sin(a), z = d * Math.cos(a), old = all.map(f => ({ ...f.painted })); for (const f of all) shift(f, x, z); const near = g.some(f => folk.some(o => !g.includes(o) && Math.abs(o.painted.Y - f.painted.Y) < 1.2 && gap(f, o) < .5 && gap(f, o) < gap0(f, o) - 1e-9)); if (!near) break; all.forEach((f, i) => Object.assign(f.painted, old[i])); } }
  for (const f of folk) if (f.kind === 'person') { const up = taller[f.id] ?? (seed ? about(.06) : 0), c = by.get(f.id); f.size += up; if (seed) c.pace *= 1 + about(.03); const [x, z] = was.get(f); if (c.rest?.at) c.rest.at = [c.rest.at[0] + x - f.painted.X, c.rest.at[1] + z - f.painted.Z]; }
  for (const f of folk) { f.painted.feet = null; f.reset(); f.asPainted = f.now; } for (const t of crowd.list) if (t.kind === 'thing') { t.reset(); if (t.by?.length) t.heldBy(...t.by); }
}
export async function load({ people = true, life = false, world: other = 0, taller } = {}) {
  const { World, P } = await import('../src/world.js'), look = await import('../src/looks/painted.js'), { addFigures } = await import('../src/kinds/figure.js');
  const world = new World({ painter: J('world/data/painter.json'), ground: J('world/data/ground.json'), place: placeData(), look, tiles: '', onLoad() {} }), out = { world, P };
  if (people) out.crowd = addFigures(world, J(S + 'figures.json'), J(S + 'census.json'));
  if (life) { const { addLife } = await import('../src/life/life.js'), data = J(S + 'behaviour.json'); if (other || taller) vary(out.crowd, data.cards, other, taller); out.life = addLife(world, data, J(S + 'walk.json')); world.clock.paintedMoment(); }
  return out;
}
