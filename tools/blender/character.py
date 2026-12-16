"""キャラクター（頭の大きいデフォルメ体型）を作る。外見は characters.json から読む。"""
import math
import bpy
from common import make_material, sphere, cylinder, box, empty


EXPRESSIONS = {
    'normal': {'eyes': 'open', 'brow': 'flat', 'mouth': 'closed'},
    'talk': {'eyes': 'open', 'brow': 'flat', 'mouth': 'open'},
    'smile': {'eyes': 'happy', 'brow': 'up', 'mouth': 'smile'},
    'worried': {'eyes': 'open', 'brow': 'worry', 'mouth': 'worry', 'sweat': True},
    'worriedTalk': {'eyes': 'open', 'brow': 'worry', 'mouth': 'open', 'sweat': True},
    'surprised': {'eyes': 'wide', 'brow': 'up', 'mouth': 'o'},
    'blink': {'eyes': 'closed', 'brow': 'flat', 'mouth': 'closed'},
}


def build_character(spec, height=1.0, expr='normal'):
    """spec: {skin, hair, hairStyle, clothes, glasses, pants?, shoes?, coat?}
    戻り値: dict(root, legs=(L,R), arms=(L,R), body)。顔は -Y 向き（カメラ側）。"""
    skin = make_material('skin', spec['skin'], 0.55)
    hair = make_material('hair', spec['hair'], 0.45)
    cloth = make_material('cloth', spec['clothes'], 0.7)
    pants = make_material('pants', spec.get('pants', '#4a4f5c'), 0.7)
    shoes = make_material('shoes', spec.get('shoes', '#3b2f2a'), 0.5)
    dark = make_material('dark', '#2a1f1c', 0.3)
    white = make_material('white', '#ffffff', 0.2, emission=0.6)
    blush = make_material('blush', '#f0a79c', 0.8)
    lens = make_material('lens', '#4a3f38', 0.3)

    root = empty('root')
    s = height  # 全体の拡大率

    # 脚（腰の位置に支点を置き、そこから振る）
    legs = []
    for side in (-1, 1):
        hip = empty(f'hip{side}', (side * 0.085 * s, 0, 0.36 * s), root)
        cylinder(f'leg{side}', (0, 0, -0.14 * s), 0.065 * s, 0.28 * s, pants, hip)
        sphere(f'shoe{side}', (0, -0.035 * s, -0.31 * s), (0.075 * s, 0.1 * s, 0.05 * s), shoes, hip)
        legs.append(hip)

    # 胴体
    body = empty('body', (0, 0, 0), root)
    sphere('torso', (0, 0, 0.56 * s), (0.215 * s, 0.17 * s, 0.26 * s), cloth, body)
    sphere('hips', (0, 0, 0.42 * s), (0.2 * s, 0.16 * s, 0.1 * s), pants if not spec.get('coat') else cloth, body)

    # 腕（肩に支点）
    arms = []
    for side in (-1, 1):
        sh = empty(f'sh{side}', (side * 0.235 * s, 0, 0.68 * s), body)
        cylinder(f'arm{side}', (0, 0, -0.1 * s), 0.055 * s, 0.22 * s, cloth, sh)
        sphere(f'hand{side}', (0, 0, -0.22 * s), (0.055 * s, 0.055 * s, 0.055 * s), skin, sh)
        arms.append(sh)

    # 頭
    head = empty('head', (0, 0, 0.97 * s), body)
    hr = 0.31 * s
    sphere('face', (0, 0, 0), (hr, hr * 0.96, hr * 0.93), skin, head, 32)
    # 耳
    for side in (-1, 1):
        sphere(f'ear{side}', (side * hr * 0.97, 0, -0.01 * s), (0.04 * s, 0.05 * s, 0.06 * s), skin, head)

    # 顔（目・まゆ・口・ほほ）。表情は EXPRESSIONS で切り替える
    ex = EXPRESSIONS[expr]
    ey = -hr * 0.9
    mouth_m = make_material('mouth', '#b5604f', 0.5)
    inside = make_material('inside', '#8a3b36', 0.5)
    for side in (-1, 1):
        ex_x = side * 0.11 * s
        if ex['eyes'] == 'open':
            sphere(f'eye{side}', (ex_x, ey, -0.01 * s), (0.04 * s, 0.025 * s, 0.055 * s), dark, head)
            sphere(f'eyeh{side}', (side * 0.1 * s + 0.012 * s, ey - 0.02 * s, 0.012 * s), (0.014 * s, 0.01 * s, 0.017 * s), white, head)
        elif ex['eyes'] == 'wide':
            sphere(f'eye{side}', (ex_x, ey, -0.005 * s), (0.05 * s, 0.025 * s, 0.068 * s), dark, head)
            sphere(f'eyeh{side}', (side * 0.1 * s + 0.014 * s, ey - 0.02 * s, 0.02 * s), (0.018 * s, 0.01 * s, 0.022 * s), white, head)
        elif ex['eyes'] == 'closed':
            sphere(f'eye{side}', (ex_x, ey - 0.005 * s, -0.02 * s), (0.045 * s, 0.015 * s, 0.01 * s), dark, head)
        elif ex['eyes'] == 'happy':
            # にっこり目：上に丸まった弧（小さな球をならべる）
            for k, dx in enumerate((-0.032, -0.016, 0.0, 0.016, 0.032)):
                sphere(f'arc{side}{k}', (ex_x + dx * s, ey - 0.005 * s, (-0.03 + 0.03 * (1 - (dx / 0.032) ** 2)) * s),
                       (0.014 * s, 0.012 * s, 0.012 * s), dark, head)
        bz = 0.075 * s + (0.025 * s if ex['brow'] == 'up' else 0)
        br = box(f'brow{side}', (ex_x, ey + 0.005 * s, bz), (0.08 * s, 0.012 * s, 0.014 * s), hair, head)
        if ex['brow'] == 'worry':
            br.rotation_euler = (0, math.radians(side * 16 * -1), 0)  # 内側が上がる「困り眉」
            br.location.z += 0.01 * s
        elif ex['brow'] == 'angry':
            br.rotation_euler = (0, math.radians(side * 14), 0)
        sphere(f'cheek{side}', (side * 0.19 * s, ey + 0.02 * s, -0.075 * s), (0.05 * s, 0.012 * s, 0.03 * s), blush, head)
    my = ey + 0.005 * s
    m = ex['mouth']
    if m == 'closed':
        sphere('mouth', (0, my, -0.115 * s), (0.04 * s, 0.012 * s, 0.014 * s), mouth_m, head)
    elif m == 'smile':
        sphere('mouth', (0, my, -0.115 * s), (0.06 * s, 0.014 * s, 0.03 * s), inside, head)
        sphere('tongue', (0, my - 0.003 * s, -0.128 * s), (0.03 * s, 0.01 * s, 0.014 * s), mouth_m, head)
    elif m == 'open':
        sphere('mouth', (0, my, -0.118 * s), (0.04 * s, 0.014 * s, 0.032 * s), inside, head)
        sphere('tongue', (0, my - 0.003 * s, -0.13 * s), (0.026 * s, 0.01 * s, 0.014 * s), mouth_m, head)
    elif m == 'o':
        sphere('mouth', (0, my, -0.12 * s), (0.026 * s, 0.014 * s, 0.034 * s), inside, head)
    elif m == 'worry':
        sphere('mouth', (0, my, -0.122 * s), (0.034 * s, 0.012 * s, 0.01 * s), mouth_m, head)
    if ex.get('sweat'):
        sphere('sweat', (hr * 0.78, ey + 0.02 * s, 0.1 * s), (0.028 * s, 0.018 * s, 0.045 * s), make_material('sweat', '#9fd3f0', 0.15, emission=0.5), head)
    if spec.get('glasses'):
        for side in (-1, 1):
            bpy.ops.mesh.primitive_torus_add(location=(side * 0.11 * s, ey - 0.012 * s, -0.01 * s), rotation=(math.radians(90), 0, 0),
                                              major_radius=0.07 * s, minor_radius=0.008 * s)
            o = bpy.context.object
            o.parent = head
            o.data.materials.append(lens)
        box('bridge', (0, ey - 0.012 * s, 0.0), (0.05 * s, 0.01 * s, 0.01 * s), lens, head)

    # 髪
    style = spec.get('hairStyle', 'short')
    cap_z = 0.07 * s
    if style in ('short', 'parted'):
        sphere('hair_cap', (0, 0.06 * s, cap_z), (hr * 1.05, hr * 1.0, hr * 0.92), hair, head, 32)
        # 前髪を少しだけ顔側に
        sphere('fringe', (0.03 * s if style == 'parted' else 0, -hr * 0.6, hr * 0.5), (hr * 0.86, hr * 0.42, hr * 0.4), hair, head)
    elif style == 'bob':
        sphere('hair_cap', (0, 0.07 * s, cap_z), (hr * 1.08, hr * 1.04, hr * 0.94), hair, head, 32)
        sphere('hair_back', (0, hr * 0.3, -0.1 * s), (hr * 1.05, hr * 0.8, hr * 0.8), hair, head, 32)
        sphere('fringe', (0, -hr * 0.6, hr * 0.5), (hr * 0.9, hr * 0.42, hr * 0.4), hair, head)
    elif style == 'long':
        sphere('hair_cap', (0, 0.07 * s, cap_z), (hr * 1.08, hr * 1.04, hr * 0.94), hair, head, 32)
        sphere('hair_back', (0, hr * 0.3, -0.2 * s), (hr * 1.05, hr * 0.75, hr * 1.2), hair, head, 32)
        sphere('fringe', (0, -hr * 0.6, hr * 0.5), (hr * 0.9, hr * 0.42, hr * 0.4), hair, head)
    elif style == 'bun':
        sphere('hair_cap', (0, 0.06 * s, cap_z), (hr * 1.05, hr * 1.0, hr * 0.92), hair, head, 32)
        sphere('bun', (0, hr * 0.15, hr * 1.12), (0.12 * s, 0.12 * s, 0.11 * s), hair, head)
        sphere('fringe', (0, -hr * 0.6, hr * 0.5), (hr * 0.86, hr * 0.42, hr * 0.4), hair, head)

    # 白衣（院長用）：襟と前合わせを足す
    if spec.get('coat'):
        box('collar', (0, -0.15 * s, 0.77 * s), (0.18 * s, 0.03 * s, 0.1 * s), make_material('collar', '#ffffff', 0.5), body)
    return {'root': root, 'legs': legs, 'arms': arms, 'body': body, 'head': head}


def pose(rig, phase, height=1.0):
    """phase: 0＝立ち / -1, +1＝歩きの左右の足出し。"""
    swing = math.radians(28) * phase
    rig['legs'][0].rotation_euler = (swing, 0, 0)
    rig['legs'][1].rotation_euler = (-swing, 0, 0)
    rig['arms'][0].rotation_euler = (-swing * 0.8, 0, math.radians(4))
    rig['arms'][1].rotation_euler = (swing * 0.8, 0, math.radians(-4))
    lift = 0.012 * height if phase != 0 else 0
    rig['body'].location = (0, 0, lift)
