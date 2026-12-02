/* 単語のイラスト（Muse 作成。ステージ3以降の210語）。
   完成した瞬間に、空いたパーツ置き場へ、ポンと弾けるように出す。プレイ中は出さない（文字と枠が読みにくくなるため）。
   絵のない単語（ステージ1の2文字）や、読み込みに失敗した時は、何も出さない（レイアウトは崩さない）。 */
(function () {
  'use strict';
  var WP = window.WP;
  var $ = function (s) { return document.querySelector(s); };
  var WORDS = [
    'AIRPORT', 'ANGEL', 'ANT', 'APPLE', 'AUTUMN', 'BABY', 'BACON', 'BAG', 'BALL', 'BALLOON', 'BANANA', 'BANK', 'BAT',
    'BEACH', 'BEANS', 'BEAR', 'BED', 'BEE', 'BELL', 'BELT', 'BICYCLE', 'BIKE', 'BIRD', 'BLANKET', 'BOAT', 'BOOK',
    'BOX', 'BREAD', 'BRIDGE', 'BUS', 'BUTTER', 'CAFE', 'CAKE', 'CANDY', 'CAR', 'CARROT', 'CASTLE', 'CAT', 'CHAIR',
    'CHEESE', 'CHICK', 'CIRCUS', 'CLAP', 'CLOCK', 'CLOUD', 'CLOWN', 'COAT', 'COFFEE', 'COOKIE', 'CORN', 'COW',
    'CRAB', 'CUP', 'CUPCAKE', 'CURRY', 'DANCE', 'DEER', 'DESK', 'DOG', 'DOLL', 'DOLPHIN', 'DONKEY', 'DONUT', 'DOOR',
    'DRAW', 'DRUM', 'DUCK', 'EAR', 'EEL', 'EGG', 'EYE', 'FAIRY', 'FIRE', 'FISH', 'FLOWER', 'FOOT', 'FOREST', 'FOX',
    'FROG', 'GAME', 'GHOST', 'GIRAFFE', 'GOAT', 'GRAPE', 'GUITAR', 'HAIR', 'HAMSTER', 'HAND', 'HAPPY', 'HAT', 'HEN',
    'HILL', 'HONEY', 'HORSE', 'HOTEL', 'HOUSE', 'ISLAND', 'JELLY', 'JUICE', 'JUMP', 'KEY', 'KICK', 'KITE', 'KOALA',
    'LAKE', 'LEAF', 'LEMON', 'LION', 'LOVE', 'LUCK', 'MAGIC', 'MAP', 'MARKET', 'MELON', 'MILK', 'MONKEY', 'MOON',
    'MOUSE', 'MUSIC', 'NOSE', 'OCTOPUS', 'ONION', 'ORANGE', 'OWL', 'PANCAKE', 'PANDA', 'PARK', 'PASTA', 'PEACH',
    'PEAR', 'PEN', 'PENGUIN', 'PHONE', 'PICNIC', 'PIG', 'PIRATE', 'PIZZA', 'PLANE', 'PLUM', 'POOL', 'POPCORN',
    'POTATO', 'PRESENT', 'RABBIT', 'RAIN', 'RAINBOW', 'READ', 'RICE', 'RING', 'RIVER', 'ROAD', 'ROBOT', 'ROCK',
    'ROCKET', 'ROSE', 'SALAD', 'SAND', 'SCHOOL', 'SEA', 'SEAL', 'SHARK', 'SHEEP', 'SHIP', 'SHOE', 'SHOP', 'SHRIMP',
    'SKY', 'SMILE', 'SNAKE', 'SNOW', 'SNOWMAN', 'SOAP', 'SOCK', 'SONG', 'SOUP', 'SPIDER', 'SPRING', 'STAR',
    'STATION', 'STONE', 'SUMMER', 'SUN', 'SWIM', 'TABLE', 'TAXI', 'TEA', 'THUNDER', 'TIGER', 'TOMATO', 'TOOTH',
    'TOWEL', 'TOWER', 'TOWN', 'TOY', 'TRAIN', 'TREE', 'TRUCK', 'TURTLE', 'VIOLIN', 'VOLCANO', 'WALNUT', 'WATER',
    'WAVE', 'WHALE', 'WIND', 'WINTER', 'WITCH', 'WOLF', 'ZEBRA', 'ZOO'
  ];
  // 絵の中身（透明でない部分）の範囲 [x0, y0, x1, y1]（256px の画像の中）。`tools/measure_pics.py` で測る。新しい絵を足したら測り直す
  var META = {
    airport: [18, 28, 237, 226],
    angel: [8, 15, 241, 240],
    ant: [9, 17, 246, 237],
    apple: [26, 20, 228, 235],
    autumn: [15, 8, 240, 246],
    baby: [14, 19, 241, 235],
    bacon: [8, 18, 245, 237],
    bag: [36, 20, 218, 235],
    ball: [15, 14, 240, 239],
    balloon: [59, 20, 195, 235],
    banana: [9, 31, 247, 223],
    bank: [27, 21, 226, 234],
    bat: [8, 66, 247, 188],
    beach: [20, 43, 235, 211],
    beans: [9, 33, 246, 221],
    bear: [9, 21, 247, 234],
    bed: [19, 47, 236, 208],
    bee: [9, 16, 247, 241],
    bell: [31, 14, 223, 240],
    belt: [14, 71, 241, 183],
    bicycle: [20, 56, 235, 199],
    bike: [8, 47, 247, 207],
    bird: [21, 38, 234, 217],
    blanket: [20, 55, 235, 200],
    boat: [20, 57, 235, 199],
    book: [14, 43, 240, 212],
    box: [15, 33, 241, 220],
    bread: [8, 44, 247, 210],
    bridge: [19, 64, 235, 191],
    bus: [20, 74, 235, 181],
    butter: [9, 47, 246, 206],
    cafe: [22, 20, 232, 235],
    cake: [9, 29, 247, 225],
    candy: [9, 44, 247, 211],
    car: [20, 58, 235, 197],
    carrot: [26, 9, 229, 246],
    castle: [33, 25, 222, 235],
    cat: [21, 26, 234, 229],
    chair: [49, 14, 206, 240],
    cheese: [8, 17, 245, 237],
    chick: [9, 10, 247, 245],
    circus: [21, 27, 235, 228],
    clap: [8, 27, 247, 227],
    clock: [14, 14, 241, 241],
    cloud: [8, 43, 247, 211],
    clown: [9, 28, 247, 225],
    coat: [14, 35, 241, 219],
    coffee: [8, 42, 246, 211],
    cookie: [9, 11, 247, 241],
    corn: [30, 8, 225, 246],
    cow: [8, 22, 246, 232],
    crab: [8, 32, 247, 222],
    cup: [21, 54, 234, 199],
    cupcake: [45, 21, 210, 235],
    curry: [8, 51, 247, 204],
    dance: [49, 8, 206, 247],
    deer: [8, 9, 247, 245],
    desk: [15, 59, 241, 195],
    dog: [21, 50, 235, 205],
    doll: [39, 14, 216, 239],
    dolphin: [20, 43, 235, 212],
    donkey: [49, 9, 206, 246],
    donut: [9, 11, 246, 244],
    door: [54, 21, 201, 234],
    draw: [8, 29, 247, 226],
    drum: [24, 8, 231, 246],
    duck: [27, 8, 229, 247],
    ear: [54, 14, 202, 240],
    eel: [20, 8, 234, 247],
    egg: [33, 8, 222, 246],
    eye: [20, 53, 235, 202],
    fairy: [11, 8, 243, 247],
    fire: [47, 9, 208, 247],
    fish: [21, 50, 234, 206],
    flower: [39, 8, 215, 246],
    foot: [15, 26, 241, 229],
    forest: [9, 36, 246, 218],
    fox: [8, 24, 247, 231],
    frog: [9, 9, 246, 246],
    game: [8, 50, 247, 205],
    ghost: [8, 14, 247, 241],
    giraffe: [16, 8, 239, 247],
    goat: [8, 21, 247, 233],
    grape: [13, 8, 240, 246],
    guitar: [22, 21, 232, 235],
    hair: [23, 15, 230, 240],
    hamster: [32, 21, 222, 235],
    hand: [14, 16, 241, 239],
    happy: [8, 22, 247, 232],
    hat: [14, 61, 241, 193],
    hen: [24, 8, 231, 246],
    hill: [8, 20, 246, 235],
    honey: [31, 8, 222, 247],
    horse: [9, 25, 245, 229],
    hotel: [65, 20, 189, 235],
    house: [24, 28, 231, 227],
    island: [8, 38, 247, 217],
    jelly: [9, 25, 246, 230],
    juice: [16, 8, 238, 247],
    jump: [38, 8, 217, 247],
    key: [71, 19, 184, 235],
    kick: [14, 56, 241, 197],
    kite: [49, 8, 205, 243],
    koala: [8, 56, 247, 198],
    lake: [8, 57, 247, 198],
    leaf: [9, 9, 246, 247],
    lemon: [8, 56, 247, 200],
    lion: [9, 9, 246, 245],
    love: [8, 24, 246, 231],
    luck: [19, 8, 237, 246],
    magic: [15, 9, 240, 247],
    map: [8, 36, 246, 218],
    market: [20, 29, 235, 226],
    melon: [9, 46, 247, 208],
    milk: [46, 8, 209, 247],
    monkey: [8, 31, 246, 224],
    moon: [17, 8, 236, 246],
    mouse: [25, 8, 229, 247],
    music: [9, 65, 246, 189],
    nose: [14, 21, 241, 233],
    octopus: [8, 18, 247, 237],
    onion: [55, 8, 199, 246],
    orange: [22, 8, 233, 246],
    owl: [20, 9, 235, 247],
    pancake: [21, 52, 235, 203],
    panda: [8, 27, 247, 226],
    park: [20, 25, 235, 230],
    pasta: [8, 62, 247, 194],
    peach: [22, 9, 232, 246],
    pear: [46, 9, 209, 247],
    pen: [15, 106, 241, 148],
    penguin: [27, 8, 228, 245],
    phone: [54, 15, 198, 241],
    picnic: [21, 35, 233, 219],
    pig: [8, 32, 246, 224],
    pirate: [9, 33, 246, 222],
    pizza: [8, 37, 246, 217],
    plane: [20, 68, 234, 186],
    plum: [26, 9, 228, 246],
    pool: [20, 21, 235, 234],
    popcorn: [37, 20, 219, 234],
    potato: [14, 9, 241, 246],
    present: [31, 20, 224, 234],
    rabbit: [21, 9, 234, 247],
    rain: [38, 8, 217, 247],
    rainbow: [8, 58, 247, 196],
    read: [10, 44, 246, 210],
    rice: [13, 9, 242, 247],
    ring: [30, 15, 225, 241],
    river: [9, 8, 245, 245],
    road: [20, 66, 235, 189],
    robot: [47, 8, 207, 247],
    rock: [9, 41, 247, 213],
    rocket: [61, 20, 194, 235],
    rose: [49, 8, 206, 247],
    salad: [8, 37, 247, 219],
    sand: [8, 42, 247, 213],
    school: [20, 34, 234, 221],
    sea: [8, 34, 247, 221],
    seal: [8, 64, 247, 190],
    shark: [8, 58, 247, 197],
    sheep: [9, 28, 247, 225],
    ship: [20, 45, 235, 209],
    shoe: [15, 64, 239, 191],
    shop: [20, 35, 234, 220],
    shrimp: [15, 8, 240, 245],
    sky: [8, 25, 247, 230],
    smile: [8, 10, 247, 244],
    snake: [17, 9, 238, 247],
    snow: [30, 9, 225, 246],
    snowman: [32, 20, 224, 235],
    soap: [15, 40, 241, 214],
    sock: [48, 14, 206, 241],
    song: [14, 29, 246, 227],
    soup: [8, 15, 246, 241],
    spider: [8, 61, 247, 192],
    spring: [8, 33, 246, 222],
    star: [9, 12, 246, 243],
    station: [20, 41, 234, 214],
    stone: [8, 36, 247, 218],
    summer: [9, 31, 246, 225],
    sun: [21, 26, 234, 229],
    swim: [44, 24, 246, 195],
    table: [15, 56, 241, 198],
    taxi: [19, 53, 236, 200],
    tea: [8, 52, 246, 204],
    thunder: [20, 33, 234, 221],
    tiger: [9, 32, 246, 221],
    tomato: [10, 9, 245, 245],
    tooth: [26, 15, 229, 239],
    towel: [15, 51, 241, 203],
    tower: [72, 20, 183, 234],
    town: [20, 69, 235, 186],
    toy: [25, 14, 230, 241],
    train: [20, 37, 234, 218],
    tree: [25, 20, 229, 235],
    truck: [20, 55, 235, 200],
    turtle: [8, 64, 246, 190],
    violin: [39, 20, 214, 214],
    volcano: [9, 60, 246, 194],
    walnut: [21, 34, 233, 221],
    water: [9, 13, 246, 241],
    wave: [8, 21, 246, 233],
    whale: [8, 40, 247, 214],
    wind: [8, 9, 245, 246],
    winter: [29, 8, 225, 247],
    witch: [9, 32, 247, 222],
    wolf: [9, 18, 246, 236],
    zebra: [23, 8, 230, 247],
    zoo: [9, 51, 246, 204],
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
