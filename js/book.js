/* 単語図鑑: 完成させた単語が溜まる。絵のある単語は、絵（未完成の間は灰色のシルエット）で並ぶ。
   ステージ1の2文字の単語は絵がないので、文字だけのチップで並ぶ。 */
(function () {
  'use strict';
  var WP = window.WP;
  var $ = function (s) { return document.querySelector(s); };

  // 全単語（カテゴリ順。js/words.js）
  var ALL = WP.WORD_LIST.slice();
  var PICS = ALL.filter(function (w) { return WP.pics.has(w); });
  var TEXTS = ALL.filter(function (w) { return !WP.pics.has(w); });
  var tab = WP.CATEGORIES[1].id;   // 開いた時のタブ（さいしょ の次の「どうぶつ」）

  var KEY = 'wp.book.v1';
  function load() {
    var o = {};
    try { o = JSON.parse(WP.store.get(KEY, '{}') || '{}') || {}; } catch (e) { o = {}; }
    if (!o.words || typeof o.words !== 'object') o.words = {};
    return o;
  }
  var S = load();
  function save() { WP.store.set(KEY, JSON.stringify(S)); }

  // 完成を記録する。初めての単語なら first = true
  function record(word) {
    var e = S.words[word], first = !e;
    if (first) e = S.words[word] = { n: 0 };
    e.n++; save();
    return { first: first, count: e.n };
  }
  function count(w) { return (S.words[w] && S.words[w].n) || 0; }
  function total() { return ALL.filter(function (w) { return count(w) > 0; }).length; }

  // ---- 画面 ----
  function wordHtml(w) {
    // 文字ごとに、最初のパーツの型の色（今の文字の色）で
    return w.split('').map(function (ch) { var t = WP.LETTERS[ch][0].t; return '<b style="color:' + WP.COLORS[t] + '">' + ch + '</b>'; }).join('');
  }
  function catCount(c) { var n = 0; c.words.forEach(function (w) { if (count(w) > 0) n++; }); return n; }
  function render() {
    $('#bookCount').textContent = total() + ' / ' + ALL.length;
    $('#bookTabs').innerHTML = WP.CATEGORIES.map(function (c) {
      return '<button type="button" class="tab' + (c.id === tab ? ' on' : '') + '" data-c="' + c.id + '">' + c.name + '<small>' + catCount(c) + '/' + c.words.length + '</small></button>';
    }).join('');
    var on = $('#bookTabs .tab.on'); if (on && on.scrollIntoView) { try { var tb = $('#bookTabs'); tb.scrollLeft = Math.max(0, on.offsetLeft - (tb.clientWidth - on.offsetWidth) / 2); } catch (e) { /* 動かせなくても、そのまま */ } }   // 選んだタブを、なるべく真ん中に
    var cat = WP.CATEGORIES.filter(function (c) { return c.id === tab; })[0] || WP.CATEGORIES[0];
    var pics = cat.words.filter(function (w) { return WP.pics.has(w); }), texts = cat.words.filter(function (w) { return !WP.pics.has(w); });
    var o = pics.map(function (w) {
      var seen = count(w) > 0;
      return '<button type="button" class="bk' + (seen ? ' seen' : '') + '" data-w="' + w + '"><span class="bkimg"><img src="' + WP.pics.url(w) + '" alt="' + (seen ? w : '') + '" class="' + (seen ? '' : 'sil') + '" style="transform:' + WP.pics.transformOf(w) + '"></span><span class="bkname">' + (seen ? wordHtml(w) : '？？？') + '</span></button>';
    }).join('');
    $('#bookList').innerHTML = o + (texts.length ? (pics.length ? '<h3 class="bksec">えを まっている ことば</h3>' : '') + '<div class="chips">' + texts.map(function (w) {
      var seen = count(w) > 0; return '<span class="chip' + (seen ? ' seen' : '') + '">' + (seen ? wordHtml(w) : '？？') + '</span>';
    }).join('') + '</div>' : '');
    $('#bookList').scrollTop = 0;
  }
  function detail(w) {
    $('#bdImg').src = WP.pics.url(w); $('#bdImg').alt = w; $('#bdImg').style.transform = WP.pics.transformOf(w);
    $('#bdWord').innerHTML = wordHtml(w);
    $('#bdCount').textContent = count(w) + ' かい つくった';
    $('#bookDetail').hidden = false;
  }

  $('#bookList').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.bk'); if (!b) return;
    var w = b.getAttribute('data-w');
    if (count(w) > 0) { WP.audio.unlock(); WP.audio.star(1); detail(w); }
  });
  $('#bookTabs').addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.tab'); if (!t) return;
    tab = t.getAttribute('data-c'); render();
  });
  $('#bookDetail').addEventListener('click', function () { $('#bookDetail').hidden = true; });

  WP.book = {
    record: record, count: count, total: total, all: ALL.slice(), pics: PICS.slice(), texts: TEXTS.slice(),
    render: render, closeDetail: function () { $('#bookDetail').hidden = true; },
    reset: function () { S = { words: {} }; save(); render(); }
  };
})();
