// 立体マップ 試作（エリア1）。papercraft の harness の上に、Muse の絵（地面・飾り・主人公）を載せる。
// 主人公が道を進むと、少し先までの飾りが、ヒンジで立ち上がる。戻ると、畳まれる。
import { createHarness } from 'papercraft/harness.js';
import { imageCard, paperMaterial } from 'papercraft/lib/paperkit-3d.js';

const Q = new URLSearchParams(location.search);
const EMBED = Q.has('embed');                              // ゲーム本体の中（iframe）で動かす時（?embed=1）。本体と、メッセージでやり取りする
const VER = Q.get('v') || '';                              // 版（iPhone のキャッシュ対策。画像・道のデータの URL に付ける）
const post = (evt, extra = {}) => { if (window.parent !== window) window.parent.postMessage({ wp: 'map3d', evt, ...extra }, location.origin); };
const BASE = '../assets/map/area1/';
const GX = 12, GZ = 35.62;                                 // 地面の絵を貼る範囲（世界の座標。x: -12〜12 / z: -35.62〜35.62。絵は 1179×3500 なので、横 24 に対して縦 71.2）
const GROUND = '#b9cfa0';                                  // 絵の外側の地面の色（絵の端の緑に合わせる）
const AHEAD_U = Number(Q.get('ahead') || 0.3) * 46;         // 主人公の、どれだけ先まで立っているか（世界の長さ。以前の道の全長 46 に対する割合 × 46）
const DOWN = Q.get('dir') === 'down';                     // ?dir=down: 画面の上から下へ進む（比較用。既定は、下から上）
const PITCH = Number(Q.get('pitch') || 40), DIST = Number(Q.get('dist') || 44), LEAD_U = Number(Q.get('lead') || 0.07) * 46;   // カメラの角度・距離、主人公より先を見る量（世界の長さ）

const loadImg = (name) => new Promise((res, rej) => { const i = new Image(); i.onload = () => i.decode().then(() => res(i), () => res(i)); i.onerror = () => rej(new Error('load ' + name)); i.src = BASE + name + (VER ? '?v=' + VER : ''); });
const path = await (await fetch(BASE + 'path.json' + (VER ? '?v=' + VER : ''))).json();
const NAMES = ['ground-area1.webp', 'flag-start.webp', 'node-open.webp', 'node-done.webp', 'node-locked.webp', 'star-on.webp', 'star-off.webp', 'hero-stand.webp', 'hero-walk1.webp', 'hero-walk2.webp', 'hero-cheer.webp', 'gate-area1.webp',
  'house-a.webp', 'house-b.webp', 'house-c.webp', 'tree.webp', 'apple-tree.webp', 'pine-tree.webp', 'bush.webp', 'hedge.webp', 'flowers.webp', 'tulips.webp', 'sunflowers.webp',
  'fence.webp', 'lamp.webp', 'sign.webp', 'postbox.webp', 'bench.webp', 'well.webp', 'fountain.webp', 'brick-building.webp'];
const IMG = {};
await Promise.all(NAMES.map(async (n) => { IMG[n.replace('.webp', '')] = await loadImg(n); }));
IMG['hero-front'] = IMG['hero-cheer'];                      // 止まった時の正面の絵。Muse の「正面の立ち姿」が届くまでは、正面を向いている「喜び」の絵で代用（届いたら、hero-front.webp を NAMES に足す）

// ---- 道（絵の中の道の中心線）を、世界の座標の折れ線にする。下（手前）から上（奥）へ ----
const pts = path.center.map(([u, v]) => ({ x: -GX + u * 2 * GX, z: -GZ + v * 2 * GZ })).reverse();      // 手前 → 奥
const roadHalf = path.halfWidth * 2 * GX;
const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
const TOTAL = cum[cum.length - 1];
function at(s) {                                           // s = 0..1（進行方向）の位置と向き。既定は、手前 → 奥
  const d = Math.max(0, Math.min(1, DOWN ? 1 - s : s)) * TOTAL; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
  const t = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), a = pts[i - 1], b = pts[i];
  const f = DOWN ? -1 : 1;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: f * (b.x - a.x), dz: f * (b.z - a.z) };
}
// 道の上の位置は、スタートからの距離（世界の長さ）で決め、割合 s（0〜1）に直す。地面の絵が長くなった（Muse v6）ので、
// 以前の配置（道の全長 46 に対する割合）を、スタートから 6 の位置に置き換える。
const sOf = (old) => (6 + old * 46) / TOTAL;
const NODE_S = [0.12, 0.31, 0.5, 0.69, 0.88].map(sOf);     // ます1〜4 と、ゲート（5）の、道の上の位置

