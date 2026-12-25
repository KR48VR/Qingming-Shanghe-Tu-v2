/* The count of the bridge stretch after it was set beside the painting again (world/data/sections/bridge/third_look.json).
     node world/checks/try_count_look.mjs [another census.json]      with an older count: how that one does, without the record (N1)
   N1  the record names everybody, each with the cut picture that was looked at, and what it says is new is what the count says
   N4  where the count and the marking file (figure-marks.json) both speak of facing, or of something carried, and differ, the record names it with its reason
   N5  no line under `seen` is contradicted by the same entry's own fields, or by the parts the figure's card lists as painted
   N6  the animals say in both languages what they are used for and what is seen, and no guess about their kind is among it
   N8  how many there are of each
   What these rules cannot see is whether a line is true: that was judged by eye, and the record holds it. Ends with a failing code when a mark fails. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), D = path.join(ROOT, 'world/data/sections/bridge/'), J = f => JSON.parse(fs.readFileSync(f, 'utf8')), other = process.argv[2];
const count = J(other || D + 'census.json').entries, marks = J(D + 'figure-marks.json').marks, figures = new Map(J(D + 'figures.json').figures.map(f => [f.id, f])), look = J(D + 'third_look.json');
const short = i => i.replace('bridge-', ''), people = count.filter(e => e.kind === 'person'), beasts = count.filter(e => e.kind === 'animal' && e.clear !== 'doubtful'); let failed = 0;
const say = (id, bad, s) => { if (bad.length) failed++; console.log(`${bad.length ? 'FAIL' : 'pass'}  ${id}  ${s}: ${bad.length}${bad.map(b => '\n        ' + b).join('')}`); };

if (!other) {
  const bad = [], seen = new Map(); for (const r of look.looked) { if (seen.has(r.id)) bad.push(`${r.id}: twice`); seen.set(r.id, r); if (!['holds', 'changed', 'unclear'].includes(r.result)) bad.push(`${r.id}: ${r.result}`); if (!r.picture || !fs.existsSync(path.join(ROOT, 'world/shots/count-look', r.picture.split('#')[0]))) bad.push(`${r.id}: no picture`); if (r.result === 'changed' && !r.new) bad.push(`${r.id}: changed, but not how`); }
  const at = { doing: e => e.doing, 'mark of the line': e => e.doing_mark || e.use_mark || 'seen' };
  for (const e of [...people, ...beasts]) { const r = seen.get(short(e.id)); if (!r) { bad.push(`${short(e.id)}: not in the record`); continue; } for (const [k, v] of Object.entries(r.new || {})) if (JSON.stringify((at[k] || (q => q[k] ?? null))(e)) !== JSON.stringify(v)) bad.push(`${short(e.id)}: ${k} is not what the record says`); }
  const n = q => look.looked.filter(r => r.result === q).length; say('N1', bad, `${look.looked.length} looked at (${n('holds')} hold, ${n('changed')} changed, ${n('unclear')} unclear); faults of the record`);
}

/* N4. A way to face is a turn from the viewer in degrees; the marking file gives the head's and the chest's. They differ when neither is within 60 degrees. */
const WAY = { toward: 0, right: 90, left: -90, away: 180, 'away-right': 135, 'away-left': -135 }, off = (a, b) => Math.abs((a - b + 540) % 360 - 180), named = new Map(look.marking_file.map(q => [`${q.id} ${q.about}`, q])), differ = [], told = [];
const put = (i, about, s) => { const q = !other && named.get(`${i} ${about}`); if (q?.reason) told.push(i); else differ.push(`${i}: ${about}: ${s}`); };
/* the kinds of thing, in the words of each */
const THING = [['pole', /shoulder-pole|boat-pole|chair-pole/, /\bpole\b/], ['basket', /^basket/, /basket/], ['tub', /^tub/, /\btub/], ['sack or bag', /^sack|^bag/, /sack|\bbag/], ['rope', /^rope|^coil/, /rope/], ['stick or rod', /^stick/, /stick|\brod\b|\bpole\b/], ['dish', /^tray|^bowl/, /tray|bowl|dish/], ['goods on a stem', /^rod-with/, /rod|stem/], ['load', /^pack|^bundle/, /load|pack|bundle|cloth|not clear/], ['fan', /^fan/, /fan|ribbed/]];
for (const e of people) {
  const m = marks[e.id], i = short(e.id); if (!m) continue; const want = WAY[e.facing];
  if (want !== undefined && Math.min(off(m.head.yaw, want), off(m.chest_yaw, want)) > 60) put(i, 'facing', `the count ${e.facing}, the marking file head ${m.head.yaw}, chest ${m.chest_yaw}`);
  const way = /\b(?:Walks|Strides|Steps) (?:to the )?(left|right)\b/.exec(e.doing.en); if (way && off(m.hips_yaw, WAY[way[1]]) > 90) put(i, 'facing', `the count's line walks ${way[1]}, the marking file's hips ${m.hips_yaw}`);
  const held = (m.loads || []).map(l => l.type), has = e.carrying || ''; for (const t of new Set(held)) { const k = THING.find(k => k[1].test(t)); if (!k) { differ.push(`${i}: no word for ${t}`); continue; } if (!k[2].test(has)) put(i, 'carrying', `the marking file has a ${t}, the count ${has || 'nothing'}`); }
  if (has && !held.length) put(i, 'carrying', `the count has ${has}, the marking file nothing`);
}
say('N4', differ, `the count and the marking file, ${Object.keys(marks).filter(i => /-p-/.test(i)).length} people: ${new Set(told).size} differ and are named with a reason in the record; differ and not named`);

