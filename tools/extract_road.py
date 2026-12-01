#!/usr/bin/env python3
"""地面の絵（ground-areaN.webp）から、道の中心線を取り出して、path.json を出す。
使い方:  python3 tools/extract_road.py <地面の絵> <出力する path.json> [<確認用の画像.png>]
やり方: 絵を縮小して、色を 8 つのまとまりに分け、「絵の上の端と下の端の両方に届く、いちばん大きな、つながった塊」を道とみなす。
        行ごとに、道の中心と幅を出し、中心をなめらかにする。出力:
        { w, h, center: [[u, v], ...]（0〜1。上から下）, halfWidth（道の半分の幅。横幅に対する割合）, edge: 左右の端の平均色（地面の外側の色）}"""
import json, sys
from collections import deque
import numpy as np
from PIL import Image


def kmeans(px, k=8, iters=12, seed=3):
    rng = np.random.default_rng(seed)
    c = px[rng.choice(len(px), k, replace=False)].astype(float)
    for _ in range(iters):
        d = ((px[:, None, :] - c[None]) ** 2).sum(-1)
        lab = d.argmin(1)
        for i in range(k):
            m = lab == i
            if m.any():
                c[i] = px[m].mean(0)
    return lab, c


def components(mask):
    h, w = mask.shape
    seen = np.zeros_like(mask, bool)
    out = []
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = True; pts = []
                while q:
                    cy, cx = q.popleft(); pts.append((cy, cx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True; q.append((ny, nx))
                out.append(pts)
    return out


def main():
    src, dst = sys.argv[1], sys.argv[2]
    prev = sys.argv[3] if len(sys.argv) > 3 else None
    im = Image.open(src).convert('RGB')
    W, H = im.size
    sw, sh = 196, int(round(196 * H / W))
    small = np.asarray(im.resize((sw, sh), Image.LANCZOS)).astype(float)
    lab, cent = kmeans(small.reshape(-1, 3), k=10)
    lab = lab.reshape(sh, sw)
    # 道の色は、紙の濃淡で、いくつかのまとまりに分かれる。そこで、「大きな塊が、絵の上下に長く伸びている」色のまとまりを選び、
    # 近い色（明るさ・色みが近い）のまとまりを、合わせる。合わせた全体のうち、上下の端に届く、いちばん大きな塊を、道とする。
    def comps_of(m):
        return components(m)
    cand = []
    for i in range(len(cent)):
        cs = comps_of(lab == i)
        if not cs:
            continue
        big = max(cs, key=len)
        ys = [p[0] for p in big]
        cand.append((i, len(big), max(ys) - min(ys)))
    seed = max(cand, key=lambda c: c[1] * (c[2] / sh))[0]          # 大きく、縦に長い塊の色
    group = [i for i in range(len(cent)) if np.abs(cent[i] - cent[seed]).max() < 20]   # 近い色のまとまり
    merged = np.isin(lab, group)
    best = None
    for comp in components(merged):
        ys = [p[0] for p in comp]
        if min(ys) <= 3 and max(ys) >= sh - 4:
            if best is None or len(comp) > len(best):
                best = comp
    if best is None:                                              # 上下に届く塊がなくても、色の合計から、経路を探す
        best = [tuple(p) for p in np.argwhere(merged)]
    # 道の中心は、行ごとの、道の色の窓（道の幅ぶん）の当てはまり（中が多く、すぐ外が少ない）を、下から上へ、
    # なめらかにつながる経路（動的計画法）で選ぶ。雲や、似た色の隣の紙が、くっついていても、ずれにくい。
    M = np.zeros((sh, sw), float)
    for y, x in best:
        M[y, x] = 1.0
    M = np.maximum(M, merged.astype(float) * 0.6)                 # 道に近い色は、弱く加点する
    hw = int(round(np.median([len(np.where(M[y] >= 1)[0]) for y in range(sh) if (M[y] >= 1).any()]) / 2))
    hw = max(10, min(hw, 34))
    csum = np.concatenate([np.zeros((sh, 1)), np.cumsum(M, axis=1)], axis=1)
    def win(y, x0, x1):                                           # [x0, x1) の合計
        x0 = np.clip(x0, 0, sw); x1 = np.clip(x1, 0, sw)
        return csum[y, x1] - csum[y, x0]
    xs_all = np.arange(sw)
    score = np.full((sh, sw), -1e9)
    for y in range(sh):
        inside = win(y, xs_all - hw, xs_all + hw)
        outside = win(y, xs_all - hw - 8, xs_all - hw) + win(y, xs_all + hw, xs_all + hw + 8)
        sc = inside - 1.2 * outside
        sc[:hw] = -1e9; sc[sw - hw:] = -1e9
        score[y] = sc
    dp = score.copy(); back = np.zeros((sh, sw), int)
    jump = np.arange(-6, 7)
    for y in range(1, sh):
        cand = np.full((len(jump), sw), -1e18)
        for j, d in enumerate(jump):
            shifted = np.roll(dp[y - 1], d)
            cand[j] = shifted - 0.5 * abs(d)
            if d > 0: cand[j, :d] = -1e18
            elif d < 0: cand[j, d:] = -1e18
        k = cand.argmax(0)
        dp[y] = score[y] + cand[k, xs_all]
        back[y] = xs_all - jump[k]
    x = int(dp[-1].argmax()); path = [x]
    for y in range(sh - 1, 0, -1):
        x = int(back[y, x]); path.append(x)
    path = path[::-1]
    # 経路の近くの、道の画素の平均で、中心を寄せ直す（経路が、道の端に寄っても、真ん中に戻す）
    core = (M >= 1.0)
    refined = []
    for y, c in enumerate(path):
        lo, hi = int(max(0, c - 1.3 * hw)), int(min(sw, c + 1.3 * hw))
        xs = np.where(core[y, lo:hi])[0]
        refined.append(lo + xs.mean() if len(xs) > 0.5 * hw else c)
    k = 3
    cx = np.convolve(np.pad(np.array(refined, float), (k, k), mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), mode='valid')
    center = [[round(float((x + 0.5) / sw), 4), round(float((y + 0.5) / sh), 4)] for y, x in enumerate(cx)]
    half = float(hw / sw)
    full = np.asarray(im).astype(float)
    edge = np.concatenate([full[:, :40].reshape(-1, 3), full[:, -40:].reshape(-1, 3)]).mean(0)
    json.dump({'w': W, 'h': H, 'center': center, 'halfWidth': round(half, 4), 'edge': '#%02x%02x%02x' % tuple(int(v) for v in edge)}, open(dst, 'w'))
    print('rows', len(center), 'halfWidth', round(half, 4), 'edge', '#%02x%02x%02x' % tuple(int(v) for v in edge), 'road px', len(best))
    if prev:
        o = np.asarray(im.resize((sw * 2, sh * 2))).copy()
        for u, v in center:
            x, y = int(u * sw * 2), int(v * sh * 2)
            o[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = (255, 0, 255)
        Image.fromarray(o).save(prev)


if __name__ == '__main__':
    main()
