// 立体マップ 試作（エリア1）。papercraft の harness の上に、Muse の絵（地面・飾り・主人公）を載せる。
// 主人公が道を進むと、少し先までの飾りが、ヒンジで立ち上がる。戻ると、畳まれる。
import { createHarness } from 'papercraft/harness.js';
import { imageCard, paperMaterial } from 'papercraft/lib/paperkit-3d.js';

const Q = new URLSearchParams(location.search);
const BASE = '../assets/map/area1/';
const GX = 12, GZ = 23.2;                                  // 地面の絵を貼る範囲（世界の座標。x: -12〜12 / z: -23.2〜23.2）
const GROUND = '#b9cfa0';                                  // 絵の外側の地面の色（絵の端の緑に合わせる）
const AHEAD = Number(Q.get('ahead') || 0.3);
const DOWN = Q.get('dir') === 'down';                     // ?dir=down: 画面の上から下へ進む（比較用。既定は、下から上）
const PITCH = Number(Q.get('pitch') || 40), DIST = Number(Q.get('dist') || 56), LEAD = Number(Q.get('lead') || 0.07);   // カメラの角度・距離、主人公より先を見る量               // 主人公の、どれだけ先まで立っているか（道の全長に対する割合）

const loadImg = (name) => new Promise((res, rej) => { const i = new Image(); i.onload = () => i.decode().then(() => res(i), () => res(i)); i.onerror = () => rej(new Error('load ' + name)); i.src = BASE + name; });
const path = await (await fetch(BASE + 'path.json')).json();
const NAMES = ['ground-area1.webp', 'hero-stand.webp', 'hero-walk1.webp', 'hero-walk2.webp', 'hero-cheer.webp', 'gate-area1.webp',
  'house-a.webp', 'house-b.webp', 'house-c.webp', 'tree.webp', 'apple-tree.webp', 'pine-tree.webp', 'bush.webp', 'hedge.webp', 'flowers.webp', 'tulips.webp', 'sunflowers.webp',
  'fence.webp', 'lamp.webp', 'sign.webp', 'postbox.webp', 'bench.webp', 'well.webp', 'fountain.webp', 'brick-building.webp'];
