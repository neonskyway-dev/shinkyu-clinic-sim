"""ゲーム用フォント（M PLUS Rounded 1c）を、ゲームで使う文字だけに絞って woff2 にする。

文章を増やしたら、もう一度実行する（含まれない文字は、端末のフォントで表示される）。

  pip install fonttools brotli
  # https://github.com/google/fonts/tree/main/ofl/mplusrounded1c から TTF を取得して
  python tools/font/subset.py <TTFのあるフォルダ>
"""
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
WEIGHTS = {'Medium': 'game-500', 'ExtraBold': 'game-800'}

chars: set[str] = set()
for p in (ROOT / 'src').rglob('*'):
    if p.suffix in ('.ts', '.tsx', '.css'):
        chars |= set(p.read_text(encoding='utf-8'))
chars |= set((ROOT / 'index.html').read_text(encoding='utf-8'))
# 英数字・かな・全角記号・矢印・図形はすべて入れる（院名の入力などに備える）
for a, b in [(0x20, 0x7E), (0x3000, 0x30FF), (0xFF01, 0xFF5E), (0x2010, 0x2027), (0x2190, 0x2193), (0x25A0, 0x25FF), (0x2600, 0x266F)]:
    chars |= {chr(c) for c in range(a, b + 1)}
text = ''.join(sorted(c for c in chars if c.isprintable()))
tmp = ROOT / 'tools/font/.chars.txt'
tmp.write_text(text, encoding='utf-8')
for weight, name in WEIGHTS.items():
    out = ROOT / f'public/fonts/{name}.woff2'
    subprocess.run(['pyftsubset', str(SRC / f'MPLUSRounded1c-{weight}.ttf'), f'--text-file={tmp}',
                    '--flavor=woff2', f'--output-file={out}', '--layout-features=*'], check=True)
    print(out.name, out.stat().st_size // 1024, 'KB')
tmp.unlink()
print(len(text), 'chars')
