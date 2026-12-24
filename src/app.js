/* River Atlas: one long scroll. The painting comes first. Nothing is marked on it until a visitor taps.
   Look, tap, reveal, go deeper: a place lights up and the rest steps back; "What is known" opens its notes;
   "Look closer" opens the people and objects it is made of, where those are written. Everything shown comes from the lists in data.js.
   The scroll is held as stretches, in the order it is read. One of them, the bridge, can also be pulled apart. */
(function () {
  'use strict';
  var A = window.RIVER_ATLAS, scene = A.scene, acts = scene.activities, T = A.tiles;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), sheet = $('sheet'), tilesEl = $('tiles'), veil = $('veil'), panel = $('panel');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- the words of the page, in two languages
  var W = {
    invite: { en: 'Tap anything that catches your eye.', zh: '看到什么，就点哪里。' },
    miss: { en: 'Nothing is written about that spot yet.', zh: '这个地方还没有写下什么。' },
    show: { en: 'Show me where to tap', zh: '告诉我可以点哪里' }, hide: { en: 'Hide them again', zh: '收起来' },
    activities: { en: 'Activities', zh: '活动' }, pullacts: { en: 'Pull the activities apart', zh: '把活动拆开看' }, pullbridge: { en: 'Pull the bridge’s activities apart', zh: '把桥这一段的活动拆开看' }, backsheets: { en: 'Back to the sheets', zh: '回到分层' },
    cards_title: { en: function (n) { return 'The ' + (n === 8 ? 'eight' : n) + ' activities at the bridge'; }, zh: function (n) { return '桥这一段的' + (n === 8 ? '八' : n) + '处活动'; } }, cards_lead: { en: 'Each is where it is in the painting, only larger and set apart. Tap one to see it there.', zh: '每一处都在画中原来的位置，只是放大、拉开了。点一处，回到画中看它。' }, names_label: { en: 'The same eight, by name', zh: '同样八处，按名称' },
    s_acts: { en: ['The activities.', ' The places written about at the bridge, left as painted. Tap this sheet to pull them apart again.'], zh: ['活动。', '桥这一段写到的几处，保持画中的原样。点这一层，可以把它们再拆开。'] },
    shown: { en: function (n) { return n + ' places are written about so far, from one end of the scroll to the other. Tap any of them.'; }, zh: function (n) { return '目前写了' + n + '处，从卷首到卷尾都有，点哪一处都可以。'; } },
    strip: { en: 'Where you are on the scroll. It is read from the right-hand end.', zh: '你在长卷上的位置。长卷从右端读起。' },
    strip_at: { en: function (n) { return n + ' in every 100 of the way from the right-hand end'; }, zh: function (n) { return '从右端起，走了百分之' + n; } },
    partshint: { en: 'The lit parts can be tapped. Or choose from this list.', zh: '点亮的部分都可以点，也可以从下面选。' },
    about_ink: { en: 'The ink alone: its lines and grey washes. At the right-hand end the silk is badly worn: there some pale washes are lost, and some stains show as ink.', zh: '只看墨：线条和淡墨。长卷右端的绢磨损严重：那里有些淡墨没有显出来，有些污渍被当成了墨。' },
    about_colour: { en: 'The colour alone, over a faint trace of the ink. There is very little: the red seals at each end and along the way, red paint on a few buildings and signs, green buds on the willows, a few red garments. At the very left edge, bare silk shows falsely as pale paint.', zh: '只看颜色，底下留着一层淡淡的墨迹。颜色很少：卷首、卷尾和途中的红色印章，几处建筑和招牌上的红漆，柳树的新芽，几件红衣。最左边缘有一条空白的绢，被误当成了浅色颜料。' },
    about_silk: { en: 'The silk alone. Its tone is worked out from the bare places. Under the drawing it cannot be seen, so this is an estimate.', zh: '只看绢。它的色调是从画面的空白处推算出来的；画迹底下的绢看不见，所以这只是估计。' },
    tour: { en: function (n) { return 'Or walk through it: ' + n + ' stops'; }, zh: function (n) { return '或者，一处一处走过去：共' + n + '处'; } },
    stop: { en: function (i, n) { return i + ' of ' + n; }, zh: function (i, n) { return '第' + i + '处，共' + n + '处'; } },
    known: { en: 'What is known', zh: '已知的' }, closer: { en: 'Look closer', zh: '再看细些' },
    unroll: { en: 'Let it unroll', zh: '让长卷自己展开' }, unrolling: { en: 'Unrolling, as a handscroll is read: from the right, a little at a time.', zh: '长卷正在展开，像看手卷那样：从右向左，一段一段地看。' },
    tapstop: { en: 'Tap anywhere to stop.', zh: '点任何地方都可以停下。' }, stophere: { en: 'Stop here', zh: '停在这里' }, atend: { en: 'The scroll is at its end.', zh: '长卷已到卷尾。' }, tostart: { en: 'Back to the beginning', zh: '回到卷首' },
    move: { en: 'Set it moving', zh: '让它动起来' }, halt: { en: 'Stop', zh: '停下' }, moves: { en: 'How it moves', zh: '它怎样动' },
    still: { en: 'This place can be set moving. Your device asks for less movement, so it stays still.', zh: '这一处可以动起来。你的设备要求减少动态效果，所以它保持静止。' },
    prev: { en: 'Previous', zh: '上一处' }, next: { en: 'Next', zh: '下一处' }, back: { en: 'Back to the painting', zh: '回到画面' },
    seen: { en: 'Seen in the picture', zh: '画中所见' }, said: { en: 'Said about this painting', zh: '关于此画的说法' }, time: { en: 'Known about the time', zh: '当时的情形' },
    reading: { en: 'a reading', zh: '一种解读' }, seenmark: { en: 'seen in the picture', zh: '画中所见' }, disagree: { en: 'The sources disagree', zh: '说法不一' }, uncertain: { en: 'uncertain', zh: '未定' },
    gap: { en: 'Nothing here yet. Still to be researched.', zh: '暂时空缺，有待查考。' },
    people: { en: 'People', zh: '人物' }, object: { en: 'Objects', zh: '器物' }, animal: { en: 'Animals', zh: '动物' }, words: { en: 'Words on the scroll', zh: '画上的字' },
    quote: { en: 'In the source’s own words', zh: '' }, byus: { en: 'The English above is an AI assistant’s wording of it, and has not been checked.', zh: '' },
    painting: { en: 'The painting', zh: '原画' }, ink: { en: 'Ink', zh: '墨' }, colour: { en: 'Colour', zh: '色' }, silk: { en: 'Silk', zh: '绢' },
    apart: { en: 'Pull apart', zh: '拆开看' }, together: { en: 'Together', zh: '合' }, apartend: { en: 'Apart', zh: '分' },
    pull: { en: 'Pull the painting apart into its three sheets', zh: '把画拆成三层' },
    apart_title: { en: 'The bridge, pulled apart', zh: '把桥这一段拆开看' }, apart_lead: { en: 'Four sheets. From the top:', zh: '四层，自上而下：' },
    s_colour: { en: ['The colour.', ' The little there is: red paint on the wineshop, green buds on the willows, a few red garments.'], zh: ['色。', '很少：脚店的红漆、柳树的新芽、几件红衣。'] },
    s_ink: { en: ['The ink.', ' Its lines and grey washes. Nearly all of the drawing is here.'], zh: ['墨。', '线条和淡墨。画面几乎都在这一层。'] },
    s_silk: { en: ['The silk.', ' Its tone, worked out from the bare places. Under the drawing it cannot be seen, so this is an estimate.'], zh: ['绢。', '色调是从画面的空白处推算出来的；画迹底下的绢看不见，所以这只是估计。'] },
    layers: { en: 'Layers', zh: '图层' }, zoom: { en: 'Size', zh: '大小' }, zin: { en: 'Closer', zh: '放大' }, zout: { en: 'Wider', zh: '缩小' },
    stage: { en: 'Along the River During the Qingming Festival, the whole scroll. It opens at its right-hand end. Scroll sideways to travel left.', zh: '《清明上河图》全卷。画面从右端开始，向左展开。' },
    title: { en: 'River Atlas · Along the River During the Qingming Festival', zh: 'River Atlas · 清明上河图' },
    other: { en: '中文', zh: 'English' },
    sources: { en: 'Sources', zh: '资料来源' }, checked: { en: 'checked', zh: '核对于' },
    credit: {
      en: '<p><strong>The painting.</strong> Zhang Zeduan (<span lang="zh-Hans">张择端</span>), Along the River During the Qingming Festival (<span lang="zh-Hans">清明上河图</span>), Northern Song dynasty. The Palace Museum, Beijing.</p>' +
        '<p><strong>The picture.</strong> Wikimedia Commons, “Alongtheriver QingMing.jpg”. Who took the photograph is not recorded there. It is marked public domain there.</p>' +
        '<p><strong>A first version.</strong> The lit areas are rough and were placed by hand. Away from the bridge they are plain boxes, and two that lie close may overlap. So far only the bridge can be pulled apart, and only its activities open further into their people and objects. The ink, colour and silk layers are worked out from the picture by a step, at half its sharpness. The silk layer is an estimate, carried across from the bare places. The Chinese text has not yet been checked by a Chinese reader.</p>',
      zh: '<p><strong>原画。</strong>张择端《清明上河图》，北宋，故宫博物院藏。</p>' +
        '<p><strong>图片。</strong>维基共享资源，“Alongtheriver QingMing.jpg”。该处未记载拍摄者，标注为公有领域。</p>' +
        '<p><strong>这是初版。</strong>点亮的区域是手工粗略划定的；桥以外的各处只是简单的方框，相邻的两处可能略有重叠。目前只有桥这一段可以拆开看，也只有桥上的活动可以再细分为人物和器物。墨、色、绢三层由程序从图片推算而来，清晰度为原图的一半；绢层是根据画面空白处推算出的估计。中文尚未经中文读者校对。</p>'
    }
  };
  var lang = 'en';
  try { lang = window.localStorage.getItem('river-atlas-lang') || lang; } catch (e) { /* storage may be closed off */ }
  if (lang !== 'zh') lang = 'en';
  var t = function (k) { return W[k][lang]; };
  var tx = function (o) { return o[lang] || o.en; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var SRC = {}; A.sources.forEach(function (s) { SRC[s.id] = s; });

  // ---------- where things are. Lists hold [along, down] shares of the painting: along from the right-hand end, where reading begins.
  // Taps, lighting and travel work in shares of the whole scroll from its left-hand end and its top. The bridge's sheets and pieces work in shares of the bridge's own picture.
  var a0 = scene.along[0], a1 = scene.along[1], d0 = scene.down[0], d1 = scene.down[1];
  var sx0 = 1 - a1, sx1 = 1 - a0, sy0 = d0, sy1 = d1;      // the bridge, as shares of the whole scroll
  var toWhole = function (areas) { return areas.map(function (poly) { return poly.map(function (p) { return [1 - p[0], p[1]]; }); }); };
  var toScene = function (areas) { return areas.map(function (poly) { return poly.map(function (p) { return [(a1 - p[0]) / (a1 - a0), (p[1] - d0) / (d1 - d0)]; }); }); };
  var areaOf = function (polys) { var s = 0; polys.forEach(function (p) { var a = 0; for (var i = 0; i < p.length; i++) { var q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } s += Math.abs(a) / 2; }); return s; };
  var inside = function (polys, x, y) {
    return polys.some(function (p) { var hit = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) { if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; } return hit; });
  };
  var boxOf = function (polys) { var b = [1, 1, 0, 0]; polys.forEach(function (p) { p.forEach(function (q) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); }); return b; };
  acts.forEach(function (a) { a.f = toScene(a.areas); a.parts.forEach(function (p) { p.f = toScene(p.areas); }); });
  // every stretch of the scroll in the order it is read, and every place in them
  var stretches = A.order.map(function (tag) { return tag === scene.tag ? scene : A.stretches[tag]; }), all = [];
  stretches.forEach(function (st) {
    st.x0 = 1 - st.along[1]; st.x1 = 1 - st.along[0];
    st.activities.forEach(function (a) { a.n = all.length; a.stretch = st; a.g = toWhole(a.areas); a.size = areaOf(a.g); a.parts.forEach(function (p) { p.g = toWhole(p.areas); p.size = areaOf(p.g); }); all.push(a); });
  });
  var bySize = function (x, y) { return x.size - y.size; };

  // ---------- what the visitor has chosen
  var S = { act: null, part: null, known: false, closer: false, moved: false, atEnd: false, layer: 'painting', sub: 'sheets', zoom: 1, miss: false, missPart: false };

  // ---------- the painting: tiles at several sizes, only the ones in view are fetched
  var LONG = T.full[0] / T.full[1], ASPECT = T.scene.full[0] / T.scene.full[1], shown = '', watcher = null, sceneBox = $('scenebox');
  sceneBox.style.cssText = 'left:' + sx0 * 100 + '%;width:' + (sx1 - sx0) * 100 + '%;top:' + sy0 * 100 + '%;height:' + (sy1 - sy0) * 100 + '%';
  var zooms = function () { var max = Math.max(1, T.full[1] / stage.clientHeight), z = [1, 1.6, 2.5, 4, 6.3].filter(function (v) { return v < max * 0.97; }); if (max > 1.02) z.push(max); return z; };
  function tileLayer() { return S.layer === 'ink' || S.layer === 'colour' || S.layer === 'silk' ? S.layer : 'painting'; }     // the activities layer is the painting itself, with its activities lit
  function pickLevel(lv, height) {
    var need = height * Math.min(window.devicePixelRatio || 1, 2), keys = Object.keys(lv).map(Number).sort(function (a, b) { return a - b; }), pick = keys[0];
    keys.forEach(function (k) { if (lv[k][1] >= need * 0.85) pick = k; });     // a picture a little smaller than the screen needs is near enough, and far lighter to fetch
    return { level: pick, w: lv[pick][0], h: lv[pick][1], smallest: keys[keys.length - 1] };
  }
  var LAP = 0.1;                                          // a hair of overlap, a tenth of a dot of the screen, so no seam shows between tiles and no tile is stretched enough to matter
  function tilePlace(w, h, tcol, ty) {                    // where one tile of a picture w by h lies on the sheet. A moving piece is cut to the same tiles and laid by the same words, so it falls exactly on the painting.
    var tw = Math.min(T.size, w - tcol * T.size), th = Math.min(T.size, h - ty * T.size);
    return 'left:' + (tcol * T.size / w * 100) + '%;top:' + (ty * T.size / h * 100) + '%;width:calc(' + (tw / w * 100) + '% + ' + LAP + 'px);height:calc(' + (th / h * 100) + '% + ' + LAP + 'px)';
  }
  function again() {                                      // a tile that fails to arrive is asked for again, twice at most, a little later each time
    var im = this, n = +im.getAttribute('data-tries') || 0, src = im.getAttribute('data-src'); if (n >= 2 || !src) return;
    im.setAttribute('data-tries', n + 1); setTimeout(function () { if (im.parentNode) im.src = src + '?again=' + (n + 1); }, 700 * (n + 1));
  }
  function fill(el, name, p) {                          // lay out one size of one picture as tiles; each is fetched only when it comes near the view
    el.textContent = ''; el.style.backgroundImage = 'url(tiles/' + name + '/' + p.smallest + '/0_0.jpg)';
    for (var ty = 0; ty * T.size < p.h; ty++) for (var tcol = 0; tcol * T.size < p.w; tcol++) {
      var im = document.createElement('img');
      im.alt = ''; im.decoding = 'async'; im.draggable = false; im.style.cssText = tilePlace(p.w, p.h, tcol, ty); im.onerror = again;
      im.setAttribute('data-src', 'tiles/' + name + '/' + p.level + '/' + tcol + '_' + ty + '.jpg');
      el.appendChild(im);
      if (watcher) watcher.observe(im); else im.src = im.getAttribute('data-src');
    }
  }
  function drawTiles() {
    if (S.layer === 'apart') return;
    var name = tileLayer(), p = pickLevel(T.levels[name], sheet.offsetHeight), key = name + '/' + p.level;
    if (key === shown) return;
    if (!watcher && 'IntersectionObserver' in window) watcher = new IntersectionObserver(function (seen) { seen.forEach(function (e) { if (e.isIntersecting) { e.target.src = e.target.getAttribute('data-src'); watcher.unobserve(e.target); } }); }, { root: stage, rootMargin: '500px' });
    [].forEach.call(tilesEl.children, function (im) { if (watcher) watcher.unobserve(im); }); shown = key; fill(tilesEl, name, p);
  }
  function resize(centre) {
    var oldW = sheet.offsetWidth || 1, oldH = sheet.offsetHeight || 1;
    var c = centre || [(stage.scrollLeft + stage.clientWidth / 2) / oldW, (stage.scrollTop + stage.clientHeight / 2) / oldH];
    var h = Math.round(stage.clientHeight * S.zoom), w = Math.round(h * LONG);
    sheet.style.width = w + 'px'; sheet.style.height = h + 'px'; placeVeils(w);
    stage.scrollLeft = c[0] * w - stage.clientWidth / 2; stage.scrollTop = c[1] * h - stage.clientHeight / 2;
    drawTiles(); showHere();
    var z = zooms(); $('zin').disabled = S.zoom >= z[z.length - 1] - 0.001; $('zout').disabled = S.zoom <= 1.001;
  }
  function step(dir, centre) {
    settle(true);
    var z = zooms(), i = 0; z.forEach(function (v, n) { if (v <= S.zoom + 0.001) i = n; });
    i = Math.max(0, Math.min(z.length - 1, i + dir)); if (z[i] === S.zoom) return;
    S.zoom = z[i]; resize(centre);
  }
  function travelTo(polys) {
    var b = boxOf(polys), x = (b[0] + b[2]) / 2 * sheet.offsetWidth - stage.clientWidth / 2, y = (b[1] + b[3]) / 2 * sheet.offsetHeight - stage.clientHeight / 2;
    if (stage.scrollTo && !calm) stage.scrollTo({ left: x, top: y, behavior: 'smooth' }); else { stage.scrollLeft = x; stage.scrollTop = y; }
  }
  function toBridge(now) {                              // bring the bridge into view, if little or none of it is: its right-hand end first, as it is read
    var w = sheet.offsetWidth, l = stage.scrollLeft, r = l + stage.clientWidth, seen = Math.min(r, sx1 * w) - Math.max(l, sx0 * w);
    if (seen >= Math.min(stage.clientWidth, (sx1 - sx0) * w) * 0.5) return;
    var x = Math.max(0, Math.min(sx1 * w - stage.clientWidth * 0.96, (sx0 + sx1) / 2 * w - stage.clientWidth / 2 + Math.max(0, ((sx1 - sx0) * w - stage.clientWidth) / 2)));
    if (stage.scrollTo && !calm && !now) stage.scrollTo({ left: x, behavior: 'smooth' }); else stage.scrollLeft = x;
  }
  // ---------- the strip: the whole scroll, small, with a frame around the part in view. A tap or a drag on it takes you there.
  var strip = $('strip'), here = $('here'), drawn = 0;
  function showHere() {
    var w = sheet.offsetWidth || 1, l = stage.scrollLeft / w, v = Math.min(1, stage.clientWidth / w), room = stage.scrollWidth - stage.clientWidth, along = room > 0 ? Math.round((1 - stage.scrollLeft / room) * 100) : 0;   // 0 at the right-hand end, where reading begins; 100 at the left
    here.style.left = l * 100 + '%'; here.style.width = v * 100 + '%';
    strip.setAttribute('aria-valuenow', along); strip.setAttribute('aria-valuetext', t('strip_at')(along));
  }
  stage.addEventListener('scroll', function () { if (drawn) return; drawn = requestAnimationFrame(function () { drawn = 0; showHere(); }); }, { passive: true });
  function stripTo(clientX) { var r = strip.getBoundingClientRect(), f = Math.max(0, Math.min(1, (clientX - r.left) / r.width)); stage.scrollLeft = f * sheet.offsetWidth - stage.clientWidth / 2; showHere(); }
  var dragging = false;
  strip.addEventListener('pointerdown', function (e) { dragging = true; if (strip.setPointerCapture) { try { strip.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } } stripTo(e.clientX); e.preventDefault(); });
  strip.addEventListener('pointermove', function (e) { if (dragging) stripTo(e.clientX); });
  ['pointerup', 'pointercancel'].forEach(function (k) { strip.addEventListener(k, function () { dragging = false; }); });
  strip.addEventListener('keydown', function (e) {
    var by = stage.clientWidth * 0.8, x = e.key === 'ArrowLeft' ? stage.scrollLeft - by : e.key === 'ArrowRight' ? stage.scrollLeft + by : e.key === 'Home' ? sheet.offsetWidth : e.key === 'End' ? 0 : null;
    if (x === null) return; e.preventDefault(); stage.scrollLeft = x; showHere();
  });

  // ---------- lighting: what is chosen is left as painted and the rest steps back under a pale veil with a soft edge.
  // Each stretch of the scroll has a veil of its own, so that only the stretches a change touches are drawn again.
  var VH = veil.height, PAD = 8, veilsBox = $('veils'), mask = document.createElement('canvas'), mctx = mask.getContext('2d', { willReadFrequently: true });
  var veils = stretches.map(function (st) {
    var c = st === scene ? veil : document.createElement('canvas');
    if (st !== scene) { c.className = 'veil'; c.height = VH; c.width = Math.round((st.x1 - st.x0) * LONG * VH); veilsBox.appendChild(c); }
    return { st: st, c: c, ctx: c.getContext('2d'), drawn: '' };
  });
  function placeVeils(w) {                             // each veil is laid on whole dots of the screen, so that two neighbours never leave a hair of a gap or lie over one another
    veils.forEach(function (v) { var l = Math.round(v.st.x0 * w), r = Math.round(v.st.x1 * w); v.c.style.left = l + 'px'; v.c.style.width = (r - l) + 'px'; });
  }
  function soften(a, r, w, h) {                        // a soft edge: average each spot with its neighbours, across and then down
    var out = new Float32Array(a.length), x, y, s, k, n = 2 * r + 1;
    for (y = 0; y < h; y++) { s = 0; for (k = -r; k <= r; k++) s += a[y * w + Math.min(w - 1, Math.max(0, k))]; for (x = 0; x < w; x++) { out[y * w + x] = s / n; s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
    var res = new Float32Array(a.length);
    for (x = 0; x < w; x++) { s = 0; for (k = -r; k <= r; k++) s += out[Math.min(h - 1, Math.max(0, k)) * w + x]; for (y = 0; y < h; y++) { res[y * w + x] = s / n; s += out[Math.min(h - 1, y + r + 1) * w + x] - out[Math.max(0, y - r) * w + x]; } }
    return res;
  }
  function light(polys) {                              // the areas to leave as painted, in shares of the whole scroll; nothing puts the veil away
    var on = !!polys; veilsBox.classList.toggle('on', on); veil.classList.toggle('on', on);
    if (!on) return;
    var rgb = getComputedStyle(document.documentElement).getPropertyValue('--veil').split(',').map(Number), tone = 'rgba(' + rgb.join(',') + ',0.76)';
    var boxes = polys.map(function (p) { return boxOf([p]); });
    veils.forEach(function (v) {
      var st = v.st, w = v.c.width, span = st.x1 - st.x0, reach = PAD / w * span;      // a soft edge may reach a little way into the next stretch
      var mine = polys.filter(function (p, i) { return boxes[i][2] > st.x0 - reach && boxes[i][0] < st.x1 + reach; });
      var key = tone + '|' + mine.map(function (p) { return p.join(';'); }).join('|');
      if (key === v.drawn) return; v.drawn = key;
      v.ctx.clearRect(0, 0, w, VH);
      if (!mine.length) { v.ctx.fillStyle = tone; v.ctx.fillRect(0, 0, w, VH); return; }
      var mw = w + 2 * PAD; mask.width = mw; mask.height = VH;
      mctx.fillStyle = '#000'; mctx.fillRect(0, 0, mw, VH); mctx.fillStyle = '#fff';
      mine.forEach(function (p) { mctx.beginPath(); p.forEach(function (q, i) { var x = (q[0] - st.x0) / span * w + PAD, y = q[1] * VH; if (i) mctx.lineTo(x, y); else mctx.moveTo(x, y); }); mctx.closePath(); mctx.fill(); });
      var d = mctx.getImageData(0, 0, mw, VH).data, a = new Float32Array(mw * VH), i, x, y, k;
      for (i = 0; i < a.length; i++) a[i] = d[i * 4] / 255;
      a = soften(soften(a, 3, mw, VH), 3, mw, VH);
      var out = v.ctx.createImageData(w, VH);
      for (y = 0; y < VH; y++) for (x = 0; x < w; x++) { k = (y * w + x) * 4; out.data[k] = rgb[0]; out.data[k + 1] = rgb[1]; out.data[k + 2] = rgb[2]; out.data[k + 3] = Math.round((1 - a[y * mw + x + PAD]) * 0.76 * 255); }
      v.ctx.putImageData(out, 0, 0);
    });
  }
  function relight() {
    var areas = function (list) { return [].concat.apply([], list.map(function (x) { return x.g; })); };
    if (S.layer === 'colour' || S.layer === 'silk' || S.layer === 'apart') light(null);            // lighting belongs to the drawing: the colour and the silk are shown evenly
    else if (!S.act) light(S.layer === 'activities' ? areas(all) : null);
    else if (S.part) light(S.part.g);
    else if (S.closer && S.act.parts.length) light(areas(S.act.parts));
    else light(S.act.g);
    sheet.classList.toggle('dim', veil.classList.contains('on'));
  }

  // ---------- the words beside the painting
  function where(s) {
    if (!s.where) return '';
    if (lang === 'en') return ', ' + s.where;
    return '，' + s.where.replace(/,? and /g, '、').replace(/sections? (\d+) to (\d+)/g, '第$1至$2段').replace(/sections (\d+)、(\d+)/g, '第$1、$2段').replace(/section (\d+)/g, '第$1段').replace(/pages (\d+) to (\d+)/g, '第$1至$2页').replace(/page (\d+)/g, '第$1页');
  }
  function notesHTML(list, clash, whole, kinds) {
    var h = '<div class="notes">';
    (kinds || ['seen', 'said', 'time']).forEach(function (kind) {
      var mine = list.filter(function (n) { return n.kind === kind; });
      if (!mine.length && !(whole && kind !== 'seen')) return;     // for a whole place, an empty kind is said to be empty
      h += '<h3 class="kind">' + t(kind) + '</h3>';
      if (kind === 'said' && clash) h += '<p class="clash"><span class="mark disagree">' + t('disagree') + '</span>' + esc(tx(clash)) + '</p>';
      if (!mine.length) h += '<p class="gap">' + t('gap') + '</p>';
      mine.forEach(function (n) {
        var mark = n.mark === 'reading' || n.mark === 'uncertain' ? '<span class="mark">' + t(n.mark) + '</span>' : n.mark === 'disagree' ? '<span class="mark disagree">' + t('disagree') + '</span>' : kind === 'moves' && n.mark === 'seen' ? '<span class="mark">' + t('seenmark') + '</span>' : '';
        h += '<div class="note"><p>' + esc(tx(n)) + mark + '</p>';
        if (n.sources.length) h += '<span class="src">' + n.sources.map(function (s) { var d = SRC[s.id]; return '<a href="' + esc(d.link) + '">' + esc(tx(d.short)) + '</a>' + esc(where(s)); }).join(lang === 'en' ? '; ' : '；') + '</span>';
        if (n.quote && lang === 'en') h += '<details><summary>' + t('quote') + '</summary><p lang="zh-Hans">' + esc(n.quote.zh) + '</p><p>' + t('byus') + '</p></details>';
        h += '</div>';
      });
    });
    return h + '</div>';
  }
  function partsHTML(a) {
    var h = '<div class="parts">' + (S.missPart ? '<p class="minor">' + t('miss') + '</p>' : '') + '<p class="minor">' + t('partshint') + '</p>';
    ['people', 'object', 'animal', 'words'].forEach(function (kind) {
      var mine = a.parts.filter(function (p) { return p.kind === kind; }); if (!mine.length) return;
      h += '<h3>' + t(kind) + '</h3><ul>' + mine.map(function (p) { return '<li><button type="button" class="chip" data-part="' + esc(p.tag) + '" aria-pressed="' + (S.part === p) + '">' + esc(tx(p.name)) + '</button></li>'; }).join('') + '</ul>';
    });
    if (S.part) h += '<div class="part"><h3>' + esc(tx(S.part.name)) + '</h3>' + notesHTML(S.part.notes, null, false) + '</div>';
    return h + '</div>';
  }
  function render() {
    var a = S.act, h = '';
    if (S.layer === 'apart' && S.sub === 'cards') {
      h = '<h2 class="title">' + t('cards_title')(acts.length) + '</h2><p class="minor">' + t('cards_lead') + '</p>';
      drawCards();
    } else if (S.layer === 'apart') {
      h = '<h2 class="title">' + t('apart_title') + '</h2><p class="minor">' + t('apart_lead') + '</p><div class="notes">' +
        ['s_acts', 's_colour', 's_ink', 's_silk'].map(function (k) { return '<div class="note"><p><strong>' + t(k)[0] + '</strong>' + t(k)[1] + '</p></div>'; }).join('') + '</div>';
    } else if (roll) {                                    // the scroll is unrolling by itself: one quiet line, the stretch going by, and the way to stop
      h = '<p class="where">' + esc(tx(stretchAt((stage.scrollLeft + stage.clientWidth / 2) / (sheet.offsetWidth || 1)).name)) + '</p><p class="invite">' + t('unrolling') + '</p><p class="minor">' + t('tapstop') + '</p>' +
        '<div class="links"><button type="button" class="textlink" data-do="stopunroll">' + t('stophere') + '</button></div>';
    } else if (!a) {
      var lit = S.layer === 'activities';
      h = '<p class="invite">' + t('invite') + '</p>' + (S.miss ? '<p class="minor">' + t('miss') + '</p>' : '') + (lit ? '<p class="minor">' + t('shown')(all.length) + '</p>' : '') + (S.atEnd ? '<p class="minor">' + t('atend') + '</p>' : '') +
        '<div class="links">' + (S.atEnd ? '<button type="button" class="textlink" data-do="tostart">' + t('tostart') + '</button>' : '') +
        (lit ? '<button type="button" class="textlink" data-do="hide">' + t('hide') + '</button><button type="button" class="textlink" data-do="pullacts">' + t('pullbridge') + '</button>'
          : '<button type="button" class="textlink" data-do="show">' + t('show') + '</button>') +
        (calm ? '' : '<button type="button" class="textlink" data-do="unroll">' + t('unroll') + '</button>') +      // a device that asks for less movement is not offered it
        '<button type="button" class="textlink" data-do="tour">' + t('tour')(all.length) + '</button></div>';
    } else {
      h = '<p class="where">' + esc(tx(a.stretch.name)) + '</p><h2 class="title">' + esc(tx(a.name)) + '</h2>' +
        '<div class="row"><button type="button" class="pill" data-do="known" aria-expanded="' + S.known + '">' + t('known') + '</button>' +
        (a.parts.length ? '<button type="button" class="pill" data-do="closer" aria-expanded="' + S.closer + '">' + t('closer') + '</button>' : '') +     // looking closer is offered only where the people and objects have been written
        (a.moving && !calm ? '<button type="button" class="pill" data-do="move" aria-pressed="' + busy() + '">' + t(busy() ? 'halt' : 'move') + '</button>' : '') + '</div>' +
        (a.moving && calm ? '<p class="minor">' + t('still') + '</p>' : '') +
        (a.moving && (S.moved || calm) ? notesHTML(a.moving.notes, null, false, ['moves']) : '') +
        (S.known ? notesHTML(a.notes, a.disagree, true) : '') + (S.closer ? partsHTML(a) : '') +
        '<div class="nav"><button type="button" class="textlink" data-do="prev">' + t('prev') + '</button><span class="count">' + t('stop')(a.n + 1, all.length) + '</span>' +
        '<button type="button" class="textlink" data-do="next">' + t('next') + '</button><button type="button" class="textlink" data-do="back">' + t('back') + '</button></div>';
    }
    panel.innerHTML = h;
  }
  function chrome() {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en'; document.title = t('title');
    $('stagelabel').textContent = t('stage');
    var lb = $('lang'); lb.textContent = t('other'); lb.lang = lang === 'en' ? 'zh-Hans' : 'en';
    $('layers').setAttribute('aria-label', t('layers')); $('zoomgroup').setAttribute('aria-label', t('zoom'));
    $('layers').innerHTML = ['painting', 'ink', 'colour', 'silk', 'activities', 'apart'].map(function (k) { return '<button type="button" data-layer="' + k + '" aria-pressed="' + (S.layer === k) + '">' + t(k) + '</button>'; }).join('');
    $('zin').setAttribute('aria-label', t('zin')); $('zout').setAttribute('aria-label', t('zout'));
    $('about').textContent = W['about_' + S.layer] ? t('about_' + S.layer) : '';
    strip.setAttribute('aria-label', t('strip'));
    $('pulltog').textContent = t('together'); $('pullapa').textContent = t('apartend'); $('pull').setAttribute('aria-label', t('pull'));
    [['acts', 'activities'], ['colour', 'colour'], ['ink', 'ink'], ['silk', 'silk']].forEach(function (k) { apartBox.querySelector('.l-' + k[0]).textContent = t(k[1]); });
    $('pullhere').textContent = t('pullacts');
    $('credit').innerHTML = t('credit');
    $('sources').innerHTML = '<summary>' + t('sources') + '</summary><ul>' + A.sources.map(function (s) { return '<li>' + esc(tx(s.cite)) + ' <a href="' + esc(s.link) + '">' + esc(s.link.replace(/^https?:\/\//, '').split('/')[0]) + '</a> (' + t('checked') + ' ' + esc(s.checked) + ')</li>'; }).join('') + '</ul>';
  }

  // ---------- choosing
  // the address is a plain name, such as #wineshop or #wineshop--shop-sign, so it can be passed on anywhere
  function mark() { var h = S.act ? '#' + S.act.tag + (S.part ? '--' + S.part.tag : '') : ' '; try { history.replaceState(null, '', h === ' ' ? location.pathname + location.search : h); } catch (e) { /* not allowed everywhere */ } }
  function choose(a, travel) { stopUnroll(); quiet(); settle(); S.atEnd = false; S.act = a; S.part = null; S.known = false; S.closer = false; S.moved = false; S.miss = false; S.missPart = false; relight(); render(); mark(); if (a && travel) travelTo(a.g); }
  function tap(x, y) {                                  // a spot on the scroll, in shares of its whole length and height. Where two places overlap, the smaller is meant.
    S.missPart = false;
    if (S.act && S.closer) { var ps = S.act.parts.filter(function (p) { return inside(p.g, x, y); }).sort(bySize); if (ps[0]) { S.part = ps[0]; relight(); render(); mark(); return; } }
    var hit = all.filter(function (a) { return inside(a.g, x, y); }).sort(bySize)[0];
    if (!hit) { choose(null); S.miss = true; render(); }
    else if (hit !== S.act) choose(hit);
    else if (S.part) { S.part = null; relight(); render(); mark(); }
    else if (S.closer) { S.missPart = true; render(); }
  }
  sheet.addEventListener('click', function (e) { var r = sheet.getBoundingClientRect(); tap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
  sheet.addEventListener('dblclick', function (e) { var r = sheet.getBoundingClientRect(); step(1, [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]); });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var act = b.getAttribute('data-do'), part = b.getAttribute('data-part'), n = all.length;
    if (part) { var p = S.act.parts.filter(function (q) { return q.tag === part; })[0]; S.part = S.part === p ? null : p; relight(); render(); mark(); if (S.part) travelTo(S.part.g); focusOn('[data-part="' + part + '"]'); return; }
    if (act === 'tour') { choose(all[0], true); focusOn('[data-do="known"]'); bringUp(stage); }
    else if (act === 'unroll') startUnroll();
    else if (act === 'stopunroll') { stopUnroll(); focusOn('[data-do="unroll"]'); }
    else if (act === 'tostart') { S.atEnd = false; stage.scrollLeft = stage.scrollWidth; showHere(); render(); focusOn('[data-do="unroll"]'); }
    else if (act === 'show') { S.miss = false; go('activities'); focusOn('[data-do="hide"]'); }
    else if (act === 'hide') { go('painting'); focusOn('[data-do="show"]'); }
    else if (act === 'pullacts') toPieces();
    else if (act === 'move') { if (!stopMoving() && !callOff()) { startMoving(S.act); focusOn('[data-do="move"]'); } }
    else if (act === 'known') { S.known = !S.known; render(); focusOn('[data-do="known"]'); }
    else if (act === 'closer') { S.closer = !S.closer; S.part = null; S.missPart = false; relight(); render(); mark(); focusOn('[data-do="closer"]'); }
    else if (act === 'prev') { choose(all[(S.act.n + n - 1) % n], true); focusOn('[data-do="prev"]'); bringUp(stage); }      // after reading the notes you are far down the page: the next place is shown, so the painting comes back into view
    else if (act === 'next') { choose(all[(S.act.n + 1) % n], true); focusOn('[data-do="next"]'); bringUp(stage); }
    else if (act === 'back') { choose(null); focusOn('[data-do="tour"]'); }
  });
  function focusOn(sel) { var el = panel.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.act) { choose(null); focusOn('[data-do="tour"]'); } });
  function go(layer, sub) {                             // change what is shown: a layer, the sheets pulled apart, or the activities pulled apart again
    var was = S.layer, wasSub = S.sub; stopUnroll(); quiet(); settle(); S.atEnd = false;
    if (was !== 'apart' && layer === 'apart') { toBridge(true); kept = [(stage.scrollLeft + stage.clientWidth / 2) / (sheet.offsetWidth || 1), 0.5]; }
    S.layer = layer; S.sub = layer === 'apart' && sub === 'cards' ? 'cards' : 'sheets';
    if (layer === 'activities') fetchPieces();
    if (!(layer === 'apart' && S.sub === 'cards')) { cardsBox.classList.remove('flying'); cardsBox.classList.remove('landed'); }
    chrome(); standApart(was, wasSub); drawTiles(); relight(); render();
  }
  var kept = null;
  // ---------- movement: one part of the painting set moving for a few seconds, the way such a thing moved, and brought to rest exactly as painted.
  // While it moves, two things are laid over the painting and nothing else is touched: the moving pieces, each cut from the painting along its outline,
  // and under them a patch of the silk's own tone where they stood. Nothing is drawn afresh. When it stops, all are taken away.
  // A piece either sways from side to side about the point it turns on, or taps: it draws back one way and strikes home, to the painted pose.
  var mover = null, fading = null;
  function away(m) { clearTimeout(m.timer); m.anims.forEach(function (an) { an.onfinish = null; an.cancel(); }); if (m.el.parentNode) m.el.parentNode.removeChild(m.el); }
  function quiet() {                                    // taken away at once, with anything still fading: for when the place is left
    if (fading) { away(fading); fading = null; }
    if (!mover) return false; var m = mover; mover = null; away(m); return true;
  }
  function stopMoving() {                               // it stops where it is and the painting comes back through it, in a quarter of a second
    if (!mover) return false;
    var m = mover; mover = null; m.anims.forEach(function (an) { an.onfinish = null; an.pause(); });
    if (fading) away(fading); fading = m; m.el.classList.remove('on'); m.timer = setTimeout(function () { away(m); if (fading === m) fading = null; }, 280);
    moveButton(false);
    if (m.done) m.done();
    return true;
  }
  function moveButton(on) { var b = panel.querySelector('[data-do="move"]'); if (b) { b.textContent = t(on ? 'halt' : 'move'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); } }     // the button is put right where it stands, so it keeps the keyboard's place and a press on another button is not lost
  function busy() { return !!(mover || (near && near.phase !== 'back')); }
  function movingLevel(mv, h) { var lv = pickLevel(T.levels.painting, h || sheet.offsetHeight).level; while (!mv.patch[lv] && lv > 0) lv--; return lv; }      // at the size now on the screen, or at a size the painting is about to come to
  function startMoving(a) {                               // from the place's own button
    var mv = a && a.moving; if (!mv || calm) return;
    settle();
    if (S.layer !== 'painting' && S.layer !== 'activities') go('painting');
    bringUp(stage, true);
    var z = closerFor(mv), cw = stage.clientWidth, ch = stage.clientHeight;
    if (!z) {                                             // it can be seen at this size: the whole of the moving part is brought into view, and it moves
      var w = sheet.offsetWidth, h = sheet.offsetHeight, l = mv.box[0] * w, r = mv.box[2] * w, top = mv.box[1] * h, bot = mv.box[3] * h;
      if (l < stage.scrollLeft || r > stage.scrollLeft + cw) stage.scrollLeft = (l + r) / 2 - cw / 2;
      if (top < stage.scrollTop || bot > stage.scrollTop + ch) stage.scrollTop = (top + bot) / 2 - ch / 2;
      S.moved = true; stir(a, null); render(); return;
    }
    // it is too small to be seen moving at this size: the painting comes closer first, and goes back when the movement is over
    comeCloser(a, z, null, null);
    S.moved = true; render();
  }
  // ---------- a small part, brought closer. Where a moving piece would travel less than about two dots of the screen, the painting first comes closer by itself,
  // by the same steps as the Closer button, until the movement can be seen with all the moving parts still in view. It glides there; it does not jump.
  // When the movement is over the painting glides back to the size and the place it had. If the visitor's own hand has moved or sized it meanwhile, it stays where they put it.
  var SEEN = 1.8, GLIDE = 700, near = null, how = null;   // `how` says how the painting is to go back when a movement is stopped: by a glide (null), at once ('now'), or not at all ('stay')
  function spot(mv, z) {                                  // where the view's corner lies on the sheet at the size z, with all that moves in the middle of the view
    var cw = stage.clientWidth, ch = stage.clientHeight, h1 = Math.round(ch * z), w1 = Math.round(h1 * LONG);
    return [Math.max(0, Math.min(w1 - cw, Math.round((mv.span[0] + mv.span[2]) / 2 * w1 - cw / 2))), Math.max(0, Math.min(h1 - ch, Math.round((mv.span[1] + mv.span[3]) / 2 * h1 - ch / 2)))];
  }
  function comeCloser(a, z, back, left) {                 // the painting comes closer for the part, the part moves once, and the painting goes back. `back` is called when it is back; `left`, if it was left where a visitor put it
    var at = spot(a.moving, z), n = near = { phase: 'in', z0: S.zoom, x0: stage.scrollLeft, y0: stage.scrollTop, z: z, x1: at[0], y1: at[1], back: back, left: left };
    ahead(z, at[0], at[1]);
    n.g = glide(z, at[0], at[1], function () {
      if (near !== n) return; n.phase = 'there';
      sharp(n, function () { if (near === n && n.phase === 'there' && !mover) stir(a, goBack); });
    });
  }
  function end(n, went) { if (near === n) near = null; var f = went ? n.back : n.left; if (f) f(); }
  function closerFor(mv) {                                // the size to come to, or 0 where none is needed
    var ch = stage.clientHeight, cw = stage.clientWidth, least = Math.min.apply(null, mv.pieces.map(function (pc) { return pc.travel; })), per = function (z) { return Math.round(ch * z) / T.full[1]; }, pick = 0;
    if (least * per(S.zoom) >= SEEN) return 0;
    var bw = (mv.span[2] - mv.span[0]) * T.full[0], bh = (mv.span[3] - mv.span[1]) * T.full[1];
    zooms().forEach(function (z) { if (z <= S.zoom + 0.001 || (pick && least * per(pick) >= SEEN)) return; if (bw * per(z) <= cw * 0.96 && bh * per(z) <= ch * 0.96) pick = z; });
    return pick;
  }
  function ahead(z, x1, y1) {                             // the tiles the closer view will need are asked for while the painting glides, so that it lands sharp
    var name = tileLayer(), h1 = Math.round(stage.clientHeight * z), p = pickLevel(T.levels[name], h1), k = p.h / h1, c, r;
    for (c = Math.max(0, Math.floor(x1 * k / T.size)); c * T.size < Math.min(p.w, (x1 + stage.clientWidth) * k); c++)
      for (r = Math.max(0, Math.floor(y1 * k / T.size)); r * T.size < Math.min(p.h, (y1 + stage.clientHeight) * k); r++) new Image().src = 'tiles/' + name + '/' + p.level + '/' + c + '_' + r + '.jpg';
  }
  function sharp(n, then) {                               // wait, three seconds at most, until the painting's tiles in view have arrived
    var tries = 0, look = function () {
      var v = stage.getBoundingClientRect(), late = [].some.call(tilesEl.children, function (im) { var r = im.getBoundingClientRect(); return r.right > v.left && r.left < v.right && r.bottom > v.top && r.top < v.bottom && !(im.complete && im.naturalWidth); });
      if (late && ++tries < 30) n.wait = setTimeout(look, 100); else then();
    };
    n.wait = setTimeout(look, 60);
  }
  function glide(z, x1, y1, then) {                       // the sheet glides to the size z, with the view's corner at (x1, y1) of it, and is then laid at that size for real
    var h0 = sheet.offsetHeight, h1 = Math.round(stage.clientHeight * z), w1 = Math.round(h1 * LONG), x0 = stage.scrollLeft, y0 = stage.scrollTop, g = {};
    var clear = function () { if (g.an) { g.an.onfinish = null; g.an.cancel(); } sheet.style.transformOrigin = ''; };
    g.land = function () {                                // the end of the glide; also reached at once when something else is asked of the page
      if (g.over) return; g.over = true; clear();
      S.zoom = z; resize([(x1 + stage.clientWidth / 2) / w1, (y1 + stage.clientHeight / 2) / h1]); stage.scrollLeft = x1; stage.scrollTop = y1; showHere();
      if (then) then();
    };
    g.drop = function () { if (g.over) return; g.over = true; clear(); };      // given up part-way: the sheet is as it was before the glide
    g.undo = function (after) {                           // turned round part-way: it glides back the way it came
      if (g.over || !g.an) { g.drop(); after(); return; }
      g.land = function () { g.drop(); after(); }; g.an.onfinish = g.land; g.an.reverse();
    };
    if (!sheet.animate) { g.land(); return g; }
    sheet.style.transformOrigin = '0 0';
    g.an = sheet.animate([{ transform: 'translate(0px, 0px) scale(1)' }, { transform: 'translate(' + (x0 - x1) + 'px, ' + (y0 - y1) + 'px) scale(' + (h1 / h0) + ')' }], { duration: GLIDE, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    g.an.onfinish = g.land;
    return g;
  }
  function byHand(n) { return Math.abs(S.zoom - n.z) > 0.001 || Math.abs(stage.scrollLeft - n.x1) > 3 || Math.abs(stage.scrollTop - n.y1) > 3; }
  function goBack() {                                     // the movement is over: back to the size and the place the painting had
    var n = near; if (!n || n.phase !== 'there') return;
    clearTimeout(n.wait);
    if (how === 'stay' || byHand(n)) { end(n, false); return; }     // the visitor's own hand has moved or sized it: it stays where they put it
    if (how === 'now') { S.zoom = n.z0; resize(); stage.scrollLeft = n.x0; stage.scrollTop = n.y0; showHere(); end(n, true); return; }
    n.phase = 'back'; n.g = glide(n.z0, n.x0, n.y0, function () { end(n, true); });
  }
  function callOff() {                                    // asked to stop before the movement has begun: the painting goes back as it came
    var n = near; if (!n || mover || n.phase === 'back') return false;
    clearTimeout(n.wait); moveButton(false);
    if (n.phase === 'there') { goBack(); return true; }
    if (how) { n.g.drop(); end(n, true); return true; }     // not yet closer: as it was
    n.phase = 'back'; n.g.undo(function () { end(n, true); });
    return true;
  }
  function settle(stay) {                                 // whatever the closer view was doing is finished at once, before something else is asked of the page
    var n = near; if (!n) return; near = null; clearTimeout(n.wait);
    if (n.phase === 'in') n.g.drop();                     // not yet closer: as it was
    else if (n.phase === 'back') n.g.land();
    else if (!stay && !byHand(n)) { S.zoom = n.z0; resize(); stage.scrollLeft = n.x0; stage.scrollTop = n.y0; showHere(); }
  }
  function stir(a, done) {                                // the part moves once. When its pieces have gone again, `done` is called.
    var mv = a.moving;
    // The pieces and their patch are cut to the painting's tiles at the size now on the screen, and laid exactly as those tiles are laid.
    var lv = movingLevel(mv);
    var dims = T.levels.painting[lv], el = document.createElement('div'), me = { el: el, anims: [], done: done }, waiting = 0, boxes = [];
    el.className = 'moving'; mover = me;
    var loaded = function () { waiting--; begin(); }, failed = function () { if (mover === me) stopMoving(); };
    var lay = function (name, tiles, origin) {            // one layer of tiles, laid by the same words as the painting's own
      var box = document.createElement('div'); if (origin) { box.className = 'piece'; box.style.transformOrigin = origin[0] * 100 + '% ' + origin[1] * 100 + '%'; }
      tiles.forEach(function (tl) { var im = new Image(); im.alt = ''; im.draggable = false; im.style.cssText = tilePlace(dims[0], dims[1], tl[0], tl[1]); im.onload = loaded; im.onerror = failed; waiting++; box.appendChild(im); im.src = 'moving/' + a.tag + '/' + name + '-' + lv + '-' + tl[0] + '_' + tl[1] + '.webp'; });
      el.appendChild(box); return box;
    };
    lay('patch', mv.patch[lv], null); mv.pieces.forEach(function (pc, k) { boxes.push(lay('piece' + k, pc.tiles[lv], pc.pivot)); });
    var begin = function () {
      if (waiting || mover !== me || me.anims.length) return;
      if (!el.animate) { stopMoving(); return; }
      sheet.insertBefore(el, veilsBox); void el.offsetWidth; el.classList.add('on');      // they come in through a short fade, and go the same way
      var T1 = mv.seconds * 1000, total = mv.sweeps * T1, n = mv.sweeps * 60;
      mv.pieces.forEach(function (pc, k) {
        var frames = [], i, at, u, ease, turn;
        for (i = 0; i <= n; i++) {
          at = i / n * total; u = at / T1 - pc.late;
          if (pc.stroke === 'tap') {                      // it draws back over half the time, strikes home quickly, and rests on the painted pose
            u = u < 0 || i === n ? 0.99 : u % 1; turn = u < 0.5 ? (u / 0.5) * (u / 0.5) * (3 - 2 * (u / 0.5)) : u < 0.62 ? 1 - Math.pow((u - 0.5) / 0.12, 2) : 0;
          } else {                                        // it swings from side to side, gently at first and at the last, and ends where it began
            ease = Math.max(0, Math.min(1, at / (T1 / 2), (total - at) / (T1 / 2))); ease = ease * ease * (3 - 2 * ease); turn = ease * Math.sin(2 * Math.PI * u);
          }
          frames.push({ transform: 'rotate(' + (pc.swing * turn).toFixed(3) + 'deg)' });
        }
        me.anims.push(boxes[k].animate(frames, { duration: total, easing: 'linear' }));
      });
      me.anims[0].onfinish = stopMoving;
    };
  }
  function haltMoving(e) {                              // a tap or a key ends the movement at once. A tap on the painting does only that.
    if (!mover && !near) return;
    var key = e.type === 'keydown', onButton = e.target.closest && e.target.closest('[data-do="move"]');
    if (key) { if (e.repeat || /^(Shift|Control|Alt|Meta|Tab)$/.test(e.key) || (onButton && (e.key === 'Enter' || e.key === ' '))) return; }
    else if (onButton) return;                          // the button stops it itself
    // where the painting has come closer by itself: a tap on the painting, or a key with nothing else in hand, lets it glide back. The size buttons keep it where it is,
    // for the visitor is sizing it themselves. Anything else puts it back at once, so that what was pressed acts on the page as it was.
    var at = key ? document.activeElement : e.target, on = function (sel) { return !!(at && at.closest && at.closest(sel)); };
    how = on('#zin, #zout') ? 'stay' : on('#stage, [data-do="stopunroll"]') || (key && (!at || at === document.body || on('[data-do="move"]'))) ? null : 'now';
    if (!stopMoving()) callOff();
    how = null;
    if (!e.target.closest || !e.target.closest('#stage')) return;
    var eat = function (c) { c.stopPropagation(); c.preventDefault(); done(); }, done = function () { document.removeEventListener('click', eat, true); };
    document.addEventListener('click', eat, true); setTimeout(done, 500);
  }
  document.addEventListener('pointerdown', haltMoving, true); document.addEventListener('keydown', haltMoving, true);

  // ---------- the whole scroll, unrolling by itself: the view travels left at one slow, steady pace, as a handscroll is read from its right-hand end.
  // Nothing is laid on the painting. Where a part can move, the travel comes to rest as the part reaches the middle of the view, the part moves once, and the travel goes on.
  // A tap, a key, or the visitor's own hand on the painting stops it where it is.
  // Where a part is too small to be seen moving at this size, the travel first comes to rest; then the painting comes closer, the part moves once, the painting goes back, and the travel goes on.
  var PACE = 30, roll = null;                             // screen dots a second: about five minutes from one end to the other at the size the page opens at
  var movers = all.filter(function (a) { return a.moving; }).map(function (a) { return { a: a, x: (a.moving.box[0] + a.moving.box[2]) / 2 }; }).sort(function (p, q) { return q.x - p.x; });   // in the order they are met
  function stretchAt(gx) { for (var i = 0; i < stretches.length; i++) if (gx >= stretches[i].x0 && gx <= stretches[i].x1) return stretches[i]; return gx < 0.5 ? stretches[stretches.length - 1] : stretches[0]; }
  function fetchMoving(a) {                               // a part's pieces are fetched a little before it is reached, so that it can move the moment it arrives
    var mv = a.moving, z = closerFor(mv), lv = movingLevel(mv, z ? Math.round(stage.clientHeight * z) : 0), get = function (name, tiles) { tiles.forEach(function (tl) { new Image().src = 'moving/' + a.tag + '/' + name + '-' + lv + '-' + tl[0] + '_' + tl[1] + '.webp'; }); };
    get('patch', mv.patch[lv]); mv.pieces.forEach(function (pc, k) { get('piece' + k, pc.tiles[lv]); });
  }
  function startUnroll() {
    if (calm || roll) return;
    quiet(); settle();
    if (S.layer !== 'painting') go('painting');
    bringUp(stage, true);
    if (stage.scrollLeft <= 1) { S.atEnd = true; render(); focusOn('[data-do="tostart"]'); return; }
    var mid = (stage.scrollLeft + stage.clientWidth / 2) / (sheet.offsetWidth || 1);
    roll = { pos: stage.scrollLeft, v: 0, last: 0, raf: 0, hold: false, near: null, st: null, due: movers.filter(function (m) { return m.x < mid - 0.0005; }) };
    S.atEnd = false; S.miss = false; render(); focusOn('[data-do="stopunroll"]');
    sheet.style.willChange = 'transform'; roll.raf = requestAnimationFrame(unrollOn);
  }
  function unrollOn(now) {
    var r = roll; if (!r) return;
    var dt = r.last ? Math.min(0.05, (now - r.last) / 1000) : 0; r.last = now;
    if (Math.abs(stage.scrollLeft - Math.round(r.pos)) > 3) { stopUnroll(); return; }      // the visitor has moved the painting: it is theirs again
    var w = sheet.offsetWidth, mid = (r.pos + stage.clientWidth / 2) / w, next = r.due[0];
    if (next && !r.hold) {
      var togo = (mid - next.x) * w;                       // screen dots still to go before the part reaches the middle of the view
      if (togo < 700 && r.near !== next) { r.near = next; fetchMoving(next.a); }
      if (togo <= 0) {
        r.hold = true; r.due.shift(); var z = closerFor(next.a.moving);
        if (z) { r.closer = { a: next.a, z: z }; var at = spot(next.a.moving, z); ahead(z, at[0], at[1]); }      // too small to be seen at this size: once the travel has come to rest, the painting comes closer for it
        else stir(next.a, function () { if (roll === r) r.hold = false; });
      }
    }
    r.v += ((r.hold ? 0 : PACE) - r.v) * Math.min(1, dt * 5);      // it comes to rest and sets off again gently
    r.pos = Math.max(0, r.pos - r.v * dt);
    var whole = Math.round(r.pos); stage.scrollLeft = whole; sheet.style.transform = 'translateX(' + (whole - r.pos).toFixed(3) + 'px)';      // a scroll goes in whole dots; the part of a dot left over is made up by sliding the sheet, so the travel is smooth
    var st = stretchAt(mid), line = panel.querySelector('.where'); if (line && r.st !== st) { r.st = st; line.textContent = tx(st.name); }
    if (r.pos <= 0) { stopUnroll(true); return; }
    if (r.closer && r.v < 0.5) {                            // at rest: closer, the part moves once, back again, and the travel goes on from where it rested
      var c = r.closer; r.closer = null; r.raf = 0; sheet.style.transform = '';
      comeCloser(c.a, c.z, function () { if (roll === r) { r.last = 0; r.hold = false; r.raf = requestAnimationFrame(unrollOn); } }, function () { if (roll === r) stopUnroll(); });
      return;
    }
    r.raf = requestAnimationFrame(unrollOn);
  }
  function stopUnroll(atEnd) {
    if (!roll) return false;
    cancelAnimationFrame(roll.raf); roll = null; sheet.style.transform = ''; sheet.style.willChange = ''; if (!stopMoving()) callOff(); S.atEnd = !!atEnd; render(); showHere();
    if (atEnd) focusOn('[data-do="tostart"]');
    return true;
  }
  function haltUnroll(e) {
    if (!roll) return;
    var onStop = e.target.closest && e.target.closest('[data-do="stopunroll"]');
    if (e.type === 'keydown') { if (e.repeat || /^(Shift|Control|Alt|Meta|Tab)$/.test(e.key) || (onStop && (e.key === 'Enter' || e.key === ' '))) return; stopUnroll(); return; }
    if (onStop) return;                                   // its own press stops it
    stopUnroll();
    if (!e.target.closest || !e.target.closest('#stage')) return;      // a tap on the painting only stops the travel; it does not also choose a place
    var eat = function (c) { c.stopPropagation(); c.preventDefault(); done(); }, done = function () { document.removeEventListener('click', eat, true); };
    document.addEventListener('click', eat, true); setTimeout(done, 500);
  }
  document.addEventListener('pointerdown', haltUnroll, true); document.addEventListener('keydown', haltUnroll, true);
  stage.addEventListener('wheel', function () { how = 'stay'; stopUnroll(); how = null; }, { passive: true });      // the visitor's own hand: where the painting had come closer, it stays as they have it
  $('layers').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; go(b.getAttribute('data-layer')); var again = $('layers').querySelector('[data-layer="' + S.layer + '"]'); if (again) again.focus(); });
  $('zin').addEventListener('click', function () { step(1); }); $('zout').addEventListener('click', function () { step(-1); });
  $('lang').addEventListener('click', function () { lang = lang === 'en' ? 'zh' : 'en'; try { window.localStorage.setItem('river-atlas-lang', lang); } catch (e) { /* fine */ } chrome(); render(); });
  // ---------- pulled apart: the sheets lifted off one another, and the activities pulled apart again into their pieces
  var apartBox = $('apart'), cardsBox = $('cards'), pull = $('pull'), opening = 0, SHEETS = ['acts', 'colour', 'ink', 'silk'];
  function setOpen(v) { apartBox.style.setProperty('--open', v); pull.value = Math.round(v * 100); apartBox.classList.toggle('shut', v < 0.62); }
  function layApart() {
    var n = SHEETS.length, cw = apartBox.clientWidth, ch = apartBox.clientHeight - 64, tilt = cw < 600 ? 48 : 58, cos = Math.cos(tilt * Math.PI / 180), lab = 28, gap = 10;
    var h = Math.min((ch - n * lab - (n - 1) * gap - 20) / (n * cos), cw * 0.9 / ASPECT), pitch = h * cos + lab + gap;
    var planes = SHEETS.map(function (k) { return apartBox.querySelector('.p-' + k); }), dy = SHEETS.map(function (k, i) { return (i - (n - 1) / 2) * pitch + lab / 2; });
    var now = apartBox.style.getPropertyValue('--open') || 0, top = apartBox.getBoundingClientRect().top, tops = [];
    apartBox.style.setProperty('--tilt', tilt); apartBox.querySelector('.p-whole').style.setProperty('--dy', 0); apartBox.style.setProperty('--open', 1);
    for (var pass = 0; pass < 5; pass++) {                  // a tilted sheet looks larger the lower it stands, so the sheets are measured as they really appear, then spaced evenly
      apartBox.style.setProperty('--w', h * ASPECT); apartBox.style.setProperty('--h', h);
      planes.forEach(function (pl, i) { pl.style.setProperty('--dy', dy[i]); });
      var r = planes.map(function (pl) { var b = pl.getBoundingClientRect(); return [b.top - top, b.height]; });
      var all = r.reduce(function (s, x) { return s + x[1]; }, 0), total = all + n * lab + (n - 1) * gap;
      if (total > ch - 8) { h *= (ch - 8 - n * lab - (n - 1) * gap) / all * 0.99; continue; }
      var y = (ch - total) / 2 + lab; tops = [];
      r.forEach(function (x, i) { tops.push(y); dy[i] += y - x[0]; y += x[1] + gap + lab; });
    }
    planes.forEach(function (pl, i) { pl.style.setProperty('--dy', dy[i]); });
    SHEETS.forEach(function (k, i) { apartBox.querySelector('.l-' + k).style.setProperty('--ly', planes[i].getBoundingClientRect().top - top - 26); });
    $('pullhere').style.setProperty('--ly', Math.max(2, planes[0].getBoundingClientRect().top - top - 36));   // beside the name of the activities sheet, so it is in reach without scrolling
    var pb = $('pullhere'); pb.style.right = '';        // on the smallest screens the sheet is narrow: let the button run on to the edge of the box sooner than cover the name
    var nameEnd = apartBox.querySelector('.l-acts').getBoundingClientRect().right + 10, br = pb.getBoundingClientRect(), edge = apartBox.getBoundingClientRect().right;
    if (br.left < nameEnd) pb.style.right = Math.max(6, edge - br.right - (nameEnd - br.left)) + 'px';
    apartBox.style.setProperty('--open', now);
  }
  function drawCards() {                                // each activity as its own piece of the painting, left where it is on the map
    cardsBox.innerHTML = '<div class="cardsbar"><button type="button" class="textlink" id="backtop">' + t('backsheets') + '</button></div><ul class="map">' + acts.map(function (a, i) {
      var b = boxOf(a.f), ratio = ((b[2] - b[0]) * ASPECT / (Math.min(1, b[3]) - Math.max(0, b[1]))).toFixed(3);
      return '<li style="--i:' + i + '"><button type="button" class="card" data-card="' + esc(a.tag) + '"><span class="badge" aria-hidden="true">' + (i + 1) + '</span><img class="pic" alt="" src="pieces/' + esc(a.tag) + '.jpg" style="aspect-ratio:' + ratio + '">' +
        '<span class="cap"><span class="num">' + (i + 1) + '</span> ' + esc(tx(a.name)) + '</span></button></li>';
    }).join('') + '</ul><ol class="names" aria-label="' + esc(t('names_label')) + '">' + acts.map(function (a, i) {
      return '<li><button type="button" class="nameline" data-card="' + esc(a.tag) + '"><span class="num">' + (i + 1) + '</span><span>' + esc(tx(a.name)) + '</span></button></li>';
    }).join('') + '</ol>';
    layCards();
  }
  // The pieces stay a map. Each one grows, and moves only as far as it must to stand clear of its neighbours:
  // what was left of something stays left of it, and what was above stays above. Small pieces are enlarged more than large ones, so that all can be seen and tapped.
  function part(P, W, gap, bias) {
    var n = P.length, it, i, k, moved;
    for (it = 0; it < 6900; it++) {
      var pullBack = it < 720 ? 0.02 : 0; moved = 0;
      if (pullBack) for (i = 0; i < n; i++) { P[i].x += (P[i].ax - P[i].x) * pullBack; P[i].y += (P[i].ay - P[i].y) * pullBack; }
      for (i = 0; i < n; i++) for (k = i + 1; k < n; k++) {
        var p = P[i], q = P[k], ox = (p.bw + q.bw) / 2 + gap - Math.abs(p.x - q.x), oy = (p.bh + q.bh) / 2 + gap - Math.abs(p.y - q.y);
        if (ox > 0.3 && oy > 0.3) {                      // too close: part them along the direction they already lie in
          var dx = q.ax - p.ax, dy = q.ay - p.ay, m; moved++;
          if (ox * Math.abs(dy) * bias < oy * Math.abs(dx) || Math.abs(dy) < 1e-6) { m = ox / 4 * (dx >= 0 ? 1 : -1); p.x -= m; q.x += m; }
          else { m = oy / 4 * (dy >= 0 ? 1 : -1); p.y -= m; q.y += m; }
        }
      }
      for (i = 0; i < n; i++) P[i].x = Math.min(Math.max(P[i].x, P[i].bw / 2), W - P[i].bw / 2);
      if (it > 900 && !moved) return true;
    }
    return false;
  }
  function layCards() {
    var map = cardsBox.querySelector('.map'); if (!map) return;
    map.style.height = Math.max(window.innerHeight, 600) + 'px';   // hold the page's length while the places are worked out: a page that shrinks for a moment loses its place, and the view jumps
    var W = map.clientWidth; if (!W) return;
    var narrow = W < 900; cardsBox.classList.toggle('narrow', narrow);   // a narrow screen has no room for a name under every piece: each carries its number, and the names are listed below
    var lis = [].slice.call(map.children), B = acts.map(function (a) { var b = boxOf(a.f); return { x0: b[0], x1: b[2], y0: Math.max(0, b[1]), y1: Math.min(1, b[3]) }; });
    var wref = B.reduce(function (t, b) { return t + b.x1 - b.x0; }, 0) / B.length;
    var grow = narrow ? 1.75 : 1.22, squeeze = narrow ? 0.5 : 0.35, minw = narrow ? 70 : 110, gap = narrow ? 9 : 20, labw = narrow ? 0 : 150, bias = narrow ? 2.2 : 1;
    var tall = narrow ? Math.max(400, window.innerHeight * 0.62) : Math.max(480, window.innerHeight - 130);   // how much height one screen can give the map
    var spreads = narrow ? [Math.min(W * 1.29, 560)] : [1.25, 1.12, 1, 0.9].map(function (k) { return W / ASPECT * k; });
    var best = null, P, H, top;
    // Look for the largest pieces that stand clear, fit one screen, and keep the map: first with the most room up and down, then flatter, and only then smaller.
    search: for (var tryNo = 0; tryNo < 12; tryNo++) {
      var sized = B.map(function (b, i) {
        var fw = b.x1 - b.x0, w = Math.max(minw, fw * W * grow * Math.pow(fw / wref, -squeeze)), bw = Math.max(w, labw);
        lis[i].style.width = bw + 'px'; lis[i].querySelector('.pic').style.width = w + 'px';
        return { w: w, h: w * (b.y1 - b.y0) / (fw * ASPECT), bw: bw };
      });
      sized.forEach(function (p, i) { p.bh = narrow ? p.h : lis[i].offsetHeight; });
      for (var si = 0; si < spreads.length; si++) {
        var H0 = spreads[si];
        P = sized.map(function (z, i) { var b = B[i]; return { i: i, w: z.w, bw: z.bw, bh: z.bh, ax: (b.x0 + b.x1) / 2 * W, ay: (b.y0 + b.y1) / 2 * H0, x: (b.x0 + b.x1) / 2 * W, y: (b.y0 + b.y1) / 2 * H0 }; });
        var clear = part(P, W, gap, bias), kept = 0, pairs = 0;
        top = Math.min.apply(null, P.map(function (p) { return p.y - p.bh / 2; })); H = Math.max.apply(null, P.map(function (p) { return p.y + p.bh / 2; })) - top;
        for (var i = 0; i < P.length; i++) for (var k = i + 1; k < P.length; k++) {      // of the pairs clearly side by side or one above the other in the painting, how many still are
          var dx = P[k].ax - P[i].ax, dy = P[k].ay - P[i].ay;
          if (Math.abs(dx) > 0.04 * W) { pairs++; if ((P[k].x - P[i].x) * dx > 0) kept++; }
          if (Math.abs(dy) > 0.04 * H0) { pairs++; if ((P[k].y - P[i].y) * dy > 0) kept++; }
        }
        var fits = clear && H <= tall, score = (fits ? 1000 : clear ? 500 : 0) + kept;
        if (!best || score > best.score) best = { score: score, P: P, H: H, top: top, sized: sized };
        if (fits && kept >= pairs - 3) break search;
      }
      grow *= 0.94; minw = Math.max(60, minw * 0.97);
    }
    P = best.P; H = best.H; top = best.top;
    best.sized.forEach(function (z, i) { lis[i].style.width = z.bw + 'px'; lis[i].querySelector('.pic').style.width = z.w + 'px'; });
    P.forEach(function (p, i) { lis[i].style.left = (p.x - p.bw / 2) + 'px'; lis[i].style.top = (p.y - p.bh / 2 - top) + 'px'; });
    map.style.height = H + 'px';
  }
  var focusBack = function () { var b = $('backtop'); if (b) b.focus({ preventScroll: true }); };
  cardsBox.addEventListener('click', function (e) {
    if (e.target.closest('#backtop')) { go('apart', 'sheets'); $('pullhere').focus({ preventScroll: true }); return; }
    var b = e.target.closest('[data-card]'); if (!b) return; var a = acts.filter(function (x) { return x.tag === b.getAttribute('data-card'); })[0]; go('painting'); choose(a, true); focusOn('[data-do="known"]'); bringUp(stage, true); });
  apartBox.querySelector('.p-acts').addEventListener('click', function () { toPieces(); });
  $('pullhere').addEventListener('click', function () { toPieces(); });
  // From the activities to their pieces, each piece is seen to travel: it starts where it sits in the painting and glides to its place.
  var fetched = false;
  function fetchPieces() { if (fetched) return; fetched = true; acts.forEach(function (a) { var im = new Image(); im.src = 'pieces/' + a.tag + '.jpg'; }); var sh = new Image(); sh.src = 'sheets/activities.webp'; }
  function placesIn(R) {                               // where each activity sits when the activities lie flat at R on the screen
    return acts.map(function (a) { var b = boxOf(a.f), y0 = Math.max(0, b[1]), y1 = Math.min(1, b[3]); return { l: R.left + b[0] * R.width, t: R.top + y0 * R.height, w: (b[2] - b[0]) * R.width, h: (y1 - y0) * R.height }; });
  }
  function bringUp(el, now) {                           // if what has just appeared is off the screen, bring its top into view
    var r = el.getBoundingClientRect(); if (r.top >= 0 && r.top < window.innerHeight * 0.4) return;
    var y = Math.max(0, window.pageYOffset + r.top - 10);
    if (now || calm || !('scrollBehavior' in document.documentElement.style)) window.scrollTo(0, y); else window.scrollTo({ top: y, behavior: 'smooth' });
  }
  // The flight. You rise above the activities until you are looking straight down on them, as a bird would; the rest falls away;
  // then, after a breath, each piece drifts to its own place. A tap or a key ends the flight at once.
  var TURN = 1600, HOLD = 240, MEET = 450, DRIFT = 1300, EACH = 60, flight = null;
  function endFlight() { if (!flight) return false; var f = flight; flight = null; f.timers.forEach(clearTimeout); f.end(); return true; }
  function skipFlight(e) {
    if (!flight || (e.type === 'keydown' && (e.repeat || /^(Shift|Control|Alt|Meta)$/.test(e.key)))) return;
    endFlight();
    if (e.type !== 'pointerdown' || !e.target.closest || !e.target.closest('#apart, #cards, #stage') || e.target.closest('#backtop')) return;   // a tap among the moving pieces only ends the flight; a tap on a button elsewhere also does its own work
    var eat = function (c) { c.stopPropagation(); c.preventDefault(); done(); }, done = function () { document.removeEventListener('click', eat, true); };
    document.addEventListener('click', eat, true); setTimeout(done, 500);
  }
  document.addEventListener('pointerdown', skipFlight, true); document.addEventListener('keydown', skipFlight, true);
  function toPieces() {
    fetchPieces(); endFlight();
    var fromSheets = S.layer === 'apart' && S.sub === 'sheets', box = fromSheets ? apartBox : stage, pl = apartBox.querySelector('.p-acts');
    var plain = function () { cardsBox.classList.remove('flying'); cardsBox.classList.add('landed'); go('apart', 'cards'); focusBack(); bringUp(cardsBox, true); };
    if (calm || !box.getBoundingClientRect().width) { plain(); return; }
    bringUp(box, true); if (!fromSheets) toBridge(true);
    var over = document.createElement('div'), ghost = new Image(), timers = [], pics = [], landed = false;
    over.className = 'flight'; ghost.alt = ''; ghost.src = 'sheets/activities.webp'; over.appendChild(ghost);
    over.style.left = box.offsetLeft + 'px'; over.style.top = box.offsetTop + 'px'; over.style.width = box.offsetWidth + 'px'; over.style.height = box.offsetHeight + 'px';
    var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
    var lay = function (R) { var o = over.getBoundingClientRect(); ghost.style.left = (R.left - o.left) + 'px'; ghost.style.top = (R.top - o.top) + 'px'; ghost.style.width = R.width + 'px'; ghost.style.height = R.height + 'px'; };
    var tidy = function () {
      apartBox.classList.remove('leaving'); pl.style.removeProperty('--open'); pl.style.removeProperty('--grow'); if (over.parentNode) over.parentNode.removeChild(over);
      pics.forEach(function (im) { im.style.transition = 'none'; im.style.transform = im.style.opacity = im.style.transformOrigin = ''; });   // 'none' stops a piece in mid-air; an empty value would let it finish its journey
    };
    var settle = function () { tidy(); cardsBox.classList.remove('flying'); cardsBox.classList.add('landed'); };
    flight = { timers: timers, end: function () { if (landed) settle(); else { tidy(); plain(); } } };
    var land = function (R) {                           // looking straight down now: the pieces take over from the layer, each exactly where it sits, and then drift apart
      var from = placesIn(R), was = window.pageYOffset; landed = true;
      box.parentNode.appendChild(over); lay(R);
      cardsBox.classList.remove('landed'); cardsBox.classList.add('flying');
      go('apart', 'cards'); focusBack(); bringUp(cardsBox, true);
      apartBox.classList.remove('leaving'); pl.style.removeProperty('--open'); pl.style.removeProperty('--grow');
      var slid = window.pageYOffset - was; from.forEach(function (f) { f.t -= slid; });        // the page may have moved to bring the pieces into view
      pics = [].slice.call(cardsBox.querySelectorAll('.pic'));
      pics.forEach(function (im, i) {
        var to = im.getBoundingClientRect(), f = from[i]; if (!to.width || !to.height) return;
        im.style.transition = 'none'; im.style.transformOrigin = '0 0'; im.style.opacity = 0;
        im.style.transform = 'translate(' + (f.l - to.left) + 'px,' + (f.t - to.top) + 'px) scale(' + (f.w / to.width) + ',' + (f.h / to.height) + ')';
      });
      void cardsBox.offsetWidth;                         // let the starting places take hold before anything moves
      over.classList.add('over');
      pics.forEach(function (im, i) { im.style.transition = 'opacity ' + (MEET - 70) + 'ms ease, transform ' + DRIFT + 'ms cubic-bezier(.5, .05, .2, 1) ' + (MEET + i * EACH) + 'ms'; im.style.opacity = 1; im.style.transform = 'none'; });
      var down = MEET + DRIFT + (pics.length - 1) * EACH + 40;
      later(function () { flight = null; tidy(); }, down);                       // the last piece has landed: from here a tap is an ordinary tap again
      setTimeout(function () { if (!flight && S.layer === 'apart' && S.sub === 'cards') settle(); }, down + 500);   // and once the last name has come in, nothing is left to replay
    };
    if (fromSheets) {                                    // the other sheets fall away below; the activities turn to face you and grow
      var cw = apartBox.clientWidth, ch = apartBox.clientHeight - 64, k = Math.min(cw * 0.94 / pl.offsetWidth, (ch - 24) / pl.offsetHeight);
      if (ghost.decode) ghost.decode().catch(function () { /* it will draw when it can */ });
      apartBox.classList.add('leaving'); pl.style.setProperty('--open', 0); pl.style.setProperty('--grow', k);
      later(function () { land(pl.getBoundingClientRect()); }, TURN + HOLD);
    } else {                                             // already face on: you rise until the whole scene is in view, and the rest of the painting clears away
      var q = stage.getBoundingClientRect(), sw = stage.clientWidth, sh = stage.clientHeight, W = Math.min(sw * 0.94, (sh - 24) * ASPECT), H = W / ASPECT;
      var R = { left: q.left + (sw - W) / 2, top: q.top + (sh - H) / 2, width: W, height: H };
      var rise = function () {
        if (!flight || flight.timers !== timers) return;
        var s = sceneBox.getBoundingClientRect(); box.parentNode.appendChild(over); lay(R);
        ghost.style.transformOrigin = '0 0'; ghost.style.transform = 'translate(' + (s.left - R.left) + 'px,' + (s.top - R.top) + 'px) scale(' + (s.width / W) + ',' + (s.height / H) + ')';
        void over.offsetWidth; over.classList.add('rising'); ghost.style.transform = 'none';
        later(function () { land(R); }, TURN + HOLD);
      };
      if (ghost.complete && ghost.naturalWidth) rise(); else { ghost.onload = rise; ghost.onerror = function () { if (endFlight()) { /* no picture to fly with: the pieces simply appear */ } }; }
    }
  }
  function standApart(was, wasSub) {
    var on = S.layer === 'apart', sheetsOn = on && S.sub === 'sheets';
    apartBox.hidden = !sheetsOn; cardsBox.hidden = !(on && S.sub === 'cards'); stage.hidden = on; strip.hidden = on; $('zoomgroup').hidden = on; cancelAnimationFrame(opening);
    if (!on) { setOpen(0); if (was === 'apart') resize(kept); return; }
    fetchPieces();
    if (!sheetsOn) return;
    [].forEach.call(apartBox.querySelectorAll('img[data-src]'), function (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); });
    layApart();
    if (was === 'apart' && wasSub === 'sheets') return;
    if (calm || was === 'apart') { setOpen(1); return; }
    var t0 = null; setOpen(0);
    opening = requestAnimationFrame(function tick(now) { if (t0 === null) t0 = now + 350; var k = Math.max(0, Math.min(1, (now - t0) / 1300)); setOpen(1 - Math.pow(1 - k, 3)); if (k < 1) opening = requestAnimationFrame(tick); });
  }
  pull.addEventListener('input', function () { cancelAnimationFrame(opening); apartBox.style.setProperty('--open', pull.value / 100); apartBox.classList.toggle('shut', pull.value < 62); });

  var waiting; window.addEventListener('resize', function () { stopUnroll(); if (near) { quiet(); settle(); } clearTimeout(waiting); waiting = setTimeout(function () { if (S.layer === 'apart') { if (S.sub === 'sheets') layApart(); else layCards(); return; } var z = zooms(); S.zoom = Math.min(S.zoom, z[z.length - 1]); resize(); }, 120); });
  if (window.matchMedia) { var dark = window.matchMedia('(prefers-color-scheme: dark)'); if (dark.addEventListener) dark.addEventListener('change', relight); }

  // ---------- begin: the untouched painting, at its right-hand end
  var startAt = null;                                   // a stretch named in the address (#at-bridge): where along the sheet to open, with nothing chosen
  function fromAddress() {
    var w = /^#at-([a-z]+)$/.exec(location.hash || '');
    if (w) { var st = w[1] === scene.tag ? scene : A.stretches[w[1]]; if (!st || !st.along) return false; startAt = 1 - (st.along[0] + st.along[1]) / 2; return 'place'; }
    var m = /^#([a-z0-9]+(?:-[a-z0-9]+)*)(?:--([a-z0-9-]+))?$/.exec(location.hash || ''); if (!m) return false;
    var a = all.filter(function (x) { return x.tag === m[1]; })[0]; if (!a) return false;
    choose(a, false);
    if (m[2]) { var p = a.parts.filter(function (x) { return x.tag === m[2]; })[0]; if (p) { S.closer = true; S.part = p; relight(); render(); } }
    return true;
  }
  chrome(); render(); resize([1, 0.5]);
  stage.scrollLeft = stage.scrollWidth;
  function toPlace() { stage.scrollLeft = startAt * sheet.offsetWidth - stage.clientWidth / 2; showHere(); }
  var from = fromAddress();
  if (from === 'place') toPlace();
  else if (from) { var b0 = boxOf((S.part || S.act).g); stage.scrollLeft = (b0[0] + b0[2]) / 2 * sheet.offsetWidth - stage.clientWidth / 2; showHere(); }
  window.addEventListener('hashchange', function () { var f = fromAddress(); if (f === 'place') toPlace(); else if (f) travelTo((S.part || S.act).g); });
})();
