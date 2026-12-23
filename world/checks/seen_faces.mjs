/* Finds which faces and lines of what is built stand behind something else at the painted moment, or beyond the edge
   of the picture, and writes them to world/src/kinds/covered.js, so that they are not marked `seen`. A face counts as
   covered when less than a quarter of it shows. People and animals are not counted: they belong to another builder.
     node world/checks/seen_faces.mjs            write the list (run again after any change of shape)
     node world/checks/seen_faces.mjs --check    only say whether the list is up to date */
process.env.UNCOVERED = '1';
import fs from 'fs'; import path from 'path';
const { built, fill, trace, W, H, STEP, X0, RULES, P, ROOT } = await import('./raster.mjs');
const z = new Float32Array(W * H).fill(-1e9), who = [];
for (const t of built.things) for (const p of t.parts) for (const f of p.faces) fill(f.rest || f.p, (i, d, wet) => { if (!wet && d > z[i]) z[i] = d; });
const out = {}, far = p => p.every(q => { const [x, y] = P.toPainting(...q); return y < 1 || y > 1756; }), runs = l => { const r = []; for (const n of l) { const q = r.at(-1); if (q && q[1] === n - 1) q[1] = n; else r.push([n, n]); } return r.map(([a, b]) => (a === b ? a : a + '-' + b)).join(','); };
let n = 0, all = 0;
for (const t of built.things) for (const p of t.parts) {
  const c = { f: [], o: [], i: [], p: [] };
  p.faces.forEach((f0, k) => { const f = { r: f0.r, p: f0.rest || f0.p }; if (RULES[f.r].mark !== 'seen') return; all++; if (far(f.p)) { c.o.push(k); return; } let a = 0, b = 0; const at = (i, d, wet) => { a++; if (!wet && d > z[i] - .06) b++; }; fill(f.p, at); if (!a) { const m = f.p.reduce((s, q) => s.map((v, j) => v + q[j] / f.p.length), [0, 0, 0]); trace([m, m], (i, d) => at(i, d, m[1] < P.waterLevel() - .01)); } if (!a) c.o.push(k); else if (b < a / 4) c.f.push(k); });
  p.inks.forEach((l0, k) => { const l = { r: l0.r, p: l0.rest || l0.p }; if (RULES[l.r].mark !== 'seen') return; if (far(l.p)) { c.p.push(k); return; } let a = 0, b = 0; trace(l.p, (i, d) => { a++; if (d > z[i] - .12) b++; }); if (!a) c.p.push(k); else if (b < a / 4) c.i.push(k); });
  n += c.f.length + c.o.length; const e = Object.fromEntries(Object.entries(c).filter(([, l]) => l.length).map(([k, l]) => [k, runs(l)])); if (Object.keys(e).length) out[p.id] = e;
}
const text = '/* Written by world/checks/seen_faces.mjs: do not change by hand. For each part, by number, what does not show at the painted\n   moment: f faces and i lines behind something else, o faces and p lines beyond the edge of the picture. */\nexport const covered = {\n' + Object.entries(out).map(([k, v]) => `  '${k}': { ${Object.entries(v).map(([a, b]) => `${a}: '${b}'`).join(', ')} },`).join('\n') + '\n};\n';
const file = path.join(ROOT, 'world/src/kinds/covered.js');
if (process.argv.includes('--check')) { const ok = fs.readFileSync(file, 'utf8') === text; console.log(`${ok ? 'pass' : 'FAIL'}  covered.js is ${ok ? 'up to date' : 'out of date'}: ${n} of ${all} painter-side faces stand behind something or off the picture`); process.exit(ok ? 0 : 1); }
fs.writeFileSync(file, text); console.log(`${n} of ${all} painter-side faces are covered; ${(text.length / 1024).toFixed(0)} KB written`);
