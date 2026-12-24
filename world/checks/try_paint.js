/* Round three: the painting clothes the world.  node world/checks/try_paint.js   (L1 to L5; L6 is the speed group of try_world.js) */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SITE = path.join(__dirname, '../../site'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg' };
let bad = 0; const say = (id, ok, text) => { if (!ok) bad++; console.log(`${ok ? 'pass' : 'FAIL'}  ${id}  ${text}`); };

/* Runs in the page: helpers over the world's own pictures. */
const HELP = () => {
  const A = window.atlas, w = A.world, S = A.painted.shared, r = A.renderer; A.clock.running = false; A.clock.paintedMoment();
  const T3 = {}; w.scene.traverse(o => { if (o.isMesh) T3.Mesh = o.constructor; });
  window.H = {
    /** Draw picture `show` w by h dots and read it, top row first. */
    shot(show, W, Hh) {
      A.draw(); const G = Object.getPrototypeOf(w.target || {}).constructor; const px = w.count(r, A.camera, W, Hh, show), out = new Uint8Array(px.length); for (let y = 0; y < Hh; y++) out.set(px.subarray((Hh - 1 - y) * W * 4, (Hh - y) * W * 4), y * W * 4); return out;
    },
    async settle() { for (let i = 0; i < 400; i++) { A.draw(); if (!w.waiting) return true; await new Promise(q => setTimeout(q, 25)); } return false; },
    async box(cx, foot, wide, tall, deep, number, seen = 'seen') {        // a box standing at a painted foot; sizes in metres; X to the right, front toward the painter
      const { Pen } = await import('./make.js'), pen = new Pen(A.painted), p = A.P.toLevel(cx, foot), a = wide / 2, c = (x, y, z) => [x, y, z]; pen.begin(number, 'seen'); const faces = [];
      const f = (q, n) => { pen.face(q, { mark: seen, part: 0 }); faces.push(n); };
      f([c(-a, 0, 0), c(a, 0, 0), c(a, tall, 0), c(-a, tall, 0)], 'front'); f([c(a, 0, 0), c(a, 0, -deep), c(a, tall, -deep), c(a, tall, 0)], 'right'); f([c(a, 0, -deep), c(-a, 0, -deep), c(-a, tall, -deep), c(a, tall, -deep)], 'back'); f([c(-a, 0, -deep), c(-a, 0, 0), c(-a, tall, 0), c(-a, tall, -deep)], 'left'); f([c(-a, tall, 0), c(a, tall, 0), c(a, tall, -deep), c(-a, tall, -deep)], 'top');
      const [m] = pen.done(w.washes, w.lines); m.geometry.deleteAttribute('aRest'); m.position.set(p.X, 0, p.Z);      // a thing that is set down with its matrix: its painted place is taken from that
       m.updateMatrixWorld(true); w.addObject(m); return m;
    },
/** Clear a patch of the living world: whatever stands in this box of the painting, built or outlined, goes; the rest of the world stays. */
    clear(x0, y0, x1, y1) {
      const hit = d => d && d.x1 > x0 && d.x0 < x1 && d.y1 > y0 && d.y0 < y1, spread = g => { const d = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; for (const [x, y] of g) { d.x0 = Math.min(d.x0, x); d.x1 = Math.max(d.x1, x); d.y0 = Math.min(d.y0, y); d.y1 = Math.max(d.y1, y); } return d; }, dots = b => spread([0, 1, 2, 3, 4, 5, 6, 7].map(i => A.P.toPainting(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z))); let gone = 0;
      for (const p of w.pools) { const was = p.list.length; p.list = p.list.filter(c => !hit(dots(c.box))); gone += was - p.list.length; p.sign = null; p.write?.(p.list.map(c => [c, c.order.length])); }
      const f = w.figures; if (f) { const stay = f.items.map(it => { const s = it.shapes[1], h = it.homes(s); return !hit(spread(h.map(q => A.P.toPainting(...q)))); }); if (stay.includes(false)) { gone += stay.filter(v => !v).length; f.items = f.items.filter((_, i) => stay[i]); f.list = f.list.filter((_, i) => stay[i]); f.make(); w.scene.remove(f.copy); f.copy.userData.restDots = null; f.stillCopy(); } }
      for (const o of [...w.parts]) if (!o.userData.pool && !o.userData.figures && hit(o.userData.restDots)) { w.removeObject(o); gone++; }
      const all = w.entries; w.entries = all.filter(e => !(e.kind === 'cover' && hit(spread(e.shape)))); w.ground.remask(w.entries.filter(e => e.shape && e.kind !== 'figure' && e.kind !== 'doubtful')); w.hiders(); w.entries = all; w.paint.refresh(); A.draw(); return gone;
    },
  };
};

(async () => {
  const sv = http.createServer((q, r) => { let p = path.join(SITE, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'text/plain' }); r.end(d || ''); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async () => { const p = await b.newPage({ viewport: { width: 1200, height: 800 } }); p.on('pageerror', e => say('page', false, String(e))); await p.goto(`http://localhost:${sv.address().port}/world/?at=bridge`); await p.waitForFunction('window.atlas && atlas.ready', null, { timeout: 40000 }); await p.click('#painter'); await p.waitForFunction('!!atlas.paint'); await p.waitForTimeout(400); await p.evaluate(HELP); return p; };
  const jobs = [
    async () => {                                          // L1
      const p = await open(), out = await p.evaluate(async () => {
        const A = atlas, st = document.getElementById('stage'), W = 1000, Hh = Math.round(1000 * st.clientHeight / st.clientWidth); let n = 0, sum = [0, 0, 0], near = 0, all = 0;
        for (const cy of [330, 900, 1430]) for (let cx = 16420; cx < 19800; cx += 1000) {
          A.setPaint({ cx, cy, h: Hh }); await H.settle(); A.setPaint({ cx, cy, h: Hh }); await H.settle(); const pic = H.shot(0, W, Hh), flag = H.shot(4, W, Hh);
          const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d', { willReadFrequently: true }), x0 = A.paint.cx - W / 2, y0 = A.paint.cy - Hh / 2; const im = [];
          for (let i = Math.floor(x0 / 512); i * 512 < x0 + W; i++) for (let j = Math.max(0, Math.floor(y0 / 512)); j < 4 && j * 512 < y0 + Hh; j++) im.push(new Promise(q => { const m = new Image(); m.onload = () => { g.drawImage(m, i * 512 - x0, j * 512 - y0); q(); }; m.onerror = q; m.src = `../tiles/painting/0/${i}_${j}.jpg`; })); await Promise.all(im);
          const d = g.getImageData(0, 0, W, Hh).data; for (let i = 0; i < d.length; i += 4) { all++; if (!flag[i + 3]) continue;      // each dot against the painting at the very dot it says it shows: since round five things stand in a place, not on their paint
            let dx = flag[i] * 16 + (flag[i + 1] >> 4), dy = (flag[i + 1] & 15) * 256 + flag[i + 2]; dx += 4096 * Math.round((cx - dx) / 4096); const u = Math.round(dx - x0 - .5), v = Math.round(dy - y0 - .5); if (u < 1 || v < 1 || u >= W - 1 || v >= Hh - 1) continue; n++; let most = 0; for (let k = 0; k < 3; k++) { let e = 1e9; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) e = Math.min(e, Math.abs(pic[i + k] - d[4 * ((v + b) * W + u + a) + k])); sum[k] += e; most = Math.max(most, e); } if (most <= 20) near++; }
        } return { n, share: n / all, mean: sum.map(s => s / n), near: near / n };
      });
      say('L1', Math.max(...out.mean) <= 8 && out.near >= .9, `bridge stretch, painter's view, ${(out.n / 1e6).toFixed(2)} million painted dots (${(out.share * 100).toFixed(0)} in 100 of the picture): mean difference ${out.mean.map(v => v.toFixed(1)).join(', ')} of 255 (allowed 8); within 20 on every colour: ${(out.near * 100).toFixed(1)} in 100 (needs 90)`); await p.close();
    },
    async () => {                                          // L2, L3
      const p = await open(), out = await p.evaluate(async () => {
        const A = atlas, st = document.getElementById('stage'), W = 900, Hh = Math.round(900 * st.clientHeight / st.clientWidth), at = [17150, 1640], res = {}; res.gone = H.clear(at[0] - 160, at[1] - 330, at[0] + 200, at[1] + 60) + H.clear(16400, 1360, 16600, 1640) + H.clear(17300, 1260, 17500, 1540);
        const m = await H.box(at[0], at[1], 1, 1.8, .6, 60001), behind = await H.box(at[0] + 30, at[1] - 70, 1.4, 1.5, .6, 60002);
        A.setPaint({ cx: at[0], cy: at[1] - 70, h: 420 }); await H.settle(); await H.settle();
        const dot = q => [q[0] * 16 + (q[1] >> 4), (q[1] & 15) * 256 + q[2]], here = m.position.clone(), three = m.constructor;
        // look at each face square on, from a plain camera, before and after the move, and read the painted place of the same spots
        const cam = A.camera.clone(), S = A.painted.shared, L = A.lens, was = L.uLensOn.value, vis = A.world.scene.children.map(o => o.visible);
        const read = (mesh, face, u, v) => { const F = { front: [0, 0, 1], right: [1, 0, 0], back: [0, 0, -1], left: [-1, 0, 0], top: [0, 1, .001] }[face], q = { front: [u - .5, 1.8 * v, 0], right: [.5, 1.8 * v, -.6 * u], back: [.5 - u, 1.8 * v, -.6], left: [-.5, 1.8 * v, -.6 + .6 * u], top: [u - .5, 1.8, -.6 * v] }[face];
          mesh.updateMatrixWorld(true); const V = here.clone().set(...q).applyMatrix4(mesh.matrixWorld), N = here.clone().set(...F).transformDirection(mesh.matrixWorld); cam.fov = 6; cam.aspect = 1; cam.near = .1; cam.far = 50; cam.position.copy(V).addScaledVector(N, 4); cam.up.set(0, 1, 0); cam.lookAt(V); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
          L.uLensOn.value = 0; const px = A.world.count(A.renderer, cam, 9, 9, 4), i = 4 * (4 * 9 + 4); L.uLensOn.value = was; return { dot: dot([px[i], px[i + 1], px[i + 2]]), saw: px[i + 3] > 0 }; };
        const only = o => A.world.scene.children.forEach(c => { c.visible = c === o; }), spots = []; for (const f of ['front', 'right', 'back', 'left', 'top']) for (const u of [.2, .5, .8]) for (const v of [.2, .5, .8]) spots.push([f, u, v]);
        only(m); const one = spots.map(s => read(m, ...s)); m.position.x += 5; m.rotation.y = Math.PI / 2; m.updateMatrixWorld(true); const two = spots.map(s => read(m, ...s));
        res.same = Math.max(...one.map((o, i) => Math.hypot(o.dot[0] - two[i].dot[0], o.dot[1] - two[i].dot[1]))); res.flag = one.every((o, i) => o.saw === two[i].saw); res.by = {}; spots.forEach((s, i) => { (res.by[s[0]] ??= []).push(two[i].saw ? 1 : 0); });
        // many alike, drawn in one go: two instances of the same shape, each painted from its own place, then both moved
        const THREE = await import('three'), g = m.geometry.clone(), many = new THREE.InstancedMesh(g, A.world.washes, 2), M4 = new THREE.Matrix4(), pa = A.P.toLevel(16500, 1600), pb = A.P.toLevel(17400, 1500); many.frustumCulled = false; many.setMatrixAt(0, M4.makeTranslation(pa.X, 0, pa.Z)); many.setMatrixAt(1, M4.makeTranslation(pb.X, 0, pb.Z)); many.computeBoundingBox(); A.world.addObject(many); A.setPaint({ cx: 16950, cy: 1500, h: 700 }); await H.settle(); await H.settle();
        only(many); const peek = q => { cam.fov = 6; cam.position.set(q[0], .9, q[1] + 4); cam.lookAt(q[0], .9, q[1]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); L.uLensOn.value = 0; const px = A.world.count(A.renderer, cam, 9, 9, 4), i = 4 * 40; L.uLensOn.value = was; return { dot: dot([px[i], px[i + 1], px[i + 2]]), saw: px[i + 3] > 0 }; };
        const b4 = [peek([pa.X, pa.Z]), peek([pb.X, pb.Z])]; many.setMatrixAt(0, M4.makeTranslation(pa.X + 5, 0, pa.Z)); many.setMatrixAt(1, M4.makeTranslation(pb.X - 5, 0, pb.Z)); many.instanceMatrix.needsUpdate = true; const aft = [peek([pa.X + 5, pa.Z]), peek([pb.X - 5, pb.Z])]; res.many = Math.max(...b4.map((o, i) => Math.hypot(o.dot[0] - aft[i].dot[0], o.dot[1] - aft[i].dot[1]))); res.manyAt = b4.map((o, i) => o.dot[0] + 4096 * Math.round(([16500, 17400][i] - o.dot[0]) / 4096));      // the picture keeps x less whole 4,096s res.manySaw = b4.map(o => o.saw); A.world.removeObject(many);
        // and the box behind: what the front box hides must not be painted, the rest must
        m.position.copy(here); m.rotation.y = 0; m.updateMatrixWorld(true); only(behind); const a = A.P.scaleAt(at[0]), front = { x0: at[0] - .5 * a, x1: at[0] + .5 * a, y0: at[1] - 1.8 * a - .6 * a * A.P.shares().depth, y1: at[1] }; let hid = 0, hidPaint = 0, free = 0, freePaint = 0;
        for (let u = .04; u < 1; u += .06) for (let v = .04; v < 1; v += .06) { const q = here.clone().set(1.4 * (u - .5), 1.5 * v, 0).applyMatrix4(behind.matrixWorld), d = A.P.toPainting(q.x, q.y, q.z), cv = cam; cv.fov = 2; cv.aspect = 1; cv.position.copy(q); cv.position.z += 4; cv.lookAt(q); cv.updateProjectionMatrix(); cv.updateMatrixWorld(true); L.uLensOn.value = 0; const px = A.world.count(A.renderer, cv, 5, 5, 4); L.uLensOn.value = was; const saw = px[4 * 12 + 3] > 0, k = 6; if (d[0] > front.x0 + k && d[0] < front.x1 - k && d[1] > front.y0 + k && d[1] < front.y1 - k) { hid++; hidPaint += saw; } else if (d[0] < front.x0 - k || d[0] > front.x1 + k || d[1] < front.y0 - k) { free++; freePaint += saw; } }
        Object.assign(res, { hid, hidPaint, free, freePaint }); A.world.scene.children.forEach((c, i) => { c.visible = vis[i] ?? true; }); return res;
      });
      say('L2', out.many <= 1 && Math.abs(out.manyAt[0] - 16500) < 4 && Math.abs(out.manyAt[1] - 17400) < 4 && out.same <= 1 && out.flag && out.by.front.every(Boolean), `test box moved 5 m and turned a quarter: 45 spots on its five faces read back; the painted place differs by at most ${out.same.toFixed(0)} dots, painted or not is unchanged on all: ${out.flag}. Two instances drawn in one go keep their own paint (from x ${out.manyAt.join(' and ')}) after moving: differ by ${out.many.toFixed(0)} dots. (${out.gone} real things cleared from the three patches)`);
      say('L3', out.hidPaint === 0 && out.freePaint === out.free && !out.by.back.some(Boolean) && !out.by.left.some(Boolean) && !out.by.right.some(Boolean), `every face marked seen on purpose. Box: front painted ${out.by.front.filter(Boolean).length} of 9 spots, top ${out.by.top.filter(Boolean).length}, back ${out.by.back.filter(Boolean).length}, sides ${out.by.left.concat(out.by.right).filter(Boolean).length} of 18. Box behind it: of ${out.hid} spots hidden by the front box ${out.hidPaint} painted; of ${out.free} in the open ${out.freePaint} painted`); await p.close();
    },
    async () => {                                          // L4
      const p = await open(), list = await p.evaluate(async () => {
        const A = atlas, st = document.getElementById('stage'), W = 600, Hh = Math.round(600 * st.clientHeight / st.clientWidth), out = [];
        for (const [name, x, foot, wide, tall] of [['man with bowls in the square', 16652, 1722, 110, 176], ['person in a long robe, square', 16768, 1757 - 12, 100, 180], ['man on the near moored boat, over water', 19145, 1092, 90, 180]]) {
          const gone = H.clear(x - wide / 2 - 90, foot - tall - 90, x + wide / 2 + 90, foot + 90); const a = A.P.scaleAt(x), look = async () => { A.setPaint({ cx: x, cy: foot - tall / 2, h: Hh }); await H.settle(); await H.settle(); return H.shot(0, W, Hh); };
          const before = await look(), m = await H.box(x, foot, wide / a, tall / a, .2, 60010); await look(); m.position.x += 5; m.updateMatrixWorld(true); m.userData.box.translate(m.position.clone().set(5, 0, 0)); const after = await look();
          const x0 = W / 2 - wide / 2, x1 = W / 2 + wide / 2, y0 = Hh / 2 - tall / 2, y1 = Hh / 2 + tall / 2, patch = [], ring = [], old = []; for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = 4 * (j * W + i), inP = i > x0 && i < x1 && j > y0 && j < y1, inR = i > x0 - 60 && i < x1 + 60 && j > y0 - 60 && j < y1 + 60; if (inP) { patch.push([after[k], after[k + 1], after[k + 2]]); old.push(before[k] * .35 + before[k + 1] * .5 + before[k + 2] * .15); } else if (inR) ring.push([after[k], after[k + 1], after[k + 2]]); }
          const mid = [0, 1, 2].map(c => ring.map(q => q[c]).sort((a, b) => a - b)[ring.length >> 1]), lum = q => q[0] * .35 + q[1] * .5 + q[2] * .15, L0 = lum(mid); out.push({ name, gone, mean: [0, 1, 2].map(c => patch.reduce((s, q) => s + Math.abs(q[c] - mid[c]), 0) / patch.length), ink: patch.filter(q => lum(q) < L0 - 40).length, inkBefore: old.filter(v => v < L0 - 40).length, n: patch.length }); A.world.removeObject(m);
        } return out;
      });
      for (const o of list) say('L4', Math.max(...o.mean) <= 12 && o.ink === 0, `${o.name}: after the shape moves 5 m off, its patch differs from the middle tone around it by ${o.mean.map(v => v.toFixed(1)).join(', ')} of 255 (allowed 12); dots of ink in the patch: ${o.ink}, where the bare drape had ${o.inkBefore} of ${o.n} (${o.gone} real things cleared from the patch)`); await p.close();
    },
    async () => {                                          // L5
      const p = await open(), out = await p.evaluate(async () => {
        const A = atlas; A.setPaint({ cx: 18900, cy: 1300, h: 700 }); await H.settle(); await H.settle(); const lines = []; A.world.scene.traverse(o => { if (o.isMesh && o.material.name === 'ink' && o.visible) lines.push(o); }); const ink = on => lines.forEach(o => { o.material.visible = on; }); ink(false); const W = 480, Hh = 320, flag = H.shot(4, W, Hh), mark = H.shot(2, W, Hh); ink(true);      /* faces against faces: the picture of worn dots draws no ink lines, so a line of ours lying over his paint would be taken for paint with the wrong mark */
         let painted = 0, seen = 0, other = 0, notSeen = 0; for (let i = 0; i < flag.length; i += 4) { if (A.world.entries[mark[i + 1] + 256 * mark[i + 2] - 1]?.kind === 'doubtful') continue; /* his strokes, but nobody can tell of what: rightly marked uncertain */ if (flag[i + 3]) { painted++; if (mark[i] === 1) seen++; } else if (mark[i + 1] + mark[i + 2] && flag[i] + flag[i + 1] + flag[i + 2]) { other++; if (mark[i] !== 1) notSeen++; } }
        const s = A.world.shares(A.renderer, A.camera, W, Hh); document.getElementById('painter').click(); await new Promise(q => setTimeout(q, 900)); A.goTo('bridge', 'walk'); await new Promise(q => setTimeout(q, 900)); A.goTo('opening', 'walk'); await new Promise(q => setTimeout(q, 900)); A.mover.yaw = 0; A.mover.pitch = -.42;      // toward the picture and a little down, as the painter looks: from elsewhere the ground wears none of his pixels
         for (const o of A.world.scene.children) if (o !== A.world.ground.group) o.scale.setScalar(1e-9);      // the ground alone, and the same picture twice: only the grain differs
        await H.settle(); const g1 = A.world.shares(A.renderer, A.camera, W, Hh), G = A.painted.shared.uGrain, was = G.value; Object.defineProperty(G, 'value', { get: () => 0, set() {}, configurable: true }); await H.settle(); const g0 = A.world.shares(A.renderer, A.camera, W, Hh); Object.defineProperty(G, 'value', { value: was, writable: true, configurable: true }); const t = o => Object.values(o).reduce((a, b) => a + b, 0);
        return { painted, seen, other, notSeen, s, sum: [t(s), t(g1), t(g0)], g1, g0 };
      });
      say('L5', out.sum.every(v => Math.abs(v - 100) <= 1) && out.seen >= out.painted * .97 && out.notSeen >= out.other * .97 && out.g1.seen < out.g0.seen, `shares add to ${out.sum.join(', ')}; of ${out.painted} painted dots ${out.seen} count as seen; of ${out.other} dots of added faces ${out.notSeen} do not; looking down at the ground, seen is ${out.g1.seen} in 100 with the added grain and ${out.g0.seen} without it`); await p.close();
    }];
  const names = ['L1', 'L2', 'L4', 'L5'], pick = process.argv.slice(2), line = jobs.filter((j, i) => !pick.length || pick.includes(names[i])); await Promise.all([0, 1].map(async () => { while (line.length) { const j = line.shift(); await j().catch(e => say('try-out', false, 'did not finish: ' + String(e.message).slice(0, 500))); } }));
  await b.close(); sv.close(); process.exit(bad ? 1 : 0);
})();
