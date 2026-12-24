/* X3: does any card of the ground show the visitor a dot number of the painting?   node --import ./world/checks/three_in_node.mjs world/checks/try_words.mjs
   Every entry of ground.json is asked what its card says, in both languages, before and after card.js has tidied it. A dot number is any number of three
   figures or more, any pair of numbers in brackets, or any word for a place on a grid. What the other cards of the world say is looked over too, and only told. */
import { load, J } from './life_world.mjs'; import { kinds } from '../src/kinds/index.js'; import * as card from '../src/card.js';
const { world } = await load(), own = new Set(J('world/data/ground.json').entries.map(e => e.id)), DOT = /\d{3,}|\d+\s*[,，]\s*\d+|\bdots?\b|\b[xy] ?\d|\bat x\b|坐标|\d+\s*点/i, hit = [], other = []; let cards = 0, lines = 0;
const each = (e, s, f) => { for (const l of ['en', 'zh']) if (typeof s?.[l] === 'string') f(l, s[l]); };
for (const e of world.entries) {
  const k = kinds[e.kind]; if (!k?.says) continue; let said; try { said = k.says(e, e.mark) || []; } catch { said = []; } const all = [...said, e.name || k.name]; try { const t = card.tidy(e, said); all.push(...t, card.lead(e, t)); } catch (x) { if (own.has(e.id) && !e.thing) console.log('note', e.id, String(x).slice(0, 90)); }
  const mine = own.has(e.id); if (mine) cards++; for (const s of all) each(e, s, (l, t) => { if (mine) lines++; if (DOT.test(t)) (mine ? hit : other).push(`${e.id} ${l}: ${t.slice(0, 160)}`); });
}
console.log(`${hit.length ? 'FAIL' : 'pass'}  X3  ${cards} cards of the ground, ${lines} lines in two languages: ${new Set(hit).size} show a dot number`); for (const h of new Set(hit)) console.log('      ' + h);
const o = [...new Set(other)]; console.log(`      told only: on the other cards of the world ${o.length} lines hold a long number or such a word`); for (const h of o.slice(0, +process.env.ALL || 8)) console.log('        ' + h); process.exit(hit.length ? 1 : 0);
