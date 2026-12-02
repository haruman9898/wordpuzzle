#!/usr/bin/env python3
"""地面の絵から、道の中心線を取り出す（道が、明るいクリーム色で、周りの色と、はっきり違う絵用。エリア5・6）。
使い方:  python3 tools/extract_road_cream.py <地面の絵> <出力する path.json> [<確認用の画像.png>] [B/R の下限 G/R の下限 | rgb=R,G,B,許容差]
        （rgb=... を付けると、その色に近い画素を道とする。白や灰色の道・色の比では分けられない時用。エリア7・8）
やり方: 「青 ÷ 赤」と「緑 ÷ 赤」が大きい（= 白っぽい・クリーム色）画素を道とみなし、細い部分（枠線・小さな葉）を削り、
        上下の端に届く、いちばん大きな塊を、道とする。行ごとの中心と幅から、path.json（extract_road.py と同じ形）を出す。"""
import json, sys
import numpy as np
from PIL import Image
from collections import deque

def erode(m, r):
    out = m.copy()
    for d in range(1, r + 1):
        out[:, d:] &= m[:, :-d]; out[:, :-d] &= m[:, d:]; out[d:, :] &= m[:-d, :]; out[:-d, :] &= m[d:, :]
    return out

def dilate(m, r):
    out = m.copy()
    for d in range(1, r + 1):
        out[:, d:] |= m[:, :-d]; out[:, :-d] |= m[:, d:]; out[d:, :] |= m[:-d, :]; out[:-d, :] |= m[d:, :]
    return out

def largest_spanning(mask):
    h, w = mask.shape; seen = np.zeros_like(mask, bool); best = None
    for y0 in range(h):
        for x0 in np.where(mask[y0] & ~seen[y0])[0]:
            if seen[y0, x0]: continue
            q = deque([(y0, x0)]); seen[y0, x0] = True; pts = []
            while q:
                y, x = q.popleft(); pts.append((y, x))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True; q.append((ny, nx))
            ys = [p[0] for p in pts]
            if min(ys) <= 3 and max(ys) >= h - 4 and (best is None or len(pts) > len(best)): best = pts
    return best

def main():
    src, dst = sys.argv[1], sys.argv[2]
    rgb = [a for a in sys.argv[3:] if a.startswith('rgb=')]
    rest = [a for a in sys.argv[3:] if not a.startswith('rgb=')]
    prev = rest[0] if rest and not rest[0].replace('.', '').isdigit() else None
    nums = [float(a) for a in rest if a.replace('.', '').isdigit()]
    br, gr = (nums + [0.64, 0.82])[:2]
    im = Image.open(src).convert('RGB'); W, H = im.size
    sw, sh = 196, int(round(196 * H / W))
    a = np.asarray(im.resize((sw, sh), Image.LANCZOS)).astype(float)
    R = np.maximum(a[..., 0], 1)
    if rgb:
        r, g, b_, tol = [float(v) for v in rgb[0][4:].split(',')]
        m = np.sqrt((a[..., 0] - r) ** 2 + (a[..., 1] - g) ** 2 + (a[..., 2] - b_) ** 2) < tol
    else:
        m = (a[..., 2] / R > br) & (a[..., 1] / R > gr) & (a[..., 0] > 200)
    m = dilate(erode(m, 2), 2)                                   # 細い部分を削る
    comp = largest_spanning(m)
    if comp is None: sys.exit('道が見つかりません（しきい値を変えてください）')
    road = np.zeros_like(m)
    for y, x in comp: road[y, x] = True
    cen, wid = [], []
    for y in range(sh):
        xs = np.where(road[y])[0]
        if len(xs): cen.append(xs.mean()); wid.append(len(xs))
        else: cen.append(cen[-1] if cen else sw / 2); wid.append(0)
    k = 4
    cx = np.convolve(np.pad(np.array(cen, float), (k, k), mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), mode='valid')
    half = float(np.median([w for w in wid if w]) / 2 / sw)
    center = [[round(float((x + 0.5) / sw), 4), round(float((y + 0.5) / sh), 4)] for y, x in enumerate(cx)]
    full = np.asarray(im).astype(float)
    edge = np.concatenate([full[:, :40].reshape(-1, 3), full[:, -40:].reshape(-1, 3)]).mean(0)
    json.dump({'w': W, 'h': H, 'center': center, 'halfWidth': round(half, 4), 'edge': '#%02x%02x%02x' % tuple(int(v) for v in edge)}, open(dst, 'w'))
    print('rows', len(center), 'halfWidth', round(half, 4), 'road px', len(comp))
    if prev:
        o = np.asarray(im.resize((sw * 2, sh * 2))).copy()
        mm = np.kron(road, np.ones((2, 2), bool)); o[mm] = (o[mm] * 0.6 + np.array([0, 90, 255]) * 0.4).astype(np.uint8)
        for u, v in center:
            x, y = int(u * sw * 2), int(v * sh * 2); o[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = (255, 0, 255)
        Image.fromarray(o).save(prev)

if __name__ == '__main__':
    main()
