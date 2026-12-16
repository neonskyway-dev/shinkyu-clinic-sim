"""Blender（bpy）で2D素材を作るための共通処理。

カメラは「斜め上からの固定カメラ（平行投影）」。キャラクターも部屋も同じカメラで撮るので、
ゲーム側では 1 つの座標変換だけで画像を正しい位置に置ける。
"""
import math
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

ELEVATION_DEG = 38.0  # カメラの仰角（90＝真上から）。3DS のRPGのような斜め見下ろし
PX_PER_UNIT = 96.0  # 1ワールド単位（≒1m）あたりのピクセル数


def hex_to_rgba(h, a=1.0):
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    # sRGB -> リニア
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), a)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def make_material(name, color_hex, rough=0.6, emission=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = hex_to_rgba(color_hex)
    bsdf.inputs['Roughness'].default_value = rough
    if emission:
        bsdf.inputs['Emission Color'].default_value = hex_to_rgba(color_hex)
        bsdf.inputs['Emission Strength'].default_value = emission
    return mat


def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def sphere(name, loc, scale, mat, parent=None, segments=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.shade_smooth()
    assign(o, mat)
    if parent:
        o.parent = parent
    return o


def cylinder(name, loc, radius, depth, mat, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    bpy.ops.object.shade_smooth()
    assign(o, mat)
    if parent:
        o.parent = parent
    return o


def box(name, loc, size, mat, parent=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width = bevel
        m.segments = 3
    assign(o, mat)
    if parent:
        o.parent = parent
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.location = loc
    if parent:
        o.parent = parent
    return o


def setup_camera(scene, target, ortho_width_units, res_x, res_y):
    """平行投影の固定カメラ。target を画面中央に、ortho_width_units が画像の横幅になる。"""
    cam_data = bpy.data.cameras.new('cam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_width_units
    cam = bpy.data.objects.new('cam', cam_data)
    bpy.context.collection.objects.link(cam)
    e = math.radians(ELEVATION_DEG)
    d = 40.0
    t = Vector(target)
    cam.location = t + Vector((0, -math.cos(e) * d, math.sin(e) * d))
    cam.rotation_euler = (math.radians(90 - ELEVATION_DEG), 0, 0)
    scene.camera = cam
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    return cam


def project(scene, cam, point):
    """ワールド座標（x, y, z）→ 画像のピクセル座標（左上原点）。"""
    co = world_to_camera_view(scene, cam, Vector(point))
    return co.x * scene.render.resolution_x, (1.0 - co.y) * scene.render.resolution_y


def setup_render(scene, samples=48, transparent=True):
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.render.use_freestyle = False


def setup_outline(scene, thickness=1.6, color=(0.18, 0.12, 0.09)):
    """キャラクター用のやわらかい輪郭線（Freestyle）。"""
    scene.render.use_freestyle = True
    scene.render.line_thickness_mode = 'ABSOLUTE'
    scene.render.line_thickness = thickness
    vl = scene.view_layers[0]
    vl.use_freestyle = True
    ls = vl.freestyle_settings.linesets.new('outline') if not vl.freestyle_settings.linesets else vl.freestyle_settings.linesets[0]
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new('outline')
    ls.select_silhouette = True
    ls.select_border = True
    ls.select_crease = False
    ls.linestyle.color = color
    ls.linestyle.thickness = thickness


def add_lights(scene, sun_energy=3.2, ambient=0.75, sun_rot=(math.radians(50), 0, math.radians(-35))):
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = sun_energy
    sun.angle = math.radians(18)  # やわらかい影
    so = bpy.data.objects.new('sun', sun)
    bpy.context.collection.objects.link(so)
    so.rotation_euler = sun_rot
    world = bpy.data.worlds.new('world')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (1.0, 0.98, 0.95, 1)
    bg.inputs['Strength'].default_value = ambient
    return so
