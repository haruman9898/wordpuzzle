/* ステージ選択マップ。一本道に、5ステージ = 1エリア。主人公の駒が、タップしたますまで歩く。
   タップ → 歩く → 着いたら「▶ あそぶ」の吹き出し → もう一度タップで開始。
   5ステージ目（ゲート）をクリアしたら、地図に戻って、ゲートをくぐり、次のエリアの入口から、最初のますまで歩く。
   主人公が立っているステージ番号は、端末に保存する（wp.map.v1）。 */
(function () {
  'use strict';
  var WP = window.WP, art = WP.mapart;
  var $ = function (s) { return document.querySelector(s); };
  var NS = 'http://www.w3.org/2000/svg';
  var PER = 5, SPEED = 230, KEY = 'wp.map.v1';        // PER = 1エリアのステージ数 / SPEED = 歩く速さ（座標/秒）

  var host = $('#mapHost'), fade = $('#mapFade'), banner = $('#mapBanner');
  var S = { area: 1, at: 1, tok: 0, busy: false, svg: null, hero: null, flip: null, lens: [], road: null, uid: 0, bubbleOn: null };

  function areaCount() { return Math.ceil(WP.MAX_STAGE / PER); }
  function areaOf(id) { return Math.ceil(id / PER); }
  function idOf(area, i) { return (area - 1) * PER + i + 1; }                     // i = 0..4
  function inArea(area, id) { return id >= idOf(area, 0) && id <= idOf(area, PER - 1) && id <= WP.MAX_STAGE; }
  function highest() { var h = 1; for (var i = 1; i <= WP.MAX_STAGE; i++) if (WP.progress.unlocked(i)) h = i; return h; }
  function stateOf(id) { if (!WP.progress.unlocked(id)) return 'locked'; return WP.progress.stars(id) > 0 ? 'done' : 'open'; }
  function areaOpen(k) { return k >= 1 && k <= areaCount() && WP.progress.reached(idOf(k, 0)); }       // 有料の壁があっても、そのエリアまでは、見に行ける
  function lockFromNow() { return WP.progress.paid() ? 0 : WP.FREE_STAGES + 1; }       // 立体マップに、無料版の壁の位置を知らせる
  function nextOpenOf(k) { return k < areaCount() && areaOpen(k + 1); }

  function load() { try { var o = JSON.parse(WP.store.get(KEY, '{}') || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
  function save() { WP.store.set(KEY, JSON.stringify({ at: S.at })); }
  function setAt(id) { S.at = Math.max(1, Math.min(WP.MAX_STAGE, id)); save(); }

  function later(ms, fn) { var t = S.tok; return setTimeout(function () { if (t === S.tok) fn(); }, ms); }
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  // ---- 立体マップ（iframe: map3d/index.html?embed=1&area=N）。1つの iframe を、エリアごとに読み替える（メモリを、1エリア分に抑える） ----
  var scr = $('#scrSelect');
  var M3 = { frame: $('#map3dFrame'), ready: false, loading: false, failed: false, on: false, area: 0, onReady: null, timer: 0 };
  var AREAS_3D = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true };   // 3D の絵がそろっているエリア
  var USE3D = (function () {                           // ?map3d=0 で切る / ?map3d=1 で戻す（保存される）。WebGL がない端末は、使わない
    var q = (location.search.match(/[?&]map3d=(\w+)/) || [])[1]; if (q === '0' || q === '1') WP.store.set('wp.map3d', q);
    if (WP.store.get('wp.map3d', '1') === '0') return false;
    try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  })();
  function use3d(area) { return USE3D && !M3.failed && !!AREAS_3D[area]; }
  function ready3d(area) { return M3.ready && M3.area === area; }
  function load3d(area) {                              // そのエリアの立体マップを、裏で読み込む（読み込みの数秒を、見せない）
    if (!USE3D || M3.failed || !M3.frame || !AREAS_3D[area]) return;
    if (M3.area === area && (M3.ready || M3.loading)) return;
    M3.area = area; M3.ready = false; M3.loading = true;
    clearTimeout(M3.timer);
    M3.frame.src = 'map3d/index.html?embed=1&area=' + area + '&v=' + encodeURIComponent(WP.BUILD);
    M3.timer = setTimeout(function () { if (!M3.ready) { M3.failed = true; M3.loading = false; if (M3.onReady) { var f = M3.onReady; M3.onReady = null; f(false); } else if (M3.on) swapTo2d(); } }, 40000);   // 40秒たっても来なければ、あきらめる
  }
  function send(msg) { try { msg.wp = 'map3d'; M3.frame.contentWindow.postMessage(msg, location.origin); } catch (e) { /* 送れなくても動く */ } }
  function setLayer(is3d) { M3.on = is3d; M3.frame.style.display = is3d ? 'block' : 'none'; host.style.display = is3d ? 'none' : ''; }
  function header(area) {
    var a = art.AREAS[(area - 1) % art.AREAS.length];
    $('#mapAreaNo').textContent = 'AREA ' + area; $('#mapAreaName').textContent = art.areaName(area);   // エリア5以降は、仮の見た目（4エリアのくり返し）
    $('#mapPrev').disabled = area <= 1 || !areaOpen(area - 1);
    $('#mapNext').disabled = area >= areaCount() || !areaOpen(area + 1);
    $('#selCoins').innerHTML = '<img class="ic cn" src="assets/ui/icon-coin.webp" alt="コイン"> ' + WP.fx.coinTotal();
  }
  function showBanner(k) {
    banner.innerHTML = '<small>AREA ' + k + '</small>' + art.areaName(k);
    banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
  }
  function swapTo2d() { setLayer(false); if (!scr.hidden) show({}); }                                // 3D が使えなくなった: 今までのマップへ
  function swapTo3d() {                                                                             // 読み込みが終わった: そっと、3D に切り替える
    if (scr.hidden || S.busy || M3.on || !ready3d(areaOf(S.at))) return;
    S.tok++; fade.classList.add('on');
    setTimeout(function () { if (scr.hidden) { fade.classList.remove('on'); return; } show({}); setTimeout(function () { fade.classList.remove('on'); }, 250); }, 380);
  }
  window.addEventListener('message', function (e) {
    var d = e.data; if (e.origin !== location.origin || e.source !== M3.frame.contentWindow || !d || d.wp !== 'map3d') return;   // 同じ場所の、自分の iframe からだけ
    if (d.evt === 'ready') {
      if (d.area !== M3.area) return;                  // 前のエリアの iframe の返事は、無視する
      clearTimeout(M3.timer); M3.ready = true; M3.loading = false;
      if (M3.onReady) { var f = M3.onReady; M3.onReady = null; f(true); } else swapTo3d();
    }
    else if (d.evt === 'error') { M3.failed = true; M3.loading = false; if (M3.onReady) { var g = M3.onReady; M3.onReady = null; g(false); } else if (M3.on) swapTo2d(); }
    else if (d.evt === 'start') { if (M3.on && !scr.hidden) { if (WP.progress.paywalled(Number(d.id))) paywall(); else start(Number(d.id)); } }
    else if (d.evt === 'arrived') { if (M3.on) { setAt(Number(d.id)); S.busy = false; WP.audio.arrive(); WP.haptic('light'); if (WP.progress.paywalled(Number(d.id))) paywall(); } }
    else if (d.evt === 'locked') { if (d.id && WP.progress.paywalled(Number(d.id)) && WP.progress.reached(Number(d.id))) paywall(); else WP.audio.wrong(); }
    else if (d.evt === 'gate') {
      if (!M3.on || scr.hidden) return;
      var n = S.gateNext; S.gateNext = 0;
      if (!n && areaOpen(S.area + 1)) n = idOf(S.area + 1, 0);        // 矢印をタップして、ゲートへ入った時
      if (n) enterArea(n, true);
    }
    else if (d.evt === 'back') {                                       // 最初のますの手前の矢印: まえのエリアへ（最後のますに立つ）
      if (!M3.on || scr.hidden || S.area <= 1) return;
      var pa = S.area - 1; WP.audio.gate(); S.busy = false; setAt(idOf(pa, PER - 1)); view(pa); showBanner(pa);
    }
  });
  setTimeout(function () { var a = areaOf(Math.max(1, Math.min(load().at || 1, highest()))); load3d(a); }, 600);   // タイトル画面にいる間に、主人公のいるエリアを、読み込み始める（タイトルの絵が出てから、すぐ）

  // ---- 描く ----
  function render(area) {
    S.area = area; S.uid++;
    var s = '<svg id="mapSvg" xmlns="' + NS + '" viewBox="0 0 393 760" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">';
    s += art.backdrop(area, S.uid) + art.road(area) + art.foreground(area);
    var P = art.PTS, a = art.AREAS[(area - 1) % art.AREAS.length], i, id;
    for (i = PER - 1; i >= 0; i--) {                       // 奥（上）から手前へ
      id = idOf(area, i); if (id > WP.MAX_STAGE) continue;
      var st = stateOf(id), stars = WP.progress.stars(id);
      s += (i === PER - 1) ? art.gate(id, P[i][0], P[i][1], a.gate, st, stars) : art.node(id, P[i][0], P[i][1], st, stars);
    }
    s += '<g id="mapHero" style="display:none"><g id="mapHeroFlip">' + art.hero() + '</g></g><g id="mapBubble"></g>';
    s += '</svg>';
    host.innerHTML = s;
    S.svg = host.firstChild; S.hero = $('#mapHero'); S.flip = $('#mapHeroFlip'); S.road = $('#mroad'); S.bubbleOn = null;
    // 道の上の、各ますの位置（道の長さ）。入口 = 0
    var total = S.road.getTotalLength(), N = 600; S.lens = [0];
    for (i = 0; i < PER; i++) {
      var best = 0, bd = 1e9;
      for (var j = 0; j <= N; j++) { var pt = S.road.getPointAtLength(total * j / N), d = Math.hypot(pt.x - P[i][0], pt.y - P[i][1]); if (d < bd) { bd = d; best = total * j / N; } }
      S.lens.push(best);
    }
    header(area);
  }

  function placeHero(len, flipLeft) {
    var p = S.road.getPointAtLength(Math.max(0, len));
    S.hero.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + (p.y - 2).toFixed(1) + ') scale(1.05)');
    if (flipLeft != null) S.flip.setAttribute('transform', flipLeft ? 'scale(1 1)' : 'scale(-1 1)');
    S.hero.style.display = '';
  }
  function heroShown() { return !!S.hero && S.hero.style.display !== 'none'; }
  function lenOfId(id) { return S.lens[(id - 1) % PER + 1]; }
  function hideBubble() { var b = $('#mapBubble'); if (b) b.innerHTML = ''; S.bubbleOn = null; }
  function showBubble(id) {
    var P = art.PTS[(id - 1) % PER], gate = (id - 1) % PER === PER - 1;
    var b = $('#mapBubble'); if (!b) return;
    b.innerHTML = gate ? art.bubble(P[0] + 105, P[1] - 50, 'STAGE ' + id, '▶ あそぶ') : art.bubble(P[0], P[1] - 100, 'STAGE ' + id, '▶ あそぶ');
    S.bubbleOn = id;
  }

  // ---- 歩く（道に沿って、長さ from → to を、少しずつ） ----
  function walk(fromLen, toLen, done) {
    var t = S.tok, dist = Math.abs(toLen - fromLen), dur = Math.max(450, dist / SPEED * 1000), t0 = performance.now(), sign = toLen >= fromLen ? 1 : -1, lastStep = 0;
    S.hero.classList.add('walking');
    function frame(now) {
      if (t !== S.tok) return;
      var u = Math.min(1, (now - t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;   // ゆっくり出て、ゆっくり止まる
      var len = fromLen + (toLen - fromLen) * (0.25 * u + 0.75 * e);
      var a = S.road.getPointAtLength(Math.max(0, len)), b = S.road.getPointAtLength(Math.max(0, len + sign * 3));
      placeHero(len, (b.x - a.x) <= 0);
      if (Math.abs(len - lastStep) > 30) { lastStep = len; WP.audio.step(); }
      if (u < 1) requestAnimationFrame(frame);
      else { S.hero.classList.remove('walking'); if (done) done(); }
    }
    requestAnimationFrame(frame);
  }

  // ---- 目的のますへ ----
  function paywall() { var p = $('#paywall'); if (p) p.hidden = false; }
  function arrive(id) {
    if (WP.progress.paywalled(id)) { S.busy = false; setAt(id); hideBubble(); paywall(); return; }   // 無料版の終わり: 先は、有料
    S.busy = false; setAt(id); WP.audio.arrive(); WP.haptic('light'); showBubble(id);
  }
  function goToNode(id) {
    hideBubble();
    var heroHere = inArea(S.area, S.at);
    if (!heroHere) {                                   // 主人公が別のエリアにいる: ぽんと、このますに現れる
      placeHero(lenOfId(id), true); S.hero.classList.add('appear'); S.busy = true;
      later(380, function () { S.hero.classList.remove('appear'); arrive(id); });
      return;
    }
    var from = lenOfId(S.at), to = lenOfId(id);
    S.busy = true;
    if (Math.abs(to - from) < 2) { arrive(id); return; }
    walk(from, to, function () { arrive(id); });
  }

  function tapNode(id) {
    if (M3.on) { send({ cmd: 'tap', id: id }); return stateOf(id) !== 'locked'; }
    if (S.busy || !S.svg) return false;
    if (!inArea(S.area, id)) return false;
    if (stateOf(id) === 'locked') {
      if (WP.progress.paywalled(id) && WP.progress.reached(id)) { paywall(); return false; }
      var n = S.svg.querySelector('[data-node="' + id + '"]');
      if (n) { n.classList.remove('shake'); void n.getBoundingClientRect(); n.classList.add('shake'); n.addEventListener('animationend', function f() { n.classList.remove('shake'); n.removeEventListener('animationend', f); }); }
      WP.audio.wrong(); return false;
    }
    if (S.at === id && heroShown()) {
      if (S.bubbleOn === id) { start(id); return true; }
      showBubble(id); WP.audio.arrive(); return true;
    }
    goToNode(id); return true;
  }
  function start(id) { if (WP.progress.paywalled(id)) { paywall(); return; } hideBubble(); setAt(id); WP.flow.startStage(id); }

  // 立体マップのエリアへ入る（暗転のまま、そのエリアを読み込み、入口から、最初のますまで歩く。読み込めなければ、今までのマップで）
  function enter3d(k, nextId) {
    function go(ok) {
      if (!ok) { setLayer(false); render(k); setAt(nextId); S.busy = true; showBanner(k); placeHero(S.lens[0], false); fade.classList.remove('on'); later(650, function () { walk(S.lens[0], lenOfId(nextId), function () { arrive(nextId); }); }); return; }
      setAt(nextId); S.area = k; S.bubbleOn = null; setLayer(true); header(k); showBanner(k);
      send({ cmd: 'refresh', lockFrom: lockFromNow(), nextOpen: nextOpenOf(k), at: nextId, enter: true });
      setTimeout(function () { fade.classList.remove('on'); WP.audio.area(); }, 250);
      later(20000, function () { S.busy = false; });
    }
    S.busy = true;
    if (ready3d(k)) { go(true); return; }
    M3.onReady = go; load3d(k);
  }

  // ---- 次のエリアへ（ゲートをくぐる → 暗転 → 入口から、最初のますまで歩く） ----
  function enterArea(nextId, skipGate) {              // skipGate = 3D のマップで、すでにゲートをくぐった後
    var k = areaOf(nextId); S.busy = true; hideBubble();
    var t = S.tok, p = art.PTS[PER - 1], t0 = performance.now();
    WP.audio.gate();
    function afterGate() {
      fade.classList.add('on');
      later(420, function () {
        if (S.hero) S.hero.style.opacity = '';
        if (use3d(k)) { enter3d(k, nextId); return; }          // 行き先が立体のエリア: 立体マップで、入口から歩く
        setLayer(false); render(k); setAt(nextId); S.busy = true;
        showBanner(k);
        placeHero(S.lens[0], false);
        fade.classList.remove('on');
        later(650, function () { WP.audio.area(); walk(S.lens[0], lenOfId(nextId), function () { arrive(nextId); }); });
      });
    }
    if (skipGate) { afterGate(); return; }
    (function inGate(now) {                            // ゲートの中へ、小さくなりながら
      if (t !== S.tok) return;
      var u = Math.min(1, (now - t0) / 650);
      S.hero.setAttribute('transform', 'translate(' + p[0] + ' ' + (p[1] - 6 - 24 * u) + ') scale(' + (1.05 * (1 - 0.55 * u)).toFixed(3) + ')');
      S.hero.style.opacity = String(1 - u * 0.9);
      if (u < 1) { requestAnimationFrame(inGate); return; }
      afterGate();
    })(t0);
  }

  // 立体マップの読み込みを待つ間の、紙の「じゅんびちゅう」画面（旧マップが、一瞬見えないように。40秒で、あきらめて、予備のマップへ）
  var coverTimer = 0;
  function cover(on) {
    var c = $('#mapLoading'); if (!c) return; clearTimeout(coverTimer);
    if (on) { c.classList.remove('out'); c.hidden = false; return; }
    if (c.hidden) return;
    c.classList.add('out'); coverTimer = setTimeout(function () { c.hidden = true; c.classList.remove('out'); }, 320);   // そっと消す（3D の絵が、下に見えてくる）
  }
  function waitFor3d(area0, opts) {
    var t = S.tok; cover(true); S.busy = false;
    M3.onReady = function () { cover(false); if (t !== S.tok || scr.hidden) return; show(opts); };   // 来た（または、あきらめた）ら、もう一度開く
  }
  // ---- 画面を開く ----
  // opts.from = 今クリアしたステージ / opts.first = それが、初めてのクリアか
  function show(opts) {
    opts = opts || {};
    S.tok++; S.busy = false; cover(false);
    var saved = load(); if (saved.at) S.at = saved.at;
    var hi = highest();
    if (opts.from) S.at = opts.from;
    S.at = Math.max(1, Math.min(S.at, hi));
    fade.classList.remove('on'); banner.classList.remove('show');
    var area0 = areaOf(S.at);
    if (use3d(area0)) {
      load3d(area0);
      if (ready3d(area0)) {                                  // 立体マップ: 進み具合と主人公の位置を渡す。歩く・ゲートも、向こうで行う
        setLayer(true); S.area = area0; S.bubbleOn = null; header(area0);
        var adv = opts.from && opts.first, nx = opts.from ? opts.from + 1 : 0;
        S.gateNext = (adv && opts.from % PER === 0 && nx <= WP.MAX_STAGE && WP.progress.unlocked(nx)) ? nx : 0;
        S.busy = !!(adv && WP.progress.unlocked(nx) && nx <= WP.MAX_STAGE);
        send({ cmd: 'refresh', lockFrom: lockFromNow(), nextOpen: nextOpenOf(area0), at: S.at, from: opts.from || 0, first: !!opts.first });
        later(20000, function () { S.busy = false; });   // 返事が来なくても、操作できなくならないように
        return;
      }
      if (!M3.failed) { waitFor3d(area0, opts); return; }   // まだ読み込み中: 今までのマップ（2.5D）は、見せない。紙の「じゅんびちゅう」を出して、読み込みを待つ
    }
    setLayer(false);
    render(area0);
    placeHero(lenOfId(S.at), true);
    var next = opts.from ? opts.from + 1 : 0;
    if (opts.from && opts.first && next <= WP.MAX_STAGE && WP.progress.unlocked(next)) {
      S.busy = true;
      if (areaOf(next) !== areaOf(opts.from)) later(500, function () { enterArea(next); });
      else later(550, function () { walk(lenOfId(S.at), lenOfId(next), function () { arrive(next); }); });
    } else if (stateOf(S.at) === 'open') {
      showBubble(S.at);                                // まだ遊んでいないますには、最初から吹き出しを出す
    } else if (opts.from && !opts.first && S.at % PER === 0 && S.at < WP.MAX_STAGE && WP.progress.unlocked(S.at + 1)) {
      /* ゲートで、やり直した後: 何もしない（ゲートをタップで、また遊べる） */
    }
  }

  // エリアの表示だけを切り替える（◀ ▶）。主人公は、そのエリアにいる時だけ見える
  function view(k) {
    if (S.busy || k < 1 || k > areaCount() || !areaOpen(k)) return;
    S.tok++;
    if (use3d(k)) {
      if (ready3d(k)) { setLayer(true); S.area = k; S.bubbleOn = null; header(k); send({ cmd: 'refresh', lockFrom: lockFromNow(), nextOpen: nextOpenOf(k), at: inArea(k, S.at) ? S.at : -1 }); return; }
      S.busy = true; fade.classList.add('on');                 // ほかのエリアの立体マップ: 暗転して、読み込み、そっと見せる
      var at0 = S.at;
      M3.onReady = function (ok) {
        if (ok) { setLayer(true); S.area = k; S.bubbleOn = null; header(k); send({ cmd: 'refresh', lockFrom: lockFromNow(), nextOpen: nextOpenOf(k), at: inArea(k, at0) ? at0 : -1 }); }
        else { setLayer(false); render(k); if (inArea(k, at0)) placeHero(lenOfId(at0), true); }
        S.busy = false; setTimeout(function () { fade.classList.remove('on'); }, 200);
      };
      load3d(k); return;
    }
    setLayer(false); render(k);
    if (inArea(k, S.at)) { placeHero(lenOfId(S.at), true); if (stateOf(S.at) === 'open') showBubble(S.at); }
  }

  host.addEventListener('click', function (e) {
    WP.audio.unlock();
    if (S.busy) return;
    if (e.target.closest && e.target.closest('[data-start]')) { if (S.bubbleOn) start(S.bubbleOn); return; }
    var n = e.target.closest && e.target.closest('[data-node]'); if (n) tapNode(Number(n.getAttribute('data-node')));
  });
  var pw = $('#paywall'); if (pw) pw.addEventListener('click', function (e) { if (e.target.closest('[data-pw="close"]')) pw.hidden = true; else if (e.target.closest('[data-pw="dev"]')) { WP.progress.setPaid(true); pw.hidden = true; header(S.area); if (!M3.on) render(S.area); } });
  $('#mapPrev').addEventListener('click', function () { WP.audio.unlock(); view(S.area - 1); });
  $('#mapNext').addEventListener('click', function () { WP.audio.unlock(); view(S.area + 1); });

  WP.map = {
    pause: function () { if (M3.ready) send({ cmd: 'pause' }); },        // 地図を離れる時: 立体マップの描画を止める
    show: show, tapNode: tapNode, view: view, setAt: setAt, start: start,
    state: function () { return { area: S.area, at: S.at, busy: S.busy, bubble: S.bubbleOn, heroVisible: heroShown(), walking: !!S.hero && S.hero.classList.contains('walking'), is3d: M3.on, ready3d: M3.ready, area3d: M3.area, failed3d: M3.failed }; },
    nodes: function () { var o = []; for (var i = 0; i < PER; i++) { var id = idOf(S.area, i); if (id <= WP.MAX_STAGE) o.push({ id: id, state: stateOf(id) }); } return o; },
    areas: areaCount, PER: PER
  };
})();
