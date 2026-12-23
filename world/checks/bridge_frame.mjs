/* Writes world/data/sections/bridge/bridge-frame.json from the sums in world/src/kinds/bridge-frame.js.
     node world/checks/bridge_frame.mjs            write it
     node world/checks/bridge_frame.mjs --check    only say whether it is up to date */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import * as P from '../src/painter.js'; import { frame } from '../src/kinds/bridge-frame.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f))); P.start(read('world/data/painter.json'), read('world/data/ground.json')); const out = frame(P).record;
const file = path.join(ROOT, 'world/data/sections/bridge/bridge-frame.json'), text = JSON.stringify(out, null, 1).replace(/\[\s+((?:-?[\d.]+|null)(?:,\s+(?:-?[\d.]+|null))*)\s+\]/g, (m, a) => '[' + a.replace(/\s+/g, ' ') + ']') + '\n';
if (process.argv.includes('--check')) { const ok = fs.readFileSync(file, 'utf8') === text; console.log(ok ? 'pass  bridge-frame.json is up to date' : 'FAIL  bridge-frame.json is out of date'); process.exit(ok ? 0 : 1); } fs.writeFileSync(file, text); console.log(text);
