"""院内の絵を Blender で描く。  python render_room.py -- <出力先> [--layout <レイアウトJSON>] [--name <名前>]

出力：<名前>.png（部屋と、床に敷くもの）／<名前>.json（座標の変換と、家具ごとの画像の位置）／
      props/<名前>/<家具ID>.png（家具ごとの画像。背景は透明で、床に落ちる影つき）
家具を1つずつ別の画像にするのは、ゲーム側で「奥にいる人は家具に隠れる」を正しく描くため。"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from common import *

root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
out = sys.argv[sys.argv.index('--') + 1]
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
NAME = arg('--name', 'tenant')
layout = json.load(open(arg('--layout', os.path.join(root, 'src/data/layouts/tenant.json'))))
STYLE = layout.get('style', {})
R = layout['room']
W, D, H = R['w'], R['d'], R['wallH']
PPU = layout['pxPerUnit']
E = math.radians(layout['elevationDeg'])

IMG_W = int(W * PPU)
# 奥行き D の床と壁の高さ H が収まる縦幅
IMG_H = int((D * math.sin(E) + H * math.cos(E) + 1.2 * math.sin(E)) * PPU)

scene = reset_scene()
setup_render(scene, samples=64, transparent=False)
add_lights(scene, sun_energy=2.4, ambient=1.0)

floor_m = make_material('floor', STYLE.get('floor', '#d9bd92'), 0.55)
floor2 = make_material('floor2', STYLE.get('floor2', '#cfb085'), 0.55)
wall_m = make_material('wall', STYLE.get('wall', '#f5eee0'), 0.9)
wall_low = make_material('walllow', STYLE.get('wallLow', '#e4d5b8'), 0.9)
trim = make_material('trim', '#b98e5c', 0.5)

# 床：板張り
plank = 0.5
for i in range(int(W / plank)):
    box(f'fl{i}', (i * plank + plank / 2, (D - 1.2) / 2, -0.03), (plank - 0.012, D + 1.2, 0.06), floor_m if i % 2 == 0 else floor2)
# 奥の壁・巾木・腰壁
box('wall', (W / 2, D + 0.1, H / 2), (W + 0.4, 0.2, H), wall_m)
box('wainscot', (W / 2, D - 0.01, 0.55), (W, 0.04, 1.1), wall_low)
box('rail', (W / 2, D - 0.03, 1.1), (W, 0.07, 0.05), trim)
box('base', (W / 2, D - 0.02, 0.06), (W, 0.05, 0.12), trim)
# 左右の壁（カメラ側は開放）
box('wallL', (-0.1, D / 2, H / 2), (0.2, D, H), wall_m)
box('wallR', (W + 0.1, D / 2, H / 2), (0.2, D, H), wall_m)

# 窓
glass = make_material('glass', '#cfe6f2', 0.1, emission=1.4)
for w in layout['windows']:
    cx = w['x'] + w['w'] / 2
    box('winframe', (cx, D - 0.04, 1.75), (w['w'] + 0.12, 0.06, 1.1 + 0.12), trim)
    box('win', (cx, D - 0.06, 1.75), (w['w'], 0.05, 1.1), glass)
    box('winbar', (cx, D - 0.08, 1.75), (0.04, 0.05, 1.1), trim)

# 入口の足ふきマット（カメラ側の縁）
box('mat', (layout['spots']['door']['x'], 0.3, 0.01), (1.3, 0.8, 0.02), make_material('mat', '#8f7a63', 0.9))

# 看板（壁の飾り）
box('sign', (min(6.0, W - 1.2), D - 0.08, 2.2), (1.3, 0.04, 0.26), make_material('sign', '#7f9a86', 0.6))


def build_prop(p):
    kind = p['kind']
    x, y, w, d, h = p['x'], p['y'], p['w'], p['d'], p['h']
    cx, cy = x + w / 2, y + d / 2
    mat = make_material(p['id'], p['color'], 0.55)
    white = make_material('white', '#fbf8f1', 0.7)
    wood_d = make_material('woodd', '#8c6a43', 0.5)
    if kind == 'counter':
        box('c', (cx, cy, h / 2), (w, d, h), mat, bevel=0.02)
        box('top', (cx, cy, h + 0.03), (w + 0.1, d + 0.1, 0.06), wood_d, bevel=0.01)
        box('front', (cx, y - 0.005, h * 0.5), (w - 0.2, 0.02, h * 0.6), make_material('front', '#a98355', 0.5))
    elif kind == 'monitor':
        z = p.get('z', 1.0)
        box('mon', (cx, cy, z + h / 2 + 0.05), (w, d, h), make_material('mon', '#3d4650', 0.3), bevel=0.01)
        box('scr', (cx, cy - 0.06, z + h / 2 + 0.05), (w - 0.06, 0.02, h - 0.06), make_material('scr', '#b9d8e8', 0.2, emission=1.2))
        box('stand', (cx, cy, z + 0.03), (0.12, 0.1, 0.06), make_material('stand', '#555', 0.5))
    elif kind == 'bench':
        box('seat', (cx, cy, h), (w, d, 0.1), mat, bevel=0.03)
        box('back', (cx, y + d - 0.06, h + 0.3), (w, 0.1, 0.45), mat, bevel=0.03)
        for lx in (x + 0.15, x + w - 0.15):
            box('leg', (lx, cy, h / 2 - 0.02), (0.08, d - 0.1, h - 0.05), wood_d)
    elif kind == 'bed':
        box('base', (cx, cy, 0.22), (w, d, 0.44), wood_d, bevel=0.02)
        box('mattress', (cx, cy, h - 0.05), (w - 0.06, d - 0.06, 0.2), white, bevel=0.06)
        box('pillow', (x + 0.4, cy, h + 0.08), (0.5, d - 0.4, 0.12), make_material('pillow', '#cfe0d3', 0.8), bevel=0.05)
        box('blanket', (x + w * 0.65, cy, h + 0.02), (w * 0.55, d - 0.1, 0.06), make_material('blanket', '#a9c1b0', 0.9), bevel=0.03)
    elif kind == 'partition':
        box('part', (cx, cy, h / 2 + 0.15), (w, d, h), mat)
        box('frame', (cx, cy, 0.08), (w + 0.04, d + 0.04, 0.16), wood_d)
    elif kind == 'desk':
        box('top', (cx, cy, h), (w, d, 0.06), mat, bevel=0.015)
        for lx in (x + 0.06, x + w - 0.06):
            box('leg', (lx, cy, h / 2), (0.06, d - 0.1, h), wood_d)
        box('papers', (cx - 0.3, cy, h + 0.05), (0.32, 0.24, 0.02), white)
        box('book', (cx + 0.4, cy + 0.1, h + 0.07), (0.28, 0.2, 0.06), make_material('book', '#7f9a86', 0.6), bevel=0.01)
    elif kind == 'stool':
        cylinder('seat', (cx, cy, h), min(w, d) / 2, 0.08, mat)
        cylinder('leg', (cx, cy, h / 2), 0.04, h, make_material('leg', '#7a6a58', 0.4))
        cylinder('foot', (cx, cy, 0.03), 0.2, 0.05, make_material('foot', '#7a6a58', 0.4))
    elif kind == 'shelf':
        box('body', (cx, cy, h / 2), (w, d, h), mat, bevel=0.01)
        inner = make_material('inner', '#e9dcc3', 0.8)
        for k in range(4):
            box('board', (cx, cy - 0.04, 0.3 + k * 0.45), (w - 0.1, d - 0.06, 0.04), wood_d)
        cols = ['#7f9a86', '#c98f7a', '#d8b78a', '#8aa0b8', '#b7a58f']
        for k in range(4):
            for j in range(6):
                box('item', (x + 0.25 + j * 0.34, cy - 0.04, 0.5 + k * 0.45), (0.22, 0.2, 0.18 + (j % 2) * 0.06),
                    make_material('it', cols[(k + j) % 5], 0.7), bevel=0.01)
    elif kind == 'plant':
        cylinder('pot', (cx, cy, 0.2), 0.22, 0.4, make_material('pot', '#c98f7a', 0.7))
        for k in range(7):
            a = k * 2 * math.pi / 7
            sphere('leaf', (cx + math.cos(a) * 0.2, cy + math.sin(a) * 0.2, 0.7 + (k % 3) * 0.18), (0.2, 0.2, 0.28), mat)
        sphere('leaf', (cx, cy, 0.95), (0.25, 0.25, 0.33), mat)
    elif kind == 'rug':
        box('rug', (cx, cy, 0.012), (w, d, 0.024), mat)
        box('rugin', (cx, cy, 0.02), (w - 0.3, d - 0.3, 0.02), make_material('rugin', '#efe3cd', 0.9))


FLAT = ('rug',)
for p in layout['props']:
    if p['kind'] in FLAT:
        build_prop(p)

cam_target = (W / 2, D / 2, H * 0.28)
cam = setup_camera(scene, cam_target, W, IMG_W, IMG_H)
bpy.context.view_layer.update()
os.makedirs(os.path.join(out, 'props', NAME), exist_ok=True)
if '--props-only' not in sys.argv:
    scene.render.filepath = os.path.join(out, NAME + '.png')
    bpy.ops.render.render(write_still=True)

# 座標変換の基準：ワールド原点(0,0,0)の画像上の位置と、y/z 1メートルあたりのピクセル数
ox, oy = project(scene, cam, (0, 0, 0))
_, oy_y = project(scene, cam, (0, 1, 0))
_, oy_z = project(scene, cam, (0, 0, 1))
meta = {'imgW': IMG_W, 'imgH': IMG_H, 'originX': ox, 'originY': oy, 'pxPerY': oy - oy_y, 'pxPerZ': oy - oy_z, 'props': {}}

# ---- 家具を1つずつ、透明な背景で描く ----
shell = list(bpy.data.objects)
for o in shell:
    if o.type == 'MESH':
        o.hide_render = True
scene.render.film_transparent = True
bpy.ops.mesh.primitive_plane_add(size=200, location=(W / 2, D / 2, 0))
catcher = bpy.context.active_object
catcher.is_shadow_catcher = True
scene.render.use_border = True
scene.render.use_crop_to_border = False
from PIL import Image, ImageDraw, ImageFilter
only = arg('--only', None)
for p in layout['props']:
    if p['kind'] in FLAT:
        continue
    before = set(bpy.data.objects)
    build_prop(p)
    made = [o for o in bpy.data.objects if o not in before]
    z0 = p.get('z', 0)
    m = 0.15
    xs, ys = [], []
    for px in (p['x'] - m, p['x'] + p['w'] + m):
        for py in (p['y'] - m, p['y'] + p['d'] + m):
            for pz in (0 if z0 == 0 else z0, z0 + p['h'] + 0.45):
                sx, sy = project(scene, cam, (px, py, pz))
                xs.append(sx); ys.append(sy)
    x0, x1 = max(0, int(min(xs))), min(IMG_W, int(max(xs)) + 1)
    y0, y1 = max(0, int(min(ys))), min(IMG_H, int(max(ys)) + 1)
    scene.render.border_min_x, scene.render.border_max_x = x0 / IMG_W, x1 / IMG_W
    scene.render.border_min_y, scene.render.border_max_y = 1 - y1 / IMG_H, 1 - y0 / IMG_H
    path = os.path.join(out, 'props', NAME, p['id'] + '.png')
    if not only or p['id'] in only.split(','):
        catcher.hide_render = True
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        im = Image.open(path).convert('RGBA')
        if z0 == 0:
            # 床に落ちる影：足もとの形をぼかして、家具の下に敷く（光の向きに合わせて少し右手前へ）
            fx0, fy1 = project(scene, cam, (p['x'], p['y'], 0))
            fx1, fy0 = project(scene, cam, (p['x'] + p['w'], p['y'] + p['d'], 0))
            mask = Image.new('L', im.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle((fx0 + 5, fy0 + 6, fx1 + 16, fy1 + 9), radius=8, fill=90)
            mask = mask.filter(ImageFilter.GaussianBlur(7))
            shadow = Image.new('RGBA', im.size, (59, 42, 28, 0))
            shadow.putalpha(mask)
            im = Image.alpha_composite(shadow, im)
        bx0, by0, bx1, by1 = im.getchannel('A').point(lambda v: 255 if v > 2 else 0).getbbox()
        im.crop((bx0, by0, bx1, by1)).save(path)
        meta['props'][p['id']] = {'x': bx0, 'y': by0, 'w': bx1 - bx0, 'h': by1 - by0}
    for o in made:
        bpy.data.objects.remove(o, do_unlink=True)

json.dump(meta, open(os.path.join(out, NAME + '.json'), 'w'), indent=1)
print({k: v for k, v in meta.items() if k != 'props'}, len(meta['props']), 'props')
