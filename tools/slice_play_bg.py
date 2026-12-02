#!/usr/bin/env python3
"""プレイ画面の背景（Muse の1枚絵 1179×2280）を、上の帯・中央・下の帯に切り分ける。
画面の高さが機種で違っても、上下の飾りが切れないように、上下の帯は、画面の端に固定し、中央を引き伸ばして使う。
使い方:  python3 tools/slice_play_bg.py <入力フォルダ（play-bg-areaN.webp）> <出力フォルダ（assets/play）> [エリア番号 ...]（省略すると 1〜4）
出力: areaN-top.webp / areaN-mid.webp / areaN-bot.webp と、areaN の代表色（中央の上と下の平均色）を、標準出力に出す。"""
import os, sys
from PIL import Image
import numpy as np

BAND = 0.22        # 上下の帯の高さ（絵全体に対する割合）。飾りは、約12%以内だが、左右の端の葉などが、深く入るので、余裕を取る

def main():
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    areas = [int(x) for x in sys.argv[3:]] or [1, 2, 3, 4]
    for a in areas:
        im = Image.open(os.path.join(src, 'play-bg-area%d.webp' % a)).convert('RGB')
        W, H = im.size
        t, b = int(H * BAND), int(H * (1 - BAND))
        im.crop((0, 0, W, t)).save(os.path.join(dst, 'area%d-top.webp' % a), 'WEBP', quality=86, method=6)
        im.crop((0, t, W, b)).resize((W // 2, (b - t) // 4), Image.LANCZOS).save(os.path.join(dst, 'area%d-mid.webp' % a), 'WEBP', quality=86, method=6)   # 中央は、無地に近く、引き伸ばすので、小さくてよい
        im.crop((0, b, W, H)).save(os.path.join(dst, 'area%d-bot.webp' % a), 'WEBP', quality=86, method=6)
        arr = np.asarray(im).astype(float)
        c1 = arr[int(H * 0.30):int(H * 0.38), int(W * 0.25):int(W * 0.75)].reshape(-1, 3).mean(0)
        c2 = arr[int(H * 0.62):int(H * 0.70), int(W * 0.25):int(W * 0.75)].reshape(-1, 3).mean(0)
        print(a, '#%02x%02x%02x' % tuple(int(v) for v in c1), '#%02x%02x%02x' % tuple(int(v) for v in c2))

if __name__ == '__main__':
    main()