/* N5. */
const own = []; for (const e of people) {
  const i = short(e.id), t = e.doing.en, z = e.doing.zh, f = e.facing, sure = !e.doing_mark, no = s => own.push(`${i}: ${s} | ${t}`), turned = /(head|face|body|side|neck)[^.;]*(turned|bent|to the (left|right)|left|right)|to the right|to the left/i.test(t), back = /\bback\b[^,;.]*\b(viewer|turned)\b|brown back\b/i.test(t) && !/back bent|leans back/i.test(t);
  if (back && !/^away/.test(f) && !(turned && /left|right/.test(f))) no(`a back to us, facing ${f}`); if (!back && /^away$/.test(f) && sure && !/back|water|river|pole|climb/i.test(t)) no('facing away, and the line does not say so');
  if (/(facing us|face (turned )?toward the viewer|turned toward the viewer)/i.test(t) && f !== 'toward') no(`faces us in the line, facing ${f}`);
  const way = /\b(?:Walks|Strides|Steps|stepping) (?:to the )?(left|right)\b/i.exec(t); if (way && f.replace('away-', '') !== way[1] && f !== 'toward') no(`goes ${way[1]}, facing ${f}`);
  const looks = /(?:face|body)[^,;.]*? (?:to the |turned |down to the |facing |looking )(left|right)\b/i.exec(t); if (looks && ['left', 'right'].includes(f.replace('away-', '')) && f.replace('away-', '') !== looks[1]) no(`the face or body goes ${looks[1]}, facing ${f}`);
  if (e.head_hidden && /\b(face|hair|looks|looking|eyes|mouth)\b/i.test(t) || !e.head_hidden && /hides the head/i.test(t)) no(`the head is ${e.head_hidden ? 'hidden' : 'seen'} in the fields`);
  const parts = (figures.get(e.id)?.parts || []).filter(p => p.seen).map(p => p.en); if (sure && /back (mostly )?(to the viewer|to us|turned)|only the back of a head/i.test(t) && parts.some(p => /^Face\b/.test(p))) no('the card lists the whole face as painted'); if (sure && /only the back of a head/i.test(t) && parts.some(p => /face/i.test(p))) no(`the card lists ${parts.find(p => /face/i.test(p))}`);
  const STAND = { Stands: 'standing|leaning|pushing', Sits: 'sitting|riding|leaning', Walks: 'walking|pulling|carrying-pole|pushing', Strides: 'walking|running|pulling|leaning', Steps: 'walking', Squats: 'squatting|pushing', Leans: 'leaning|bending|pushing|sitting' }, v = STAND[t.split(' ')[0]]; if (v && !v.split('|').includes(e.posture)) no(`posture ${e.posture}`);
  if (['walking', 'running'].includes(e.posture) && e.foot_hidden && sure && !/walk|strid|step|\bleg/i.test(t)) no('walking, with the feet hidden and no step in the line');
  const c = e.carrying; if (sure && c && !/not clear/.test(c)) { const k = THING.filter(k => k[2].test(c)); if (k.length && !k.some(k => k[2].test(t))) no(`carries ${c}, and the line does not say so`); } if (!c && /\b(holding|holds|carries|carrying) (a|an|two|out a)\b/i.test(t)) no('holds something in the line, nothing in the fields');
  if (/\bperhaps\b|\bmay\b|cannot be told|not clear/i.test(t) && sure) no('a doubt in the line, under seen');
  const L = /\bleft\b/i.test(t), R = /\bright\b(?! (at|behind|under|above))/i.test(t); if (L !== /左/.test(z) || R !== /右/.test(z)) no(`left and right are not the same in Chinese: ${z}`); if (/\b(bow|stern|front of the (boat|roof))\b|船头|船尾|船顶前端/.test(t + z + JSON.stringify(e.role || ''))) no('a bow or a stern, which is a reading');
  if (e.size === 'child' && e.role?.guess !== 'child' && e.clear !== 'doubtful') no('a child, and the role does not say so');
}
say('N5', own, `${people.length} people: lines against the same entry's fields and the card's painted parts, contradicted`);

const beast = []; for (const e of beasts) { for (const k of ['use', 'seen']) { if (!e[k] || !e[k + '_zh']) beast.push(`${short(e.id)}: ${k} in one language`); if (/mule|骡/.test((e[k] || '') + (e[k + '_zh'] || ''))) beast.push(`${short(e.id)}: the kind guessed in ${k}`); } if (e.kind_doubt && !(e.kind_doubt.en && e.kind_doubt.zh && e.kind_doubt.mark !== 'seen')) beast.push(`${short(e.id)}: kind_doubt`); }
say('N6', beast, `${beasts.length} animals, use and seen in both languages; faults`);
const doubt = people.filter(e => e.clear === 'doubtful').length; say('N8', count.length === 343 && people.length === 220 && doubt === 21 && beasts.length === 13 ? [] : ['not as counted before'], `${count.length} entries, ${people.length} people, ${doubt} doubtful, ${beasts.length} animals and one doubtful; changes`);
process.exit(failed ? 1 : 0);
