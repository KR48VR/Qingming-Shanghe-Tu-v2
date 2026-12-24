/* Who stands, stands: how far the trunk of the people leans along the painter's line of sight, where his picture can hardly show it.
     node --import ./world/checks/three_in_node.mjs world/checks/try_upright.mjs [list]
   W1  p-039, 111, 112, 132, 156 and 164, at the painted moment: from the hips to the neck no more than 10 degrees toward or away from him. The lean across the picture is told
   W2  the outline of these six and of two sitters against his, traced by eye at about four times its size where he shows it (HIS, in painting dots): the share of his that ours passes within
       4 dots of, no more than 2 parts in 100 under what it was before they were set upright (WAS)
   W5  everyone the count has standing or walking: over 15 degrees nobody but those of SHOWN (fit_figures.mjs), each named with what in the painting shows it */
import { load } from './life_world.mjs'; import { SHOWN } from './fit_figures.mjs'; import { skinned } from '../src/kinds/figure/batch.js';
const SIX = ['p-039', 'p-111', 'p-112', 'p-132', 'p-156', 'p-164'], HIS = {
  'p-039': [[[18955,549],[18961,546],[18972,544]],[[18981,555],[18985,563],[18981,566],[18981,580]],[[19000,540],[18998,549],[19000,565]]],
  'p-111': [[[18072,474],[18092,468],[18110,458],[18125,465],[18136,474]],[[18085,480],[18072,482],[18070,512]],[[18080,539],[18082,559]]],
  'p-112': [[[18070,1055],[18069,1035],[18080,1030],[18090,1032],[18098,1039],[18108,1042],[18103,1049],[18102,1060]],[[18070,1062],[18068,1078],[18068,1105]],[[18096,1065],[18112,1078],[18129,1092]]],
  'p-132': [[[17946,603],[17959,600],[17967,606],[17967,617]],[[17938,615],[17925,629],[17918,646],[17916,657],[17921,670],[17932,679],[17933,695]],[[17969,618],[17973,626]]],
  'p-156': [[[17601,1013],[17614,1008],[17628,1024]],[[17582,1035],[17576,1046],[17571,1083],[17554,1094],[17554,1150]],[[17580,1161],[17614,1161]],[[17614,1041],[17621,1057],[17632,1091],[17638,1109],[17632,1146]]],
  'p-164': [[[17529,981],[17542,975],[17562,983]],[[17525,993],[17498,997],[17471,1001],[17473,1014],[17500,1026],[17496,1039]],[[17568,1001],[17581,1032]],[[17494,1047],[17502,1078]],[[17510,1101],[17506,1125],[17529,1128]],[[17539,1086],[17529,1121]]],
  'p-155': [[[17603,633],[17604,620],[17613,610],[17621,613],[17632,620],[17641,627]],[[17603,638],[17598,653],[17595,672]],[[17625,638],[17639,645]]],
  'p-170': [[[17398,744],[17400,732],[17407,728],[17417,731],[17425,736],[17426,744]],[[17407,756],[17403,770]],[[17415,749],[17430,748],[17439,755]]],
};
const WAS = { 'p-039': 80.3, 'p-111': 22.8, 'p-112': 51.5, 'p-132': 38.5, 'p-156': 10.9, 'p-164': 47.0, 'p-155': 72.7, 'p-170': 80.7 };
const { crowd, P } = await load(), D = 180 / Math.PI, get = k => crowd.byId.get('bridge-' + k); let bad = 0; const say = (id, ok, s) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${s}`); };
const lean = f => { const I = f.f.index, a = f.now.P[I.pelvis], b = f.now.P[I.neck], y = b[1] - a[1]; return { to: Math.atan2(b[2] - a[2], y) * D, across: Math.atan2(b[0] - a[0], y) * D }; }, sayLean = l => `${Math.abs(l.to).toFixed(0)} ${l.to > 0 ? 'toward' : 'away from'} him, ${Math.abs(l.across).toFixed(0)} to the ${l.across > 0 ? 'right' : 'left'}`;
const six = SIX.map(k => [k, lean(get(k))]); say('W1', six.every(([, l]) => Math.abs(l.to) <= 10), `the six, in degrees: ${six.map(([k, l]) => `${k} ${sayLean(l)}`).join('; ')}`);
/* our outline, drawn as the painter sees it, 4 cells to a dot */
function fit(k) {
  const f = get(k), n = crowd.list.indexOf(f), s = crowd.items[n].shapes[0], q = skinned(s, f.asPainted || f.now, f.f.rest).map(p => P.toPainting(f.layout.X + p[0] * f.layout.size, f.layout.Y + p[1] * f.layout.size, f.layout.Z + p[2] * f.layout.size)), Z = 3, x0 = Math.min(...q.map(p => p[0])) - 2, y0 = Math.min(...q.map(p => p[1])) - 2, W = Math.ceil((Math.max(...q.map(p => p[0])) - x0 + 3) * Z), H = Math.ceil((Math.max(...q.map(p => p[1])) - y0 + 3) * Z), on = new Uint8Array(W * H);
  for (const t of s.tris) { const [A, B, C] = t.map(i => [(q[i][0] - x0) * Z, (q[i][1] - y0) * Z]), d = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(d) < 1e-9) continue; for (let y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))); y <= Math.min(H - 1, Math.max(A[1], B[1], C[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))); x <= Math.min(W - 1, Math.max(A[0], B[0], C[0])); x++) { const u = ((B[0] - x) * (C[1] - y) - (B[1] - y) * (C[0] - x)) / d, v = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / d; if (u >= 0 && v >= 0 && u + v <= 1) on[y * W + x] = 1; } }
  const edge = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (on[y * W + x] && !(on[y * W + x - 1] && on[y * W + x + 1] && on[(y - 1) * W + x] && on[(y + 1) * W + x])) edge.push([x / Z + x0, y / Z + y0]);
  let all = 0, near = 0, sum = 0; for (const l of HIS[k]) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let j = 0; j < m; j++) { const p = [a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m], d = Math.min(...edge.map(e => Math.hypot(e[0] - p[0], e[1] - p[1]))); all++; sum += d; if (d <= 4) near++; } } return { share: 100 * near / all, mean: sum / all };
}
const out = Object.keys(HIS).map(k => [k, fit(k)]); say('W2', out.every(([k, o]) => o.share >= (WAS[k] ?? 0) - 2), `in 100 of his outline, within 4 dots of ours, now (and before), and how far off on the average: ${out.map(([k, o]) => `${k} ${o.share.toFixed(1)} (${WAS[k]}) ${o.mean.toFixed(1)}`).join('; ')}`);
const up = crowd.list.filter(f => f.kind === 'person' && /^(standing|walking)$/.test(crowd.census.get(f.id).posture)).map(f => [f.id, lean(f)]), over = up.filter(([, l]) => Math.abs(l.to) > 15), bare = over.filter(([i]) => !SHOWN[i]);
say('W5', !bare.length, `${up.length} standing or walking: over 15 degrees along his line of sight ${over.length}, of these with nothing in the painting that shows it ${bare.length} ${bare.map(([i]) => i).join(', ')}`); for (const [i, l] of over) console.log(`      ${i.slice(7)}  ${sayLean(l)}: ${SHOWN[i] || '?'}`);
if (process.argv[2] === 'list') for (const [i, l] of up) console.log(`      ${i.slice(7)}  ${sayLean(l)}`);
process.exit(bad ? 1 : 0);
