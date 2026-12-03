/* ステージ選択マップの絵（仮の絵。コードで描いた SVG）。
   本番の絵（Muse）に替える時は、エリアの定義に img（背景の画像）を足すだけ。道・ます・主人公の位置は、このファイルの PTS / ENTRY が決める。
   座標は、幅 393 × 高さ 760 の見えない画用紙の上（画面の大きさに合わせて、拡大・縮小して見せる）。 */
(function () {
  'use strict';
  var WP = window.WP;
  var OL = '#5b3b2c';                       // 輪郭の色（イラストの茶色の線）
  var COL = ['#E4572E', '#17A8A8', '#E8B100', '#6BA32F', '#F28C00', '#7B2CBF', '#2E86AB'];

  // 道が通る点（下から上へ。最後の1つがエリアの出口のゲート）と、エリアの入口
  var PTS = [[120, 610], [285, 525], [110, 435], [282, 340], [185, 250]];
  var ENTRY = [196, 770];

  // Catmull-Rom → 3次ベジェ。指定した点を、必ず通る
  function smooth(pts) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ' C' + c1[0].toFixed(1) + ' ' + c1[1].toFixed(1) + ',' + c2[0].toFixed(1) + ' ' + c2[1].toFixed(1) + ',' + p2[0] + ' ' + p2[1];
    }
    return d;
  }
  var ROAD_D = smooth([ENTRY].concat(PTS));

  // ---- 部品 ----
  function block(x, y, w, hh, letter, col, roof) {
    var s = '<g transform="translate(' + x + ' ' + y + ')">';
    s += '<ellipse cx="' + w / 2 + '" cy="' + (hh + 2) + '" rx="' + (w * 0.62) + '" ry="7" fill="#0002"/>';
    s += '<rect x="0" y="0" width="' + w + '" height="' + hh + '" rx="9" fill="' + col + '" stroke="' + OL + '" stroke-width="3"/>';
    s += '<rect x="5" y="5" width="' + (w - 10) + '" height="' + (hh * 0.28) + '" rx="5" fill="#fff" opacity=".28"/>';
    s += '<text x="' + w / 2 + '" y="' + (hh * 0.74) + '" text-anchor="middle" font-size="' + (hh * 0.62) + '" font-weight="900" font-family="Arial Black,Arial,sans-serif" fill="#fff" stroke="' + OL + '" stroke-width="2" paint-order="stroke">' + letter + '</text>';
    if (roof) s += '<path d="M-6 3 L' + w / 2 + ' -' + (hh * 0.45) + ' L' + (w + 6) + ' 3 Z" fill="' + roof + '" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/>';
    return s + '</g>';
  }
  function tree(x, y, r, c1) {
    return '<g transform="translate(' + x + ' ' + y + ')"><rect x="-5" y="0" width="10" height="' + r * 0.9 + '" rx="3" fill="#a9754f" stroke="' + OL + '" stroke-width="2.5"/><circle cx="0" cy="-2" r="' + r + '" fill="' + c1 + '" stroke="' + OL + '" stroke-width="3"/><circle cx="' + (-r * 0.3) + '" cy="' + (-r * 0.4) + '" r="' + r * 0.28 + '" fill="#fff" opacity=".25"/></g>';
  }
  function cloud(x, y, s, fill) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-30 10 Q-42 10 -40 -2 Q-38 -14 -24 -12 Q-20 -28 -2 -26 Q14 -26 16 -12 Q34 -14 36 0 Q40 10 28 10 Z" fill="' + (fill || '#fff') + '" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/></g>';
  }
  function flower(x, y, c) {
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 0 V10" stroke="#3f7d2a" stroke-width="2.5"/><g fill="' + c + '" stroke="' + OL + '" stroke-width="1.5"><circle cx="-4" cy="-2" r="3.6"/><circle cx="4" cy="-2" r="3.6"/><circle cx="0" cy="-6" r="3.6"/><circle cx="0" cy="2" r="3.6"/></g><circle r="2.6" fill="#ffe27a" stroke="' + OL + '" stroke-width="1"/></g>';
  }
  function star(x, y, r, fill, op) {
    var p = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push((x + Math.cos(a) * rr).toFixed(1) + ',' + (y + Math.sin(a) * rr).toFixed(1)); }
    return '<polygon points="' + p.join(' ') + '" fill="' + fill + '" stroke="' + OL + '" stroke-width="1.6" stroke-linejoin="round" opacity="' + (op || 1) + '"/>';
  }
  function flowers(list) { var f = ''; list.forEach(function (a) { f += flower(a[0], a[1], a[2]); }); return f; }

  // ---- 主人公（黄色いレインコートの子。左向きが基本。向きは map.js が反転する） ----
  function heroArt() {
    return '<ellipse cx="0" cy="2" rx="17" ry="5.5" fill="#0003"/>' +
      '<g class="heroAnim">' +
      '<rect x="-14" y="-40" width="13" height="22" rx="6" fill="#3d7fc4" stroke="' + OL + '" stroke-width="2.5" transform="translate(-6 0)"/>' +
      '<rect x="-8" y="-12" width="7" height="14" rx="3.5" fill="#6b4a3a" stroke="' + OL + '" stroke-width="2.2"/><rect x="2" y="-12" width="7" height="14" rx="3.5" fill="#6b4a3a" stroke="' + OL + '" stroke-width="2.2"/>' +
      '<path d="M-12 -14 Q-14 -36 0 -37 Q14 -36 12 -14 Z" fill="#ffd23f" stroke="' + OL + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<circle cx="0" cy="-26" r="6.2" fill="#fff" stroke="' + OL + '" stroke-width="1.8"/><text x="0" y="-22.6" text-anchor="middle" font-size="9.5" font-weight="900" font-family="Arial Black,Arial,sans-serif" fill="#E4572E">A</text>' +
      '<rect x="-17" y="-30" width="7" height="12" rx="3.5" fill="#ffd23f" stroke="' + OL + '" stroke-width="2.2"/><rect x="10" y="-30" width="7" height="12" rx="3.5" fill="#ffd23f" stroke="' + OL + '" stroke-width="2.2" transform="rotate(14 13 -30)"/>' +
      '<circle cx="0" cy="-52" r="15" fill="#ffddc0" stroke="' + OL + '" stroke-width="2.8"/>' +
      '<path d="M-15 -53 Q-14 -69 2 -68 Q16 -68 15 -53 Q8 -60 -2 -58 Q-10 -57 -15 -53 Z" fill="#7a4a2b" stroke="' + OL + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M-16 -56 Q0 -66 16 -56 L20 -56 Q18 -62 0 -66 Q-18 -62 -20 -56 Z" fill="#E4572E" stroke="' + OL + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="-5" cy="-50" r="1.9" fill="' + OL + '"/><circle cx="5.5" cy="-50" r="1.9" fill="' + OL + '"/>' +
      '<path d="M-3 -44.5 Q0.5 -41.5 4 -44.5" fill="none" stroke="' + OL + '" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="-9" cy="-46" r="2.6" fill="#ff9a9a" opacity=".7"/><circle cx="10" cy="-46" r="2.6" fill="#ff9a9a" opacity=".7"/>' +
      '</g>';
  }

  // ---- ます・ゲート・吹き出し ----
  // state: 'done' | 'open' | 'locked'。id = ステージ番号
  function node(id, x, y, state, stars) {
    var fill = state === 'locked' ? '#bdb7ad' : (state === 'open' ? '#ffd23f' : '#fff8e8');
    var s = '<g class="mnode ' + state + '" data-node="' + id + '" transform="translate(' + x + ' ' + y + ')">';
    s += '<ellipse cx="0" cy="9" rx="26" ry="9" fill="#0003"/>';
    s += '<ellipse class="mrim" cx="0" cy="3" rx="26" ry="14" fill="' + (state === 'locked' ? '#8f897f' : '#e0a21a') + '" stroke="' + OL + '" stroke-width="3"/>';
    s += '<g class="mtop"><ellipse cx="0" cy="-3" rx="26" ry="14" fill="' + fill + '" stroke="' + OL + '" stroke-width="3"/>';
    if (state === 'locked') s += '<rect x="-7" y="-9" width="14" height="10" rx="2.5" fill="#6d675d" stroke="' + OL + '" stroke-width="2"/><path d="M-4.5 -9 V-13 Q0 -19 4.5 -13 V-9" fill="none" stroke="' + OL + '" stroke-width="2.4"/>';
    else s += '<text x="0" y="3" text-anchor="middle" font-size="17" font-weight="900" font-family="Arial Black,Arial,sans-serif" fill="' + OL + '">' + id + '</text>';
    s += '</g>';
    if (state === 'done') for (var i = 0; i < 3; i++) s += star(-15 + i * 15, 24, 7.5, i < stars ? '#ffcf33' : '#e9e2d0');
    s += '<ellipse cx="0" cy="-2" rx="38" ry="30" fill="transparent"/>';          // タップしやすいように、広めの当たり判定
    return s + '</g>';
  }
  function gate(id, x, y, col, state, stars) {
    var locked = state === 'locked';
    var s = '<g class="mnode mgate ' + state + '" data-node="' + id + '" transform="translate(' + x + ' ' + (y - 4) + ')">';
    s += '<ellipse cx="0" cy="8" rx="52" ry="12" fill="#0003"/>';
    s += '<rect x="-44" y="-62" width="22" height="70" rx="5" fill="' + col + '" stroke="' + OL + '" stroke-width="3.2"/><rect x="22" y="-62" width="22" height="70" rx="5" fill="' + col + '" stroke="' + OL + '" stroke-width="3.2"/>';
    s += '<path d="M-50 -62 L-33 -86 L-16 -62 Z" fill="#E4572E" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/><path d="M16 -62 L33 -86 L50 -62 Z" fill="#E4572E" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/>';
    s += '<path d="M-22 8 V-30 Q0 -58 22 -30 V8 Z" fill="#3a2a3f" stroke="' + OL + '" stroke-width="3"/>';
    s += '<path d="M-22 -34 Q0 -62 22 -34" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>';
    s += '<line x1="-33" y1="-86" x2="-33" y2="-106" stroke="' + OL + '" stroke-width="3"/><path d="M-33 -106 L-12 -99 L-33 -92 Z" fill="#fff" stroke="' + OL + '" stroke-width="2.4" stroke-linejoin="round"/>';
    if (locked) s += '<rect x="-9" y="-12" width="18" height="14" rx="3" fill="#bdb7ad" stroke="' + OL + '" stroke-width="2.4"/><path d="M-5.5 -12 V-17 Q0 -25 5.5 -17 V-12" fill="none" stroke="' + OL + '" stroke-width="2.6"/>';
    s += '<g transform="translate(0 22)"><rect x="-17" y="-10" width="34" height="22" rx="11" fill="' + (state === 'open' ? '#ffd23f' : '#fff8e8') + '" stroke="' + OL + '" stroke-width="2.6"/><text x="0" y="6" text-anchor="middle" font-size="15" font-weight="900" font-family="Arial Black,Arial,sans-serif" fill="' + OL + '">' + id + '</text></g>';
    if (state === 'done') for (var i = 0; i < 3; i++) s += star(-15 + i * 15, 44, 7.5, i < stars ? '#ffcf33' : '#e9e2d0');
    s += '<rect x="-52" y="-100" width="104" height="130" fill="transparent"/>';
    return s + '</g>';
  }
  function bubble(x, y, t1, t2) {
    return '<g class="mbubble" data-start="1" transform="translate(' + x + ' ' + y + ')"><g class="mbpop"><path d="M-62 -34 Q-62 -50 -46 -50 H46 Q62 -50 62 -34 V-6 Q62 6 46 6 H8 L0 18 L-8 6 H-46 Q-62 6 -62 -8 Z" fill="#fff" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<text x="0" y="-27" text-anchor="middle" font-size="16" font-weight="900" fill="' + OL + '" font-family="Arial Black,Arial,sans-serif">' + t1 + '</text><text x="0" y="-8" text-anchor="middle" font-size="15" font-weight="900" fill="#E4572E">' + t2 + '</text></g></g>';
  }

  // ---- エリア（4つ）。img を足すと、背景は、その画像になる ----
  var AREAS = [
    { name: 'もじのまち', sub: '昼の街。文字ブロックの家', grad: ['#a8e0ff', '#d9f3ff', '#bfe89a', '#9bd36f'], road: '#f3d9a4', gate: '#f2c14e',
      bg: function () {
        return cloud(70, 150, 1, '#fff') + cloud(320, 190, 0.8, '#fff') +
          '<path d="M-10 290 Q90 230 200 280 T410 260 V450 H-10 Z" fill="#a9dd84" stroke="' + OL + '" stroke-width="3"/>' +
          block(24, 236, 46, 50, 'A', COL[0], '#F28C00') + block(330, 318, 40, 44, 'B', COL[1], '#7B2CBF') + block(20, 520, 44, 48, 'C', COL[2], '#E4572E') + block(332, 650, 42, 46, 'D', COL[5], '#E8B100') +
          tree(350, 470, 22, '#6fbf4a') + tree(36, 420, 20, '#7ccc57') + tree(48, 700, 18, '#6fbf4a');
      },
      fg: function () { return flowers([[70, 620, '#ff7a7a'], [210, 640, '#ffd23f'], [330, 520, '#ff9ad0'], [205, 450, '#fff'], [60, 340, '#8ec5ff'], [300, 290, '#ff7a7a'], [250, 700, '#ffd23f'], [120, 560, '#fff']]); } },
    { name: 'もじのもり', sub: '森。切り株と大きな木', grad: ['#cfeec0', '#a5d98a', '#7fc16a', '#5fa752'], road: '#e9cf9c', gate: '#8fcf6a',
      bg: function () {
        var s = '';
        [[40, 170, 34], [350, 150, 30], [330, 270, 38], [40, 360, 36], [355, 460, 34], [34, 580, 38], [350, 680, 36], [60, 720, 28]].forEach(function (a) { s += tree(a[0], a[1], a[2], '#4f9a45'); });
        s += '<g transform="translate(300 520)"><ellipse cx="0" cy="26" rx="34" ry="8" fill="#0002"/><rect x="-26" y="-4" width="52" height="30" rx="10" fill="#c58f5f" stroke="' + OL + '" stroke-width="3"/><ellipse cx="0" cy="-4" rx="26" ry="9" fill="#e9bf8f" stroke="' + OL + '" stroke-width="3"/><text x="0" y="1" text-anchor="middle" font-size="13" font-weight="900" fill="' + OL + '" font-family="Arial Black,Arial,sans-serif">M</text></g>';
        s += '<g transform="translate(70 255)"><path d="M-22 6 Q-22 -26 0 -26 Q22 -26 22 6 Z" fill="#ff6b6b" stroke="' + OL + '" stroke-width="3"/><circle cx="-8" cy="-14" r="4" fill="#fff"/><circle cx="8" cy="-8" r="3" fill="#fff"/><rect x="-8" y="6" width="16" height="14" rx="4" fill="#fff3d6" stroke="' + OL + '" stroke-width="3"/></g>';
        return s;
      },
      fg: function () { return flowers([[120, 630, '#ffd23f'], [250, 540, '#fff'], [90, 470, '#ff9ad0'], [300, 340, '#8ec5ff'], [200, 730, '#ff7a7a']]); } },
    { name: 'もじのうみ', sub: '海辺。浮き輪と島', grad: ['#bdeaff', '#8ed7f5', '#f5e3b0', '#efd596'], road: '#f7e8c0', gate: '#5ec4e8',
      bg: function () {
        var s = '<path d="M0 0 H393 V380 Q300 350 196 380 T0 370 Z" fill="#6cc3ea"/><path d="M0 350 Q100 320 196 350 T393 340 V395 Q300 370 196 400 T0 390 Z" fill="#4eb0dc" stroke="' + OL + '" stroke-width="3"/>';
        [[50, 190], [200, 150], [320, 240], [120, 290]].forEach(function (a) { s += '<path d="M' + a[0] + ' ' + a[1] + ' q8 -8 16 0 t16 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'; });
        s += '<g transform="translate(320 170)"><path d="M-40 20 Q0 -14 40 20 Z" fill="#f3d58f" stroke="' + OL + '" stroke-width="3"/><path d="M0 4 V-34" stroke="' + OL + '" stroke-width="5"/><path d="M0 -34 Q-24 -40 -30 -22 M0 -34 Q24 -42 30 -22 M0 -34 Q-6 -52 -22 -50 M0 -34 Q8 -54 24 -48" fill="none" stroke="#3f9a45" stroke-width="6" stroke-linecap="round"/></g>';
        s += '<g transform="translate(70 280)"><path d="M-34 6 Q-4 24 34 6 L26 -6 H-26 Z" fill="#ff6b6b" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/><path d="M0 -6 V-48 L26 -12 Z" fill="#fff" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/></g>';
        s += block(30, 580, 44, 48, 'S', COL[1], '#E4572E') + block(325, 470, 40, 44, 'E', COL[2], '#2E86AB');
        return s;
      },
      fg: function () {
        var s = '<g transform="translate(300 640)"><circle r="22" fill="#ffd1e3" stroke="' + OL + '" stroke-width="3"/><circle r="9" fill="#f5e3b0" stroke="' + OL + '" stroke-width="3"/></g>';
        s += '<g transform="translate(50 710)"><path d="M0 0 L-6 -26 M0 0 L8 -28" stroke="' + OL + '" stroke-width="3"/><path d="M-34 -26 Q0 -52 34 -26 Z" fill="#ff7a7a" stroke="' + OL + '" stroke-width="3"/></g>';
        return s + flowers([[200, 450, '#fff'], [330, 590, '#ffd23f']]);
      } },
    { name: 'もじのそら', sub: '星空と雲の上', grad: ['#1d2a5c', '#3a4a8f', '#6c7fc7', '#a6b4ee'], road: '#fff3c9', gate: '#b58cf0',
      bg: function () {
        var s = '';
        [[40, 150], [130, 120], [250, 170], [340, 130], [90, 230], [300, 270], [60, 340], [350, 370], [180, 200]].forEach(function (a, i) { s += star(a[0], a[1], i % 3 ? 5 : 8, '#fff3a8', 0.95); });
        s += '<g transform="translate(320 200)"><circle r="26" fill="#fff3c9" stroke="' + OL + '" stroke-width="3"/><circle cx="10" cy="-6" r="22" fill="#2a3a78"/></g>';
        s += cloud(70, 370, 1.5, '#fff') + cloud(330, 460, 1.3, '#fff') + cloud(60, 600, 1.4, '#f1f5ff') + cloud(335, 690, 1.4, '#fff') + cloud(190, 740, 1.8, '#fff');
        return s + block(34, 302, 40, 44, 'Z', COL[5], null) + block(326, 552, 40, 44, 'Q', COL[0], null);
      },
      fg: function () { return star(120, 540, 6, '#ffe27a') + star(300, 440, 6, '#ffe27a') + star(70, 470, 5, '#fff3a8'); } }
  ];

  // エリア1つ分の絵（SVG の中身。道・ます・ゲートは含まない）
  function backdrop(k, uid) {
    var a = AREAS[(k - 1) % AREAS.length];
    var s = '<defs><linearGradient id="mg' + uid + '" x1="0" y1="0" x2="0" y2="1">' + a.grad.map(function (c, i) { return '<stop offset="' + (i / (a.grad.length - 1)) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient></defs>';
    if (a.img) s += '<image href="' + a.img + '" x="0" y="0" width="393" height="760" preserveAspectRatio="xMidYMid slice"/>';
    else s += '<rect width="393" height="760" fill="url(#mg' + uid + ')"/>' + a.bg();
    return s;
  }
  function roadSvg(k) {
    var a = AREAS[(k - 1) % AREAS.length];
    return '<path d="' + ROAD_D + '" fill="none" stroke="' + OL + '" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path id="mroad" d="' + ROAD_D + '" fill="none" stroke="' + a.road + '" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + ROAD_D + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" transform="translate(0 -1)"/>';
  }
  function foreground(k) { var a = AREAS[(k - 1) % AREAS.length]; return a.img ? '' : a.fg(); }

  var NAMES = ['もじのまち', 'もじのもり', 'もじのうみ', 'もじのそら', 'もじのおか', 'もじのあき', 'もじのゆき', 'もじのはな', 'もじのほし', 'もじのにじ'];   // 全10エリアの名前（Muse の絵の題材どおり）。2.5D の予備マップの絵は、4種類のくり返し
  WP.mapart = { areaName: function (k) { return NAMES[(k - 1) % NAMES.length]; }, PTS: PTS, ENTRY: ENTRY, AREAS: AREAS, backdrop: backdrop, road: roadSvg, foreground: foreground, node: node, gate: gate, bubble: bubble, hero: heroArt, count: AREAS.length };
})();