const H = createHarness({
  ground: GROUND, bounds: { x0: -GX, x1: GX, z0: -GZ, z1: GZ }, autoOpen: false,
  view: { pitch: PITCH, dist: DIST, target: [0, 0, 0] }, heroHeight: 3.2,
  light: { shadowExtent: 34, mapSize: 2048 },
  lens: { maxBlur: Number(Q.get('blur') || 3), focusBand: 0.34 },
});
const { THREE } = H;

// ---- 地面: Muse の絵を、別の板に貼る ----
// harness の地面（printGround）は、カメラが見える範囲すべてを、1枚の大きな絵として作る。カメラの角度が低いほど範囲が広がり、
// 巨大な絵（実機で 1億画素超）になって、iPhone で地面が真っ黒になった。そこで、harness の地面は、小さな無地にして、
// Muse の絵は、決まった大きさの別の板に貼る（絵の解像度は、そのまま保てる）。
H.printGround(() => {}, { ppu: 6 });
const gTex = new THREE.Texture(IMG['ground-area1']); gTex.colorSpace = THREE.SRGBColorSpace; gTex.anisotropy = Math.min(8, H.renderer.capabilities.getMaxAnisotropy()); gTex.needsUpdate = true;
const gNormal = H.paper.normalMap.clone(); gNormal.repeat.set(2 * GX / 5, 2 * GZ / 5); gNormal.needsUpdate = true;
const gPlane = new THREE.Mesh(new THREE.PlaneGeometry(2 * GX, 2 * GZ), paperMaterial({ map: gTex, normalMap: gNormal, normalScale: 0.9 }));
gPlane.rotation.x = -Math.PI / 2; gPlane.position.set(0, 0.012, 0); gPlane.receiveShadow = true; H.scene.add(gPlane);

