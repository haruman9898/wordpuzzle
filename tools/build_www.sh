#!/bin/bash
# アプリに入れるサイト用ファイルを www/ に集める（pages.yml の「Collect site files」と同じ中身）
set -e
cd "$(dirname "$0")/.."
rm -rf www && mkdir -p www
cp index.html style.css www/
cp -r js www/js
cp -r assets www/assets
cp -r map3d www/map3d
cp -r vendor www/vendor
# アプリ版: エディションを 'app' にする（全50ステージ。無料は25まで、26〜は課金）。Web 版（pages.yml）は、'web'（ステージ40まで）のまま
sed -i.bak "s/EDITION:'web'/EDITION:'app'/" www/js/build.js && rm -f www/js/build.js.bak
grep -q "EDITION:'app'" www/js/build.js || { echo 'EDITION を app にできませんでした' >&2; exit 1; }
echo "www/ ready: $(find www -type f | wc -l) files"
