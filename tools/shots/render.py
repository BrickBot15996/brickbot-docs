"""Photographs the pieces cut out by pick.mjs, seen straight on, so a toy can lay them over each other at true scale.
   blender -b --python tools/shots/render.py -- <folder with .glb> <output folder> [only these shots]
Writes <name>.png and boxes.json: [x, y, width, height] of the picture in mm, x to the right and y down, measured from the shot's `pivot` (the robot's own zero when it has none)."""
import bpy, json, math, os, sys
from mathutils import Matrix, Vector
src, out, *only = sys.argv[sys.argv.index('--') + 1:]
os.makedirs(out, exist_ok=True)
shots = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots.json')))
# where the camera looks to, and which way is up, in the robot's axes
VIEWS = {'left': ((1, 0, 0), (0, 1, 0)), 'right': ((-1, 0, 0), (0, 1, 0)), 'front': ((0, 0, -1), (0, 1, 0)), 'back': ((0, 0, 1), (0, 1, 0)), 'top': ((0, -1, 0), (0, 0, 1)), 'under': ((0, 1, 0), (0, 0, 1)), 'corner': ((-.62, -.48, -.62), (0, 1, 0))}
lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
LOOKS = {'carbon': dict(color=(.035, .035, .038), rough=.36, coat=.6), 'printed': dict(color=(.045, .045, .048), rough=.55), 'aluminium': dict(color=(.74, .75, .77), metal=1, rough=.36), 'steel': dict(color=(.55, .55, .57), metal=1, rough=.26), 'rubber': dict(color=(.03, .03, .032), rough=.7), 'silicone': dict(color=(.30, .06, .62), rough=.42), 'poly': dict(color=(.85, .9, .95), rough=.05, alpha=.16), 'poly-back': dict(color=(.85, .9, .95), rough=.05, alpha=.16), 'glass': dict(color=(.55, .5, .7), rough=.3, alpha=.1), 'birch': dict(color=(.71, .49, .27), rough=.55)}

def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.film_transparent = True; s.view_settings.view_transform = 'Khronos PBR Neutral'
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    s.cycles.device = 'GPU'; return s
def material(key):
    k = LOOKS.get(key) or dict(color=lin(key[8:14]), rough=.42); m = bpy.data.materials.new(key); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*k['color'], 1); b.inputs['Metallic'].default_value = k.get('metal', 0); b.inputs['Roughness'].default_value = k['rough']; b.inputs['Coat Weight'].default_value = k.get('coat', 0); b.inputs['Alpha'].default_value = k.get('alpha', 1); return m
def decal(plate):
    """The print on the back plate: a second face just outside it, as on last season's robot in tools/robot/render.py."""
    n, up = z_up((0, 0, -1)), Vector((0, 0, 1)); right = up.cross(n); vs, faces, at = plate.data.vertices, [], []
    for f in plate.data.polygons:
        if f.normal.dot(n) > .9: faces.append(range(len(at), len(at) + len(f.vertices))); at += [vs[i].co + n * .0003 for i in f.vertices]
    us, hs = [q.dot(right) for q in at], [q.z for q in at]; me = bpy.data.meshes.new('decal'); me.from_pydata(at, [], [tuple(f) for f in faces]); uv = me.uv_layers.new()
    for l in me.loops: uv.data[l.index].uv = ((us[l.vertex_index] - min(us)) / (max(us) - min(us)), (hs[l.vertex_index] - min(hs)) / (max(hs) - min(hs)))
    m = material('plastic-111111'); node, l = m.node_tree.nodes, m.node_tree.links; t = node.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{os.path.abspath(src)}/decal-back.png'); b = node['Principled BSDF']; b.inputs['Coat Weight'].default_value = .3; b.inputs['Emission Strength'].default_value = .12
    for i in ('Base Color', 'Emission Color'): l.new(t.outputs['Color'], b.inputs[i])
    o = bpy.data.objects.new('decal', me); me.materials.append(m); bpy.context.scene.collection.objects.link(o); return o
z_up = lambda v: Vector((v[0], -v[2], v[1]))

