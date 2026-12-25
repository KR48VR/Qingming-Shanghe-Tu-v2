/* THE FIRST SECOND. This small file runs before anything large has come: it puts the reader's own language on every control,
   and says how far loading has got. It fetches the data itself, piece by piece, so that there is something to count, and hands
   it on to main.js (window.first.data). The sizes stand here in place of PARTS, put in by steps/build_world.py: for each file,
   roughly how many bytes come over the line. */
(function () {
  var PARTS = {}, WHOLE = {}, zh = false, got = {}, all = 0, waiting = document.getElementById('wait'), last = -1;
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