// ---- 飾り ----
// 背の高い飾りが、ますや星の手前（カメラ側）に立つと、その後ろの道を広く隠す（背の高さ ÷ tan(角度) だけ）。
// 置く前に、「飾りの後ろの隠れる範囲」が、ます（1〜4）か星の札に掛かるかを調べ、掛かるなら、横へずらす → それでも掛かるなら、背の低い飾りに替える。
const NODE_PTS = NODE_S.map((s) => at(s));                  // ます1〜5（5 は、ゲートの手前）
const hideDepth = (h) => h / Math.tan(PITCH * Math.PI / 180) + 0.5;
const blocksNode = (cx, cz, w, h) => NODE_PTS.some((q) => Math.abs(q.x - cx) < w / 2 + 2.4 && cz > q.z - 0.6 && cz < q.z + 2.85 + hideDepth(h));   // 隠れる範囲は、飾りの後ろ（z が小さい側）へ hideDepth。ますから星の札の手前までを守る
const LOW = [['hedge', 1.4], ['flowers', 1.0], ['tulips', 1.0], ['bush', 1.8]];
const placeLog = [];                                       // どの飾りを、ずらした／替えたか（?diag=1 で数を出す）
const pieces = [];                                         // { h, s }（s = 道の上のどのあたりに立っているか）
function piece(name, height, s, side, off = 0, extra = {}) {
  const p = at(s), len = Math.hypot(p.dx, p.dz) || 1, nx = -p.dz / len, nz = p.dx / len;            // 道に直角の向き
  const spot = (sd, o) => { const d = sd * (roadHalf + 0.6 + o); return { x: p.x + nx * d, z: p.z + nz * d }; };
  const widthOf = (nm, h) => h * IMG[nm].naturalWidth / IMG[nm].naturalHeight;
  let use = name, hh = height, pos = spot(side, off), moved = 0;
  if (!extra.free && blocksNode(pos.x, pos.z, widthOf(name, height), height)) {
    let found = null;
    for (const sd of [side, -side]) for (let k = 1; k <= 6 && !found; k++) {
      const c = spot(sd, off + k * 1.4);
      if (Math.abs(c.x) <= GX - 1.2 && !blocksNode(c.x, c.z, widthOf(name, height), height)) found = { c, k };
    }
    if (found) { pos = found.c; moved = found.k; }
    else {                                                  // ずらしても隠す: 背の低い飾りに替える
      for (const [nm, h] of LOW) { if (!blocksNode(pos.x, pos.z, widthOf(nm, h), h)) { use = nm; hh = h; moved = -1; break; } }
      if (moved === 0) { use = 'hedge'; hh = 1.4; moved = -1; }
    }
    placeLog.push({ name, moved, use });
  }
  const img = IMG[use], card = imageCard(img, { height: hh, paper: H.paper, rim: 0.0, ...extra });
  const h = H.popup(null, null, { node: card, x: pos.x, z: pos.z, height: hh });
  pieces.push({ h, s, open: false, free: !!extra.free, w: widthOf(use, hh), hgt: hh, x: pos.x, z: pos.z });
  return h;
}
const LAYOUT = [
  ['house-a', 4.6, 0.05, -1, 1.6], ['tree', 5.4, 0.06, 1, 1.8], ['flowers', 1.0, 0.09, -1, 0.1], ['bush', 1.8, 0.1, 1, 0.3],
  ['house-b', 4.6, 0.17, 1, 1.8], ['lamp', 4.6, 0.19, -1, 0.1], ['fence', 1.6, 0.21, -1, 0.9], ['sunflowers', 2.4, 0.23, 1, 0.1],
  ['house-c', 4.6, 0.3, -1, 2.0], ['apple-tree', 5.2, 0.32, 1, 1.6], ['bench', 1.5, 0.34, 1, 0.1], ['tulips', 1.0, 0.36, -1, 0.1],
  ['well', 3.2, 0.44, -1, 1.8], ['postbox', 2.4, 0.46, 1, 0.1], ['pine-tree', 5.6, 0.48, 1, 2.0], ['hedge', 1.4, 0.5, -1, 0.1],
  ['brick-building', 6.4, 0.58, -1, 2.4], ['sign', 2.4, 0.56, 1, 0.1], ['fountain', 3.0, 0.62, 1, 2.0], ['flowers', 1.0, 0.6, -1, 0.1],
  ['tree', 5.6, 0.7, -1, 2.0], ['bush', 1.8, 0.72, 1, 0.3], ['lamp', 4.6, 0.74, 1, 0.1], ['apple-tree', 5.4, 0.78, -1, 2.2],
  ['pine-tree', 5.8, 0.82, 1, 2.4], ['hedge', 1.4, 0.84, 1, 0.1], ['house-a', 4.8, 0.9, -1, 2.4], ['house-b', 4.8, 0.92, 1, 2.6],
];
for (const [n, hh, s, side, off] of LAYOUT) piece(n, hh, sOf(s), side, off);
// ゲート（道をまたぐ）。入口の穴を、主人公が通る
const gp = at(NODE_S[4] + 2.1 / TOTAL);
{ const card = imageCard(IMG['gate-area1'], { height: 8.2, paper: H.paper }); const h = H.popup(null, null, { node: card, x: gp.x, z: gp.z, height: 8.2 }); pieces.push({ h, s: NODE_S[4] - 1.4 / TOTAL, open: false }); }
// スタートの旗
piece('flag-start', 3.6, sOf(0.0), -1, 0.4, { free: true });

