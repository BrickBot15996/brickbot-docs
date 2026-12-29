"""Films the match that play.py worked out, with the team's robot and the official field.
   blender -b --python tools/match/render.py -- <folder with robot.glb, field.glb and decal-back.png> <frames.json> <output folder> [first last step]
Pictures: 0000.png and so on, one for every frame. SAMPLES=n in front of the command changes the quality."""
import bpy, json, math, os, re, shutil, sys
from mathutils import Matrix, Quaternion, Vector
src, play, out, *span = sys.argv[sys.argv.index('--') + 1:]; data = json.load(open(play)); frames = data['frames']; a, b, step = (list(map(int, span)) + [0, len(frames), 1][len(span):])[:3]
os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.denoising_use_gpu = True; S.cycles.samples = int(os.environ.get('SAMPLES', 12)); S.cycles.max_bounces = 4; S.cycles.transparent_max_bounces = 12; S.render.use_persistent_data = True; S.view_settings.view_transform = 'Khronos PBR Neutral'
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
for d in p.devices: d.use = d.type == 'METAL'
S.cycles.device = 'GPU'
lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)); up = lambda x, y, z: Vector((x, -z, y))
LOOKS = {'printed': dict(color=(.03, .03, .032), rough=.55), 'aluminium': dict(color=(.72, .73, .75), metal=1, rough=.38), 'rubber': dict(color=(.02, .02, .021), rough=.8), 'poly': dict(color=(.85, .9, .95), rough=.08, alpha=.13), 'poly-back': dict(color=(.85, .9, .95), rough=.08, alpha=.13), 'birch': dict(color=(.71, .49, .27), rough=.55),
         'foam': dict(color=(.075, .075, .08), rough=.95), 'tape-red': dict(color=(.8, .01, .01), rough=.6), 'tape-blue': dict(color=(.01, .06, .8), rough=.6), 'red': dict(color=(.75, .01, .01), rough=.5, emit=.5), 'blue': dict(color=(.01, .06, .85), rough=.5, emit=.7), 'pollen': dict(color=lin('ffd51c'), rough=.35), 'nectar-red': dict(color=(.75, .012, .01), rough=.35), 'nectar-blue': dict(color=(.01, .07, .8), rough=.35)}
made = {}
def mat(key):
    if key in made: return made[key]
    k = LOOKS.get(key) or dict(color=lin(key[8:14]), rough=.45); m = bpy.data.materials.new(key); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF'].inputs
    if key == 'plastic-000000': b['Specular IOR Level'].default_value = 0
    b['Base Color'].default_value = (*k['color'], 1); b['Metallic'].default_value = k.get('metal', 0); b['Roughness'].default_value = k['rough']; b['Alpha'].default_value = k.get('alpha', 1); b['Emission Color'].default_value = (*k['color'], 1); b['Emission Strength'].default_value = k.get('emit', 0); made[key] = m; return m
def add(name, mesh, parent=None): o = bpy.data.objects.new(name, mesh); S.collection.objects.link(o); o.parent = parent; return o
def empty(at=Vector(), parent=None): e = add('e', None, parent); e.location = at; return e
def load(file):
    had = set(S.objects); bpy.ops.import_scene.gltf(filepath=f'{src}/{file}.glb'); got = {}
    for o in [o for o in S.objects if o not in had]:
        if o.type != 'MESH': continue
        o.data.transform(o.matrix_world); mover, look = re.sub(r'\.\d+$', '', o.name).split('|'); o.data.materials.clear(); o.data.materials.append(mat(look if look != 'ball' else 'pollen'))
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32)); o.select_set(False); got.setdefault(mover, []).append((look, o.data)); S.collection.objects.unlink(o)
    return got
