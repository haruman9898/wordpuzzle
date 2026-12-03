# wordpuzzle — アルファベット分解パズル

スマホブラウザ（縦画面）向けのカジュアルパズル。アルファベットを形のパーツに分解し、ドラッグで枠にはめて英単語を完成させる。企画・仕様・レビューは Muse、実装は Claude Code。

## 資料（正の順）
1. `docs/spec/decisions.md` — ユーザーの承認事項。仕様書より新しい場合はこちらを優先する
2. `docs/spec/spec-v0.1.md` — 実装仕様
3. `docs/spec/prototype-brief.md` — 試作指示書（範囲・定数・報告項目）
4. `docs/spec/parts-table-v0.6.md` — 全26文字の分解式
5. `docs/spec/concept-memo-v0.2.md` — 背景と決定の理由
6. `docs/letters-preview.html` — 承認済みの文字形状（線の太さ 12）

## 守ること
- 仕様の食い違いや、仕様にない追加は、勝手に決めずに報告する。仕様書の更新は Muse の担当。決定事項は `docs/spec/decisions.md` に追記する。
- 数値の調整から始めない。まず小さく作って触って確かめる（手触り確認版 → ステージ1〜3 の試作 → 調整）。
- 調整用の定数（制限時間、星の境界、BONUS_SECONDS、HINT_DELAY_SEC、SNAP_RADIUS、DRAG_OFFSET_Y、POOL_ORIENTATION）はコード冒頭にまとめる。
- ビルドツールを使わない静的な HTML/CSS/JS。音は Web Audio で合成（音声ファイルなし）。
- 振動が効かない環境でも、音と演出だけで成立させる。エラーにしない。
- `localStorage` の読み書きは try/catch で守る。

## ファイル構成
- `index.html` / `style.css` / `js/` — `config` 定数、`letters` 文字データ、`words` 全222語（カテゴリ別）、`stages` 全50ステージの定義（データ駆動の表 `TABLE`）・出題・星・進行の保存、`audio`、`haptics`、`fx` 演出（コイン・火花・揺れ）、`shop` 着せ替え（文字の色。背景の着せ替えは廃止）と、プレイ画面のエリア別の色の調整、`pics` 単語のイラスト（完成時に表示）、`book` 単語図鑑、`mapart` ステージ選択マップの絵（仮。コードで描いた SVG）、`map` ステージ選択マップ（主人公が道を歩く・エリア移動）、`game` 盤面（ドラッグ・吸着・はめる）、`flow` 画面遷移・タイマー、`dev` 開発メニュー
- `assets/images/words/` — Muse 作成の単語イラスト210枚（ペーパークラフト版）（透明な背景の WebP、256px、小文字の単語名）。基準の絵は `docs/art/anchor-cow.webp`。新しい絵は同じ画風・同じ形式で足し、新しい絵は、先に `python3 tools/clean_pics.py <入力> <出力>` で、余白の細い枠線や欠片を消し、`python3 tools/measure_pics.py` の出力を `js/pics.js` の `META` に貼る（絵の位置・大きさのそろえに使う）。公開用のファイル集め（`pages.yml`）に `assets` を含めること。
- 診断表示と開発メニューは、URL に `?dev=1` を付けた時だけ出る（保存される。`?dev=0` で消える）。製品版では不要。
- JS / CSS を変えたら、`index.html` の `?v=` と `js/build.js` の `BUILD`（例 `proto6-a`）を全部同じ新しい値に置き換える（iPhone のキャッシュ対策）。`js/build.js` には、エディション `EDITION` もある: `'web'`（Web 版。ステージ1〜40まで・全部無料）／`'app'`（アプリ版。全50ステージ、無料は25まで。`tools/build_www.sh` が、アプリ用に `'app'` にする）。テスト（`tests/e2e/lib.js`）は、既定で `'app'` として動かし、Web 版を試す時だけ `EDITION=web`。
- `tests/e2e/` — Playwright の動作確認（`README.md` 参照）。時間のかかる処理は、世代番号（`gen`）を確かめてから実行する。CSS アニメーションは、`transform` 属性を持つ要素にかけない（属性が上書きされる）。
- `.github/workflows/pages.yml` — `main` への push で GitHub Pages に公開（サイト用ファイルだけを集めて公開する）

## 検証の限界
- 手触り・振動・音の質は、ユーザーの iPhone（iOS 17.4 以降）でしか確認できない。ヘッドレス Chromium の FPS はスマホの FPS ではない。
- 実機の FPS は、公開版の診断表示をユーザーに読んでもらう。

## 進め方・運用
- Sonnet がメインでコードを書く。Haiku がリポジトリ内の検索・grep・diff のレビューを担当する。重要な判断は Opus（アドバイザー）。設定は `.claude/` にある。
- 開発ブランチは `claude/funny-franklin-znsfm4`。PR は、ユーザーから依頼があった時だけ作る。
- 公開は GitHub Pages。Settings → Pages → Source を「GitHub Actions」にする設定は、ユーザーがリポジトリ側で一度行う。

