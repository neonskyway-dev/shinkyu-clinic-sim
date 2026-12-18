"""院長と患者のスプライト（4方向×3コマ）と顔グラフィック（立ち絵）を描く。
患者の見た目は src/data/patients/*.ts の appearance から読み取る。"""
import sys, os, re, json, glob, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from common import *
from character import build_character, pose

root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
out = sys.argv[sys.argv.index('--') + 1]
only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
os.makedirs(os.path.join(out, 'sprites'), exist_ok=True)
os.makedirs(os.path.join(out, 'faces'), exist_ok=True)

PANTS = ['#4a4f5c', '#5b5347', '#3f4a58', '#6a5a4a', '#4d5a50']
specs = {'director': {'skin': '#f1d3bb', 'hair': '#2a211d', 'hairStyle': 'short', 'clothes': '#fbfbf8', 'pants': '#59667a', 'coat': True}}
# 助手・スタッフ（見た目は src/data/staffLooks.json）
specs.update(json.load(open(os.path.join(root, 'src/data/staffLooks.json'), encoding='utf-8')))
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

DIRS = [('down', 0), ('left', -90), ('right', 90), ('up', 180)]
FRAMES = [0, 1, 0, -1]  # 立ち→右足→立ち→左足
SPR_W, SPR_H = 96, 144  # 表示サイズ（描画は2倍）
SCALE = 2
CHAR_H = 1.0

for name, spec in specs.items():
    if only and name not in only:
        continue
    scene = reset_scene()
    setup_render(scene, samples=32)
    setup_outline(scene, 1.4 * SCALE)
    add_lights(scene)
    if '--faces-only' in sys.argv:
        rig = None
    else:
        rig = build_character(spec, CHAR_H)
    # スプライト：足元(0,0,0)が画像の下から 16px(表示) の位置に来るようにする
    width_units = max(SPR_W, SPR_H) / 96.0
    cam = setup_camera(scene, (0, 0, 0.6), width_units, SPR_W * SCALE, SPR_H * SCALE)
    if rig is not None:
        from PIL import Image
        sheet = Image.new('RGBA', (SPR_W * SCALE * len(FRAMES), SPR_H * SCALE * len(DIRS)), (0, 0, 0, 0))
        for r, (dn, rot) in enumerate(DIRS):
            rig['root'].rotation_euler = (0, 0, math.radians(rot))
            for c, ph in enumerate(FRAMES):
                pose(rig, ph, CHAR_H)
                p = f'/tmp/_spr_{name}.png'
                scene.render.filepath = p
                bpy.ops.render.render(write_still=True)
                sheet.paste(Image.open(p), (c * SPR_W * SCALE, r * SPR_H * SCALE))
        sheet.save(os.path.join(out, 'sprites', f'{name}.png'))
        meta = {'frameW': SPR_W, 'frameH': SPR_H, 'footX': project(scene, cam, (0, 0, 0))[0] / SCALE, 'footY': project(scene, cam, (0, 0, 0))[1] / SCALE}
        json.dump(meta, open(os.path.join(out, 'sprites', 'meta.json'), 'w'))

    # 顔グラフィック：正面・やや見下ろし、頭から肩まで。表情ごとに1枚
    from character import EXPRESSIONS
    import common
    os.makedirs(os.path.join(out, 'faces', name), exist_ok=True)
    for expr in EXPRESSIONS:
        scene2 = reset_scene()
        setup_render(scene2, samples=40)
        setup_outline(scene2, 2.2)
        add_lights(scene2, sun_rot=(math.radians(60), 0, math.radians(-25)))
        rig2 = build_character(spec, CHAR_H, expr)
        pose(rig2, 0)
        old = common.ELEVATION_DEG
        common.ELEVATION_DEG = 12
        setup_camera(scene2, (0, 0, 0.92), 0.95, 384, 384)
        common.ELEVATION_DEG = old
        scene2.render.filepath = os.path.join(out, 'faces', name, f'{expr}.png')
        bpy.ops.render.render(write_still=True)
    print('done', name)
json.dump(sorted(specs.keys()), open(os.path.join(out, 'characters.json'), 'w'))
