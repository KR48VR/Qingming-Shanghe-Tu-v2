/* THE WORDS OF A CARD. Buildings, people and events each have words of their own for what is known of a thing
   (`says()` in kinds/ and life/). This file turns these into what a visitor reads: one set of words for the marks,
   sources by name and year and then where in the work, each in the reader's language, and no codes. It changes no facts.

     useBook(book, because)   the sources in words (data/sources.json) and the reasons of data/behaviour-bridge.json
     tidy(e, lines)           -> [{ mark, en, zh, src: [{ id, where }] }], ready to be shown
     lead(e, tidied, name)    -> { mark, en, zh, src, first, part, then }: what the whole thing is, then the part, for the short card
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
/** What the count saw of an animal or a thing comes with a lead-in of its own ("Painted here:", 画中可见：). One lead-in is enough, the same as for a person; and the badge says already that it is seen. */
const up = s => s && s[0].toUpperCase() + s.slice(1);
const painted = l => { const en = /^((?:At the painted moment|Now, \d+ seconds after the painted moment): )?Painted here: ([\s\S]+)$/.exec(l.en), zh = l.zh.replace(/^((?:画中的一刻|现在（画中一刻之后 \d+ 秒）)：)?画中可见：/, '$1'); return en ? { ...l, en: (en[1] || '') + up(en[2]), zh, painted: true } : l; };
function plain(l) {                                       // one line of says(): its words, and its sources apart from them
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
  out.en = named(out.en); out.zh = named(out.zh); return same(painted(out));
}

const SIDE = { armR: ['right', '右'], armL: ['left', '左'] };
/* Parts of which the painting shows something that may be them, and no more can be told: neither 'shown' nor 'not shown' is true of them. Each was looked at (fourth_look.json). */
const PERHAPS = { 'bridge-p-024': ['head'], 'bridge-p-027': ['legs', 'feet'], 'bridge-p-072': ['pack'], 'bridge-p-082': ['bundle'], 'bridge-p-123': ['head', 'top'], 'bridge-p-128': ['head'], 'bridge-p-150': ['stick'], 'bridge-p-158': ['basket'], 'bridge-p-208': ['fan'], 'bridge-v-01': ['wheel-2'] };
function listed(parts, id) {                                  // 'Long sleeves (partly shown); Low shoes (not shown)', each once
  const names = new Map(); for (const p of parts) { const k = p.en + '|' + p.zh; if (!names.has(k)) names.set(k, { p, sides: [], some: false, none: false }); const n = names.get(k); if (SIDE[p.part]) n.sides.push(SIDE[p.part]); if (p.seen) n.some = true; else n.none = true; }
  const say = i => [...names.values()].map(({ p, sides, some, none }) => { const how = [...(sides.length === 1 ? [sides[0][i]] : []), PERHAPS[id]?.includes(p.part === 'load' ? p.type : p.part) ? ['perhaps shown', '也许画出了一部分'][i] : some ? ['partly shown', '画出一部分'][i] : ['not shown', '画中未见'][i]]; void none; return (i ? p.zh : p.en) + (i ? `（${how.join('，')}）` : ` (${how.join(', ')})`); }).join(i ? '；' : '; ');
  return [say(0), say(1)];
}
/** A person has a dozen parts. Each is told once: whether the painting shows some of it, and, beside those it speaks for, the
    source or the reason of what was added. The mark is that of the added part. */
