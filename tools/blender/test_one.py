import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from common import *
from character import build_character, pose

out = sys.argv[sys.argv.index('--') + 1]
scene = reset_scene()
setup_render(scene, samples=40)
setup_outline(scene, 1.5)
add_lights(scene)
spec = {'skin': '#f3d9c3', 'hair': '#3b2a22', 'hairStyle': 'bob', 'clothes': '#9fb3a5'}
rig = build_character(spec)
cam = setup_camera(scene, (0, 0, 0.62), 1.9, 320, 320)
# ground shadow catcher not needed; render 4 directions
for i, (name, rot) in enumerate([('down', 0), ('left', -90), ('right', 90), ('up', 180)]):
    rig['root'].rotation_euler = (0, 0, math.radians(rot))
    pose(rig, 0)
    scene.render.filepath = f'{out}/test_{name}.png'
    bpy.ops.render.render(write_still=True)
print('anchor', project(scene, cam, (0, 0, 0)))
