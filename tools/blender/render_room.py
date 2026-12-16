"""院内の背景画像を Blender で描く。  blender -b -P / python render_room.py -- <出力先>"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from common import *

root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
out = sys.argv[sys.argv.index('--') + 1]
layout = json.load(open(os.path.join(root, 'src/data/clinicLayout.json')))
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

floor_m = make_material('floor', '#d9bd92', 0.55)
floor2 = make_material('floor2', '#cfb085', 0.55)
wall_m = make_material('wall', '#f5eee0', 0.9)
wall_low = make_material('walllow', '#e4d5b8', 0.9)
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
box('sign', (6.0, D - 0.08, 2.2), (1.3, 0.04, 0.26), make_material('sign', '#7f9a86', 0.6))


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


for p in layout['props']:
    build_prop(p)

# 目印の植物をもう1つ、手前左に
# カメラ：床の手前端が画像の下端に来るように
target_y = D / 2
cam_target = (W / 2, D / 2, H * 0.28)
cam = setup_camera(scene, cam_target, W, IMG_W, IMG_H)
# 縦の中心を調整して、床の手前端(y=-0.6)〜壁の上端が収まるようにする
bpy.ops.render.render(write_still=False)
scene.render.filepath = os.path.join(out, 'clinic.png')
bpy.ops.render.render(write_still=True)

# 座標変換の基準：ワールド原点(0,0,0)の画像上の位置と、y/z 1メートルあたりのピクセル数
ox, oy = project(scene, cam, (0, 0, 0))
_, oy_y = project(scene, cam, (0, 1, 0))
_, oy_z = project(scene, cam, (0, 0, 1))
meta = {'imgW': IMG_W, 'imgH': IMG_H, 'originX': ox, 'originY': oy, 'pxPerY': oy - oy_y, 'pxPerZ': oy - oy_z}
json.dump(meta, open(os.path.join(out, 'clinic.json'), 'w'), indent=1)
print(meta)