function parts(r) {
  const by = new Map(), at = new Map(), out = [{ note: true, mark: 'reading', en: 'The painting shows some of these in part and some not at all; the rest of each is added, and its mark is given here.', zh: '下面各样，有的画中只画出一部分，有的完全没有画出；其余是补上的，标记说明补上的部分有多可靠。', src: [] }];
  const group = p => [p.rest.mark, (p.rest.sources || []).join() && p.rest.rule, (p.rest.sources || []).join()].join('|');
  for (const p of r.parts) { const name = p.en + '|' + p.zh, g = at.get(name) ?? group(p); at.set(name, g); if (!by.has(g)) by.set(g, []); by.get(g).push(p); }      // a pair of sleeves is one thing to a reader, and stands in one place
  for (const g of by.values()) {
    const q = g[0].rest, [en, zh] = listed(g, r.id), ids = q.sources || [], from = (book.rules[q.rule] || []).filter(s => ids.includes(s.id)), src = [...from, ...ids.filter(i => !from.some(s => s.id === i)).map(id => ({ id }))];
    out.push(ids.length ? { mark: q.mark, en: `${en}.`, zh: `${zh}。`, src }
      : { mark: q.mark, en: `${en}. Why: ${[...new Set(g.map(p => p.rest.why))].join(' ')}`, zh: `${zh}。依据：${[...new Set(g.map(p => p.rest.why_zh || '按看得见的部分，取最朴素的样式补成。'))].join('')}`, src });
  }
  return out;
}
/** No reason and no source twice on one card: where the next line rests on what an earlier one has told, it only says its own part. */
function once(lines) {
  const why = new Set(); return lines.map(l => { const a = l.en.indexOf(' Why: '), b = l.zh.indexOf('依据：'); if (a < 0 || b < 0) return l; const k = l.en.slice(a + 6); if (why.has(k)) return { ...l, en: l.en.slice(0, a), zh: l.zh.slice(0, b), src: [] }; why.add(k); return l; });
}
export function tidy(e, lines) {
  const r = e?.figure?.r, out = []; let told = !r?.parts;
  for (const l of lines) { if (!told && l.part && l.part !== 'pose') { out.push(...parts(r)); told = true; } if (l.part && l.part !== 'pose' && r?.parts) continue; const q = plain(l), n = e?.name?.zh; if (q.painted && n && q.zh.startsWith(n + '。') && q.zh.length > n.length + 1) q.zh = q.zh.slice(n.length + 1); out.push(q); }      // the heading has given the name
  return once(out);
}

/* WHAT THE WHOLE THING IS. A card opens with it, whatever part was tapped. It stands as `about` on a built thing (e.thing.about)
   or on an entry of ground.json (e.about), { en, zh, mark, src, where }. Where there is none, the kind says it. */
const WHOLE = {                                           // the heading has just given the name, so these do not say it again
  built: ['Built here part by part.', '这里是一件一件搭建起来的。'], building: ['A house that is not built yet: a plain block stands for it.', '一座尚未搭建的房屋，先用简单的块体代替。'],
  tree: ['A tree in the scroll.', '画卷中的一棵树。'], wall: ['A wall or fence in the scroll.', '画卷中的一道墙或篱笆。'], bridge: ['A bridge in the scroll.', '画卷中的一座桥。'],
  water: ['Water in the scroll.', '画卷中的一处水面。'], bank: ['The edge where land and water meet.', '水陆相接的边缘。'], road: ['A road in the scroll.', '画卷中的一条道路。'], path: ['A path in the scroll.', '画卷中的一条小路。'],
  square: ['An open place in the scroll.', '画卷中的一处空场。'], field: ['A field in the scroll.', '画卷中的一块田地。'], land: ['The land between the roads, the houses and the water.', '道路、房屋和水面之间的地面。'],
};
/** 'This is the Bian river, which carried ...' under the heading 'The Bian river' says the name twice: here it reads 'It carried ...'. Only that one form is changed. */
function unnamed(a, n) {
  let { en, zh } = a; const bare = (n?.en || '').replace(/^(The|A|An) /i, '').toLowerCase(), m = /^This is (?:the |an? )?(.+?), which (.+)$/.exec(en), z = `这是${n?.zh}，`; if (m && bare && m[1].toLowerCase() === bare) en = 'It ' + m[2]; if (n?.zh && zh.startsWith(z)) zh = zh.slice(z.length); return { en, zh };
}
/** -> { en, zh, mark?, src }, or null where the first line already speaks of the whole (a person, a shade, a doubtful mark). */
export function whole(e, name) {
  const a = e?.thing?.about || e?.about; if (a?.en && a?.zh) return { ...unnamed(a, e.name || name), mark: a.mark || 'reading', src: a.src ? [{ id: a.src, where: a.where }] : [] };
  const w = WHOLE[e?.kind]; void name; return w ? { en: w[0], zh: w[1], src: [] } : null;
}
/** Whether the name of the part tapped tells more than the heading. It does not where it is the heading again, or only names the same kind of thing
    ('Tall post on the far bank': 'tall round post'); 'umbrella pole' under 'Big umbrella', or 'tiled roof, far slope', does. */
