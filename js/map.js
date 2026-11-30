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

  function areaCount() { return Math.ceil(WP.STAGES.length / PER); }
  function areaOf(id) { return Math.ceil(id / PER); }
  function idOf(area, i) { return (area - 1) * PER + i + 1; }                     // i = 0..4
  function inArea(area, id) { return id >= idOf(area, 0) && id <= idOf(area, PER - 1) && id <= WP.STAGES.length; }
  function highest() { var h = 1; for (var i = 1; i <= WP.STAGES.length; i++) if (WP.progress.unlocked(i)) h = i; return h; }
  function stateOf(id) { if (!WP.progress.unlocked(id)) return 'locked'; return WP.progress.stars(id) > 0 ? 'done' : 'open'; }
  function areaOpen(k) { return WP.progress.unlocked(idOf(k, 0)); }

  function load() { try { var o = JSON.parse(WP.store.get(KEY, '{}') || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
  function save() { WP.store.set(KEY, JSON.stringify({ at: S.at })); }
  function setAt(id) { S.at = Math.max(1, Math.min(WP.STAGES.length, id)); save(); }

  function later(ms, fn) { var t = S.tok; return setTimeout(function () { if (t === S.tok) fn(); }, ms); }
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  // ---- 描く ----
  function render(area) {
    S.area = area; S.uid++;
    var s = '<svg id="mapSvg" xmlns="' + NS + '" viewBox="0 0 393 760" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">';
    s += art.backdrop(area, S.uid) + art.road(area) + art.foreground(area);
    var P = art.PTS, a = art.AREAS[(area - 1) % art.AREAS.length], i, id;
    for (i = PER - 1; i >= 0; i--) {                       // 奥（上）から手前へ
      id = idOf(area, i); if (id > WP.STAGES.length) continue;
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
    $('#mapAreaNo').textContent = 'AREA ' + area;
    $('#mapAreaName').textContent = a.name;
    $('#mapPrev').disabled = area <= 1 || !areaOpen(area - 1);
    $('#mapNext').disabled = area >= areaCount() || !areaOpen(area + 1);
    $('#selCoins').textContent = '🪙 ' + WP.fx.coinTotal();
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
  function arrive(id) {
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
    if (S.busy || !S.svg) return false;
    if (!inArea(S.area, id)) return false;
    if (stateOf(id) === 'locked') {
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
  function start(id) { hideBubble(); setAt(id); WP.flow.startStage(id); }

  // ---- 次のエリアへ（ゲートをくぐる → 暗転 → 入口から、最初のますまで歩く） ----
  function enterArea(nextId) {
    var k = areaOf(nextId); S.busy = true; hideBubble();
    var t = S.tok, p = art.PTS[PER - 1], t0 = performance.now();
    WP.audio.gate();
    (function inGate(now) {                            // ゲートの中へ、小さくなりながら
      if (t !== S.tok) return;
      var u = Math.min(1, (now - t0) / 650);
      S.hero.setAttribute('transform', 'translate(' + p[0] + ' ' + (p[1] - 6 - 24 * u) + ') scale(' + (1.05 * (1 - 0.55 * u)).toFixed(3) + ')');
      S.hero.style.opacity = String(1 - u * 0.9);
      if (u < 1) { requestAnimationFrame(inGate); return; }
      fade.classList.add('on');
      later(420, function () {
        S.hero.style.opacity = '';
        render(k); setAt(nextId); S.busy = true;
        banner.innerHTML = '<small>AREA ' + k + '</small>' + art.AREAS[(k - 1) % art.AREAS.length].name;
        banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
        placeHero(S.lens[0], false);
        fade.classList.remove('on');
        later(650, function () { WP.audio.area(); walk(S.lens[0], lenOfId(nextId), function () { arrive(nextId); }); });
      });
    })(t0);
  }

  // ---- 画面を開く ----
  // opts.from = 今クリアしたステージ / opts.first = それが、初めてのクリアか
  function show(opts) {
    opts = opts || {};
    S.tok++; S.busy = false;
    var saved = load(); if (saved.at) S.at = saved.at;
    var hi = highest();
    if (opts.from) S.at = opts.from;
    S.at = Math.max(1, Math.min(S.at, hi));
    fade.classList.remove('on'); banner.classList.remove('show');
    render(areaOf(S.at));
    placeHero(lenOfId(S.at), true);
    var next = opts.from ? opts.from + 1 : 0;
    if (opts.from && opts.first && next <= WP.STAGES.length && WP.progress.unlocked(next)) {
      S.busy = true;
      if (areaOf(next) !== areaOf(opts.from)) later(500, function () { enterArea(next); });
      else later(550, function () { walk(lenOfId(S.at), lenOfId(next), function () { arrive(next); }); });
    } else if (stateOf(S.at) === 'open') {
      showBubble(S.at);                                // まだ遊んでいないますには、最初から吹き出しを出す
    } else if (opts.from && !opts.first && S.at % PER === 0 && S.at < WP.STAGES.length && WP.progress.unlocked(S.at + 1)) {
      /* ゲートで、やり直した後: 何もしない（ゲートをタップで、また遊べる） */
    }
  }

  // エリアの表示だけを切り替える（◀ ▶）。主人公は、そのエリアにいる時だけ見える
  function view(k) {
    if (S.busy || k < 1 || k > areaCount() || !areaOpen(k)) return;
    S.tok++; render(k);
    if (inArea(k, S.at)) { placeHero(lenOfId(S.at), true); if (stateOf(S.at) === 'open') showBubble(S.at); }
  }

  host.addEventListener('click', function (e) {
    WP.audio.unlock();
    if (S.busy) return;
    if (e.target.closest && e.target.closest('[data-start]')) { if (S.bubbleOn) start(S.bubbleOn); return; }
    var n = e.target.closest && e.target.closest('[data-node]'); if (n) tapNode(Number(n.getAttribute('data-node')));
  });
  $('#mapPrev').addEventListener('click', function () { WP.audio.unlock(); view(S.area - 1); });
  $('#mapNext').addEventListener('click', function () { WP.audio.unlock(); view(S.area + 1); });

  WP.map = {
    show: show, tapNode: tapNode, view: view, setAt: setAt, start: start,
    state: function () { return { area: S.area, at: S.at, busy: S.busy, bubble: S.bubbleOn, heroVisible: heroShown(), walking: !!S.hero && S.hero.classList.contains('walking') }; },
    nodes: function () { var o = []; for (var i = 0; i < PER; i++) { var id = idOf(S.area, i); if (id <= WP.STAGES.length) o.push({ id: id, state: stateOf(id) }); } return o; },
    areas: areaCount, PER: PER
  };
})();
