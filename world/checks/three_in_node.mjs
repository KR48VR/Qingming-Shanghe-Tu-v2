/* Lets a try-out run without a browser load world files that say `import 'three'`:  node --import ./world/checks/three_in_node.mjs ... */
import { registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const three = pathToFileURL(path.join(import.meta.dirname, '../vendor/three/three.module.js')).href;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: three, shortCircuit: true } : next(name, context) });
