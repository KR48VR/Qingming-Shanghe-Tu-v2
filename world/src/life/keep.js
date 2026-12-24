/* The world as it is at one moment, put by and set back in one go. For a visitor who goes into the painter's view, which shows
   the painted moment, and comes back: running all the steps again gives the same world, but takes as long as the machine takes.

     const kept = world.life.keep();       everything that time has changed, as it is now
     world.clock.paintedMoment();          ... the painter's view ...
     world.life.back(kept);                as it was, to the last number; the clock is held

   It goes from thing to thing (people, animals, their trips and talks, the map's search, the boat) and copies what each holds.
   Every thing stays the same thing: only what is in it is set back. What never changes is not gone into. */

/** all that can be come to from `from`, but for what is in `never`: what each thing held */
export function copyOf(from, never, big) {
  const kept = new Map(), todo = [...from]; while (todo.length) {
    const o = todo.pop(); if (o === null || typeof o !== 'object' || kept.has(o) || never.has(o)) continue;
    if (ArrayBuffer.isView(o)) { kept.set(o, big.has(o) || o.length < 64 ? o.slice() : null); continue; }
    if (o instanceof Map) { const l = [...o]; kept.set(o, l); for (const [k, v] of l) { todo.push(k, v); } continue; }
    if (o instanceof Set) { const l = [...o]; kept.set(o, l); todo.push(...l); continue; }
    if (Array.isArray(o)) { const l = o.slice(); kept.set(o, l); for (const v of l) if (typeof v === 'object') todo.push(v); continue; }
    const l = Object.entries(o); kept.set(o, l); for (const [, v] of l) if (typeof v === 'object') todo.push(v);
  }
  return kept;
}
export function setBack(kept) {
  for (const [o, l] of kept) {
    if (l === null) continue; if (ArrayBuffer.isView(o)) { o.set(l); continue; }
    if (o instanceof Map) { o.clear(); for (const [k, v] of l) o.set(k, v); continue; }
    if (o instanceof Set) { o.clear(); for (const v of l) o.add(v); continue; }
    if (Array.isArray(o)) { o.length = l.length; for (let i = 0; i < l.length; i++) o[i] = l[i]; continue; }
    if (Object.keys(o).length !== l.length) { const had = new Set(l.map(q => q[0])); for (const k of Object.keys(o)) if (!had.has(k)) delete o[k]; } for (const [k, v] of l) o[k] = v;
  }
}
