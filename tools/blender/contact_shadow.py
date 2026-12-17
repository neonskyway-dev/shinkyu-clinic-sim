"""
施術中の場面の画像の影を整える。

・立っている院長：床に落ちた長い影を取りのぞき、足もとに小さな丸い影を付け直す。
・横になった患者：画像に残った院長の影（ベッドより右）を消す。

Blender の影受け（shadow catcher）で描いた影は、光の向きによって長く伸び、
床板の筋まで拾って汚れて見えるため。人物そのもの（ほぼ不透明な部分）は残す。

  python contact_shadow.py director public/art/treat/director/*.webp   # 書き出し済みの画像に直接かける
  python contact_shadow.py patient public/art/treat/sato-misaki/*.webp
"""
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter


def replace_shadow(im: Image.Image) -> Image.Image:
    im = im.convert('RGBA')
    a = im.getchannel('A')
    # 人物＝ほぼ不透明な部分。輪郭のなめらかな縁（1px）も残す
    body = a.point(lambda v: 255 if v >= 235 else 0).filter(ImageFilter.MaxFilter(3))
    a = ImageChops.multiply(a, body)
    person = im.copy()
    person.putalpha(a)

    # 足もと：人物のいちばん下の 6% の幅に合わせた、ぼかした楕円
    box = body.getbbox()
    if not box:
        return person
    x0, y0, x1, y1 = box
    band = body.crop((x0, y1 - max(4, int((y1 - y0) * 0.06)), x1, y1)).getbbox()
    fx0, fx1 = (x0 + band[0], x0 + band[2]) if band else (x0, x1)
    cx, w = (fx0 + fx1) / 2, (fx1 - fx0) * 1.35 + 20
    h = w * 0.32
    cy = y1 - h * 0.30
    shadow = Image.new('L', im.size, 0)
    ImageDraw.Draw(shadow).ellipse((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), fill=110)
    shadow = shadow.filter(ImageFilter.GaussianBlur(h * 0.25))
    out = Image.new('RGBA', im.size, (60, 40, 24, 0))
    out.putalpha(shadow)
    out.alpha_composite(person)
    return out


def clear_beside_bed(im: Image.Image, margin: int = 6) -> Image.Image:
    """
    横になった患者の画像から、ベッドより右（院長の立つ側）の影を消す。
    患者の画像では院長を透明な切り抜きとして置いて描くが、院長の影だけは床に残ってしまうため。
    """
    im = im.convert('RGBA')
    body = im.getchannel('A').point(lambda v: 255 if v >= 235 else 0).getbbox()
    if not body:
        return im
    a = im.getchannel('A')
    ImageDraw.Draw(a).rectangle((body[2] + margin, 0, im.width, im.height), fill=0)
    im.putalpha(a)
    return im


if __name__ == '__main__':
    # 使い方: python contact_shadow.py director <files...> ／ python contact_shadow.py patient <files...>
    kind, files = sys.argv[1], sys.argv[2:]
    fix = replace_shadow if kind == 'director' else clear_beside_bed
    for f in files:
        fix(Image.open(f)).save(f, 'WEBP', quality=88, method=6, alpha_quality=90)
        print('ok', f)
