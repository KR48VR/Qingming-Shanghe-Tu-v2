/* Every card a visitor can open, built as the page builds it, for the try-outs that read them (try_plain_cards.mjs, try_pairs.mjs).
   The page's own way of putting a card together is in main.js, which needs a browser; so its functions are taken from that very file by name and run here, and cannot fall out of step with it.
     cards(times)  -> [{ id, kind, t, m, how, e, en, zh }]    en, zh: { head, headMark, short: [[mark, text] ..], tapped, rest: [[mark, text, source] ..] }, the lines of the card in the order in which they stand
   One card for each thing that can be tapped and each mark its faces wear; for the ground also as it is told where something stands in front, once for every word for that; the painter's view; the sky and what lies beyond the silk. */
import fs from 'node:fs'; import path from 'node:path'; import { load, J, ROOT } from './life_world.mjs'; import { kinds } from '../src/kinds/index.js'; import * as card from '../src/card.js'; import { words } from '../src/words.js'; import { RULES } from '../src/kinds/evidence.js';
const MAIN = fs.readFileSync(path.join(ROOT, 'world/src/main.js'), 'utf8'), take = start => { const a = MAIN.indexOf(start); if (a < 0) throw new Error('main.js has no longer: ' + start); if (start.startsWith('const')) return MAIN.slice(a, MAIN.indexOf('\n', a)); return MAIN.slice(a, MAIN.indexOf('\n}', a) + 2); };
const { world, life, P } = await load({ life: true }); { const { addDoubtful } = await import('../src/kinds/doubtful.js'), left = J('world/data/sections/bridge/figures.json').left_out; addDoubtful(world, J('world/data/sections/bridge/census.json').entries.filter(e => left.some(q => q.id === e.id))); } card.useBook(J('site/world/data/sources.json'), J('world/data/sections/bridge/behaviour.json').because);
const { roleZh } = await import('../src/kinds/figure/crowd.js'), page = { paint: false }; const make = new Function('words', 'tidy', 'world', 'P', 'kinds', 'page', 'mover', `const paint = null; ${take('const zhNumber')} ${take('const COVERED')} ${take('const seenFrom')} ${take('function everything')} return { everything, seenFrom };`), way = { mode: 'fly' }, { everything, seenFrom } = make(words, card.tidy, world, P, kinds, page, way);
export { world, life, words, kinds, card, RULES };
/** One card, as showCard puts it on the page. */
export function build(a) {
  const e = a.e, bare = a.off || a.mark === 'none' || !e, lines = everything(a), name = bare ? null : e.name || kinds[e.kind].name, top = card.lead(bare ? null : seenFrom(a), lines, name), head = bare ? null : card.heading(e, name, roleZh), out = {};
  for (const i of ['en', 'zh']) { const w = i === 'zh' ? 1 : 0, short = []; if (top.first) short.push([top.first.mark || '', top.first[i]]); if (top.then && !top.part) short.push([top.then.mark, top.then[i]]); const about = top.first?.mark ? [{ ...top.first }, ...lines] : lines;
    out[i] = { head: bare ? words[a.sky ? 'sky' : 'bare'][w] : head[i], headMark: head?.mark || '', short, tapped: top.part?.[i] || '', rest: about.map(l => [l.note ? 'note' : l.mark, l[i] || l.en, card.cite(l.src || [], i)]) }; }
  return out;
}
const FRONT = ['boat', 'people', 'person', 'animal', 'cart', 'stall', 'umbrella', 'goods', 'plant', 'seal', 'other', 'rainbow', 'building', 'wall', 'tree', 'post', 'frame', 'flag', 'walkway', 'table'];
export function cards(times = [0, 150]) {
  const out = []; world.clock.paintedMoment();
  for (const t of times) {
    while (world.clock.t < t - 1e-6) world.clock.step(); const add = (id, a, how) => out.push({ id, kind: a.e?.kind || 'none', t, m: a.mark, how, e: a.e, ...build(a) });
    for (const e of world.entries) { if (!kinds[e.kind]?.says || e.kind === 'cover' || world.made.replaced.has(e.id)) continue;
      const dot = e.at || e.outline?.[0] || e.footprint?.[0] || e.shape?.[0] || e.line?.[0] || [18000, 900], flat = !!kinds[e.kind].says && ['water', 'bank', 'road', 'path', 'square', 'field', 'land'].includes(e.kind);
      if (flat) { add(e.id, { e, mark: 'seen', dot, ground: true, wet: e.kind === 'water' }, 'ground'); add(e.id, { e, mark: 'seen', dot, ground: true, painting: true }, 'painter'); for (const w of FRONT) add(e.id, { e, mark: 'reading', dot, ground: true, wet: e.kind === 'water', before: w }, 'behind ' + w); continue; }
      const marks = e.part ? [...new Set([...e.part.faces, ...e.part.inks].map(f => RULES[f.r].mark))] : [e.mark]; for (const m of marks) add(e.id, { e, mark: m, dot }, 'tap'); }
    add('sky', { sky: true, mark: 'none' }, 'tap'); add('bare', { off: true, mark: 'uncertain' }, 'tap');
  }
  return out;
}
if (process.argv[1]?.endsWith('every_card.mjs')) {       // node --import ./world/checks/three_in_node.mjs world/checks/every_card.mjs [file.json]
  const all = cards(); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(all.map(({ e, ...c }) => c))); const n = {}; for (const c of all) n[c.kind] = (n[c.kind] || 0) + 1; console.log(`${all.length} cards in each language: ${Object.entries(n).map(q => q.join(' ')).join(', ')}`);
}
