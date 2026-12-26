/* What a card says is seen, and the list of parts under it, must agree.
     node --import ./world/checks/three_in_node.mjs world/checks/try_seen_parts.mjs [folder]      folder: another world/data/sections/bridge, to see how an older one does (then W6a and W6b only)
   W6a  every animal: a part that the line of the count tells of is not listed as "not shown"; a part the line calls hidden is not listed as shown; in both languages the same parts
   W6b  every person: the same for what their sentence says without a "perhaps" (hat or cap, hair, face, beard), and what it calls hidden
   W6c  every built thing: no part is told as shown and as not painted, on its own card or on two cards of the same thing
   What this cannot see is whether the painting agrees: that was looked at by eye (fourth_look.json). Ends with a failing code when a mark fails. */
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.join(import.meta.dirname, '..', '..'), D = process.argv[2] || path.join(ROOT, 'world/data/sections/bridge'), J = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const count = new Map(J('census.json').entries.map(e => [e.id, e])), figures = J('figures.json').figures; let failed = 0;
const say = (id, bad, s) => { if (bad.length) failed++; console.log(`${bad.length ? 'FAIL' : 'pass'}  ${id}  ${s}: ${bad.length}${bad.map(b => '\n        ' + b).join('')}`); };
/* the words for each part, in the two languages; "most of the body is behind" still shows some of it, so only these words hide a part */
const PART = { head: [/\b(head|face|ears?|muzzle|bridle)\b/i, /头|脸|耳|笼头/], neck: [/\b(neck|mane)\b/i, /颈|鬃/], body: [/\b(body|back|flank|shoulder)\b/i, /身|背(?!上方)/], legs: [/\blegs?\b/i, /腿/], tail: [/\btail\b/i, /尾/] };
const HID = [/\bhidden\b|\bnot seen\b|\bcannot be seen\b/i, /遮住|看不见|看不到/];
const told = (s, k) => { const shown = new Set(), hidden = new Set(); for (const c of s.split(k ? /[；。，]/ : /[;.,]| and the | but /)) for (const [p, w] of Object.entries(PART)) if (w[k].test(c)) (HID[k].test(c) ? hidden : shown).add(p); return { shown, hidden }; };
{ const bad = []; let n = 0; for (const f of figures.filter(f => f.kind === 'animal')) { n++; const c = count.get(f.id), i = f.id.slice(7), listed = new Map(f.parts.filter(p => p.part !== 'load').map(p => [p.part, p.seen])), [en, zh] = [told(c.seen, 0), told(c.seen_zh, 1)];
    for (const [lang, t] of [['English', en], ['Chinese', zh]]) { for (const p of t.shown) if (listed.get(p) === false) bad.push(`${i}: the ${p} is told as seen in ${lang}, and listed "not shown" | ${c.seen}`); for (const p of t.hidden) if (listed.get(p)) bad.push(`${i}: the ${p} is told as hidden in ${lang}, and listed "partly shown" | ${c.seen}`); }
    for (const p of Object.keys(PART)) if (en.shown.has(p) !== zh.shown.has(p)) bad.push(`${i}: the ${p} is told in ${en.shown.has(p) ? 'English' : 'Chinese'} only`); }
  say('W6a', bad, `${n} animals: the seen line against the list of parts, contradicted`); }
{ const SAY = [['head', /\b(hat|cap|head ?cloth|topknot)\b/i], ['face', /\b(beard|moustache|face turned|face down|face to)\b/i]], DOUBT = /perhaps|\bmay\b|cannot be told|not clear|looks like/i, bad = []; let n = 0;
  for (const f of figures.filter(f => f.kind === 'person')) { n++; const c = count.get(f.id), seen = p => f.parts.find(q => q.part === p)?.seen; for (const s of c.doing.en.split(/[.;]/)) { if (DOUBT.test(s)) continue; for (const [p, w] of SAY) if (w.test(s) && !new RegExp(`${w.source}[^,]*\\b(hidden|not seen)`, 'i').test(s) && seen(p) === false) bad.push(`${f.id.slice(7)}: the ${p} is told as seen, and listed "not shown" | ${s.trim()}`); if (/\bface (is )?hidden\b/i.test(s) && seen('face')) bad.push(`${f.id.slice(7)}: the face is told as hidden, and listed as shown | ${s.trim()}`); } }
  say('W6b', bad, `${n} people: the sentence against the list of parts, contradicted`); }
if (!process.argv[2]) { const { built, RULES } = await import('./raster.mjs'), { says } = await import('../src/kinds/built.js'), bad = [], NOT = /^(This wall is not painted|Not painted|Not seen|None is (seen|painted))|\bis not painted here\b/i; let n = 0, m = 0;
  for (const t of built.things) { n++; const shown = new Map(), not = new Map(); for (const e of built.entries.filter(e => e.thing === t)) { m++; const l = says(e)[0], w = l.en.replace(e.part.name.en + '. ', ''); if (RULES[l.r].mark === 'seen') { shown.set(e.part.name.en, e.id); if (NOT.test(w)) bad.push(`${e.id}: marked seen, and says it is not painted`); } else if (NOT.test(w)) not.set(e.part.name.en, e.id); }
    for (const e of built.entries.filter(e => e.thing === t)) { const l = says(e), bare = s => s.startsWith(e.part.name.en + '. ') ? s.slice(e.part.name.en.length + 2) : s; if (l.some(q => q.mark === 'seen') && l.some(q => q.mark !== 'seen' && NOT.test(bare(q.en)))) bad.push(`${e.id}: one card says of the same part that it is seen and that it is not painted`); }
    for (const [k, i] of not) if (shown.has(k)) bad.push(`${i}: "${k}" is told as not painted, and as seen on ${shown.get(k)}`); }
  say('W6c', bad, `${n} built things, ${m} parts: told as shown and as not painted`); }
process.exit(failed ? 1 : 0);
