/* THE FIRST SECOND. This small file runs before anything large has come: it puts the reader's own language on every control,
   and says how far loading has got. It fetches the data itself, piece by piece, so that there is something to count, and hands
   it on to main.js (window.first.data). The sizes stand here in place of PARTS, put in by steps/build_world.py: for each file,
   roughly how many bytes come over the line. */
(function () {
  var PARTS = {"main.js":19154,"vendor/three/three.module.js":134653,"vendor/three/three.core.js":298443,"world.js":9698,"shade.js":4660,"painter.js":4708,"looks/lens.js":1442,"place.js":4221,"clock.js":1073,"ground.js":5474,"make.js":3024,"pool.js":5020,"looks/slim.js":2273,"looks/plain.js":2405,"kinds/index.js":808,"kinds/building.js":2531,"kinds/tree.js":3395,"kinds/willow.js":2949,"kinds/wall.js":1466,"kinds/bridge.js":1799,"kinds/flat.js":480,"kinds/built.js":3555,"kinds/craft.js":8298,"kinds/covered.js":4870,"kinds/evidence.js":13780,"kinds/strokes.js":1062,"kinds/rainbow.js":11454,"kinds/bridge-frame.js":3608,"kinds/boats.js":16749,"kinds/houses.js":17565,"kinds/hall.js":9161,"kinds/cut.js":2321,"kinds/shades.js":8070,"kinds/goods.js":6743,"kinds/carts.js":2764,"kinds/seats.js":2536,"kinds/figure/carried.js":319,"kinds/unseen.js":2263,"kinds/inside.js":1438,"kinds/hidden-from.js":33086,"kinds/about.js":6087,"kinds/figure.js":4924,"kinds/figure/crowd.js":9762,"kinds/figure/bones.js":3879,"kinds/figure/body.js":10497,"kinds/figure/shape.js":3095,"kinds/figure/things.js":7511,"kinds/figure/near.js":8201,"kinds/figure/beast.js":4665,"kinds/figure/batch.js":3442,"looks/figures-painted.js":5232,"looks/painted.js":15221,"looks/patterns.js":2401,"looks/paint.js":7019,"looks/owners.js":2572,"kinds/figure/mover.js":12458,"kinds/figure/moves.js":8195,"kinds/figure/grasp.js":1071,"kinds/figure/about.js":1704,"kinds/doubtful.js":2160,"looks/doubt.js":871,"kinds/moving.js":3355,"move.js":2550,"smooth.js":1143,"life/life.js":6361,"life/walkmap.js":3636,"life/boat.js":4528,"life/people.js":21066,"life/keep.js":913,"words.js":5077,"card.js":5989,"data/painter.json":3391,"data/ground.json":103531,"data/place-bridge.json":4314,"data/figures-bridge.json":77133,"data/behaviour-bridge.json":34079,"data/walk-bridge.json":9155,"data/sources.json":11010,"data/river.png":1526886}, WHOLE = {"data/painter.json":9431,"data/ground.json":452689,"data/place-bridge.json":11931,"data/figures-bridge.json":691045,"data/behaviour-bridge.json":228785,"data/walk-bridge.json":167564,"data/sources.json":51887,"data/river.png":1526886}, zh = false, got = {}, all = 0, waiting = document.getElementById('wait'), last = -1;
  try { zh = localStorage.getItem('river-atlas-lang') === 'zh'; } catch (e) { /* storage may be closed off */ }
  if (zh) { document.documentElement.lang = 'zh-Hans'; var l = document.querySelectorAll('[data-zh]'); for (var i = 0; i < l.length; i++) l[i].textContent = l[i].getAttribute('data-zh'); }
  for (var k in PARTS) all += PARTS[k];
  var files = 0, built = 0, first = window.first = { data: {}, whole: WHOLE, part: 0, words: null,
    /** How far the world itself has been built, from 0 to 1: main.js says so. The files are 80 of 100, the building 20. */
    build: function (part) { built = Math.max(built, part); first.say(); },
    say: function () { first.part = Math.max(first.part, .8 * files + .2 * built); var n = Math.floor(first.part * 100); if (n === last || !waiting || first.done) return; last = n; waiting.textContent = (first.words ? first.words() : zh ? '正在展开绢本……' : 'Unrolling the silk…') + ' ' + n + '%'; } };
  function count(name, bytes) { if (!(name in PARTS)) return; got[name] = Math.min(PARTS[name], Math.max(got[name] || 0, bytes)); var s = 0; for (var k in got) s += got[k]; files = s / all; first.say(); }
  /* No 3D here? Then nothing large is fetched, and the plain message stands at once. `done` shuts the counter off for good: it must never write
     over the message, whatever still comes in. main.js finds `no3d` and leaves it so. */
  try { var c = document.createElement('canvas').getContext('webgl2'); first.no3d = !c; if (c) { var x = c.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } } catch (e) { first.no3d = true; }
  if (first.no3d) {
    first.done = true; document.body.className += ' dead'; if (waiting) { waiting.textContent = zh ? '这台设备无法显示立体画面。点一下即可回到原画。 ' : 'This device could not draw the 3D world. The painting itself is one tap away. '; var a = document.createElement('a'); a.href = '../#at-bridge'; a.textContent = zh ? '回到原画' : 'Back to the painting'; waiting.appendChild(a); } return;
  }
  first.say();
  if (window.PerformanceObserver) try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { var n = e.name.split('/world/').pop().split('?')[0]; if (!/^data\//.test(n)) count(n, 1e12); }); }).observe({ type: 'resource', buffered: true }); } catch (e) { /* an older browser: the data alone are counted */ }
  if (!window.fetch || !window.TextDecoder) return;
  Object.keys(PARTS).filter(function (n) { return /^data\//.test(n); }).forEach(function (n) {
    var p = fetch(n).then(function (r) {
      if (!r.ok) throw new Error(n + ' ' + r.status); if (!r.body || !r.body.getReader) return r.arrayBuffer().then(function (b) { return new Uint8Array(b); });
      var reader = r.body.getReader(), list = [], size = 0, whole = first.whole[n] || 1; return reader.read().then(function more(q) { if (q.done) { var out = new Uint8Array(size), at = 0; list.forEach(function (c) { out.set(c, at); at += c.length; }); return out; } list.push(q.value); size += q.value.length; count(n, PARTS[n] * size / whole); return reader.read().then(more); });
    }).then(function (b) { count(n, 1e12); return /\.json$/.test(n) ? JSON.parse(new TextDecoder().decode(b)) : true; });
    p.catch(function () { /* main.js says so */ }); first.data[n] = p;
  });
})();
