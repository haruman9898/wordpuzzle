#!/bin/bash
# アプリに入れるサイト用ファイルを www/ に集める（pages.yml の「Collect site files」と同じ中身）
set -e
cd "$(dirname "$0")/.."
rm -rf www && mkdir -p www
cp index.html style.css www/
cp -r js www/js
cp -r assets www/assets
echo "www/ ready: $(find www -type f | wc -l) files"
