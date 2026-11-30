#!/usr/bin/env python3
"""絵の余白に残った、細い枠線や隣の絵の欠片を消す（絵の本体は触らない）。
使い方:  python3 tools/clean_pics.py <入力フォルダ> <出力フォルダ>
消すもの（どちらも、本体から離れた小さな塊）:
  1. 細くて長い線（太さ 3px 以下、長さ 40px 以上）
  2. 画像の端の帯（24px）にある、平たい欠片（高さか幅が 10px 以下、面積が本体の 4% 未満）
  3. 画像の端から端まで届く、すかすかの輪（四角い枠線の残り）
消した塊の一覧を出すので、目で確かめること。"""
import os, sys
import numpy as np
from collections import deque
from PIL import Image

THR = 8     # この透明度より濃いものを「ある」とみなす（細い線は薄いので低めに）

def components(m):
    h, w = m.shape
    seen = np.zeros_like(m, bool)
    out = []
    for y in range(h):
        for x in range(w):
            if m[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = True; pts = []
                while q:
                    cy, cx = q.popleft(); pts.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not seen[ny, nx]:
                                seen[ny, nx] = True; q.append((ny, nx))
                out.append(pts)
    return out

def clean(path_in, path_out):
    im = Image.open(path_in).convert('RGBA')
    a = np.array(im)
    m = a[..., 3] > THR
    comps = components(m)
    removed = []
    if len(comps) > 1:
        big = max(len(c) for c in comps)
        for c in comps:
            if len(c) == big:
                continue
            ys = [p[0] for p in c]; xs = [p[1] for p in c]
            y0, y1, x0, x1 = min(ys), max(ys), min(xs), max(xs)
            hh, ww = y1 - y0 + 1, x1 - x0 + 1
            thin_line = (min(hh, ww) <= 3 and max(hh, ww) >= 40)
            at_edge = (y0 <= 24 or y1 >= 231 or x0 <= 24 or x1 >= 231)
            flat_edge = at_edge and min(hh, ww) <= 10 and len(c) < 0.04 * big
            # 枠: 画像の端から端まで届く、すかすかの輪（四角い枠線の残り）
            spans = (x0 <= 24 and x1 >= 231) or (y0 <= 24 and y1 >= 231)
            frame = spans and len(c) < 0.25 * hh * ww and len(c) < 0.5 * big
            if thin_line or flat_edge or frame:
                for (y, x) in c:
                    a[y, x, 3] = 0
                removed.append((len(c), x0, y0, x1, y1))
    if removed:   # 変えた絵だけ、保存し直す（変えない絵は、元のファイルをそのまま使う。再圧縮で劣化させない）
        Image.fromarray(a).save(path_out, 'WEBP', quality=93, alpha_quality=100, method=6)
    else:
        import shutil; shutil.copyfile(path_in, path_out)
    return removed

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    n = 0
    for f in sorted(os.listdir(src)):
        if not f.endswith('.webp') or f == 'anchor-cow.webp':
            continue
        r = clean(os.path.join(src, f), os.path.join(dst, f))
        if r:
            n += 1
            print(f[:-5], r)
    print('cleaned images:', n)
