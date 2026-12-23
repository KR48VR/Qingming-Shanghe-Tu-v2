/* The pass marks of the bridge stretch's builder that need no browser: S1 to S6. Prints each with its result.
     node world/checks/try_built.mjs           all of them
     node world/checks/try_built.mjs --write   also writes world/data/sections/bridge/built.json from what is really built
   How S2 is read: the count gives a box for each thing, so the thing's OUTLINE is the box around what shows of it in
   the painter's view (what stands behind another built thing, under water or off the picture is left out). How much of
   the census box the outline covers is the share of the box inside it. The second half, how much lies outside the box
   widened by 15 dots, is counted on the drawn dots themselves. A stricter reading, the drawn dots with the holes
   between them filled along each row, is printed beside it: a post, a slanting mat or a frame of poles cannot fill a box. */
import fs from 'fs'; import path from 'path';
import { built, fill, trace, W, H, STEP, X0, RULES, P, ROOT, read } from './raster.mjs';
import { PLATES } from '../src/kinds/rainbow.js'; import { isCarried, carried } from '../src/kinds/figure/carried.js'; import { SOURCES } from '../src/kinds/evidence.js';
const census = read('world/data/sections/bridge/census.json'), sources = read('content/sources.json'), ids = new Set(sources.map(s => s.id)); let bad = 0;
const say = (id, ok, text) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${text}`); };
const things = new Map(built.things.map(t => [t.id, t])), want = census.entries.filter(e => ['structure', 'boat', 'bridge'].includes(e.kind)), loose = census.entries.filter(e => e.kind === 'object');

/* S1 */
const partOf = new Map(); for (const t of built.things) for (const p of t.parts) if (p.move && p.move.census) partOf.set(p.move.census, [...(partOf.get(p.move.census) || []), p.id]);
const missing = want.filter(e => !things.has(e.id)).map(e => e.id), noLoose = loose.filter(e => !things.has(e.id) && !partOf.has(e.id)).map(e => e.id), strange = [...things.keys()].filter(id => !census.entries.some(e => e.id === id)), wrongBox = built.things.filter(t => { const e = census.entries.find(e => e.id === t.id); return e && e.box.join() !== t.box.join(); }).map(t => t.id), noPlan = built.things.filter(t => t.ground.some(g => !read('world/data/ground.json').entries.some(e => e.id === g))).map(t => t.id);
const NOT = { 'bridge-o-13': 'part of the bridge: bridge-bridge/thrown-rope', 'bridge-o-14': 'part of the bridge: bridge-bridge/hanging-rope' };
say('S1', !missing.length && !noLoose.filter(i => !NOT[i]).length && !strange.length && !wrongBox.length && !noPlan.length, `${want.length} structures, boats and the bridge in the count, ${want.length - missing.length} built; ${loose.length} loose things, ${loose.length - noLoose.length + Object.keys(NOT).length} built (${partOf.size + 2} of them as parts of a boat or the bridge; ${loose.filter(e => isCarried(e.id)).length} are loads in people's hands, drawn with those people by the figures' builder). Missing: ${missing.concat(noLoose.filter(i => !NOT[i])).join(', ') || 'none'}; not in the count: ${strange.join(', ') || 'none'}; a box unlike the count's: ${wrongBox.join(', ') || 'none'}`);

