# vendor/ — 外部のコード（特定の版を、そのまま置いたもの）

CDN は使わない。取り込む前に、中身を確認した（外部への通信・`eval`・保存・Cookie・`WebSocket` を使う処理がないことを、検索で確認。2026-12-01）。

## three-0.187.0/
- 出どころ: npm `three@0.187.0`（`npm pack`）の `build/three.module.js` と `build/three.core.js`（無加工）。MIT。`LICENSE` を同梱。
- sha256: `three.module.js` = 104f5614…1aee341 / `three.core.js` = 613e370f…78578（完全な値は、下のファイル一覧の checksum を参照）。
- 容量: 約 2.1MB（minify していない。必要になったら、minify する）。

## papercraft-30e9aaf/
- 出どころ: https://github.com/xikhar/papercraft のコミット `30e9aaf`（papercraft 0.7.0、2026-11-28）。MIT。`LICENSE` を同梱。作者: Shikhar。
- 取り込んだ物: `harness.js`（`assets/templates/popup-3d/harness.js`）、`lib/paperkit-2d.js`・`lib/paperkit-3d.js`・`lib/paper-motion.js`・`lib/paper-sound.js`、`lights.json`。それ以外（スキルの指示書、`scripts/`、サンプル、ギャラリー画像）は、入れていない。
- **`npx skills add` は使っていない**（外部の指示書を、エージェントに読み込ませる経路になるため）。
- 手を入れていない。変える時は、このファイルに理由を書き、ディレクトリ名の版（`30e9aaf`）を改める（iPhone のキャッシュ対策）。

## checksum（sha256）
```
613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578  three-0.187.0/three.core.js
104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341  three-0.187.0/three.module.js
bc5973f8907c0cba2e685a24929ca5306b66a2188530eb1a8a1d6e2988c0cfdd  papercraft-30e9aaf/harness.js
84f18bbae23a47123f823d76fe6f58de1b83fd8dcece6477015fa03c95a0e6c6  papercraft-30e9aaf/lib/paper-motion.js
2a4250df384062c74b66c32dfc0b4e361035b6c6dddb6b8543d362231334087c  papercraft-30e9aaf/lib/paper-sound.js
877df515aa0a284d0af8c8b7b3f11bf778343732e00d921b5f7deb6fddd98bf1  papercraft-30e9aaf/lib/paperkit-2d.js
62c4d63a053b888cf5b2c343007b3eb13614e976da719ff7fca74e34d243e9a0  papercraft-30e9aaf/lib/paperkit-3d.js
```
