"""施術中の場面（ベッドのまわりを近くから見た絵）を描く。

  python render_treatment.py -- <出力先> [--only id,id,...] [--skip-room]

出力（<出力先>/treat/）:
  room.jpg            背景（ベッド・壁・小物。人物なし）
  director/<表情>.webp  ベッドの奥に立つ院長（背景と同じカメラ。ベッドの手前に隠れる部分は透明）
  <患者id>/<表情>.webp  ベッドに横になった患者（掛けタオルつき）
  meta.json           各画像を背景のどこに置くか（切り抜いた範囲）
"""
import sys, os, re, json, glob, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import common
from common import *
from character import build_character, pose

root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
out = os.path.join(sys.argv[sys.argv.index('--') + 1], 'treat')
only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
os.makedirs(out, exist_ok=True)

IMG_W, IMG_H = 1280, 720
VIEW_W = 3.6  # 画像の横幅（ワールド単位）
CAM_TARGET = (0.0, 0.05, 0.75)
common.ELEVATION_DEG = 44

# ベッド（奥行き方向。頭が奥＝+Y、足が手前）
BED_X0, BED_X1 = -0.42, 0.42
BED_Y0, BED_Y1 = -0.95, 0.85
TOP = 0.56  # マットレスの上面

PANTS = ['#4a4f5c', '#5b5347', '#3f4a58', '#6a5a4a', '#4d5a50']
specs = {}
i = 0
for f in sorted(glob.glob(os.path.join(root, 'src/data/patients/*.ts'))):
    t = open(f, encoding='utf-8').read()
    m = re.search(r"^  id: '([a-z\-]+)'", t, re.M)
    a = re.search(r"appearance: \{([^}]*)\}", t)
    if not (m and a):
        continue
    d = dict(re.findall(r"(\w+): '([^']*)'", a.group(1)))
    d['glasses'] = 'glasses: true' in a.group(1)
    d['pants'] = PANTS[i % len(PANTS)]
    specs[m.group(1)] = d
    i += 1
DIRECTOR = {'skin': '#f1d3bb', 'hair': '#2a211d', 'hairStyle': 'short', 'clothes': '#fbfbf8', 'pants': '#59667a', 'coat': True}

PATIENT_EXPR = ['normal', 'talk', 'blink', 'smile', 'worried', 'worriedTalk']
DIRECTOR_EXPR = ['normal', 'talk', 'smile', 'worried']