/* S2 */
const z = new Float32Array(W * H).fill(-1e9), all = new Int32Array(W * H).fill(-1);
built.things.forEach((t, n) => { for (const p of t.parts) for (const f of p.faces) fill(f.p, (i, d, wet) => { if (!wet && d > z[i]) { z[i] = d; all[i] = n; } }); });
const fit = built.things.map((t, n) => {
  const on = new Set(); for (let i = 0; i < all.length; i++) if (all[i] === n) on.add(i); for (const p of t.parts) for (const l of p.inks) trace(l.p, (i, d) => { if (d > z[i] - .1) on.add(i); });
  const L = 15926, R = 19846, [a, b, c, d] = t.box, box = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, rows = new Map(); let count = 0, out = 0;
  for (const i of on) { const x = X0 + (i % W + .5) * STEP, y = (Math.floor(i / W) + .5) * STEP; if (x < L || x > R) continue; count++; box.x0 = Math.min(box.x0, x - 1); box.x1 = Math.max(box.x1, x + 1); box.y0 = Math.min(box.y0, y - 1); box.y1 = Math.max(box.y1, y + 1); if (x < a - 15 || x > c + 15 || y < b - 15 || y > d + 15) out++; const r = rows.get(y) || [1e9, -1e9]; rows.set(y, [Math.min(r[0], x), Math.max(r[1], x)]); }
  const cover = Math.max(0, Math.min(box.x1, c) - Math.max(box.x0, a)) * Math.max(0, Math.min(box.y1, d) - Math.max(box.y0, b)) / ((c - a) * (d - b)); let full = 0; for (const [y, [l, r]] of rows) if (y > b && y < d) full += Math.max(0, Math.min(r + 1, c) - Math.max(l - 1, a)) * STEP;
  return { id: t.id, cover, outside: count ? out / count : 1, full: full / ((c - a) * (d - b)), box: [box.x0, box.y0, box.x1, box.y1] };
});
const pc = v => Math.round(v * 100), okFit = f => f.cover >= .8 && f.outside <= .25, need = fit.filter(f => !f.id.includes('-o-')), meet = need.filter(okFit), sorted = need.map(f => pc(f.cover)).sort((a, b) => a - b), must = ['bridge-bridge', 'bridge-b-03'].map(id => fit.find(f => f.id === id)), looseFit = fit.filter(f => f.id.includes('-o-'));
const badness = f => Math.max((.8 - f.cover) / .8, (f.outside - .25) / .75), worst = [...need].sort((a, b) => badness(b) - badness(a)).slice(0, 5);
say('S2', meet.length >= need.length * .9 && must.every(okFit), `${meet.length} of ${need.length} structures and boats meet it (${pc(meet.length / need.length)} in 100); cover of the census box: least ${sorted[0]}, a tenth below ${sorted[Math.floor(sorted.length / 10)]}, middle ${sorted[sorted.length >> 1]}; outside the widened box: middle ${pc(need.map(f => f.outside).sort((a, b) => a - b)[need.length >> 1])}, most ${pc(Math.max(...need.map(f => f.outside)))}. Bridge ${pc(must[0].cover)} and ${pc(must[0].outside)}; boat in trouble ${pc(must[1].cover)} and ${pc(must[1].outside)}`);
console.log('      worst five: ' + worst.map(f => `${f.id} covers ${pc(f.cover)}, outside ${pc(f.outside)}, drawn ${f.box.map(Math.round).join(' ')}`).join('; ')); console.log(`      fail: ${need.filter(f => !okFit(f)).map(f => f.id).join(', ') || 'none'}. Strict reading, the outline filled along each row against the box: ${need.filter(f => f.full >= .8 && f.outside <= .25).length} of ${need.length} meet it, middle ${pc(need.map(f => f.full).sort((a, b) => a - b)[need.length >> 1])}; bridge ${pc(must[0].full)}, boat in trouble ${pc(must[1].full)}`);
console.log(`      loose things (not in the mark): ${looseFit.filter(okFit).length} of ${looseFit.length} meet it; not: ${looseFit.filter(f => !okFit(f)).map(f => `${f.id} ${pc(f.cover)}/${pc(f.outside)}`).join(', ')}`);
if (process.argv.includes('--fit')) for (const f of fit) console.log(`        ${f.id} cover ${pc(f.cover)} outside ${pc(f.outside)} filled ${pc(f.full)}`);

