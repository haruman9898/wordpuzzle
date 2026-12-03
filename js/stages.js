/* ステージ定義・出題・星の判定・進行の保存（仕様書 v0.1 §8、決定事項ログ参照）。 */
(function () {
  'use strict';
  var WP = window.WP;

  WP.partsOf = function (w) { var n = 0; for (var i = 0; i < w.length; i++) n += WP.LETTERS[w[i]].length; return n; };

  // ---- 調整用の定数（テストプレイで調整する。Muse の「全50ステージ表」の値） ----
  WP.WEB_MAX_STAGE = 40;            // Web 版（公開方針 v0.1）で遊べるのは、ステージ40まで。41〜50 は、出さない
  WP.APP_FREE_STAGES = 25;          // アプリ版の無料範囲。これより先は、課金（wp.paid）で解放
  WP.STAR3_REMAIN = 0.35;           // ⭐3 = 残り時間が、制限時間の 35% 以上（ボーナスの秒は、数えない）
  WP.STAR2_REMAIN = 0.15;           // ⭐2 = 残り時間が、制限時間の 15% 以上
  var BAND = 0.12;                  // 出題する単語の総パーツ数は、目安の ±12% に収める（Muse の指定は ±15% 程度）

  // ステージ定義（データ駆動。ステージを足す時は、この表に1行足すだけ）
  //   [ステージ, 1語ごとの文字数, 総パーツ目安, 制限時間(秒), お邪魔の数（1単語あたり）, 似た形のお邪魔, 追加の指定]
  //   文字数: 数 = ちょうどその文字数 / [最小, 最大] = 範囲。ミックス（5語）は、短い単語を混ぜる並びで書く
  //   追加の指定: band = 総パーツの範囲を直接指定 / minWordParts = 1語の最小パーツ数（「重め」）
  var R = function (n, a, b) { var o = []; for (var i = 0; i < n; i++) o.push([a, b === undefined ? a : b]); return o; };
  var MIX36 = [[3, 3], [4, 4], [5, 5], [6, 6], [6, 6]], MIX47 = [[4, 4], [5, 5], [6, 6], [7, 7], [7, 7]];
  var TABLE = [
    [1, R(2, 2), 8, 25, 0, 0, { band: [7, 8] }], [2, R(2, 2), 8, 25, 0, 0, { band: [7, 8] }], [3, R(2, 2), 8, 20, 0, 0, { band: [7, 8] }],
    [4, R(2, 2), 8, 20, 0, 0, { band: [7, 8] }], [5, R(2, 2), 8, 20, 0, 0, { band: [7, 8] }],
    [6, R(3, 3), 18, 35, 0, 0, { band: [15, 17] }],          // 軽い3文字を優先（5〜6パーツ級）。St5→6 の跳ねを抑える
    [7, R(3, 3), 18, 35, 0, 0], [8, R(3, 3), 18, 35, 0, 0], [9, R(3, 3), 18, 30, 1, 0], [10, R(3, 3), 18, 30, 1, 0],
    [11, R(3, 3, 4), 21, 40, 1, 0], [12, R(3, 3, 4), 22, 40, 1, 0],
    [13, R(4, 3, 4), 28, 45, 1, 0], [14, R(4, 3, 4), 28, 45, 2, 1], [15, R(4, 3, 4), 29, 45, 2, 1],
    [16, R(3, 4, 5), 29, 45, 2, 0], [17, R(3, 4, 5), 30, 45, 2, 1],
    [18, R(4, 4, 5), 38, 55, 2, 0], [19, R(4, 4, 5), 39, 55, 2, 1], [20, R(4, 4, 5), 40, 55, 2, 1], [21, R(4, 4, 5), 40, 55, 2, 1],
    [22, R(4, 5), 40, 55, 2, 0], [23, R(4, 5), 41, 55, 2, 1], [24, R(4, 5), 42, 60, 2, 1], [25, R(4, 5), 42, 60, 3, 1], [26, R(4, 5), 43, 60, 3, 1],
    [27, R(4, 5, 6), 44, 60, 3, 0], [28, R(4, 5, 6), 45, 65, 3, 1], [29, R(4, 5, 6), 46, 65, 3, 1],
    [30, R(4, 6), 46, 65, 3, 1], [31, R(4, 6), 47, 65, 3, 0], [32, R(4, 6), 48, 65, 3, 1],
    [33, MIX36, 50, 70, 3, 1], [34, R(4, 6), 49, 70, 3, 1],
    [35, R(4, 6, 7), 52, 70, 3, 1], [36, MIX36, 52, 70, 3, 1], [37, R(4, 6, 7), 52, 75, 4, 1], [38, R(4, 6, 7), 52, 75, 4, 1],
    [39, MIX47, 54, 75, 4, 1], [40, R(4, 7), 52, 75, 4, 1], [41, R(4, 7), 52, 80, 4, 1], [42, MIX47, 56, 80, 4, 1], [43, R(4, 7), 52, 80, 4, 1],
    [44, R(4, 7), 53, 80, 4, 1, { minWordParts: 12, band: [49, 57] }], [45, MIX47, 57, 80, 4, 1],
    [46, R(4, 7), 53, 85, 5, 1, { minWordParts: 12, band: [49, 57] }], [47, MIX47, 58, 85, 5, 1],
    [48, R(4, 7), 53, 85, 5, 1, { minWordParts: 13, band: [52, 58] }], [49, MIX47, 59, 85, 5, 1],
    [50, R(4, 6, 7), 55, 85, 5, 1, { minWordParts: 12, band: [50, 58] }]
  ];
  WP.STAGES = TABLE.map(function (r) {
    var st = { id: r[0], words: r[1].length, lens: r[1], target: r[2], band: [Math.round(r[2] * (1 - BAND)), Math.round(r[2] * (1 + BAND))], limit: r[3], decoys: r[4], similar: !!r[5] };
    if (r[6]) Object.keys(r[6]).forEach(function (k) { st[k] = r[6][k]; });
    return st;
  });

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // lens 型: 1語ごとの文字数に合う単語を、全単語から引き、総パーツ数が範囲に入るまで引き直す
  function drawLens(st, avoid) {
    var slots = st.lens.map(function (r) {
      return WP.WORD_LIST.filter(function (w) { return w.length >= r[0] && w.length <= r[1] && WP.partsOf(w) >= (st.minWordParts || 0); });
    });
    var best = null, bestGap = 1e9, mid = (st.band[0] + st.band[1]) / 2;
    for (var t = 0; t < 800; t++) {
      var pick = [], bad = false;
      for (var i = 0; i < slots.length && !bad; i++) {
        var cand = slots[i].filter(function (w) { return pick.indexOf(w) < 0 && (t >= 400 || avoid.indexOf(w) < 0); });
        if (!cand.length) bad = true; else pick.push(cand[Math.floor(Math.random() * cand.length)]);
      }
      if (bad) continue;
      var tot = pick.reduce(function (a, w) { return a + WP.partsOf(w); }, 0);
      if (tot >= st.band[0] && tot <= st.band[1]) return shuffle(pick);
      if (Math.abs(tot - mid) < bestGap) { bestGap = Math.abs(tot - mid); best = pick; }
    }
    return shuffle(best || []);
  }

  // そのステージの単語を引く。avoid（直前に出た単語）はできるだけ避ける。
  WP.drawWords = function (st, avoid) { return drawLens(st, avoid || []); };

  // ⭐の判定: 制限時間に対する、残り時間の割合（ボーナスの秒を除いた、実際にかかった時間で）
  WP.starsFor = function (st, elapsedSec) {
    var remain = (st.limit - elapsedSec) / st.limit;
    if (remain >= WP.STAR3_REMAIN) return 3;
    if (remain >= WP.STAR2_REMAIN) return 2;
    return 1;
  };

  // エディション（build.js）: 'web' はステージ40まで・全部無料 / 'app' は全50ステージ・無料は25まで
  WP.EDITION = WP.EDITION === 'app' ? 'app' : 'web';
  WP.MAX_STAGE = WP.EDITION === 'web' ? Math.min(WP.WEB_MAX_STAGE, WP.STAGES.length) : WP.STAGES.length;   // この版で、出すステージの数
  WP.FREE_STAGES = WP.EDITION === 'web' ? WP.MAX_STAGE : WP.APP_FREE_STAGES;                               // この版で、無料のステージの数

  // 進行（ステージごとの最高⭐）の保存。v2 = 50ステージ版（以前の保存は、引き継がない）
  var KEY = 'wp.progress.v2';
  function load() { try { var o = JSON.parse(WP.store.get(KEY, '{}') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function paid() { return WP.store.get('wp.paid', '0') === '1'; }
  WP.progress = {
    stars: function (id) { return load()[id] || 0; },
    setStars: function (id, n) { var o = load(); if (n > (o[id] || 0)) { o[id] = n; WP.store.set(KEY, JSON.stringify(o)); } },
    // reached = 進み具合の上で、そこまで来ている（有料の壁は、考えない）。unlocked = 実際に遊べる（無料版は WP.FREE_STAGES まで）
    reached: function (id) { return id <= 1 || (load()[id - 1] || 0) >= 1 || WP.progress.allUnlocked(); },
    paywalled: function (id) { return id > WP.FREE_STAGES && !paid(); },
    unlocked: function (id) { return id <= WP.MAX_STAGE && WP.progress.reached(id) && !WP.progress.paywalled(id); },
    paid: paid,
    setPaid: function (v) { WP.store.set('wp.paid', v ? '1' : '0'); },
    allUnlocked: function () { return WP.store.get('wp.unlockAll', '0') === '1'; },
    unlockAll: function () { WP.store.set('wp.unlockAll', '1'); },
    clear: function () { WP.store.set(KEY, '{}'); WP.store.set('wp.unlockAll', '0'); }
  };
})();