// ---- ます（紙の円盤。地面に寝かせる）と番号・星。進み具合は、ゲーム本体の保存（wp.progress.v1）から読む ----
const store = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
let progress = {};
const readProgress = () => { try { progress = JSON.parse(store('wp.progress.v1') || '{}') || {}; } catch (e) { progress = {}; } };
readProgress();
const stars = (id) => Number(progress[id]) || 0;
const unlockedAll = () => store('wp.unlockAll') === '1';
const unlocked = (id) => id <= 1 || stars(id - 1) >= 1 || unlockedAll();
const nodeState = (id) => (!unlocked(id) ? 'locked' : stars(id) > 0 ? 'done' : 'open');
const texOf = (img) => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
const nodeObjs = [];                                        // ます・番号・星・札のメッシュ（進み具合が変わったら、作り直す）
function flat(img, w, x, z, y, name) {                      // 地面に寝かせた、切り抜きの紙
  const m = paperMaterial({ map: texOf(img), normalMap: H.paper.normalMap.clone(), normalScale: 0.6 }); m.alphaTest = 0.4; m.transparent = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * (img.naturalHeight || img.height) / (img.naturalWidth || img.width)), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = name || ''; H.scene.add(mesh); nodeObjs.push(mesh); return mesh;
}
function starPlate() {                                     // 星の下に敷く、クリーム色の紙の札（星が、地面の色に埋もれないように）
  const c = document.createElement('canvas'); c.width = 384; c.height = 160; const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  rr(10, 14, 364, 134, 44); g.fillStyle = 'rgba(120,80,50,.28)'; g.fill();               // 下の紙（影）
  rr(8, 8, 368, 134, 44); g.fillStyle = '#fff3d6'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#a9794f'; g.stroke();
  rr(22, 22, 340, 106, 32); g.lineWidth = 3; g.strokeStyle = 'rgba(169,121,79,.45)'; g.stroke();
  return c;
}
const PLATE = starPlate();
function label(text, x, z, y, size) {                       // 番号（円盤の上に置く）
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.font = '900 100px "Arial Rounded MT Bold","Hiragino Maru Gothic ProN","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 14; g.strokeStyle = '#fff8e8'; g.strokeText(text, 64, 72); g.fillStyle = '#5b3b2c'; g.fillText(text, 64, 72);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); H.scene.add(mesh); nodeObjs.push(mesh); return mesh;
}
const nodes = [];                                           // { id, mesh }
function clearNodes() {
  for (const o of nodeObjs) { H.scene.remove(o); o.geometry?.dispose(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } }
  nodeObjs.length = 0; nodes.length = 0;
}
function buildNodes() {
  for (let i = 0; i < 5; i++) {                             // ます1〜5（5 は、ゲートの手前）
    const id = i + 1, st = nodeState(id), p = at(NODE_S[i]);
    const mesh = flat(IMG['node-' + st], 2.5, p.x, p.z, 0.05, 'node' + id); mesh.userData.id = id; nodes.push({ id, mesh });
    if (st !== 'locked') label(String(id), p.x, p.z + 0.1, 0.07, 1.6);
    if (st === 'done') {
      flat(PLATE, 3.7, p.x, p.z + 2.05, 0.055);
      for (let k = 0; k < 3; k++) flat(IMG[k < stars(id) ? 'star-on' : 'star-off'], 1.15, p.x + (k - 1) * 1.15, p.z + 2.05, 0.09);
    }
  }
}
buildNodes();

// ---- 主人公（カード4枚を重ねておき、1枚だけ見せる）。歩く間は横向き（左右反転）、止まったら正面 ----
const HERO_H = 3.3;
const hero = new THREE.Group(); H.scene.add(hero);
const heroCards = {};
for (const k of ['stand', 'walk1', 'walk2', 'front']) {
  const img = IMG['hero-' + k], card = imageCard(img, { height: HERO_H * (img.naturalHeight / 512), paper: H.paper });
  card.visible = false; hero.add(card); heroCards[k] = card;
}
const savedAtRaw = Number(((() => { try { return JSON.parse(store('wp.map.v1') || '{}').at; } catch (e) { return 1; } })())) || 1;
const startStage = savedAtRaw >= 1 && savedAtRaw <= 5 ? savedAtRaw : 1;
const state = { s: NODE_S[startStage - 1], goal: NODE_S[startStage - 1], stage: startStage, facing: 1, walking: false, t: 0, folded: false, heroOn: true, exiting: false, wasWalking: false };
function showHero(k) { for (const n in heroCards) heroCards[n].visible = n === k; }
showHero('front');

// ---- 吹き出し「STAGE n ▶ あそぶ」（画面に重ねる。建物に隠れない）----
const bub = document.getElementById('bub'), _bv = new THREE.Vector3();
bub.addEventListener('click', (e) => { e.stopPropagation(); post('start', { id: state.stage }); });

