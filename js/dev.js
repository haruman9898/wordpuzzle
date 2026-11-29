/* 開発用: 診断表示（左上）と、定数を調整できる開発メニュー（⚙）。 */
(function () {
  'use strict';
  var WP = window.WP, cfg = WP.cfg;
  var $ = function (s) { return document.querySelector(s); };
  var diag = $('#diag'), dev = $('#dev'), gear = $('#gear'), bgmTest = false;

  // ---- 診断表示 ----
  function refreshDiag() {
    var txt = [
      WP.BUILD + '  FPS ' + WP.perf.fps + ' (min ' + WP.perf.minFps + ') worst ' + WP.perf.worstMs + 'ms',
      'JS ' + WP.perf.js + 'ms/フレーム / 振動 ' + WP.hapticMode() + ' / 音 ' + WP.audio.state() + ' / ' + window.innerWidth + 'x' + window.innerHeight + '@' + (window.devicePixelRatio || 1) + 'x'
    ].join('\n');
    if (txt !== lastDiag) { lastDiag = txt; diag.textContent = txt; }   // 変わった時だけ書き換える（描画のやり直しを減らす）
  }
  var lastDiag = '';
  if (WP.DEV) { setInterval(refreshDiag, 1000); refreshDiag(); }

  // ---- 開発メニュー ----
  var SLIDERS = [
    ['SNAP_RADIUS', '吸着範囲 (px)', 20, 120, 1, false],
    ['DRAG_OFFSET_Y', 'ドラッグ上オフセット (px)', 0, 100, 1, false],
    ['HINT_DELAY_SEC', 'ヒント開始 (秒)', 2, 12, 0.5, false],
    ['COINS_PER_WORD', 'コイン / 単語', 0, 20, 1, false],
    ['BONUS_SECONDS', '単語完成ボーナス (秒)', 0, 5, 0.5, false],
    ['NEW_WORD_BONUS', '初めての単語のコイン', 0, 20, 1, false],
    ['STROKE', '線の太さ', 8, 16, 1, true],
    ['VOLUME', '音量（効果音）', 0, 1, 0.05, false],
    ['BGM_VOL', 'BGM の音量', 0, 1, 0.05, false]
  ];

  function build() {
    var h = '<div class="btns"><button class="primary" id="devClose">閉じる</button><button id="devReload">再読み込み</button></div>';
    h += '<h3>調整用の定数</h3>';
    SLIDERS.forEach(function (s) {
      h += '<div class="row"><label>' + s[1] + '</label><input type="range" data-k="' + s[0] + '" data-rb="' + s[5] + '" min="' + s[2] + '" max="' + s[3] + '" step="' + s[4] + '" value="' + cfg[s[0]] + '"><span class="v" data-v="' + s[0] + '">' + cfg[s[0]] + '</span></div>';
    });
    h += '<div class="row"><label>パーツの見せ方</label><select id="devOrient"><option value="matched">matched（枠と同じ形）</option><option value="canonical">canonical（型ごとの標準形）</option></select></div>';
    h += '<div class="row"><label>残りのパーツを、空いた枠の形に合わせる（オフ = 従来）</label><input type="checkbox" id="devReskin"></div>';
    h += '<div class="row"><label>フリープレイの単語</label><select id="devWord"><option value="random">ランダム</option>' + WP.WORDS_ALL.map(function (w) { return '<option>' + w + '</option>'; }).join('') + '</select></div>';
    h += '<div class="row"><label>パーツのつや</label><input type="checkbox" id="devGloss"></div>';
    h += '<div class="row"><label>文字枠のカード</label><input type="checkbox" id="devCard"></div>';
    h += '<div class="row"><label>ミュート（全部）</label><input type="checkbox" id="devMute"></div>';
    h += '<div class="row"><label>BGM</label><input type="checkbox" id="devBgm"></div>';
    h += '<div class="row"><label>振動</label><input type="checkbox" id="devHaptics"></div>';
    h += '<div class="row"><label>無音ループ（要再読み込み）</label><input type="checkbox" id="devSilent"></div>';
    h += '<h3>性能の切り分け（遊びながら、上の FPS を見る。1つずつ切り替える）</h3><div id="devLab"></div><div class="btns" style="margin-top:8px"><button id="devLabLight">最軽量（全部オフ）</button><button id="devLabFull">元に戻す（全部オン）</button></div>';
    h += '<h3>振動テスト（現在の方式: <span id="devHm"></span>）</h3>';
    h += '<div class="row"><label>iPhone の振動方式</label><select id="devHmethod">' + WP.HAPTIC_METHODS.map(function (m) { return '<option>' + m + '</option>'; }).join('') + '</select></div>';
    h += '<div class="btns"><button data-h="light">弱</button><button data-h="medium">中</button><button data-h="strong">強</button></div>';
    h += '<div class="row" style="margin-top:10px"><label>本物のスイッチ（直接タップして触覚を確認）</label><input type="checkbox" switch id="devRealSwitch"></div>';
    h += '<div class="row"><label>掴んだ瞬間にも振動</label><input type="checkbox" id="devGrab"></div>';
    h += '<div class="row"><label>はめた時の振動の場面（iPhone）</label><select id="devCtx"><option value="pointerup">pointerup（離した直後）</option><option value="touchend">touchend</option></select></div>';
    h += '<h3>振動の実験（iPhone）</h3><p style="font-size:13px;color:var(--sub);margin:4px 0 8px">上の「iPhone の振動方式」を選んでから、下の四角を1つずつタップして、<b>振動したものの記号</b>を教えてください。方式を変えてもう一度試すと、さらに分かります。</p><div id="hx">'
      + [['A','click の中で label.click()'],['B','touchend の中で label.click()'],['C','pointerup の中で label.click()'],['D','pointerdown の中で label.click()'],['E','touchstart の中で label.click()'],['F','タップの 0.1秒後に label.click()'],['H','ドラッグして離した時（pointerup）']].map(function (x) { return '<div class="xbox" data-x="' + x[0] + '"><b>' + x[0] + '</b> ' + x[1] + '</div>'; }).join('')
      + '<label class="xbox" for="hxSw"><b>G</b> 透明な label を直接タップ（コードを使わない）</label><input id="hxSw" type="checkbox" switch style="position:absolute;opacity:0;width:1px;height:1px"></div>';
    h += '<h3>音テスト</h3><div class="btns"><button data-s="fit">はまる</button><button data-s="wrong">違う枠</button><button data-s="letter">文字完成</button><button data-s="word">単語完成</button><button data-s="coin">コイン</button><button data-s="bgmtest">BGM 試聴</button></div>';
    h += '<h3>ステージ</h3><div class="btns">' + WP.STAGES.map(function (x) { return '<button data-st="' + x.id + '">ステージ' + x.id + '</button>'; }).join('') + '<button id="devLeft3">残り3秒にする</button></div>';
    h += '<div class="btns" style="margin-top:8px"><button id="devUnlock">全ステージ解放</button><button id="devProg">進行を消す</button><button id="devTitle">タイトルへ</button><button id="devFree">フリープレイ（タイマーなし）</button></div>';
    h += '<h3>その他</h3><div class="btns"><button id="devTut">チュートリアルをもう一度</button><button id="devCoins">コインを0に</button><button id="devCoins100">コイン +100</button><button id="devShopReset">着せ替えを初期化</button><button id="devBookReset">ずかんを初期化</button></div>';
    h += '<h3>プレイログ</h3><textarea id="devLog" readonly></textarea><div class="btns" style="margin-top:8px"><button class="primary" id="devCopy">ログをコピー</button><button id="devClear">ログを消す</button></div>';
    dev.innerHTML = h;

    $('#devOrient').value = cfg.POOL_ORIENTATION;
    $('#devWord').value = cfg.WORD;
    $('#devGloss').checked = cfg.GLOSS;
    $('#devCard').checked = cfg.CARD;
    $('#devReskin').checked = cfg.RESKIN;
    $('#devMute').checked = cfg.MUTE;
    $('#devBgm').checked = cfg.BGM;
    $('#devHaptics').checked = cfg.HAPTICS;
    $('#devSilent').checked = cfg.SILENT_AUDIO;
    $('#devHmethod').value = cfg.IOS_HAPTIC;
    $('#devGrab').checked = cfg.HAPTIC_ON_GRAB;
    $('#devCtx').value = cfg.IOS_HAPTIC_CTX;
    wireExperiments();
  }

  // 振動の実験: 場面ごとに、同じ方式で label.click() を呼ぶ
  function wireExperiments() {
    var f = function () { WP.haptic('medium', true); };
    dev.querySelectorAll('.xbox[data-x]').forEach(function (b) {
      var x = b.getAttribute('data-x');
      if (x === 'A') b.addEventListener('click', f);
      if (x === 'B') b.addEventListener('touchend', f);
      if (x === 'C' || x === 'H') b.addEventListener('pointerup', f);
      if (x === 'D') b.addEventListener('pointerdown', f);
      if (x === 'E') b.addEventListener('touchstart', f, { passive: true });
      if (x === 'F') b.addEventListener('click', function () { setTimeout(f, 100); });
    });
  }

  var LAB = [['FX', '演出（火花・光の輪・コイン・揺れ）'], ['PIECE_FX', 'パーツの影・傾き'], ['SLIDE', '単語の切り替えスライド'], ['PIC_POP', 'イラストの弾け'],
             ['REVERB', '効果音のリバーブ'], ['BGM', 'BGM'], ['AUDIO_ON', '音（全部。オフで音の仕組みも止める）'], ['CARD', '文字枠のカード'], ['HAPTICS_IOS', 'iPhone の振動（実験・効かない）'], ['BG_FLAT', '背景を単色にする（オンで軽い）']];
  function renderLab() {
    $('#devLab').innerHTML = LAB.map(function (r) { return '<div class="row"><label>' + r[1] + '</label><input type="checkbox" data-lab="' + r[0] + '"' + (cfg[r[0]] ? ' checked' : '') + '></div>'; }).join('');
  }
  function setLab(map) { Object.keys(map).forEach(function (k) { cfg[k] = map[k]; }); changed(false); WP.applyLab(); WP.audio.bgmRefresh(); WP.game.rebuild(); renderLab(); }
  function open() {
    WP.flow.pause();
    $('#devReskin').checked = cfg.RESKIN;   // 他の経路で値が変わっていても、表示を合わせる
    $('#devHm').textContent = WP.hapticMode();
    $('#devLog').value = WP.logText();
    dev.hidden = false;
  }
  function close() { dev.hidden = true; }

  function changed(rebuild) { WP.saveCfg(); if (rebuild) WP.game.rebuild(); }

  build(); renderLab();
  gear.addEventListener('click', open);
  dev.addEventListener('change', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-lab'); if (!k) return;
    cfg[k] = e.target.checked; changed(false); WP.applyLab(); if (k === 'BGM') WP.audio.bgmRefresh(); if (k === 'CARD') WP.game.rebuild();
  });

  dev.addEventListener('input', function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-k');
    if (!k) return;
    cfg[k] = Number(t.value);
    dev.querySelector('[data-v="' + k + '"]').textContent = t.value;
    if (k === 'VOLUME') WP.audio.setVolume(cfg.VOLUME);
    if (k === 'BGM_VOL') WP.audio.bgmRefresh();
    if (t.getAttribute('data-rb') !== 'true') changed(false);
  });
  dev.addEventListener('change', function (e) {
    var t = e.target;
    if (t.getAttribute('data-k') && t.getAttribute('data-rb') === 'true') changed(true);
  });
  $('#devOrient').addEventListener('change', function (e) { cfg.POOL_ORIENTATION = e.target.value; changed(true); });
  $('#devWord').addEventListener('change', function (e) { cfg.WORD = e.target.value; changed(false); WP.flow.freePlay(); close(); });
  $('#devGloss').addEventListener('change', function (e) { cfg.GLOSS = e.target.checked; changed(true); });
  $('#devCard').addEventListener('change', function (e) { cfg.CARD = e.target.checked; changed(true); });
  $('#devReskin').addEventListener('change', function (e) { cfg.RESKIN = e.target.checked; changed(false); if (cfg.RESKIN) WP.game.reskinNow(); });
  $('#devMute').addEventListener('change', function (e) { cfg.MUTE = e.target.checked; changed(false); WP.audio.bgmRefresh(); });
  $('#devBgm').addEventListener('change', function (e) { cfg.BGM = e.target.checked; changed(false); WP.audio.bgmRefresh(); });
  $('#devHmethod').addEventListener('change', function (e) { WP.hapticSetMethod(e.target.value); $('#devHm').textContent = WP.hapticMode(); });
  $('#devCtx').addEventListener('change', function (e) { cfg.IOS_HAPTIC_CTX = e.target.value; changed(false); });
  $('#devGrab').addEventListener('change', function (e) { cfg.HAPTIC_ON_GRAB = e.target.checked; changed(false); });
  $('#devSilent').addEventListener('change', function (e) { cfg.SILENT_AUDIO = e.target.checked; changed(false); });
  $('#devHaptics').addEventListener('change', function (e) { cfg.HAPTICS = e.target.checked; changed(false); });

  dev.addEventListener('click', function (e) {
    var t = e.target;
    WP.audio.unlock();
    var hs = t.getAttribute('data-h'), ss = t.getAttribute('data-s'), stg = t.getAttribute('data-st');
    if (stg) { close(); WP.flow.startStage(Number(stg)); return; }
    if (hs) { WP.haptic(hs); return; } // クリックの中で同期的に呼ぶ
    if (ss) { if (ss === 'fit') WP.audio.fit(3); else if (ss === 'bgmtest') { bgmTest = !bgmTest; WP.audio.bgm(bgmTest); t.textContent = bgmTest ? 'BGM 停止' : 'BGM 試聴'; } else WP.audio[ss](); return; }
    switch (t.id) {
      case 'devLabLight': setLab({ FX: false, PIECE_FX: false, SLIDE: false, PIC_POP: false, REVERB: false, BGM: false, AUDIO_ON: false, CARD: false, HAPTICS_IOS: false, BG_FLAT: true }); break;
      case 'devLabFull': setLab({ FX: true, PIECE_FX: true, SLIDE: true, PIC_POP: true, REVERB: true, BGM: true, AUDIO_ON: true, CARD: true, HAPTICS_IOS: false, BG_FLAT: false }); break;
      case 'devClose': close(); break;
      case 'devReload': location.reload(); break;
      case 'devTut': WP.game.resetTutorial(); close(); break;
      case 'devCoins': WP.game.resetCoins(); break;
      case 'devCoins100': WP.fx.addCoins(100); break;
      case 'devShopReset': WP.shop.reset(); break;
      case 'devBookReset': WP.book.reset(); break;
      case 'devLeft3': WP.flow.setTimeLeft(3); close(); WP.flow.resume(); break;
      case 'devUnlock': WP.progress.unlockAll(); break;
      case 'devProg': WP.progress.clear(); break;
      case 'devTitle': close(); WP.flow.goTitle(); break;
      case 'devFree': close(); WP.flow.freePlay(); break;
      case 'devClear': WP.game.clearLog(); $('#devLog').value = WP.logText(); break;
      case 'devCopy': {
        var ta = $('#devLog'); ta.value = WP.logText(); ta.focus(); ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) {}
        if (!ok && navigator.clipboard) { navigator.clipboard.writeText(ta.value).catch(function () {}); }
        t.textContent = 'コピーしました'; setTimeout(function () { t.textContent = 'ログをコピー'; }, 1500);
        break;
      }
    }
  });
})();
