# E2E テスト（Playwright・ヘッドレス Chromium）

実際のマウス操作（ドラッグ）で、はめる・間違い・入れ替え・ヒント・コイン保存・保存不可・標準形モードを確認する。
手触り・振動・音の質は、このテストでは分からない（ユーザーの iPhone で確認する）。

```
python3 -m http.server 8123 &          # リポジトリのルートで
cd tests/e2e && for t in t1 t2 t3 t4_layout t5_haptics t6_resize t7_shop t8_contrast t9_stages456 t10_pics t11_perf t12_lab t13_lab_audio t14_reskin t15_stages7_12 t16_native_haptics t17_map t18_map3d; do OUT=/tmp node $t.js; done
```

- `t1` 1単語の通し / `t2` 間違い・入れ替え・ヒント・保存・標準形 / `t3` ステージ構造（タイマー・星・失敗・一時停止・世代のずれ・出題の範囲） / `t4_layout` パーツ置き場の重なり検査 / `t5_haptics` iPhone 風の環境で、振動の呼び出し（方式・場面・回数）を確認 / `t6_resize` 画面の大きさが変わっても、はめた分を引き継ぐ / `t7_shop` 着せ替えと `?dev=1` / `t8_contrast` 背景 × 文字の色 25 通りの読みやすさ / `t9_stages456` ステージ4〜6（お邪魔パーツ） / `t10_pics` 単語のイラストと図鑑 / `t11_perf` 描画の計測の記録 / `t12_lab` 軽量化と、性能の切り分けのスイッチ / `t13_lab_audio` 「最軽量」が、音・canvas・カードを本当に止めること / `t14_reskin` 残りのパーツの形を空いた枠に合わせる（オン・オフ・URL） / `t18_map3d` 立体マップの試作（読み込み・歩く・立ち上がる・畳む。ソフトウェア描画なので速さは見ない）/ `t17_map` ステージ選択マップ（歩く・吹き出し・鍵・エリア移動・位置の保存・◀ ▶）/ `t15_stages7_12` ステージ6〜12（lens 型の出題・お邪魔の上限・置き場の重なり・⭐のペース・図鑑206語）
- 手触り・振動・音の質は、このテストでは分からない（ユーザーの iPhone で確認する）。
