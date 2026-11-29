/* ステージ定義・出題・星の判定・進行の保存（仕様書 v0.1 §8、決定事項ログ参照）。 */
(function () {
  'use strict';
  var WP = window.WP;

  var W2 = ['IT', 'IN', 'GO', 'UP', 'ON', 'NO', 'TO', 'WE', 'DO', 'BE', 'AT', 'OK'];
  var W3 = ['CAT', 'CAR', 'COW', 'PIG', 'DOG', 'EGG', 'SUN', 'BUS', 'BEE', 'ANT', 'FOX'];
  var W4 = ['BIRD', 'CAKE', 'MILK', 'RAIN', 'FISH', 'BOOK', 'STAR', 'SNOW', 'MOON'];
  var W5 = ['APPLE', 'PIZZA', 'TRAIN', 'MUSIC', 'WATER', 'BEACH', 'HOUSE', 'HAPPY'];

  WP.partsOf = function (w) { var n = 0; for (var i = 0; i < w.length; i++) n += WP.LETTERS[w[i]].length; return n; };

  // ステージ定義（データ駆動。ステージを足す時は、この配列に1行足すだけ）
  //   words = ワード数 / limit = 制限時間(秒) / decoys = お邪魔パーツの数（1単語ごと。上限は DECOY_MAX）
  //   band = 出題する単語の「総パーツ数」の範囲（運で難易度が変わらないように）
  // 出題のしかたは2通り:
  //   pool 型（ステージ1〜5）: pool の単語から組み合わせを選ぶ。minLong = longLen 文字以上の単語を最低いくつ含めるか
  //   lens 型（ステージ6〜）: lens = 1語ごとの文字数 [最小, 最大]（ミックス型は 3,3,4,5,5 のように並べる）。全単語の中から選ぶ。
  //                          minWordParts = 1語の最小パーツ数（「重め」のステージ用）
  // ⭐: rem3 / rem2 = ⭐3 / ⭐2 に必要な「残り秒数」（ステージ1〜5）。
  //     pace3 / pace2 = 1パーツあたりの秒数（ステージ6〜。パーツ数 × ペース 以内なら⭐。引いた単語のパーツ数から自動で出る）
  WP.DECOY_MAX = 5;                 // お邪魔パーツの上限（置き場に収まる範囲）
  WP.PACE_BASE = 0.80;              // ステージ6 の ⭐3 のペース（秒/パーツ）
  WP.PACE_END = 0.65;               // ステージ20 のペース。間は直線で下げる
  WP.PACE2_RATIO = 1.3;             // ⭐2 のペース = ⭐3 のペース × この値
  function pace3(id) { return +(WP.PACE_BASE - (WP.PACE_BASE - WP.PACE_END) * (id - 6) / 14).toFixed(3); }
  function L(n) { var o = []; for (var i = 0; i < n.length; i++) o.push(typeof n[i] === 'number' ? [n[i], n[i]] : n[i]); return o; }
  function lensStage(id, lens, band, limit, decoys, extra) {
    var st = { id: id, words: lens.length, lens: L(lens), band: band, limit: limit, decoys: Math.min(decoys, WP.DECOY_MAX), pace3: pace3(id), pace2: +(pace3(id) * WP.PACE2_RATIO).toFixed(3) };
    if (extra) Object.keys(extra).forEach(function (k) { st[k] = extra[k]; });
    return st;
  }
  WP.STAGES = [
    { id: 1, words: 2, pool: W2, band: [6, 8], limit: 20, rem3: 7, rem2: 3 },
    { id: 2, words: 3, pool: W3, band: [15, 17], limit: 30, rem3: 10, rem2: 5 },
    { id: 3, words: 3, pool: W3.concat(W4), band: [19, 23], limit: 35, rem3: 12, rem2: 5, minLong: 1 },
    { id: 4, words: 4, pool: W4, band: [28, 33], limit: 45, rem3: 16, rem2: 7, decoys: 2 },
    { id: 5, words: 4, pool: W4.concat(W5), band: [34, 40], limit: 50, rem3: 18, rem2: 8, decoys: 3, minLong: 1, longLen: 5 },
    lensStage(6, [5, 5, 5, 5], [38, 46], 55, 3),
    lensStage(7, [3, 3, 4, 5, 5], [42, 48], 60, 3),
    lensStage(8, [[5, 6], [5, 6], [5, 6], [5, 6]], [42, 50], 60, 4),
    lensStage(9, [3, 4, 4, 5, 6], [44, 50], 60, 4),
    lensStage(10, [6, 6, 6, 6], [46, 54], 65, 4),
    lensStage(11, [4, 4, 5, 5, 6], [47, 53], 65, 4),
    lensStage(12, [6, 6, 6, 6], [48, 56], 65, 5, { minWordParts: 11 }),
    lensStage(13, [3, 4, 5, 6, 6], [50, 56], 70, 5),
    lensStage(14, [[5, 6], [5, 6], [5, 6], [5, 6]], [45, 51], 60, 5),   // Muse 案は「まぎらわしセット」。ゲームの仕組み上、難しくならないので、「似た形のお邪魔」に置き換える予定（Muse に確認中）。今は、パーツ数を少し下げた休符の回
    lensStage(15, [4, 5, 5, 6, 6], [53, 59], 70, 5),
    lensStage(16, [6, 6, [6, 7], [6, 7]], [51, 57], 70, 5, { minWordParts: 11 }),
    lensStage(17, [4, 5, 6, 6, 7], [52, 58], 75, 5),
    lensStage(18, [[6, 7], [6, 7], [6, 7], [6, 7]], [50, 55], 75, 5, { minWordParts: 10 }),
    lensStage(19, [5, 6, 6, 7, 7], [56, 63], 80, 5),
    lensStage(20, [5, 6, 6, 7, 7], [60, 66], 85, 5, { minWordParts: 9 })   // 総パーツは、7文字の単語の数が限られるため、4語では 56 が上限。最難は5語にした
  ];

  function combos(arr, k) {
    var out = [];
    (function rec(start, cur) {
      if (cur.length === k) { out.push(cur.slice()); return; }
      for (var i = start; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); }
    })(0, []);
    return out;
  }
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
  WP.drawWords = function (st, avoid) {
    avoid = avoid || [];
    if (st.lens) return drawLens(st, avoid);
    var all = combos(st.pool, st.words).filter(function (c) {
      var total = c.reduce(function (a, w) { return a + WP.partsOf(w); }, 0);
      var longN = c.filter(function (w) { return w.length >= (st.longLen || 4); }).length;
      return total >= st.band[0] && total <= st.band[1] && longN >= (st.minLong || 0);
    });
    var fresh = all.filter(function (c) { return !c.some(function (w) { return avoid.indexOf(w) >= 0; }); });
    var from = fresh.length ? fresh : all;
    return shuffle(from[Math.floor(Math.random() * from.length)].slice());
  };

  // ⭐の判定は、ボーナス（+秒）を除いた、実際にかかった時間で行う。parts = 引いた単語の総パーツ数（ステージ6〜で使う）
  WP.starTimes = function (st, parts) {
    if (st.pace3) return { t3: parts * st.pace3, t2: parts * st.pace2 };
    return { t3: st.limit - st.rem3, t2: st.limit - st.rem2 };
  };
  WP.starsFor = function (st, elapsedSec, parts) {
    var t = WP.starTimes(st, parts || 0);
    if (elapsedSec <= t.t3) return 3;
    if (elapsedSec <= t.t2) return 2;
    return 1;
  };

  // 進行（ステージごとの最高⭐）の保存
  var KEY = 'wp.progress.v1';
  function load() { try { var o = JSON.parse(WP.store.get(KEY, '{}') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  WP.progress = {
    stars: function (id) { return load()[id] || 0; },
    setStars: function (id, n) { var o = load(); if (n > (o[id] || 0)) { o[id] = n; WP.store.set(KEY, JSON.stringify(o)); } },
    unlocked: function (id) { return id <= 1 || (load()[id - 1] || 0) >= 1 || WP.progress.allUnlocked(); },
    allUnlocked: function () { return WP.store.get('wp.unlockAll', '0') === '1'; },
    unlockAll: function () { WP.store.set('wp.unlockAll', '1'); },
    clear: function () { WP.store.set(KEY, '{}'); WP.store.set('wp.unlockAll', '0'); }
  };
})();
