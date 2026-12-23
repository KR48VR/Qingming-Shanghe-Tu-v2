/* Pass marks that need no browser: G1 the mapping, G2 the landmarks (by sums), G3 the measurements, G4 the ground's
   entries, G11 what was touched.   node world/checks/try_mapping.mjs [commit to compare with] */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import * as P from '../src/painter.js';
import { measure } from '../src/kinds/building.js';
const ROOT = path.join(import.meta.dirname, '../..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const painter = J('world/data/painter.json'), ground = J('world/data/ground.json'), marks = J('world/checks/landmarks.json').landmarks; P.start(painter, ground);
let bad = 0; const say = (id, ok, text) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${text}`); };

let s = 7; const draw = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
let worst = 0; const on = {};
for (let i = 0; i < 1000; i++) { const x = draw() * 36824, y = draw() * 1757, g = P.toGround(x, y), q = P.toPainting(g.X, g.Y, g.Z); on[g.on] = (on[g.on] || 0) + 1; worst = Math.max(worst, Math.hypot(q[0] - x, q[1] - y)); }
say('G1', worst <= .5, `there and back for 1,000 places (${Object.entries(on).map(([k, v]) => `${v} ${k}`).join(', ')}): worst miss ${worst.toExponential(1)} dots (allowed 0.5)`);
const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(path.join(d, f.name)) : [path.join(d, f.name)]);
const own = [...files(path.join(ROOT, 'world/src')), path.join(ROOT, 'steps/build_world.py')].filter(f => /\.(js|py)$/.test(f) && !f.endsWith('painter.js'));
const guilty = own.filter(f => { const t = fs.readFileSync(f, 'utf8'); return /tilt_degrees|\.along\b.*\.a\b|view\.(up|along)|Math\.(sin|cos)\([^)]*tilt/.test(t); });
say('G1', !guilty.length, `no other file reads the tilt or the scale curves: ${guilty.map(f => path.relative(ROOT, f)).join(', ') || 'none found'} (looks/lens.js repeats the sums on the graphics card, from the table painter.js gives it; try_world.js G2 holds it to painter.js)`);

const where = m => { const e = ground.entries.find(e => e.id === m.entry); let v; if (m.part.startsWith('footprint')) v = e.footprint[+m.part.split('/')[1]]; else if (m.part === 'at') v = e.at; else if (m.part === 'nearest') v = [...e.outline].sort((a, b) => Math.hypot(a[0] - m.read[0], a[1] - m.read[1]) - Math.hypot(b[0] - m.read[0], b[1] - m.read[1]))[0]; else { const l = e[m.part], i = l.findIndex((p, i) => i && Math.min(l[i - 1][0], p[0]) <= m.read[0] && Math.max(l[i - 1][0], p[0]) >= m.read[0]), a = l[i - 1], b = l[i]; v = [m.read[0], a[1] + (b[1] - a[1]) * (m.read[0] - a[0]) / (b[0] - a[0] || 1)]; } return v; };
class Cam { constructor() { this.isOrthographicCamera = true; this.up = { set() {} }; this.position = { set: (x, y, z) => { this.p = [x, y, z]; } }; } lookAt(x, y, z) { this.t = [x, y, z]; } updateProjectionMatrix() {} updateMatrixWorld() {} }
for (const st of P.ORDER) {
  const [l, r] = P.STRETCHES[st], W = r - l, c = new Cam(); P.setCamera(c, st);
  const d = [0, 1, 2].map(i => c.t[i] - c.p[i]), n = Math.hypot(...d), si = -d[1] / n, co = -d[2] / n;           // the plain camera's own tilt, from where it stands
  const seen = g => { const u = g.X - c.t[0], v = g.Y * co - (g.Z - c.t[2]) * si; return [l + W * (.5 + u / (c.right - c.left)), 1757 * (.5 - v / (c.top - c.bottom))]; };
  const list = marks.filter(m => m.stretch === st), a = [], b = [];
  for (const m of list) { const w = where(m), g = P.toGround(...w), p = P.toPainting(g.X, g.Y, g.Z), q = seen(g); a.push(Math.hypot(p[0] - m.read[0], p[1] - m.read[1]) / W * 100); b.push(Math.hypot(q[0] - m.read[0], q[1] - m.read[1]) / W * 100); }
  const f = v => `middle ${[...v].sort((x, y) => x - y)[v.length >> 1].toFixed(2)}, worst ${Math.max(...v).toFixed(2)}`;
  say('G2', list.length >= 8 && Math.max(...a) <= 3, `${st}: ${list.length} landmarks read twice, parts in 100 of the stretch's width: painter's view ${f(a)}; an ordinary camera fitted to the whole stretch ${f(b)}${Math.max(...b) > 3 ? ' (over 3)' : ''}`);
}

const M = painter.measurements, people = M.filter(m => m.of === 'standing figure'), rounds = M.filter(m => m.of !== 'standing figure'), inPlace = M.every(m => (m.head && m.feet) || (m.left && m.right && m.low)), per = P.ORDER.map(s => `${s} ${M.filter(m => m.stretch === s).length}`);
say('G3', M.length >= 30 && inPlace && !!painter.uncertainty.tilt.nine_times_in_ten_between, `${M.length} measurements (${people.length} figures, ${people.filter(m => m.used).length} used; ${rounds.length} level round things), each with its place: ${inPlace}; by stretch: ${per.join(', ')}. Tilt ${painter.uncertainty.tilt.most_likely_degrees}, between ${painter.uncertainty.tilt.nine_times_in_ten_between.join(' and ')} degrees; one figure is off the scale curve by ${painter.uncertainty.scale.one_figure_off_the_curve_percent} parts in 100`);
const E = ground.entries, MK = new Set(['seen', 'documented', 'reading', 'uncertain', 'disagree']), place = e => e.id === 'land' || e.footprint || e.line || e.outline || e.at || e.shape || e.deck_near;
const wrong = E.filter(e => !e.id || !e.kind || !MK.has(e.mark) || !place(e) || (e.mark !== 'seen' && !(e.why && e.why_zh))), twice = E.length - new Set(E.map(e => e.id)).size;
say('G4', !wrong.length && !twice, `${E.length} entries; without an id, kind, place, mark or reason: ${wrong.length}; ids used twice: ${twice}; marked reading: ${E.filter(e => e.mark === 'reading').length}`);
const B = E.filter(e => e.kind === 'building'); say('G4', P.ORDER.every(s => E.some(e => e.stretch === s && e.kind === 'building')), 'buildings with footprints: ' + P.ORDER.map(s => `${s} ${B.filter(e => e.stretch === s).length}`).join(', ') + `; all ${B.length}. Height read from the painted roof: ${B.filter(e => !measure(e, P).guessed && !e.on).length}; could not be read: ${B.filter(e => measure(e, P).guessed || e.on).length}`);
const span = P.ORDER.map(s => { const [l, r] = P.STRETCHES[s]; return `${s} ${['tree', 'building', 'cover', 'bank', 'road', 'path'].map(k => `${E.filter(e => e.kind === k && e.stretch === s).length} ${k}`).join(' ')}`; }); console.log('      ' + span.join('\n      '));
const from = process.argv[2]; if (from) { const t = execFileSync('git', ['log', '--author=.', '--name-only', '--format=', `${from}..HEAD`], { cwd: ROOT, encoding: 'utf8' }).split('\n').concat(execFileSync('git', ['status', '--porcelain', '-uall'], { cwd: ROOT, encoding: 'utf8' }).split('\n').map(l => l.slice(3))).filter(Boolean), out = [...new Set(t)].filter(f => !/^(world\/|site\/world\/|steps\/build_world\.py$)/.test(f)); say('G11', !out.length, `files changed outside world/, site/world/ and steps/build_world.py since ${from}: ${out.join(', ') || 'none'}`); }
process.exit(bad ? 1 : 0);
