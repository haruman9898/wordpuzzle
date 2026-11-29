/* 調整用の定数と設定の保存。ゲームの数値はここと開発メニュー（⚙）から変える。 */
(function () {
  'use strict';
  var WP = window.WP;

  // localStorage は使えない環境（プライベートモード等）があるので、常に try/catch で守る
  WP.store = {
    get: function (k, def) { try { var v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 保存できなくても動く */ } }
  };

  // 開発メニューで変えられる設定
  WP.DEFAULTS = {
    SNAP_RADIUS: 70,            // 吸着範囲 (px)
    DRAG_OFFSET_Y: 45,          // ドラッグ中、指より上に浮かせる量 (px)
    HINT_DELAY_SEC: 5,          // 操作が止まってからヒントが震え始めるまで (秒)
    COINS_PER_WORD: 5,
    NEW_WORD_BONUS: 5,          // 初めて完成した単語に付くコインのボーナス（図鑑に載る時）
    BONUS_SECONDS: 2,           // 単語を1つ完成するごとに足す制限時間（0 にもできる）          // 1単語完成で降ってくるコインの数
    GLOSS: false,               // パーツ・文字のつや（白いハイライト線）。proto2-a では入れていたが、見た目が好まれず既定はオフ
    CARD: true,                 // 文字枠の後ろの白いカード
    STROKE: 12,                 // 線の太さ（座標単位。承認済み = 12）
    RESKIN: true,               // 残りのパーツの形を、空いた枠の形に合わせる（true = 案a。false = 従来どおり。難易度が下がる可能性があるので、すぐ切り替えられる）
    POOL_ORIENTATION: 'matched',// 'matched' = 枠と同じ形 / 'canonical' = 型ごとの標準形
    VOLUME: 0.7,
    BGM: true,                  // BGM（ミュートとは別に切れる）
    BGM_VOL: 0.6,
    MUTE: false,
    HAPTICS: true,
    IOS_HAPTIC: 'label-onscreen', // iPhone の振動方式（開発メニューで切り替え）
    FX: true,                   // 演出（火花・光の輪・コイン・画面の揺れ）
    PIECE_FX: true,             // パーツの影・傾き
    SLIDE: true,                // 単語の切り替えのスライド
    PIC_POP: true,              // 完成時のイラストの弾け
    BG_FLAT: false,             // 背景を単色にする（軽くするため）
    REVERB: true,               // 効果音・BGMのリバーブ
    AUDIO_ON: true,             // 音を全部止める（オフで AudioContext と無音ループも止める。切り分け用）
    IOS_HAPTIC_CTX: 'pointerup',  // はめた時の振動を出す場面: 'pointerup'（指を離した直後）/ 'touchend'（タッチ終了イベント）
    HAPTIC_ON_GRAB: false,      // 掴んだ瞬間にも軽く振動（実験。この iPhone では効かなかったので、既定はオフ）
    HAPTICS_IOS: false,         // iPhone でコードから振動を試す（実験。この iPhone では効かなかったので、既定はオフ）
    SILENT_AUDIO: true,         // サイレントスイッチ下でも鳴らすための無音 <audio> ループ（音楽が止まる副作用あり）
    WORD: 'random'              // 'random' か、特定の単語
  };

  var KEY = 'wp.settings.v2';
  WP.cfg = {};
  Object.keys(WP.DEFAULTS).forEach(function (k) { WP.cfg[k] = WP.DEFAULTS[k]; });
  try {
    var saved = JSON.parse(WP.store.get(KEY, '{}') || '{}');
    Object.keys(saved).forEach(function (k) { if (k in WP.DEFAULTS) WP.cfg[k] = saved[k]; });
  } catch (e) { /* 壊れた保存値は無視 */ }
  WP.saveCfg = function () { WP.store.set(KEY, JSON.stringify(WP.cfg)); };
  // URL でも切り替えられる: ?reskin=0（従来）/ ?reskin=1（残りのパーツの形を、空いた枠に合わせる）。保存される
  var rq = (location.search.match(/[?&]reskin=(\w+)/) || [])[1];
  if (rq === '0' || rq === '1') { WP.cfg.RESKIN = rq === '1'; WP.saveCfg(); }

  // 切り分け用の設定を、画面に反映する（html のクラス）
  WP.applyLab = function () {
    var c = document.documentElement.classList;
    c.toggle('noslide', !WP.cfg.SLIDE); c.toggle('flatbg', !!WP.cfg.BG_FLAT);
    var fx = document.querySelector('#fx'); if (fx) fx.style.display = WP.cfg.FX ? '' : 'none';   // 演出オフの時は、全画面の canvas も隠す
    if (WP.audio && WP.audio.applyOn) WP.audio.applyOn();
  };
  WP.applyLab();

  // 開発用の表示（診断表示・⚙ 開発メニュー）。URL に ?dev=1 を付けて開くとオンになり、保存される。?dev=0 でオフ
  var dq = (location.search.match(/[?&]dev=(\w+)/) || [])[1];
  if (dq === '1') WP.store.set('wp.dev', '1'); else if (dq === '0') WP.store.set('wp.dev', '0');
  WP.DEV = WP.store.get('wp.dev', '0') === '1';
  document.documentElement.classList.toggle('dev', WP.DEV);

  // 固定の定数
  WP.LETTER_GAP = 16;           // 文字と文字の間の余白（座標単位）
  WP.HIT_RADIUS = 30;           // パーツを掴める距離 (px)。線が細いので見た目より広く取る
  WP.WORDS = ['IT', 'GO', 'UP', 'CAT', 'DOG', 'COW', 'BIRD', 'MILK', 'CAKE', 'STAR', 'FISH', 'MOON'];
  WP.WORDS_ALL = WP.WORDS.concat(['APPLE', 'WATER']); // 5文字は幅の限界確認用（開発メニューから選ぶ）
})();