// ---- 動かす ----
const SPEED = 5.3 / TOTAL;                                  // 歩く速さ（世界の長さ 5.3/秒 を、割合に直したもの）
let lastFold = -1;
H.onStep((time, dt) => {
  const diff = state.goal - state.s, dir = Math.sign(diff);
  state.walking = Math.abs(diff) > 1e-4;
  if (state.walking) {
    const v = Math.min(Math.abs(diff), SPEED * dt * (0.35 + Math.min(1, Math.abs(diff) * TOTAL / 3.3)));
    state.s += dir * v;
    const p = at(state.s); if (Math.abs(p.dx) > 0.001) state.facing = p.dx < 0 ? 1 : -1;
  }
  state.t += dt;
  const p = at(state.s), hop = state.walking ? Math.abs(Math.sin(state.t * 11)) * 0.22 : 0;
  hero.position.set(p.x, hop + (state.walking ? 0 : Math.sin(state.t * 2.4) * 0.04), p.z); hero.scale.x = state.walking ? state.facing : 1;   // 止まったら、反転せず、正面を向く
  showHero(state.walking ? (Math.sin(state.t * 11) > 0 ? 'walk1' : 'walk2') : 'front');
  // 立ち上がり／畳み: 主人公の少し先までが立つ
  const lim = state.s + AHEAD_U / TOTAL;
  for (const q of pieces) {
    const want = !state.folded && q.s <= lim;
    if (want !== q.open) { q.open = want; q.h.set(want ? 1 : 0, Math.abs(q.s - state.s) * 0.35); }
  }
  hero.visible = state.heroOn;
  if (state.exiting) {                                        // ゲートをくぐる: 少しずつ小さくなる
    const k = Math.max(0, Math.min(1, (state.s - NODE_S[4]) / (3.0 / TOTAL)));
    hero.scale.set(1 - 0.45 * k, 1 - 0.45 * k, 1 - 0.45 * k);
  } else hero.scale.y = hero.scale.z = 1;
  // 着いた
  if (state.wasWalking && !state.walking) {
    if (state.exiting) { state.exiting = false; state.heroOn = false; hero.visible = false; post('gate'); }
    else post('arrived', { id: state.stage });
  }
  state.wasWalking = state.walking;
  if (!state.walking && state.stageShown !== state.stage) { state.stageShown = state.stage; document.getElementById('stg').textContent = 'ステージ ' + state.stage; }
  // 吹き出し（主人公の頭の上）。止まっていて、入れるますの時だけ
  const show = state.heroOn && !state.walking && !state.exiting && unlocked(state.stage);
  if (show) {
    _bv.set(p.x, HERO_H + 1.0, p.z).project(H.camera);
    bub.style.left = ((_bv.x + 1) / 2 * innerWidth).toFixed(0) + 'px'; bub.style.top = ((1 - _bv.y) / 2 * innerHeight).toFixed(0) + 'px';
    if (bub.dataset.id !== String(state.stage)) { bub.dataset.id = String(state.stage); bub.querySelector('b').textContent = 'STAGE ' + state.stage; }
  }
  bub.hidden = !show;
});

// ---- カメラ: 主人公を、少し先を見ながら、なめらかに追う ----
const cam = { x: 0, z: 0, init: false };
H.setCameraController((time, dt, ctx) => {
  const p = at(state.s), q = at(state.s + LEAD_U / TOTAL), k = 1 - Math.exp(-dt * 2.6);
  const gx = (p.x + q.x) * 0.5 * 0.6, gz = (p.z + q.z) * 0.5;
  if (!cam.init) { cam.x = gx; cam.z = gz; cam.init = true; }
  cam.x += (gx - cam.x) * k; cam.z += (gz - cam.z) * k;
  ctx.target.set(cam.x, 1.2, cam.z);
  const pitch = PITCH * Math.PI / 180;
  ctx.camera.position.set(ctx.target.x, ctx.target.y + DIST * Math.sin(pitch), ctx.target.z + DIST * Math.cos(pitch));
  ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);
  petals.update(dt, ctx.target);
});