robot, field = load('robot'), load('field')
def slab(w, h, d): me = bpy.data.meshes.new('slab'); v = [(x * w / 2, y * d / 2, z * h / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; me.from_pydata(v, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); return me
# ── the print on our robot's back plate, as in tools/shots/render.py ──
def decal():
    me0 = next(m for k, m in robot['body'] if k == 'poly-back'); n = Vector((0, 1, 0)); at, faces = [], []
    for f in me0.polygons:
        if f.normal.dot(n) > .9: faces.append(tuple(range(len(at), len(at) + len(f.vertices)))); at += [me0.vertices[i].co + n * .0006 for i in f.vertices]
    us, hs = [-q.x for q in at], [q.z for q in at]; me = bpy.data.meshes.new('decal'); me.from_pydata(at, [], faces); uv = me.uv_layers.new()
    for l in me.loops: uv.data[l.index].uv = ((us[l.vertex_index] - min(us)) / (max(us) - min(us)), (hs[l.vertex_index] - min(hs)) / (max(hs) - min(hs)))
    m = mat('plastic-101011'); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{os.path.abspath(src)}/decal-back.png'); m.node_tree.links.new(t.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); me.materials.append(m); return me
MID, FLOOR, TURRET, RAMP = .167, .0119, up(0, 0, .118), up(0, .0994, .3235); FACES = math.atan2(.559, -.829)  # where the turret points in the CAD, from the intake: out under the flywheel, on the hood's side
WHEELS = {'wheel-l1': up(.144, .04, .2789), 'wheel-l2': up(.144, .04, .0549), 'wheel-r1': up(-.144, .04, .279), 'wheel-r2': up(-.144, .04, .055)}
bots, print_ = [], decal()
for i in range(4):
    r = empty(); side = ('red', 'blue')[i // 2]; k = dict(r=r); inner = empty(up(0, FLOOR, -MID), r)
    for name, at in (('body', Vector()), ('turret', TURRET), ('ramp', RAMP), *WHEELS.items()):
        e = k[name] = empty(at, inner)
        for look, me in robot[name]: o = add('part', me, e); o.location = -at
    if i == 0: add('decal', print_, inner)
    for x in (.1135, -.1135):  # the signs every robot has to carry in its alliance's colour (12.4)
        s = add('sign', slab(.003, .064, .165), inner); s.data.materials.append(mat(side)); s.location = up(x, .197, .115)
    ring = slab(.43, .004, .012); ring.materials.append(mat(side)); long = slab(.012, .004, .48); long.materials.append(mat(side))
    for x, z in ((0, .27), (0, -.198)): add('ring', ring, r).location = up(x, .003, z)
    for x in (.209, -.209): add('ring', long, r).location = up(x, .003, .036)
    bots.append(k)
hives = []
for look, me in field['field']: add('field', me)
for side in ('red', 'blue'):
    e = empty(Vector((0, 0, 1.1165))); hives.append(e)
    for look, me in field[f'hive-{side}']: o = add('hive', me, e); o.location = (0, 0, -1.1165)
balls = []
for kind in data['kinds']:
    me = field[kind.split('-')[0]][0][1].copy(); me.materials.clear(); me.materials.append(mat(kind)); o = add('ball', me); o.rotation_mode = 'QUATERNION'; balls.append(o)
# ── hall: dark, big soft lamps above, a rim from behind ──
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .52, .6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .22
floor = bpy.data.meshes.new('floor'); floor.from_pydata([(-30, -30, -.03), (30, -30, -.03), (30, 30, -.03), (-30, 30, -.03)], [], [(0, 1, 2, 3)]); floor.materials.append(mat('plastic-000000')); add('floor', floor)
for at, power, size, color in (((-2.6, -3.4, 4.6), 330, 2.2, (1, .97, .92)), ((3.0, -1.6, 4.2), 190, 2.4, (.92, .95, 1)), ((0, 4.6, 3.4), 260, 2.0, (1, .93, .7))):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = color; o = add('lamp', l); o.location = at; o.rotation_euler = (Vector(at) - Vector((0, 0, .3))).to_track_quat('Z', 'Y').to_euler()
CAM = json.loads(os.environ.get('CAM', '{"at": [0, -5.3, 6.1], "look": [0, -0.09, 0.44], "lens": 59, "res": [1200, 900]}'))
c = bpy.data.cameras.new('c'); c.lens = CAM['lens']; o = add('c', c); o.location = CAM['at']; o.rotation_euler = (o.location - Vector(CAM['look'])).to_track_quat('Z', 'Y').to_euler(); S.camera = o; S.render.resolution_x, S.render.resolution_y = CAM['res']; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB'
spin = [Quaternion() for _ in balls]; was = None
for n, f in enumerate(frames):
    for i, (x, y, z) in enumerate(f['o']):  # balls turn as they roll
        if was: d = up(x, 0, z) - up(was[i][0], 0, was[i][2]); q = d.length; spin[i] = Quaternion(Vector((-d.y, d.x, 0)), min(q, .3) / .036) @ spin[i] if q > 1e-5 else spin[i]
    was = f['o']
    if not (a <= n < b and (n - a) % step == 0): continue
    if os.path.exists(f'{out}/{n:04d}.png'): continue
    for k, (x, z, h, yaw, ramp, *spun) in zip(bots, f['b']):
        k['r'].location = up(x, 0, z); k['r'].rotation_euler.z = h; k['turret'].rotation_euler.z = yaw - FACES; k['ramp'].rotation_euler.x = ramp * math.radians(108)
        for name, s in zip(WHEELS, spun): k[name].rotation_euler.x = s % math.tau
    for e, tilt, first in zip(hives, f['h'], (1, -1)): e.rotation_euler.x = -(tilt - first) * math.radians(30)
    for o, q, at in zip(balls, spin, f['o']): o.location = up(*at); o.rotation_quaternion = q
    if n > a and f == frames[n - 1] and os.path.exists(f'{out}/{n - 1:04d}.png'): shutil.copy(f'{out}/{n - 1:04d}.png', f'{out}/{n:04d}.png'); continue  # nothing moved
    S.render.filepath = f'{out}/{n:04d}.png'; bpy.ops.render.render(write_still=True)