/* S3: the counted timbers */
const B = things.get('bridge-bridge'), part = k => [...B.parts, ...things.get('bridge-s-07').parts].find(p => p.key === k), U = census.entries.find(e => e.kind === 'bridge').parts.counted, mid = l => { const d = l.map(q => P.toPainting(...q)); return [d.reduce((s, q) => s + q[0], 0) / d.length, d.reduce((s, q) => s + q[1], 0) / d.length]; };
const near = (at, list) => at.map(([x, y]) => Math.min(...list.map(([a, b]) => Math.hypot(a - x, b - y))));
const plates = near(U.carved_beam_end_plates.at, part('plates').faces.filter((f, i) => i % 5 === 0).map(f => mid(f.p))), ends = near(U.squared_timber_ends_seen_under_the_arch.at, part('log-ends').faces.filter((f, i) => i % 6 === 0).map(f => mid(f.p))), posts = near(U.posts_standing_on_the_walkway.at, part('bridge-posts').faces.filter((f, i) => i % 6 === 0).map(f => { const m = mid(f.p), d = f.p.map(q => P.toPainting(...q)[1]); return [m[0], Math.min(Math.max(m[1], Math.min(...d)), Math.max(...d))]; })).map((v, i) => { const x = U.posts_standing_on_the_walkway.at[i][0]; return Math.min(...part('bridge-posts').faces.map(f => Math.abs(mid(f.p)[0] - x))); });
const feet = []; for (const k of ['ribs-of-four', 'ribs-of-three', 'outer-logs']) { const p = part(k); if (p) for (const l of p.inks) { const d = l.p.map(q => P.toPainting(...q)); for (let i = 0; i + 1 < d.length; i++) if ((d[i][1] - 418) * (d[i + 1][1] - 418) <= 0 && d[i][0] > 18560) { const u = (418 - d[i][1]) / (d[i + 1][1] - d[i][1] || 1); feet.push(d[i][0] + u * (d[i + 1][0] - d[i][0])); } } } feet.sort((a, b) => a - b);
const slant = Array.from({ length: 14 }, (_, i) => 18600 + 545 * i / 13).map(x => Math.min(...feet.map(f => Math.abs(f - x)))), far = Math.max(...plates, ...ends, ...posts, ...slant);
const S = built.craft && B.deck, span = Math.hypot(...[0, 1].map(i => { const a = P.toLevel(18030, 1065), b = P.toLevel(19230, 385); return [b.X - a.X, b.Z - a.Z][i]; })), wideN = (() => { const a = P.toLevel(18030, 1065), b = P.toLevel(17370, 900); return Math.hypot(a.X - b.X, a.Z - b.Z); })(), wideF = (() => { const a = P.toLevel(19230, 385), b = P.toLevel(18660, 398); return Math.hypot(a.X - b.X, a.Z - b.Z); })();
say('S3', far <= 15, `bridge timbers against the count, in dots: ${plates.length} plates, worst ${Math.max(...plates).toFixed(1)}; ${ends.length} squared ends, worst ${Math.max(...ends).toFixed(1)}; ${posts.length} posts on the walkway, worst ${Math.max(...posts).toFixed(1)} along; 14 slanting timbers where they meet the beam, worst ${Math.max(...slant).toFixed(1)}`);
console.log(`      span foot to foot ${span.toFixed(1)} m (Yang: 18.5), width ${wideN.toFixed(1)} m at the near foot and ${wideF.toFixed(1)} m at the far foot (Yang: 9.5), crown ${Math.max(...S.map(s => s.Y)).toFixed(1)} m above the ground`);

/* S4 */
let faces = 0, unmarked = 0, wrongSeen = 0, noWhy = 0, parts = 0; const marks = {};
const lies = [];
for (const t of built.things) for (const p of t.parts) { parts++; for (const r of [p.r, p.b, ...p.faces.map(f => f.r), ...p.inks.map(l => l.r)]) { const q = RULES[r]; if (!q || !['seen', 'documented', 'reading', 'uncertain', 'disagree'].includes(q.mark)) unmarked++; else if (q.src ? !ids.has(q.src) || !q.where : q.mark !== 'seen' && !q.where) noWhy++; } for (const f of p.faces) { faces++; const q = RULES[f.r]; marks[q.mark] = (marks[q.mark] || 0) + 1; if (q.mark === 'seen') { const m = f.p[0], [x, y] = P.toPainting(...m), dir = [0, 1, P.atHeight(x, y, m[1] + 1).Z - P.atHeight(x, y, m[1]).Z], L = Math.hypot(...dir); if (f.n[1] / L + f.n[2] * dir[2] / L <= 0) { wrongSeen++; lies.push(p.id); } } } }
const shortWrong = Object.entries(SOURCES).filter(([k, v]) => { const s = sources.find(s => s.id === k); return !s || s.short.en !== v[0] || s.short.zh !== v[1]; }).length;
say('S4', !unmarked && !noWhy && !wrongSeen && !shortWrong, `${parts} parts, ${faces} faces: without a mark ${unmarked}; without a source that exists or a stated reason ${noWhy}; marked seen but turned from the painter ${wrongSeen}${lies.length ? ' (' + [...new Set(lies)].slice(0, 5).join(', ') + ')' : ''}; source names unlike content/sources.json ${shortWrong}. By faces: ${Object.entries(marks).map(([k, v]) => k + ' ' + v).join(', ')}`);

