/* 着せ替え: コインで「文字の色」を買って、選べる（背景の着せ替えは廃止。プレイ画面の背景は、エリアで決まる）。
   文字の色は WP.COLORS（型ごとの色）を差し替える。プレイ中のエリアの背景に合わせて、見えにくい色は、自動で調整する。
   所持・選択中は localStorage に保存（使えない環境でも、その場では動く）。 */
(function () {
  'use strict';
  var WP = window.WP;
  var $ = function (s) { return document.querySelector(s); };

  // ---- 背景（色の変数のセット） ----
  var BASE = {
    '--bg1': '#faf8f2', '--bg2': '#eee9dc', '--ink': '#23211d', '--sub': '#7a766c', '--slot': '#d3cec1',
    '--panel': '#ffffff', '--panel-line': '#e4e0d6', '--dot': '#d9d4c6', '--dotcur': '#b9b3a1', '--barbg': '#e6e1d4',
    '--veil': 'rgba(246,244,239,.9)', '--veil2': 'rgba(246,244,239,.97)', '--btn': '#23211d', '--btn-ink': '#ffffff',
    '--shadow-w': 'rgba(255,255,255,.9)', '--sil-f': 'brightness(0)', '--sil-o': '.13', '--halo': 'rgba(255,255,255,.75)', '--pulse': '#f2a98c', '--wcard': 'rgba(255,252,244,.97)', '--wcard-line': '#e8e3d6', '--wcard-sh': 'rgba(0,0,0,.05)'
  };
  function mk(o) { var r = {}, k; for (k in BASE) r[k] = BASE[k]; for (k in o) r[k] = o[k]; return r; }

  // 基本の色（タイトル・ステージ選択・ずかん・きせかえ画面）。背景の着せ替えは、廃止した
  var BG = [{ id: 'cream', name: 'クリーム', price: 0, vars: mk({}) }];
  // プレイ画面の背景（エリアごと。Muse の背景の、中央の色（上と下の平均）。色の調整にだけ使う）
  var AREA_BG = {
    area1: { id: 'area1', vars: mk({ '--bg1': '#e3e9db', '--bg2': '#dde4d2' }) },
    area2: { id: 'area2', vars: mk({ '--bg1': '#568668', '--bg2': '#48765a' }) },
    area3: { id: 'area3', vars: mk({ '--bg1': '#ece9e5', '--bg2': '#e9e6e1' }) },
    area4: { id: 'area4', vars: mk({ '--bg1': '#afc6e4', '--bg2': '#9eb9dc' }) },
    area5: { id: 'area5', vars: mk({ '--bg1': '#f2e4d1', '--bg2': '#eddfc9' }) },
    area6: { id: 'area6', vars: mk({ '--bg1': '#ede6d7', '--bg2': '#e9e1cf' }) },
    area7: { id: 'area7', vars: mk({ '--bg1': '#e4eaec', '--bg2': '#dce5e6' }) },
    area8: { id: 'area8', vars: mk({ '--bg1': '#f3e2d7', '--bg2': '#f0ddd2' }) },
    area9: { id: 'area9', vars: mk({ '--bg1': '#eee4e2', '--bg2': '#e8dedd' }) },
    area10: { id: 'area10', vars: mk({ '--bg1': '#ddeaea', '--bg2': '#d5e5e4' }) }
  };
  function bgOf(id) { return AREA_BG[id] || BG[0]; }

  // ---- 文字の色（型ごとの色） ----
  var PAL = [
    { id: 'standard', name: 'ふつう', price: 0, colors: { I: '#e4572e', C: '#17a5a8', V: '#e8b100', L: '#6aa332', D: '#2e86ab', O: '#a23b72', P: '#7b2cbf', F: '#f18f01', J: '#0b8a63' } },
    { id: 'pastel', name: 'パステル', price: 300, colors: { I: '#f08a7c', C: '#6fcfcb', V: '#f3cf62', L: '#9cca78', D: '#7db4d1', O: '#c77aa2', P: '#a98ae0', F: '#f5b25e', J: '#58b99a' } },
    { id: 'pop', name: 'ポップ', price: 500, colors: { I: '#ff3b3b', C: '#00c2d1', V: '#ffd400', L: '#3ddc4a', D: '#2f6bff', O: '#e6199a', P: '#8a2be2', F: '#ff8a00', J: '#00a86b' } },
    { id: 'mono', name: 'ブルーグレー', price: 800, colors: { I: '#5b6b85', C: '#7d8ea8', V: '#44546e', L: '#8b9cb5', D: '#33445f', O: '#6d7d96', P: '#4b5b76', F: '#93a3bb', J: '#576781' } },
    { id: 'neon', name: 'ネオン', price: 1200, colors: { I: '#ff4d6d', C: '#00e5ff', V: '#ffe600', L: '#7cff4d', D: '#4d7cff', O: '#ff4df0', P: '#b04dff', F: '#ff9a3c', J: '#00ffa3' } }
  ];

  var LISTS = { pal: PAL };
  function find(kind, id) { var L = LISTS[kind]; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return L[0]; }

  // ---- 保存 ----
  var KEY = 'wp.shop.v1';
  function load() {
    var o = {};
    try { o = JSON.parse(WP.store.get(KEY, '{}') || '{}') || {}; } catch (e) { o = {}; }
    o.own = o.own || {}; o.eq = o.eq || {};
    o.own.bg = ['cream']; o.eq.bg = 'cream';                    // 背景の着せ替えは廃止（前に買った物は、使わない）
    ['pal'].forEach(function (k) {
      var base = LISTS[k][0].id;
      o.own[k] = Array.isArray(o.own[k]) && o.own[k].length ? o.own[k] : [base];
      if (o.own[k].indexOf(base) < 0) o.own[k].push(base);
      if (o.own[k].indexOf(o.eq[k]) < 0) o.eq[k] = base; // 持っていない物は選べない
    });
    return o;
  }
  var S = load();
  function save() { WP.store.set(KEY, JSON.stringify(S)); }

  // ---- 色の調整 ----
  // どの背景 × 文字色の組み合わせでも、承認済みの「ふつう」×「クリーム」より読みにくくならないように、明るさを自動で調整する。
  // 見る点は2つ: 背景に対して見えるか（置き場のパーツ）、空の枠と区別できるか（はめた文字）。
  function hex2rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgb2hex(r) { return '#' + r.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join(''); }
  function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function lum(h) { var r = hex2rgb(h); return 0.2126 * lin(r[0]) + 0.7152 * lin(r[1]) + 0.0722 * lin(r[2]); }
  function cr(a, b) { var A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); }
  function rgb2hsl(r) { r = r.map(function (v) { return v / 255; }); var mx = Math.max(r[0], r[1], r[2]), mn = Math.min(r[0], r[1], r[2]), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r[0] ? (r[1] - r[2]) / d + (r[1] < r[2] ? 6 : 0) : mx === r[1] ? (r[2] - r[0]) / d + 2 : (r[0] - r[1]) / d + 4; h /= 6; } return [h, s, l]; }
  function hsl2rgb(c) { var h = c[0], s = c[1], l = c[2]; function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    if (!s) return [l * 255, l * 255, l * 255]; var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]; }

  function worst(bg, colors) {
    var wb = 99, ws = 99;
    Object.keys(colors).forEach(function (k) {
      wb = Math.min(wb, cr(colors[k], bg.vars['--bg1']), cr(colors[k], bg.vars['--bg2']));
      ws = Math.min(ws, cr(colors[k], bg.vars['--slot']));
    });
    return { bg: wb, slot: ws };
  }
  var FLOOR = worst(BG[0], PAL[0].colors); // 基準 = 承認済みの組み合わせの、いちばん悪い値

  function fitColor(hex, bg) {
    var hsl = rgb2hsl(hex2rgb(hex)), dark = (lum(bg.vars['--bg1']) + lum(bg.vars['--bg2'])) / 2 > 0.3 ? -1 : 1;
    function okc(h) { return Math.min(cr(h, bg.vars['--bg1']), cr(h, bg.vars['--bg2'])) >= FLOOR.bg - 0.005 && cr(h, bg.vars['--slot']) >= FLOOR.slot - 0.005; }
    var h = hex;
    for (var i = 0; i < 40 && !okc(h); i++) { hsl[2] = Math.max(0.04, Math.min(0.96, hsl[2] + dark * 0.02)); h = rgb2hex(hsl2rgb(hsl)); }
    return h;
  }
  function effective(palId, bgId) {
    var p = find('pal', palId), bg = bgOf(bgId), o = {};
    Object.keys(p.colors).forEach(function (k) { o[k] = fitColor(p.colors[k], bg); });
    return o;
  }

  var curBg = 'cream';                                          // 今の背景（cream = 基本 / area1〜4 = プレイ中のエリア）
  // ---- 反映 ----
  function applyBg(id) {
    var t = BG[0], root = document.documentElement, k;
    for (k in t.vars) root.style.setProperty(k, t.vars[k]);
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t.vars['--bg1']);
  }
  // 文字の色は、今の背景に合わせて調整した色を使う（背景が変わったら、選び直す）
  function applyPal(palId, bgId) {
    var root = document.documentElement, c = effective(palId, bgId);
    WP.COLORS = {}; Object.keys(c).forEach(function (k) { WP.COLORS[k] = c[k]; root.style.setProperty('--tc-' + k, c[k]); });
  }
  function applyAll() { applyBg('cream'); applyPal(S.eq.pal, curBg); }
  // プレイするステージのエリア（1〜4）を決める。背景の絵（CSS の data-area）と、文字の色の調整が、これに合わせて変わる
  function setArea(k) {
    k = ((k - 1) % 10) + 1;                                  // 背景の絵は、全10エリアぶん
    var id = 'area' + k; if (!AREA_BG[id]) { curBg = 'cream'; document.documentElement.removeAttribute('data-area'); applyPal(S.eq.pal, curBg); return; }
    curBg = id; document.documentElement.setAttribute('data-area', String(k)); applyPal(S.eq.pal, id);
  }

  // ---- 画面 ----
  var tab = 'pal', sel = { pal: null };
  var SW = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';

  function previewPal(p) {
    var types = ['I', 'V', 'C', 'L', 'D'], o = '<svg viewBox="0 0 96 64" width="96" height="64">', ec = effective(p.id, 'cream');
    types.forEach(function (t, i) { o += '<g transform="translate(' + (1 + i * 19) + ' 14) scale(.34)"><path d="' + WP.CANON[t] + '" ' + SW + ' stroke="' + ec[t] + '" stroke-width="13"/></g>'; });
    return o + '</svg>';
  }

  function render() {
    var list = LISTS.pal, cur = S.eq.pal;
    if (!sel.pal) sel.pal = cur;
    $('#shopCoins').innerHTML = '<img class="ic cn" src="assets/ui/icon-coin.webp" alt="コイン"> ' + WP.fx.coinTotal();
    $('#shopList').innerHTML = list.map(function (it) {
      var owned = S.own.pal.indexOf(it.id) >= 0, eq = it.id === cur;
      var tag = eq ? '<span class="tag eq">✓ つかっている</span>' : owned ? '<span class="tag">もっている</span>' : '<span class="tag">🪙 ' + it.price + '</span>';
      return '<button type="button" class="shopitem' + (it.id === sel.pal ? ' sel' : '') + '" data-id="' + it.id + '"><span class="pv">' + previewPal(it) + '</span><span class="nm">' + it.name + '</span>' + tag + '</button>';
    }).join('');
    var it2 = find('pal', sel.pal), own2 = S.own.pal.indexOf(it2.id) >= 0, btn = $('#btnShopAct'), msg = $('#shopMsg'), coins = WP.fx.coinTotal();
    msg.textContent = '';
    if (it2.id === cur) { btn.textContent = 'つかっている'; btn.disabled = true; }
    else if (own2) { btn.textContent = 'つかう'; btn.disabled = false; }
    else if (coins >= it2.price) { btn.textContent = '🪙 ' + it2.price + ' で買う'; btn.disabled = false; }
    else { btn.textContent = '🪙 ' + it2.price; btn.disabled = true; msg.textContent = 'コインが足りません（あと ' + (it2.price - coins) + '）'; }
  }

  function act() {
    var it = find('pal', sel.pal), own = S.own.pal.indexOf(it.id) >= 0, btn = $('#btnShopAct'), r = btn.getBoundingClientRect();
    if (!own) {
      if (!WP.fx.spend(it.price)) { render(); return; }
      S.own.pal.push(it.id);
      WP.audio.coin(); WP.fx.ringView(r.left + r.width / 2, r.top + r.height / 2, '#f6c542', 90); WP.fx.burstView(r.left + r.width / 2, r.top + r.height / 2, '#f6c542', 14);
    } else { WP.audio.star(1); }
    S.eq.pal = it.id; save();
    applyPal(it.id, curBg);
    render();
  }

  $('#shopList').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.shopitem'); if (!b) return;
    sel.pal = b.getAttribute('data-id'); render();
  });
  $('#btnShopAct').addEventListener('click', function () { WP.audio.unlock(); act(); });

  WP.shop = {
    open: function () { sel.pal = S.eq.pal; render(); },
    setArea: setArea, area: function () { return curBg; },
    state: function () { return JSON.parse(JSON.stringify(S)); },
    effective: effective, floor: function () { return FLOOR; },
    refresh: function () { var el = $('#scrShop'); if (el && !el.hidden) render(); },
    data: function () { return { bg: [BG[0]].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (k) { return AREA_BG['area' + k]; })).map(function (i) { return { id: i.id, vars: i.vars }; }), pal: PAL.map(function (i) { return { id: i.id, colors: i.colors }; }) }; },
    items: function () { return { pal: PAL.map(function (i) { return i.id; }) }; },
    reset: function () { WP.store.set(KEY, '{}'); S = load(); applyAll(); render(); }
  };

  applyAll();
})();
