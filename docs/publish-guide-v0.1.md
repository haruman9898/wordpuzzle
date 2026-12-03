# Alphasnap! 公開の手順 v0.1（投稿サイト用 ZIP）

方針: PLiCy を本命、itch.io を併載。GitHub Pages は、開発・直リンク用に残す（`docs/spec/decisions.md` の「公開方針 v0.1」）。

## 1. ZIP を作る

```
python3 tools/build_zip.py          # Web 版（ステージ1〜40）。dist/alphasnap-web-<版>.zip ができる
```
- 作る前に、`index.html` の `?v=` と `js/build.js` の `BUILD` が、そろっていること（そろっていなければ、止まる）。
- 自動で確認すること: `index.html` が ZIP の先頭／参照するファイル名が、大文字小文字まで、実在する／社内資料（docs・tests など）が入っていない／各サイトの上限内。
- Web 版は、エリア9・10 の絵を外している（容量のため。遊べない範囲）。全部入りは `--full`、アプリ版は `--edition app`（Web サイトには出さない）。
- 通しの確認（ZIP を、サブフォルダに展開して、遊ぶ）: `node tests/e2e/t26_zip_smoke.js`

## 2. itch.io（まず、非公開で試す）

1. itch.io に登録 → ダッシュボード → **Create new project**。
2. **Kind of project:** HTML。**Uploads:** ZIP を上げて、**This file will be played in the browser** にチェック。
3. **Embed options:** **Viewport dimensions** を縦長に（例: 幅 480 × 高さ 800）。**Mobile friendly** に、チェック（スマホで、全画面で開く）。**Fullscreen button** に、チェック。
4. **Visibility:** 最初は **Draft**（下書き）か **Restricted**（URL を知る人だけ）にして、スマホ・PC で、遊んで確認する。
5. **Pricing:** 「払いたい人だけ払える」にするなら、**No payments**（無料）か **Pay what you want**（最低 $0）を選ぶ。
6. 説明文・スクリーンショット・カバー画像（630×500）・ジャンル・タグを入れて、公開（**Public**）にする。

## 3. PLiCy（本命）

1. PLiCy（https://plicy.net/）に登録 → マイページ → ゲームの投稿。
2. 公式 FAQ（HTML5 ゲーム／AI 制作ゲーム）を、先に読む（投稿の手順・容量・回数の上限が書いてある）。ZIP は、`index.html` が一番上にある形。
3. 説明文・スクリーンショットを入れて、投稿。1日の投稿回数の上限（10回）に、気をつける。

## 4. 投稿後に、必ず確かめること

- スマホ（iPhone の Safari）で、タイトル → マップ → ステージ → ずかん → きせかえが、動くこと。
- 立体マップが出る（旧マップに、戻っていない）こと。
- **一度閉じて、開き直して**、進み具合が、残っているか（他のサイトの枠の中では、iPhone の Safari が、保存を消すことがある）。
- 音が出る（最初のタップのあとに）こと。

## 5. 更新するとき

1. 変更して、`BUILD` と `?v=` を、新しい値にそろえる。
2. `python3 tools/build_zip.py` → 新しい ZIP を、各サイトに、上書きアップロード。
3. GitHub Pages は、`main` へのマージで、自動で更新される。
