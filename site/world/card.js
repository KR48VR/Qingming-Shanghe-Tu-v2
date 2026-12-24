/* THE WORDS OF A CARD. The builders of buildings, people and events each say what they know of a thing in their own way
   (`says()` in kinds/ and life/). This file turns what they say into what a visitor reads: one set of words for the marks,
   sources by name and year and then where in the work, each in the reader's language, and no codes. It changes no facts.

     useBook(book, because)   the sources in words (data/sources.json) and the reasons of data/behaviour-bridge.json
     tidy(e, lines)           -> [{ mark, en, zh, src: [{ id, where }] }], ready to be shown
     lead(e, tidied)          -> { mark, en, zh, src }: one or two sentences for the short card
     cite(src, lang)          -> 'Valerie Hansen 1996, section 13, ...'

   Nothing here touches the page, so that a try-out can run it over every card. */
let book = { names: {}, where: {}, rules: {} }, because = {};
export function useBook(b, reasons) { book = b; because = reasons || {}; }

/* Places in the sources that are named in kinds/evidence.js or behaviour.json and in no rule book. */
const MORE = {
  'chapter 5, “raising and bending the roof” (舉折): part 06051719.cn, PDF pages 28 and 29; for shops this is our reading': '卷五“舉折”：分册06051719.cn，PDF第28、29页；用在店铺上，是我们的解读',
  'chapter 12, bamboo work, “woven partition walls” (隔截編道): part 06051720.cn, PDF pages 91 and 92; chapter 13, “mixing plaster” (用泥): PDF page 117': '卷十二“隔截編道”：分册06051720.cn，PDF第91、92页；卷十三“用泥”：PDF第117页',
  'chapter 6, “plank doors” (版門): part 06051719.cn, PDF pages 34 to 38; for ordinary houses this is our reading': '卷六“版門”：分册06051719.cn，PDF第34至38页；用在寻常房屋上，是我们的解读',
  'printed page 43, with figure 2-14; against it hansen-1996, section 13': '印刷页码第43页及图2-14；不同的看法见hansen-1996，第13节',
  'transcript, narrator, on the ramps at each end of the 1999 bridge': '文字稿，旁白，论1999年所建桥两端的引坡',
  'printed page 35, on the first bridge of this kind, at Qingzhou, not on this one': '印刷页码第35页，所论是青州最早的这种桥，并非此桥',
  'printed pages 9 and 11, on the hull types and on flush planks and nails': '印刷页码第9、11页，论船型以及平接的船板和钉',
  'the painting itself': '画作本身', 'section 14': '第14节', 'section 15': '第15节',
};
const CODE = () => new RegExp(`(?<![\\w-])(${Object.keys(book.names).sort((a, b) => b.length - a.length).join('|')})(?![\\w-])`, 'g');
export const nameOf = (id, lang) => book.names[id]?.[lang] || '';
/** Where in the work, in the reader's language. The number of a scanned volume is left to the list of sources: the chapter names it. */
export function whereSay(w, lang) {
  if (!w) return ''; const s = lang === 'zh' ? book.where[w] || MORE[w] || '' : w;
  return s.replace(/part \d+\.cn, /g, 'in the scan of that volume, ').replace(/分册\d+\.cn，/g, '该册扫描本').replace(CODE(), id => nameOf(id, lang));
}
export function cite(src, lang) {
  const by = new Map(); for (const q of src) { if (!nameOf(q.id, lang)) continue; if (!by.has(q.id)) by.set(q.id, []); const w = whereSay(q.where, lang); if (w && !by.get(q.id).includes(w)) by.get(q.id).push(w); }
  const zh = lang === 'zh'; return [...by].map(([id, w]) => nameOf(id, lang) + (w.length ? (zh ? '，' : ', ') + w.join('; ').replace(/; /g, zh ? '；' : '; ') : '')).join(zh ? '；' : '; ');
}
/** Whether what is said here, read in this language, was carried over from a source in the other. */
export const translated = (l, lang) => lang === 'zh' || (l.src || []).some(q => book.names[q.id]?.from === 'zh') || /[\u4e00-\u9fff]/.test(l.en);

/* One set of words for the marks: these are the words of the badges (words.js). */
const same = l => ({ ...l, en: l.en.replace(/^Doubtful: /, 'Uncertain: '), zh: l.zh.replace(/存疑/g, '尚不确定').replace(/推定/g, '一种解读').replace(/有据/g, '有文献记载') });
export const title = name => same(name);
/** The heading of a card. Where the count guesses what a person is, the heading says so as a guess, and carries the mark of
    the guess: { en, zh, mark }. A person of no known role, a child, an animal or a thing keeps its plain name. */
export function heading(e, name, roleZh) {
  const g = e?.figure?.kind === 'person' && name.en === 'A person' && e.count?.role; if (!g) return title(name);
  return { en: `Perhaps ${/^(a|an|the) /.test(g.guess) ? '' : /^[aeiou]/.test(g.guess) ? 'an ' : 'a '}${g.guess}`, zh: `可能是${roleZh(g.guess)}`, mark: g.mark };
}

