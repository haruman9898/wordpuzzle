/* 単語のイラスト（Muse 作成。ステージ2以降の194語）。
   完成した瞬間に、空いたパーツ置き場へ、ポンと弾けるように出す。プレイ中は出さない（文字と枠が読みにくくなるため）。
   絵のない単語（ステージ1の2文字）や、読み込みに失敗した時は、何も出さない（レイアウトは崩さない）。 */
(function () {
  'use strict';
  var WP = window.WP;
  var $ = function (s) { return document.querySelector(s); };
  var WORDS = [
    'AIRPORT', 'ANGEL', 'ANT', 'APPLE', 'AUTUMN', 'BABY', 'BACON', 'BAG', 'BALL', 'BANANA', 'BANK', 'BAT', 'BEACH',
    'BEANS', 'BEAR', 'BED', 'BEE', 'BELL', 'BELT', 'BICYCLE', 'BIKE', 'BIRD', 'BOAT', 'BOOK', 'BOX', 'BREAD',
    'BRIDGE', 'BUS', 'BUTTER', 'CAFE', 'CAKE', 'CANDY', 'CAR', 'CARROT', 'CASTLE', 'CAT', 'CHAIR', 'CHEESE',
    'CHICK', 'CLAP', 'CLOCK', 'CLOUD', 'CLOWN', 'COAT', 'COFFEE', 'COOKIE', 'CORN', 'COW', 'CRAB', 'CUP', 'CURRY',
    'DANCE', 'DEER', 'DESK', 'DOG', 'DOLL', 'DONKEY', 'DONUT', 'DOOR', 'DRAW', 'DRUM', 'DUCK', 'EAR', 'EEL', 'EGG',
    'EYE', 'FAIRY', 'FIRE', 'FISH', 'FLOWER', 'FOOT', 'FOREST', 'FOX', 'FROG', 'GAME', 'GHOST', 'GIRAFFE', 'GOAT',
    'GRAPE', 'HAIR', 'HAND', 'HAPPY', 'HAT', 'HEN', 'HILL', 'HONEY', 'HORSE', 'HOTEL', 'HOUSE', 'ISLAND', 'JELLY',
    'JUICE', 'JUMP', 'KEY', 'KICK', 'KITE', 'KOALA', 'LAKE', 'LEAF', 'LEMON', 'LION', 'LOVE', 'LUCK', 'MAGIC',
    'MAP', 'MARKET', 'MELON', 'MILK', 'MONKEY', 'MOON', 'MOUSE', 'MUSIC', 'NOSE', 'OCTOPUS', 'ONION', 'ORANGE',
    'OWL', 'PANDA', 'PARK', 'PASTA', 'PEACH', 'PEAR', 'PEN', 'PENGUIN', 'PHONE', 'PIG', 'PIRATE', 'PIZZA', 'PLANE',
    'PLUM', 'POOL', 'POTATO', 'RABBIT', 'RAIN', 'RAINBOW', 'READ', 'RICE', 'RING', 'RIVER', 'ROAD', 'ROBOT',
    'ROCK', 'ROSE', 'SALAD', 'SAND', 'SCHOOL', 'SEA', 'SEAL', 'SHARK', 'SHEEP', 'SHIP', 'SHOE', 'SHOP', 'SHRIMP',
    'SKY', 'SMILE', 'SNAKE', 'SNOW', 'SOAP', 'SOCK', 'SONG', 'SOUP', 'SPIDER', 'SPRING', 'STAR', 'STATION',
    'STONE', 'SUMMER', 'SUN', 'SWIM', 'TABLE', 'TAXI', 'TEA', 'TIGER', 'TOMATO', 'TOOTH', 'TOWEL', 'TOWER', 'TOWN',
    'TOY', 'TRAIN', 'TREE', 'TRUCK', 'TURTLE', 'VOLCANO', 'WATER', 'WAVE', 'WHALE', 'WIND', 'WINTER', 'WITCH',
    'WOLF', 'ZEBRA', 'ZOO'
  ];
  // 絵の中身（透明でない部分）の範囲 [x0, y0, x1, y1]（256px の画像の中）。`tools/measure_pics.py` で測る。新しい絵を足したら測り直す
  var META = {
    airport: [16, 52, 239, 202],
    angel: [16, 17, 239, 238],
    ant: [16, 38, 239, 216],
    apple: [28, 16, 227, 238],
    autumn: [34, 29, 215, 229],
    baby: [52, 38, 203, 239],
    bacon: [47, 78, 209, 183],
    bag: [18, 16, 237, 239],
    ball: [16, 20, 239, 235],
    banana: [16, 30, 239, 225],
    bank: [16, 27, 239, 228],
    bat: [16, 73, 227, 181],
    beach: [16, 20, 239, 235],
    beans: [16, 40, 239, 214],
    bear: [16, 45, 239, 209],
    bed: [16, 61, 239, 193],
    bee: [68, 71, 189, 199],
    bell: [25, 16, 230, 239],
    belt: [45, 94, 213, 171],
    bicycle: [16, 57, 239, 198],
    bike: [22, 58, 225, 193],
    bird: [41, 49, 213, 212],
    boat: [16, 78, 239, 177],
    book: [56, 43, 198, 213],
    box: [16, 39, 239, 216],
    bread: [16, 59, 239, 196],
    bridge: [16, 51, 239, 203],
    bus: [43, 79, 210, 191],
    butter: [16, 58, 239, 196],
    cafe: [17, 34, 239, 220],
    cake: [37, 55, 218, 204],
    candy: [51, 74, 208, 193],
    car: [16, 46, 239, 208],
    carrot: [29, 16, 225, 239],
    castle: [20, 16, 235, 239],
    cat: [16, 37, 239, 217],
    chair: [48, 35, 207, 239],
    cheese: [22, 42, 233, 238],
    chick: [36, 16, 219, 238],
    clap: [16, 25, 239, 230],
    clock: [68, 57, 188, 198],
    cloud: [16, 38, 239, 217],
    clown: [16, 39, 239, 215],
    coat: [40, 63, 215, 200],
    coffee: [16, 19, 239, 235],
    cookie: [16, 36, 239, 219],
    corn: [23, 16, 231, 239],
    cow: [16, 45, 239, 210],
    crab: [16, 47, 239, 207],
    cup: [35, 16, 220, 238],
    curry: [16, 41, 239, 213],
    dance: [16, 73, 239, 181],
    deer: [16, 25, 239, 229],
    desk: [40, 81, 215, 188],
    dog: [34, 66, 223, 203],
    doll: [25, 16, 229, 239],
    donkey: [16, 39, 239, 215],
    donut: [16, 34, 239, 221],
    door: [54, 16, 200, 239],
    draw: [16, 30, 239, 224],
    drum: [20, 16, 234, 239],
    duck: [16, 17, 238, 237],
    ear: [79, 59, 177, 198],
    eel: [16, 99, 238, 156],
    egg: [76, 72, 178, 192],
    eye: [16, 52, 239, 202],
    fairy: [16, 16, 238, 239],
    fire: [39, 16, 215, 239],
    fish: [38, 58, 218, 199],
    flower: [49, 42, 206, 239],
    foot: [54, 16, 200, 238],
    forest: [33, 41, 219, 220],
    fox: [16, 51, 239, 204],
    frog: [16, 19, 239, 235],
    game: [16, 62, 239, 193],
    ghost: [16, 28, 239, 226],
    giraffe: [22, 16, 232, 239],
    goat: [16, 39, 239, 216],
    grape: [32, 16, 222, 239],
    hair: [16, 46, 239, 209],
    hand: [16, 20, 239, 234],
    happy: [16, 16, 238, 238],
    hat: [53, 57, 202, 193],
    hen: [16, 16, 239, 239],
    hill: [16, 45, 239, 210],
    honey: [16, 39, 239, 215],
    horse: [16, 45, 239, 209],
    hotel: [28, 16, 226, 239],
    house: [17, 16, 237, 239],
    island: [16, 48, 239, 207],
    jelly: [44, 16, 211, 239],
    juice: [82, 57, 183, 201],
    jump: [16, 34, 239, 221],
    key: [16, 68, 239, 186],
    kick: [16, 33, 239, 221],
    kite: [50, 16, 205, 239],
    koala: [16, 21, 239, 233],
    lake: [16, 35, 239, 220],
    leaf: [24, 16, 231, 239],
    lemon: [16, 28, 239, 227],
    lion: [16, 43, 239, 212],
    love: [16, 34, 239, 221],
    luck: [32, 16, 223, 239],
    magic: [16, 16, 238, 239],
    map: [16, 36, 239, 219],
    market: [16, 31, 239, 223],
    melon: [30, 16, 225, 239],
    milk: [82, 38, 172, 220],
    monkey: [16, 24, 239, 230],
    moon: [56, 56, 199, 208],
    mouse: [16, 57, 239, 198],
    music: [16, 37, 239, 218],
    nose: [16, 37, 239, 217],
    octopus: [16, 25, 239, 229],
    onion: [43, 16, 200, 239],
    orange: [42, 50, 213, 239],
    owl: [30, 16, 224, 238],
    panda: [16, 45, 172, 219],
    park: [16, 52, 239, 202],
    pasta: [16, 65, 239, 189],
    peach: [19, 16, 235, 238],
    pear: [47, 16, 208, 238],
    pen: [16, 69, 239, 186],
    penguin: [22, 16, 232, 239],
    phone: [43, 16, 212, 239],
    pig: [16, 56, 239, 198],
    pirate: [16, 65, 239, 190],
    pizza: [16, 24, 239, 230],
    plane: [16, 64, 239, 191],
    plum: [73, 58, 180, 197],
    pool: [16, 90, 239, 207],
    potato: [16, 29, 239, 225],
    rabbit: [16, 41, 239, 214],
    rain: [38, 43, 217, 213],
    rainbow: [22, 64, 239, 190],
    read: [16, 49, 239, 206],
    rice: [16, 29, 239, 225],
    ring: [33, 16, 222, 238],
    river: [16, 39, 239, 216],
    road: [28, 68, 239, 141],
    robot: [16, 18, 212, 236],
    rock: [16, 44, 239, 211],
    rose: [28, 16, 226, 239],
    salad: [16, 28, 239, 226],
    sand: [16, 50, 239, 204],
    school: [16, 40, 239, 214],
    sea: [16, 58, 239, 197],
    seal: [16, 84, 239, 170],
    shark: [16, 66, 239, 188],
    sheep: [16, 45, 239, 210],
    ship: [16, 51, 219, 203],
    shoe: [16, 38, 239, 217],
    shop: [16, 18, 238, 237],
    shrimp: [16, 21, 238, 234],
    sky: [16, 16, 239, 239],
    smile: [16, 16, 239, 238],
    snake: [16, 32, 239, 222],
    snow: [56, 51, 198, 211],
    soap: [16, 20, 238, 234],
    sock: [65, 62, 187, 199],
    song: [16, 40, 239, 214],
    soup: [56, 53, 199, 199],
    spider: [16, 66, 239, 188],
    spring: [35, 61, 221, 215],
    star: [51, 58, 204, 206],
    station: [16, 58, 239, 197],
    stone: [16, 57, 239, 234],
    summer: [24, 26, 229, 233],
    sun: [20, 63, 236, 197],
    swim: [16, 49, 239, 206],
    table: [16, 58, 239, 197],
    taxi: [16, 43, 239, 212],
    tea: [16, 46, 239, 209],
    tiger: [16, 46, 239, 209],
    tomato: [55, 51, 204, 201],
    tooth: [21, 16, 233, 239],
    towel: [16, 39, 239, 215],
    tower: [88, 16, 167, 239],
    town: [16, 85, 239, 168],
    toy: [16, 19, 238, 235],
    train: [16, 42, 239, 212],
    tree: [26, 16, 228, 239],
    truck: [16, 49, 239, 205],
    turtle: [16, 71, 239, 183],
    volcano: [30, 37, 229, 230],
    water: [34, 16, 221, 239],
    wave: [16, 33, 239, 221],
    whale: [16, 51, 239, 204],
    wind: [16, 46, 239, 209],
    winter: [33, 16, 222, 239],
    witch: [16, 39, 239, 216],
    wolf: [16, 57, 239, 197],
    zebra: [16, 44, 239, 210],
    zoo: [21, 45, 233, 211]
  };
  // 縦伸びの補正。v4（2026-11）の絵で直ったので、今は空（補正の仕組みだけ残してある）
  var ASPECT = {};
  var TARGET = 188;   // 見た目の大きさのそろえ方（絵の中身の面積の平方根）。横に広い絵と、縦に細い絵の、大きさの印象をそろえる
  var known = {}, failed = {}, cache = {};

  WORDS.forEach(function (w) { known[w] = true; });

  function url(w) { return 'assets/images/words/' + w.toLowerCase() + '.webp?v=' + WP.BUILD; }
  function has(w) { return !!known[w] && !failed[w]; }
  function load(w) {
    if (!known[w]) return null;
    if (!cache[w]) { var im = new Image(); im.decoding = 'async'; im.onerror = function () { failed[w] = true; }; im.src = url(w); cache[w] = im; }
    return cache[w];
  }
  function preload(words) { words.forEach(load); }

  // 絵の見せ方: 縦伸びの補正 + 大きさのそろえ + 中央寄せ（CSS の transform の値）
  function transformOf(word) {
    var m = META[word.toLowerCase()]; if (!m) return '';
    var w = m[2] - m[0] + 1, h = m[3] - m[1] + 1, ax = ASPECT[word.toLowerCase()] || 1, ew = w * ax;
    var s = Math.min(TARGET / Math.sqrt(ew * h), 250 / Math.max(ew, h)); s = Math.max(0.8, Math.min(1.5, s));
    var cx = (m[0] + m[2]) / 2, cy = (m[1] + m[3]) / 2;
    return 'translate(' + (-(s * ax) * (cx - 128) / 256 * 100).toFixed(2) + '%, ' + (-s * (cy - 128) / 256 * 100).toFixed(2) + '%) scale(' + (s * ax).toFixed(3) + ', ' + s.toFixed(3) + ')';
  }

  var wrap = $('#wordPic'), img = wrap.querySelector('img'), tag = $('#newTag'), hideTimer = null;

  // 完成した単語の絵を、top〜bottom（盤面の座標）の間の中央に出す。出せたら true
  function pop(word, first, top, bottom) {
    if (!has(word)) return false;
    var W = $('#stage').getBoundingClientRect().width, avail = bottom - top;
    var size = Math.floor(Math.min(184, avail - 8, W * 0.5));
    if (size < 110) return false;                       // 置き場が狭すぎる時は出さない
    clearTimeout(hideTimer);
    load(word);
    img.onerror = function () { failed[word] = true; wrap.hidden = true; };   // 表示の最中に失敗しても、壊れた絵を出さない
    img.src = url(word); img.alt = word; img.style.transform = transformOf(word);
    wrap.style.width = wrap.style.height = size + 'px';
    wrap.style.left = Math.round((W - size) / 2) + 'px';
    wrap.style.top = Math.round(top + (avail - size) / 2) + 'px';
    tag.hidden = !first;
    wrap.hidden = false; wrap.classList.remove('hide');
    wrap.classList.remove('show'); void wrap.offsetWidth; wrap.classList.add('show');
    return true;
  }
  function hide() {
    if (wrap.hidden) return;
    wrap.classList.remove('show'); wrap.classList.add('hide');
    clearTimeout(hideTimer); hideTimer = setTimeout(function () { wrap.hidden = true; wrap.classList.remove('hide'); }, 280);
  }

  WP.pics = { has: has, url: url, transformOf: transformOf, preload: preload, pop: pop, hide: hide, words: WORDS.slice(),
              visible: function () { return !wrap.hidden && wrap.classList.contains('show'); } };
})();