// ---- 舞う花びら（小さな紙片。軽くて、かわいい。数は少なめ） ----
const petals = (() => {
  const N = Number(Q.get('petals') || 70);
  if (!N) return { update() {} };
  const geo = new THREE.PlaneGeometry(0.34, 0.22), mat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.frustumCulled = false;
  const cols = ['#ffc9d6', '#fff0c2', '#ffd9a8', '#ffffff'].map((c) => new THREE.Color(c));
  const P = [], dummy = new THREE.Object3D();
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { P.push({ x: (rnd() - 0.5) * 44, y: rnd() * 12, z: (rnd() - 0.5) * 40, vy: 0.5 + rnd() * 0.7, ph: rnd() * 6.28, sp: 0.6 + rnd() * 0.9, rx: rnd() * 6.28, rz: rnd() * 6.28 }); mesh.setColorAt(i, cols[i % cols.length]); }
  H.scene.add(mesh);
  let t = 0;
  return { update(dt, c) {
    t += dt;
    for (let i = 0; i < N; i++) {
      const q = P[i]; q.y -= q.vy * dt; if (q.y < 0.05) { q.y = 11 + rnd() * 2; q.x = (rnd() - 0.5) * 44; q.z = (rnd() - 0.5) * 40; }
      dummy.position.set(c.x + q.x + Math.sin(t * q.sp + q.ph) * 1.1, q.y, c.z + q.z); dummy.rotation.set(q.rx + t * q.sp, 0, q.rz + t * q.sp * 0.7); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  } };
})();

// ---- ボタン ----
function go(n) {
  n = Math.max(1, Math.min(5, n));
  if (!unlocked(n)) return false;                          // 鍵のますへは、行けない
  state.stage = n; state.goal = NODE_S[n - 1]; state.stageShown = -1; state.heroOn = true; return true;
}
// ますをタップした（画面のタップも、本体からのメッセージも、ここに来る）
function tapId(id) {
  if (!(id >= 1 && id <= 5)) return;
  if (!unlocked(id)) { post('locked', { id }); return; }
  if (state.exiting) return;
  if (!state.heroOn) {                                     // 主人公が別のエリアにいた: このますに、ぽんと現れる
    state.heroOn = true; state.stage = id; state.s = state.goal = NODE_S[id - 1]; state.stageShown = -1; state.wasWalking = true; return;
  }
  if (id === state.stage && !state.walking) { post('start', { id }); return; }
  go(id);
}
// 描画の停止と再開（harness の __papercraft: step() は、時計を止めて 1 コマ描く／resume() は、時計を再開する）
const pauseLoop = () => { try { window.__papercraft.step(0.001); } catch (e) { /* なければ、そのまま */ } };
const resumeLoop = () => { try { window.__papercraft.resume(); } catch (e) { /* なければ、そのまま */ } };
// 本体からの指示: 進み具合を読み直し、主人公を置く（opts.at = いるステージ、-1 = このエリアにはいない / from・first = 今クリアしたステージ）
function refresh(o = {}) {
  readProgress(); clearNodes(); buildNodes();
  const a = Number(o.at);
  state.exiting = false; state.walking = false; state.wasWalking = false; state.folded = false;
  state.heroOn = a >= 1 && a <= 5;
  if (state.heroOn) { state.stage = a; state.s = state.goal = NODE_S[a - 1]; state.stageShown = -1; hero.scale.set(1, 1, 1); }
  cam.init = false;
  if (o.from >= 1 && o.first && state.heroOn) {
    const from = Number(o.from);
    if (from < 5 && unlocked(from + 1)) setTimeout(() => go(from + 1), 550);
    else if (from === 5) setTimeout(() => { state.exiting = true; state.goal = NODE_S[4] + 3.0 / TOTAL; }, 500);   // ゲートへ、歩いて入る
  }
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || e.data.wp !== 'map3d') return;
  if (e.data.cmd === 'pause') pauseLoop();                                               // 地図を離れる間は、描くのをやめる（裏で描き続けない）
  else if (e.data.cmd === 'refresh') { resumeLoop(); refresh(e.data); }
  else if (e.data.cmd === 'tap') tapId(Number(e.data.id));
});

// ますをタップ → そこまで歩く
{
  const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let down = null;
  const dom = H.renderer.domElement;
  dom.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  dom.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { down = null; return; } down = null;
    const r = dom.getBoundingClientRect(); v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, H.camera);
    const hit = ray.intersectObjects(nodes.map((n) => n.mesh), false)[0];
    if (hit) tapId(hit.object.userData.id);
  });
}


// 診断（?diag=1）: 画面の速さ。実機で、スクリーンショットを撮って共有してもらう
if (Q.has('diag')) {
  const el = document.getElementById('diag'); let last = performance.now(), n = 0, sum = 0, slow = 0, worst = 0, t0 = last;
  const tickDiag = (now) => {
    const dt = now - last; last = now;
    if (now - t0 > 1500) { n++; sum += dt; if (dt > 33.5) slow++; worst = Math.max(worst, dt); }   // 最初の 1.5 秒は、組み立ての時間なので数えない
    if (n && n % 20 === 0) el.textContent = `平均 ${(sum / n).toFixed(1)}ms / 33ms超 ${(slow / n * 100).toFixed(1)}% / 最悪 ${worst.toFixed(0)}ms\n立っている ${pieces.filter(p => p.open).length}/${pieces.length} ・ ずらし ${placeLog.filter(l => l.moved > 0).length} 替え ${placeLog.filter(l => l.moved < 0).length}\n${innerWidth}x${innerHeight}@${devicePixelRatio}`;
    requestAnimationFrame(tickDiag);
  };
  requestAnimationFrame(tickDiag);
}
if (EMBED) { for (const id of ['hud']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; } document.body.classList.add('embed'); }
H.start();
window.__map3d = { H, state, go, pieces, at, nodes, nodeState, NODE_S, placeLog, NODE_PTS, hideDepth, blocksNode, tapId, refresh };
post('ready');