const LIFE_EN = / \[([a-z0-9, -]+)\] There: [\s\S]*$/, LIFE_ZH = / ?\[[a-z0-9, -]+\]（[\s\S]*）$/;
function plain(l) {                                       // one line as a builder gave it: its words, and its sources apart from them
  const zh = l.zh || '', out = { mark: l.mark, en: l.en, zh, src: [] };
  if (l.src) {                                            // a part of a building or boat
    out.src = [{ id: l.src, where: l.where }]; const a = out.en.indexOf(' Source: '), b = out.zh.indexOf('出处：'); if (a >= 0) out.en = out.en.slice(0, a); if (b >= 0) out.zh = out.zh.slice(0, b);
  } else {
    const m = LIFE_EN.exec(l.en); if (m) {                // what someone does next, and why
      const ids = m[1].split(', '), text = l.en.slice(0, m.index), why = Object.values(because).find(b => b.sources?.length && text.endsWith(' Why: ' + b.en));
      out.src = why ? why.sources.map(q => ({ id: q.id, where: q.where })) : ids.map(id => ({ id })); out.en = text; out.zh = zh.replace(LIFE_ZH, '');
    }
  }
  const named = s => s.replace(/\[([a-z0-9, -]+)\]/g, (all, ids) => { const l = ids.split(', '); return l.every(i => book.names[i]) ? (out.src.push(...l.filter(i => !out.src.some(q => q.id === i)).map(id => ({ id }))), '') : all; }).replace(/ +([.。]|$)/g, '$1');
  out.en = named(out.en); out.zh = named(out.zh); return same(out);
}

const SIDE = { armR: ['right', '右'], armL: ['left', '左'] };
function listed(parts) {                                  // 'Long sleeves (right); Face', each once
  const names = new Map(); for (const p of parts) { const k = p.en + '|' + p.zh; if (!names.has(k)) names.set(k, { p, sides: [] }); if (SIDE[p.part]) names.get(k).sides.push(SIDE[p.part]); }
  const say = i => [...names.values()].map(({ p, sides }) => (i ? p.zh : p.en) + (sides.length === 1 ? (i ? `（${sides[0][1]}）` : ` (${sides[0][0]})`) : '')).join(i ? '；' : '; ');
  return [say(0), say(1)];
}
/** A person has a dozen parts. They are told in groups: what is painted, then what was added, by what it rests on. */
function parts(r) {
  const out = [], seen = r.parts.filter(p => p.seen), by = new Map(); if (seen.length) { const [en, zh] = listed(seen); out.push({ mark: 'seen', en: `The painting shows: ${en}.`, zh: `画中画出的：${zh}。`, src: [] }); }
  for (const p of r.parts) { const from = (p.rest.sources || []).join(), k = [p.rest.mark, from && p.rest.rule, from].join('|'); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
  for (const g of by.values()) {
    const q = g[0].rest, [en, zh] = listed(g), ids = q.sources || [], from = (book.rules[q.rule] || []).filter(s => ids.includes(s.id)), src = [...from, ...ids.filter(i => !from.some(s => s.id === i)).map(id => ({ id }))];
    out.push(ids.length ? { mark: q.mark, en: `Where the painter does not show these, they are made after the sources named here: ${en}.`, zh: `画家没有画出的地方，依这里所列的出处补成：${zh}。`, src }
      : { mark: q.mark, en: `Where the painter does not show these, we added them: ${en}. Why: ${[...new Set(g.map(p => p.rest.why))].join(' ')}`, zh: `画家没有画出的地方，由我们补上：${zh}。依据：${[...new Set(g.map(p => p.rest.why_zh || '按看得见的部分，取最朴素的样式补成。'))].join('')}`, src });
  }
  return out;
}
export function tidy(e, lines) {
  const r = e?.figure?.r, out = []; let told = !r?.parts;
  for (const l of lines) { if (!told && l.part && l.part !== 'pose') { out.push(...parts(r)); told = true; } if (l.part && l.part !== 'pose' && r?.parts) continue; out.push(plain(l)); }
  return out;
}

const cap = s => s[0].toUpperCase() + s.slice(1);
/** The first words of a card: what is seen or done, without the reasons, which stand under "More". */
export function lead(e, lines) {
  const l = (e?.figure?.kind === 'thing' && lines.find(q => q.en.startsWith('Painted here'))) || lines[0], short = (s, cut, most, few) => { const out = []; let n = 0; for (const q of s.split(cut).filter(Boolean)) { if (out.length && (n + q.length > most || (out.length > 1 && out[0].length > few))) break; out.push(q); n += q.length; if (out.length > 2 || (out.length === 2 && out[0].length > few)) break; } return out; };
  const en = l.en.replace(/^(At the painted moment|Now, \d+ seconds after the painted moment): /, '').split(' Why: ')[0], zh = l.zh.replace(/^(画中的一刻|现在（画中一刻之后 \d+ 秒）)：/, '').split('依据：')[0];
  return { mark: l.mark, src: l.src, en: cap(short(en, /(?<=[.!?])\s+/, 130, 32).join(' ')), zh: short(zh, /(?<=[。！？])/, 52, 12).join('') };
}
