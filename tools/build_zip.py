#!/usr/bin/env python3
"""投稿サイト（PLiCy・itch.io など）に出す ZIP を作る。ZIP の一番上に index.html がある形（どちらのサイトも、これが条件）。
使い方:  python3 tools/build_zip.py [--edition web|app] [--full] [--out dist]
  --edition  web（既定。ステージ1〜40）/ app（全50ステージ）。js/build.js の EDITION を、ZIP の中だけ、書き換える（元のファイルは、そのまま）
  --full     Web 版でも、遊べない範囲（エリア9・10）の絵まで入れる。既定は、外して、軽くする（守る目的ではなく、容量のため）
出力: <out>/alphasnap-<edition>-<版>.zip と、中身の一覧・確認結果を、標準出力に出す。
確認すること: index.html が先頭にある／ファイル名が、大文字小文字まで、参照と合う／社内資料（docs・tests・.claude など）が入っていない／
              容量とファイル数が、各サイトの上限に収まる（PLiCy: index.html 500KB 未満・2GB まで。itch.io: 展開後 500MB・1000 ファイル以下）。"""
import argparse, os, re, sys, zipfile, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INCLUDE_FILES = ['index.html', 'style.css']
INCLUDE_DIRS = ['js', 'assets', 'map3d', 'vendor']          # pages.yml の「Collect site files」と同じ
FORBIDDEN = ('docs/', 'tests/', 'tools/', '.claude/', '.github/', 'node_modules/', 'ios/', 'www/', 'package.json', 'capacitor.config.json')
LIMITS = {'plicy_index_kb': 500, 'itch_files': 1000, 'itch_mb': 500}

def collect(full, edition):
    out = []
    for f in INCLUDE_FILES: out.append(f)
    for d in INCLUDE_DIRS:
        for base, dirs, files in os.walk(os.path.join(ROOT, d)):
            dirs.sort()
            for f in sorted(files):
                if f.startswith('.') or f.endswith(('.bak', '.map')): continue
                out.append(os.path.relpath(os.path.join(base, f), ROOT).replace(os.sep, '/'))
    if edition == 'web' and not full:                          # Web 版（ステージ40まで）で使わない、エリア9・10 の絵は、外す
        out = [p for p in out if not re.match(r'assets/map/area(9|10)/', p) and not re.match(r'assets/play/area(9|10)-', p)]
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--edition', choices=['web', 'app'], default='web')
    ap.add_argument('--full', action='store_true')
    ap.add_argument('--out', default='dist')
    a = ap.parse_args()
    build_js = open(os.path.join(ROOT, 'js/build.js'), encoding='utf-8').read()
    m = re.search(r"BUILD:'([^']+)'", build_js)
    if not m: sys.exit('js/build.js の BUILD が読めません')
    build = m.group(1)
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    vs = set(re.findall(r'\?v=([\w.-]+)', html))
    if vs != {build}: sys.exit('index.html の ?v= (%s) と build.js の BUILD (%s) が、そろっていません' % (sorted(vs), build))
    files = collect(a.full, a.edition)
    problems = []
    for p in files:
        if any(p == x or p.startswith(x) for x in FORBIDDEN): problems.append('入れてはいけないファイル: ' + p)
    # 参照の確認: index.html・style.css・js の中の「assets/...」「js/...」を、実在する名前（大文字小文字まで）と、照らす
    names = set(files)
    allfiles = set(collect(True, 'app'))
    refs = set()
    for p in ['index.html', 'style.css'] + [x for x in files if x.startswith('js/') and x.endswith('.js')]:
        txt = open(os.path.join(ROOT, p), encoding='utf-8').read()
        for r in re.findall(r"(?:assets|js)/[A-Za-z0-9_./-]+\.(?:webp|png|js|json|css)", txt): refs.add(r)
    for r in sorted(refs):
        if r not in allfiles and not re.search(r'[-_/]$', r): problems.append('参照先がない（大文字小文字も確認）: ' + r)
    out_dir = os.path.join(ROOT, a.out); os.makedirs(out_dir, exist_ok=True)
    zpath = os.path.join(out_dir, 'alphasnap-%s-%s.zip' % (a.edition, build))
    total = 0
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in files:                                        # index.html が、先頭
            data = open(os.path.join(ROOT, p), 'rb').read()
            if p == 'js/build.js':
                s = data.decode('utf-8')
                s2 = re.sub(r"EDITION:'(web|app)'", "EDITION:'%s'" % a.edition, s)
                if "EDITION:'%s'" % a.edition not in s2: problems.append('build.js の EDITION を書き換えられません')
                data = s2.encode('utf-8')
            total += len(data)
            zi = zipfile.ZipInfo(p, date_time=(2026, 1, 1, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
            z.writestr(zi, data)
    idx_kb = len(open(os.path.join(ROOT, 'index.html'), 'rb').read()) / 1024
    if idx_kb >= LIMITS['plicy_index_kb']: problems.append('index.html が %.0fKB（PLiCy は 500KB 未満）' % idx_kb)
    if len(files) > LIMITS['itch_files']: problems.append('ファイル数 %d（itch.io は 1000 以下）' % len(files))
    if total / 1048576 > LIMITS['itch_mb']: problems.append('展開後 %.0fMB（itch.io は 500MB まで）' % (total / 1048576))
    names_in = zipfile.ZipFile(zpath).namelist()
    if names_in[0] != 'index.html': problems.append('index.html が先頭ではない')
    sha = hashlib.sha256(open(zpath, 'rb').read()).hexdigest()[:16]
    print('ZIP: %s' % os.path.relpath(zpath, ROOT))
    print('エディション: %s%s / 版: %s' % (a.edition, '（全部入り）' if a.full else '', build))
    print('ファイル数: %d / 展開後: %.1fMB / ZIP: %.1fMB / index.html: %.1fKB / sha256: %s' % (len(files), total / 1048576, os.path.getsize(zpath) / 1048576, idx_kb, sha))
    if problems:
        print('--- 問題 ---'); [print('  ' + x) for x in problems]; sys.exit(1)
    print('確認: OK（index.html が先頭・参照のファイル名が一致・社内資料なし・各サイトの上限内）')

if __name__ == '__main__':
    main()