def build_room(catcher=False):
    """部屋とベッド。catcher=True のときは影だけを受ける透明な物体にする（人物の重なり用）。"""
    objs = []
    floor_m = make_material('floor', '#d9bd92', 0.55)
    floor2 = make_material('floor2', '#cfb085', 0.55)
    plank = 0.5
    for k in range(-6, 6):
        # 床は奥の壁（y=1.45）まで。影受けにしたとき、壁の位置に影が落ちないようにする
        objs.append(box(f'fl{k}', (k * plank + plank / 2, 0.025, -0.03), (plank - 0.012, 2.85, 0.06), floor_m if k % 2 == 0 else floor2))
    wood_d = make_material('woodd', '#8c6a43', 0.5)
    white = make_material('white', '#fbf8f1', 0.7)
    cx, cy = (BED_X0 + BED_X1) / 2, (BED_Y0 + BED_Y1) / 2
    w, d = BED_X1 - BED_X0, BED_Y1 - BED_Y0
    objs.append(box('bedbase', (cx, cy, 0.24), (w, d, 0.48), wood_d, bevel=0.02))
    objs.append(box('mattress', (cx, cy, TOP - 0.1), (w - 0.04, d - 0.04, 0.2), white, bevel=0.06))
    objs.append(box('pillow', (cx, BED_Y1 - 0.3, TOP + 0.04), (w - 0.22, 0.44, 0.1), make_material('pillow', '#cfe0d3', 0.8), bevel=0.05))
    if catcher:
        col = bpy.data.collections.new('catch')
        bpy.context.scene.collection.children.link(col)
        for o in objs:
            o.is_shadow_catcher = True
            for c in o.users_collection:
                c.objects.unlink(o)
            col.objects.link(o)
        # 影を受けるだけの物体には輪郭線を描かない
        ls = bpy.context.scene.view_layers[0].freestyle_settings.linesets[0]
        ls.select_by_collection = True
        ls.collection = col
        ls.collection_negation = 'EXCLUSIVE'
        return objs
    wall_m = make_material('wall', '#f5eee0', 0.9)
    wall_low = make_material('walllow', '#e4d5b8', 0.9)
    trim = make_material('trim', '#b98e5c', 0.5)
    WY = 1.45
    box('wall', (0, WY + 0.1, 1.5), (8, 0.2, 3), wall_m)
    box('wainscot', (0, WY - 0.01, 0.55), (8, 0.04, 1.1), wall_low)
    box('rail', (0, WY - 0.03, 1.1), (8, 0.07, 0.05), trim)
    box('base', (0, WY - 0.02, 0.06), (8, 0.05, 0.12), trim)
    glass = make_material('glass', '#cfe6f2', 0.1, emission=1.4)
    box('winframe', (0.9, WY - 0.04, 1.85), (1.2, 0.06, 1.0), trim)
    box('win', (0.9, WY - 0.06, 1.85), (1.08, 0.05, 0.88), glass)
    box('winbar', (0.9, WY - 0.08, 1.85), (0.04, 0.05, 0.88), trim)
    # カーテンレールと仕切りのカーテン（左）
    curtain = make_material('curtain', '#dfe9e0', 0.9)
    for k in range(6):
        cylinder(f'cur{k}', (-1.95, 1.2 - k * 0.16, 0.95), 0.07, 1.8, curtain)
    # 左：ワゴンとたたんだタオル
    CX, CY = -1.2, 0.15
    box('cart', (CX, CY, 0.36), (0.5, 0.42, 0.04), wood_d, bevel=0.01)
    box('cart2', (CX, CY, 0.7), (0.5, 0.42, 0.04), wood_d, bevel=0.01)
    for lx in (CX - 0.22, CX + 0.22):
        for ly in (CY - 0.18, CY + 0.18):
            cylinder('cl', (lx, ly, 0.36), 0.015, 0.72, wood_d)
    cols = ['#f7f3ea', '#cfe0d3', '#f2dccf']
    for k in range(3):
        box(f'towel{k}', (CX, CY, 0.76 + k * 0.06), (0.36, 0.28, 0.055), make_material(f'tw{k}', cols[k], 0.95), bevel=0.02)
    box('towelL', (CX, CY, 0.42), (0.36, 0.28, 0.08), make_material('twl', '#f7f3ea', 0.95), bevel=0.02)
    # 観葉植物（奥右）と小さな時計
    leaf = make_material('leaf', '#8fb59a', 0.7)
    cylinder('pot', (1.65, 1.15, 0.2), 0.2, 0.4, make_material('pot', '#c98f7a', 0.7))
    for k in range(7):
        a = k * 2 * math.pi / 7
        sphere('leaf', (1.65 + math.cos(a) * 0.18, 1.15 + math.sin(a) * 0.18, 0.7 + (k % 3) * 0.16), (0.18, 0.18, 0.25), leaf)
    sphere('leaf', (1.65, 1.15, 0.92), (0.22, 0.22, 0.3), leaf)
    cylinder('clock', (-0.7, WY - 0.03, 1.9), 0.17, 0.04, make_material('clock', '#fffaf0', 0.4), rot=(math.radians(90), 0, 0))
    cylinder('clockrim', (-0.7, WY - 0.01, 1.9), 0.19, 0.03, trim, rot=(math.radians(90), 0, 0))
    return objs


HEAD_Y = BED_Y1 - 0.3  # 頭の中心（枕の上）


def lying(rig):
    """あお向けに寝かせる（頭が奥、顔が上。枕で頭を少し起こして、顔がこちらに見えるようにする）。"""
    rig['root'].rotation_euler = (math.radians(-90), 0, 0)
    rig['root'].location = (0.0, HEAD_Y - 0.97, TOP + 0.17)
    rig['head'].location.y -= 0.14  # 枕の分だけ頭を上げる
    rig['head'].rotation_euler = (math.radians(32), 0, 0)


def stand_director(rig):
    """院長：ベッドの右わきに立ち、患者のほうを向いて少し前かがみ。"""
    pose(rig, 0)
    rig['root'].location = (BED_X1 + 0.38, 0.05, 0)
    rig['root'].rotation_euler = (0, 0, math.radians(-28))
    rig['body'].rotation_euler = (math.radians(-8), 0, 0)
    for arm in rig['arms']:
        arm.rotation_euler = (math.radians(-35), 0, 0)