/* the record */
if (process.argv.includes('--write')) {
  const dots = p => { const [x, y] = P.toPainting(...p), g = P.toPainting(p[0], 0, p[2])[1]; return [x, y, g].map(v => Math.round(v * 10) / 10); }, r2 = v => Math.round(v * 1000) / 1000, F = new Map(fit.map(f => [f.id, f]));
  const rec = { about: 'What stands in the bridge stretch, written by `node world/checks/try_built.mjs --write` from what is really built; the shapes are in world/src/kinds/ (rainbow, boats, houses, shades, goods). A place [x, y, g] is what is painted at dot (x, y) and stands over the ground painted at height g. Sizes are in dots. Angles are degrees from the painted moment, which is 0 for every moving part.', stretch: 'bridge',
    rules: Object.fromEntries(Object.entries(RULES).map(([k, q]) => [k, { mark: q.mark, source: q.src, where: q.where, rule: q.of }])),
    counted_elsewhere: { ...NOT, ...Object.fromEntries([...partOf].map(([k, v]) => [k, 'part of a boat: ' + v.join(', ')])) },
    drawn_with_the_figures: { why: 'Held or carried by a person at the painted moment: the figures draw them (world/src/kinds/figure/carried.js), and the shapes recorded here are kept but not drawn.', ids: [...carried] },
    not_built: { trees: 'The eight trees stand already, built with the ground.', vehicles: 'The wheelbarrows and the sedan chair are built with the figures; the empty cart, bridge-v-04, was in neither brief.' },
    things: built.things.map(t => { const f = F.get(t.id), xs = []; for (const p of t.parts) for (const q of p.faces.concat(p.inks)) for (const v of q.p) xs.push(P.toPainting(...v)); return { census: t.id, kind: t.kind, name: t.name, ground: t.ground, census_box: t.box, fitted_dots: { shows: f.box.map(Math.round), whole: [Math.min(...xs.map(q => q[0])), Math.min(...xs.map(q => q[1])), Math.max(...xs.map(q => q[0])), Math.max(...xs.map(q => q[1]))].map(Math.round) }, fit: { cover: r2(f.cover), outside: r2(f.outside) }, notes: t.notes || undefined,
      parts: t.parts.map(p => { const c = {}; for (const q of p.faces) c[q.r] = (c[q.r] || 0) + 1; return { id: p.key, name: p.name, shown: p.r, not_shown: p.b, mark: RULES[p.r].mark, source: RULES[p.r].src, where: RULES[p.r].where || (RULES[p.r].mark === 'seen' ? 'painting dots ' + t.box.join(' ') : null), faces: c }; }),
      moving: t.parts.filter(p => p.move).map(p => ({ part: p.id, kind: p.move.kind, pivot: dots(p.move.at), axis: p.move.axis.map(r2), range: p.move.range, rest: 0, with: p.move.with, census: p.move.census, how: p.move.en })) }; }) };
  fs.writeFileSync(path.join(ROOT, 'world/data/sections/bridge/built.json'), JSON.stringify(rec, null, 1).replace(/\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]/g, (m, a) => '[' + a.replace(/\s+/g, ' ') + ']') + '\n'); console.log('      built.json written');
}
process.exit(bad ? 1 : 0);