boxes = {}
for name, shot in shots.items():
    if only and name not in only: continue
    s = scene(); bpy.ops.import_scene.gltf(filepath=f'{src}/{name}.glb'); parts = [o for o in s.objects if o.type == 'MESH']
    look, up = (z_up(v).normalized() for v in VIEWS[shot['view']]); right = look.cross(up).normalized(); up = right.cross(look)
    spin = Matrix.Rotation(math.radians(shot.get('turn', 0)), 4, 'Z') @ Matrix.Rotation(math.radians(shot.get('lean', 0)), 4, 'Y') @ Matrix.Rotation(math.radians(shot.get('pitch', 0)), 4, 'X')  # turn: about the vertical, lean: about the front, pitch: about an axle from left to right, for things that sit at an angle on the robot
    tip = Matrix.Rotation(math.radians(shot.get('roll', 0)), 4, look)
    pts = []
    for o in list(parts):
        if o.name.startswith('poly-back'): o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); d = decal(o); d.data.transform(tip @ spin)
    for o in parts:
        key = o.name.split('.')[0]; o.data.transform(tip @ spin @ o.matrix_world); o.parent = None; o.matrix_world = Matrix(); o.data.materials.clear(); o.data.materials.append(material(key))
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32)); o.select_set(False); pts += [v.co for v in o.data.vertices]
    us, vs, ds = ([p.dot(a) for p in pts] for a in (right, up, look)); pad = .0006; u0, u1, v0, v1 = min(us) - pad, max(us) + pad, min(vs) - pad, max(vs) + pad; w, h = u1 - u0, v1 - v0; size = max(w, h)
    # light that comes along with the camera: a big soft lamp from the top left, a low one from the right for the edges of black parts
    world = bpy.data.worlds.new('w'); s.world = world; world.use_nodes = True; n, l = world.node_tree.nodes, world.node_tree.links; tc, dot, ramp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeVectorMath'), n.new('ShaderNodeValToRGB'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = (up * .8 - right * .6)
    l.new(tc.outputs['Generated'], dot.inputs[0]); mp = n.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -1; l.new(dot.outputs['Value'], mp.inputs[0]); l.new(mp.outputs[0], ramp.inputs[0]); l.new(ramp.outputs[0], n['Background'].inputs[0])
    e = ramp.color_ramp.elements; e[0].color = (.10, .10, .11, 1); e[1].color = (.75, .75, .74, 1); mid = e.new(.55); mid.color = (.42, .42, .43, 1); n['Background'].inputs[1].default_value = .9
    centre = right * (u0 + u1) / 2 + up * (v0 + v1) / 2 + look * min(ds)
    for at, energy, big in ((up * 1.3 - right * 1.1 - look * 1.5, 20, 1.0), (right * 1.7 + up * .1 - look * .5, 9, .8), (-right * 1.7 - up * .5 - look * .4, 6, .8)):
        a = bpy.data.lights.new('a', 'AREA'); a.energy = energy * size * size * 1.6; a.size = size * big; o = bpy.data.objects.new('a', a); o.location = centre + at * size; o.rotation_euler = (o.location - centre).to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.sensor_fit = 'HORIZONTAL'; c.ortho_scale = w; c.clip_start = size * .01; c.clip_end = size * 9; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
    o.matrix_world = Matrix.Translation(centre - look * size * 3) @ Matrix((right, up, -look)).transposed().to_4x4()
    px = shot.get('px', 900) / size; r = s.render; r.resolution_x = max(8, round(w * px)); r.resolution_y = max(8, round(h * px)); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
    p = z_up([v / 1000 for v in shot['pivot']]) if 'pivot' in shot else Vector()
    p = tip @ spin @ p; boxes[name] = [round(v, 2) for v in ((u0 - p.dot(right)) * 1000, (p.dot(up) - v1) * 1000, w * 1000, h * 1000)]
path = f'{out}/boxes.json'
if os.path.exists(path): boxes = {**json.load(open(path)), **boxes}
json.dump({k: boxes[k] for k in shots if k in boxes}, open(path, 'w'))