const IMG = {};
await Promise.all(NAMES.map(async (n) => { IMG[n.replace('.webp', '')] = await loadImg(n); }));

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
const NODE_S = [0.12, 0.31, 0.5, 0.69, 0.88];              // ます1〜4 と、ゲート（5）の、道の上の位置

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
const pieces = [];                                         // { h, s }（s = 道の上のどのあたりに立っているか）
function piece(name, height, s, side, off = 0, extra = {}) {
  const p = at(s), len = Math.hypot(p.dx, p.dz) || 1, nx = -p.dz / len, nz = p.dx / len;            // 道に直角の向き
  const d = side * (roadHalf + 0.6 + off) ;
  const img = IMG[name], card = imageCard(img, { height, paper: H.paper, rim: 0.0, ...extra });
  const h = H.popup(null, null, { node: card, x: p.x + nx * d, z: p.z + nz * d, height });
  pieces.push({ h, s, open: false });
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
for (const [n, hh, s, side, off] of LAYOUT) piece(n, hh, s, side, off);
// ゲート（道をまたぐ）。入口の穴を、主人公が通る
const gp = at(NODE_S[4] + 0.045);
{ const card = imageCard(IMG['gate-area1'], { height: 8.2, paper: H.paper }); const h = H.popup(null, null, { node: card, x: gp.x, z: gp.z, height: 8.2 }); pieces.push({ h, s: NODE_S[4] - 0.03, open: false }); }

// ---- 主人公（カード4枚を重ねておき、1枚だけ見せる。向きは左右反転） ----
const HERO_H = 3.3;
const hero = new THREE.Group(); scene_add(hero);
function scene_add(o) { H.scene.add(o); }
const heroCards = {};
for (const k of ['stand', 'walk1', 'walk2', 'cheer']) {
  const img = IMG['hero-' + k], card = imageCard(img, { height: HERO_H * (img.naturalHeight / 512), paper: H.paper });
  card.visible = false; hero.add(card); heroCards[k] = card;
}
const state = { s: NODE_S[0], goal: NODE_S[0], stage: 1, facing: 1, walking: false, t: 0, folded: false };
function showHero(k) { for (const n in heroCards) heroCards[n].visible = n === k; }
showHero('stand');

// ---- 動かす ----
const SPEED = 0.115;                                       // 道の全長に対する割合/秒
let lastFold = -1;
H.onStep((time, dt) => {
  const diff = state.goal - state.s, dir = Math.sign(diff);
  state.walking = Math.abs(diff) > 1e-4;
  if (state.walking) {
    const v = Math.min(Math.abs(diff), SPEED * dt * (0.35 + Math.min(1, Math.abs(diff) * 14)));
    state.s += dir * v;
    const p = at(state.s); if (Math.abs(p.dx) > 0.001) state.facing = p.dx < 0 ? 1 : -1;
  }
  state.t += dt;
  const p = at(state.s), hop = state.walking ? Math.abs(Math.sin(state.t * 11)) * 0.22 : 0;
  hero.position.set(p.x, hop, p.z); hero.scale.x = state.facing;
  showHero(state.walking ? (Math.sin(state.t * 11) > 0 ? 'walk1' : 'walk2') : (state.cheer > 0 ? 'cheer' : 'stand'));
  if (state.cheer > 0) state.cheer -= dt;
  // 立ち上がり／畳み: 主人公の少し先までが立つ
  const lim = state.s + AHEAD;
  for (const q of pieces) {
    const want = !state.folded && q.s <= lim;
    if (want !== q.open) { q.open = want; q.h.set(want ? 1 : 0, Math.abs(q.s - state.s) * 0.35); }
  }
  if (!state.walking && lastFold !== 0 && Math.abs(state.goal - NODE_S[state.stage - 1]) < 1e-3 && state.stageShown !== state.stage) { state.stageShown = state.stage; state.cheer = 0.9; document.getElementById('stg').textContent = 'ステージ ' + state.stage; }
});

// ---- カメラ: 主人公を、少し先を見ながら、なめらかに追う ----
const cam = { x: 0, z: 0, init: false };
H.setCameraController((time, dt, ctx) => {
  const p = at(state.s), q = at(state.s + LEAD), k = 1 - Math.exp(-dt * 2.6);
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
function go(n) { state.stage = Math.max(1, Math.min(5, n)); state.goal = NODE_S[state.stage - 1]; state.stageShown = -1; }
document.getElementById('bGo').addEventListener('click', () => go(state.stage + 1));
document.getElementById('bBack').addEventListener('click', () => go(state.stage - 1));
document.getElementById('bFold').addEventListener('click', () => { state.folded = !state.folded; });


// 診断（?diag=1）: 画面の速さ。実機で、スクリーンショットを撮って共有してもらう
if (Q.has('diag')) {
  const el = document.getElementById('diag'); let last = performance.now(), n = 0, sum = 0, slow = 0, worst = 0, t0 = last;
  const tickDiag = (now) => {
    const dt = now - last; last = now;
    if (now - t0 > 1500) { n++; sum += dt; if (dt > 33.5) slow++; worst = Math.max(worst, dt); }   // 最初の 1.5 秒は、組み立ての時間なので数えない
    if (n && n % 20 === 0) el.textContent = `平均 ${(sum / n).toFixed(1)}ms / 33ms超 ${(slow / n * 100).toFixed(1)}% / 最悪 ${worst.toFixed(0)}ms\n立っている ${pieces.filter(p => p.open).length}/${pieces.length} ・ ${innerWidth}x${innerHeight}@${devicePixelRatio}`;
    requestAnimationFrame(tickDiag);
  };
  requestAnimationFrame(tickDiag);
}
H.start();
window.__map3d = { H, state, go, pieces, at };