## プレイ画面の背景（エリア連動。UI 統一の段階1）
- ステージ番号からエリア（5ステージごと）を出し、`<html data-area="N">` で、背景を切り替える（`flow.startStage` → `WP.shop.setArea`）。背景は、上の帯・中央・下の帯の3枚（`assets/play/areaN-top|mid|bot.webp`（エリア1〜10）。Muse の1枚絵から `python3 tools/slice_play_bg.py <入力> assets/play [エリア番号...]` で切り出す。全10エリアぶん）。上下の帯は画面の端に固定し、中央を引き伸ばす。
- 文字の色（パーツの色）は、エリアの背景に合わせて、見えにくい時だけ、自動で調整する（`shop.js` の `AREA_BG` と `fitColor`）。上のバー・時間・コインは、クリーム色の紙ラベルに載せ、パーツには、薄い白い切り口（`.pedge`）を付ける。
- 今後の段階（単語カードのテープ・紙のトレイ → タイトル → ずかん → 製品版の整理）は、`docs/spec/decisions.md`。

## 立体マップ（`map3d/`）。ゲーム本体のマップ画面（`js/map.js`）に、iframe でつないである
- エリア1〜10（`AREAS_3D`）すべてが、立体マップ。**1つの iframe を、エリアごとに読み替える**（`?area=N`。メモリを 1 エリア分に抑えるため）。エリアの切り替え（ゲート・◀ ▶）は、暗転の間に読み込む。エリアの定義（飾りの名前・大きさ・配置、ゲート、色）は、`map3d/scene.js` の `AREA_DEFS`。今までの 2.5D マップ（SVG）は、**3D が使えない時のための予備**。**3D が使えない時（WebGL がない・`?map3d=0`・読み込み失敗や 40 秒たっても来ない時）は、自動で 2.5D マップに戻る**。
- 本体と立体マップは、`postMessage`（同じ場所のみ）でやり取りする。本体 → 立体: `refresh`（進み具合・主人公の位置・今クリアしたステージ）／`pause`／`tap`。立体 → 本体: `ready`・`start`・`arrived`・`gate`・`locked`・`error`。地図を離れる時は、`pause` で、描画を止める（`flow.showScreen`）。
- iframe は、タイトル画面の間に、裏で読み込む（約2.5秒後）。読み込みが終わるまでは、2.5D マップで遊べて、終わると、そっと切り替わる。
- ゲーム本体は、クラシックな `<script>`・ビルドなしのまま。立体マップだけ、`map3d/index.html`（別ページ）で、ES モジュール + import map を使う（three.js と papercraft を使うため）。
- `vendor/` — three.js（0.187.0）と papercraft（コミット `30e9aaf`）を、無加工で置いてある。**CDN は使わない**。出どころ・checksum・取り込んだ範囲は `vendor/VENDOR.md`。変えたら、ディレクトリ名の版を改める。`npx skills add` は使わない。
- `assets/map/areaN/` — Muse のマップ用カード絵（エリア N。WebP。ゲート・地面・飾り）と、地面の絵から取り出した道の中心線 `path.json`（`python3 tools/extract_road.py <地面の絵> <path.json>` で作る。エリア3は、色の範囲で別に取り出した。道が明るいクリーム色のエリア5・6・7・8は `python3 tools/extract_road_cream.py <地面の絵> <path.json> [確認用.png] [B/R G/R の下限 | rgb=R,G,B,許容差]`。エリア9・10は、通常の `extract_road.py`）。`assets/map/common/` — 全エリア共通（主人公4コマ・ます3種・星2種）。

## 投稿用 ZIP（`tools/build_zip.py`。手順は `docs/publish-guide-v0.1.md`）
- `python3 tools/build_zip.py` で、PLiCy・itch.io 用の ZIP（Web 版）が、`dist/` にできる（`dist/` は、コミットしない）。`index.html` と `build.js` の版が、そろっていないと、止まる。通しの確認は `tests/e2e/t26_zip_smoke.js`。
- 公開するファイルを増やしたら、`pages.yml` と `tools/build_zip.py`（`INCLUDE_DIRS`）と `tools/build_www.sh` の、3か所を、そろえる。

## セキュリティ（`docs/security-review-v0.1.md`）
- 外部へ通信しない（計測・広告・CDN・Cookie なし）。`index.html` と `map3d/index.html` に、Content-Security-Policy（自分のサイトだけ許可）を、`<meta>` で指定している。**スクリプトを HTML に直書きしない**（`js/build.js` のように、ファイルにする）。直書きが要る時は、CSP にハッシュを足す。外部の URL を足す時は、CSP の許可も、見直す。
- `postMessage` は、同じ場所（`location.origin`）の、自分の iframe／親だけを、受け付ける。
- 公開するファイルは `pages.yml` の「Collect site files」に書いたものだけ。

## アプリ化（Capacitor）
- `package.json` / `capacitor.config.json` / `tools/build_www.sh`（サイト用ファイルを `www/` に集める）/ `.github/workflows/ios.yml`（手動実行。クラウドの Mac で、署名なしのビルドが通るか確かめる）。`ios/` と `www/` は、コミットしない（CI で作る）。
- アプリの中では、振動に Capacitor の Haptics を使う（`js/haptics.js` の `native` 方式）。ブラウザ版は、変わらない。
- `appId` は仮（`com.example.wordpuzzle`）。App Store Connect の枠を作る時に、本物の ID に置き換える。