def blanket():
    m = make_material('blanket', '#a9c1b0', 0.95)
    y_top = HEAD_Y - 0.3  # 肩のあたり
    y_end = BED_Y0 + 0.08
    b = box('blanket', (0.0, (y_top + y_end) / 2, TOP + 0.3), (0.74, y_top - y_end, 0.17), m, bevel=0.06)
    box('fold', (0.0, y_top, TOP + 0.38), (0.76, 0.12, 0.08), make_material('fold', '#f7f3ea', 0.95), bevel=0.03)
    return b


def setup(transparent):
    scene = reset_scene()
    setup_render(scene, samples=20 if transparent else 64, transparent=transparent)
    add_lights(scene, sun_energy=2.6, ambient=1.0, sun_rot=(math.radians(48), 0, math.radians(-30)))
    cam = setup_camera(scene, CAM_TARGET, VIEW_W, IMG_W, IMG_H)
    return scene, cam


def render(scene, path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from contact_shadow import clear_beside_bed, replace_shadow  # noqa: E402
meta = {'w': IMG_W, 'h': IMG_H, 'layers': {}}
meta_path = os.path.join(out, 'meta.json')
if os.path.exists(meta_path):
    meta['layers'] = json.load(open(meta_path)).get('layers', {})


def crop_set(name, exprs):
    """表情ごとの画像を、全表情に共通の範囲で切り抜く（位置を meta に記録）。"""
    files = [os.path.join(out, name, f'{e}.png') for e in exprs]
    # 影のうすい部分は無視して、人物のまわりだけを切り抜く
    boxes = [Image.open(f).getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox() for f in files]
    boxes = [b for b in boxes if b]
    x0 = max(0, min(b[0] for b in boxes) - 2)
    y0 = max(0, min(b[1] for b in boxes) - 2)
    x1 = min(IMG_W, max(b[2] for b in boxes) + 2)
    y1 = min(IMG_H, max(b[3] for b in boxes) + 2)
    for f in files:
        im = Image.open(f).convert('RGBA')
        r, g, b, a = im.split()
        a = a.point(lambda v: 0 if v < 30 else v)  # 影受けのうっすらした曇りを消す
        im = Image.merge('RGBA', (r, g, b, a)).crop((x0, y0, x1, y1))
        if name == 'director':
            im = replace_shadow(im)  # 長く伸びた影を消し、足もとに丸い影を付け直す
        else:
            im = clear_beside_bed(im)  # 患者の画像に残った院長の影を消す
        # 軽くするため WebP で保存する（ブラウザはどれも表示できる）
        im.save(f[:-4] + '.webp', 'WEBP', quality=88, method=6, alpha_quality=90)
        os.remove(f)
    meta['layers'][name] = {'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0}


if '--skip-room' not in sys.argv:
    scene, cam = setup(False)
    build_room()
    p = os.path.join(out, '_room.png')
    render(scene, p)
    Image.open(p).convert('RGB').save(os.path.join(out, 'room.jpg'), quality=88)
    os.remove(p)

# 院長：ベッドの奥に立つ
if not only or 'director' in only:
    os.makedirs(os.path.join(out, 'director'), exist_ok=True)
    for expr in DIRECTOR_EXPR:
        scene, cam = setup(True)
        setup_outline(scene, 2.0)
        build_room(catcher=True)
        stand_director(build_character(DIRECTOR, 1.0, expr))
        render(scene, os.path.join(out, 'director', f'{expr}.png'))
    crop_set('director', DIRECTOR_EXPR)

for name, spec in specs.items():
    if only and name not in only:
        continue
    os.makedirs(os.path.join(out, name), exist_ok=True)
    for expr in PATIENT_EXPR:
        scene, cam = setup(True)
        setup_outline(scene, 2.0)
        build_room(catcher=True)
        # 院長は透明な「切り抜き」として置く：患者の影が院長の上に重ならないようにする
        before = set(bpy.data.objects)
        stand_director(build_character(DIRECTOR, 1.0, 'normal'))
        for o in set(bpy.data.objects) - before:
            o.is_holdout = True
        rig = build_character(spec, 1.0, expr)
        pose(rig, 0)
        lying(rig)
        blanket()
        render(scene, os.path.join(out, name, f'{expr}.png'))
    crop_set(name, PATIENT_EXPR)
    print('done', name)

json.dump(meta, open(meta_path, 'w'), indent=1)