const SMALL = new Set('a an the of on in at by with and to from for its is under over below above beside before behind between near into round along through against across'.split(' ')), CUT = /,|:|\(| (?:of|on|in|at|by|with|to|from|for|under|over|below|above|beside|before|behind|between|near|into|along|through|against|across|that|which)(?= )| round (?=the |a )/;
const stems = s => s.toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(w => w && !SMALL.has(w)).map(w => w.replace(/s$/, ''));
export function tellsMore(part, head) {
  if (!head || !part) return !!part; const flat = s => s.replace(/[\s，。、（）]/g, '').toLowerCase(); if (flat(part.en) === flat(head.en) || flat(part.zh) === flat(head.zh)) return false;
  const nouns = s => stems(s.split(CUT)[0].replace(/ and /g, ' ; ')).length ? s.split(CUT)[0].split(/ and /).map(q => stems(q).at(-1)) : [], known = stems(head.en), of = nouns(head.en), rest = part.en.slice(part.en.split(CUT)[0].length);
  return !(nouns(part.en).every(n => of.includes(n)) && stems(rest).every(w => known.includes(w)));
}
export const partOf = (e, name) => e?.part?.name && tellsMore(e.part.name, name || e.name) ? { en: `You tapped: ${e.part.name.en[0].toLowerCase()}${e.part.name.en.slice(1)}.`, zh: `您点的是：${e.part.name.zh}。` } : null;

const short = (s, cut, most, few) => { const out = []; let n = 0; for (const q of s.split(cut).filter(Boolean)) { if (out.length && (n + q.length > most || (out.length > 1 && out[0].length > few))) break; out.push(q); n += q.length; if (out.length > 2 || (out.length === 2 && out[0].length > few)) break; } return out; };
/** The first words of a card: what the whole thing is, then the part that was tapped or the first thing told of it, without the
    reasons, which stand under "More". `first` is the whole (null for a person), `part` the part, `then` the line after it with its mark. */
export function lead(e, lines, name) {
  const first = whole(e, name), part = partOf(e, name), p0 = e?.part?.name, l = (e?.figure?.kind === 'thing' && lines.find(q => q.painted)) || lines[0]; let en = l.en.replace(/^(At the painted moment|Now, \d+ seconds after the painted moment): /, '').split(' Why: ')[0], zh = l.zh.replace(/^(画中的一刻|现在（画中一刻之后 \d+ 秒）)：/, '').split('依据：')[0];
  if (p0) { if (en.startsWith(p0.en + '. ')) en = en.slice(p0.en.length + 2); if (zh.startsWith(p0.zh + '。')) zh = zh.slice(p0.zh.length + 1); }
  const tight = !!first, then = { mark: l.mark, src: l.src, en: up(short(en, /(?<=[.!?])\s+/, tight ? 90 : 130, 32).join(' ')), zh: short(zh, /(?<=[。！？])/, tight ? 36 : 52, 12).join('') };
  if (!first) return { ...then, first, part, then }; const all = [first, part, first.mark ? null : then].filter(Boolean);      // where the whole has its own words and mark, the part is only named
  return { mark: first.mark || l.mark, src: [...first.src, ...(first.mark ? [] : l.src || [])], en: all.map(q => q.en).join(' '), zh: all.map(q => q.zh).join(''), first, part, then: first.mark ? null : then };
}
