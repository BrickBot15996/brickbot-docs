"""Renders CAD parts (from extract.mjs) as transparent images, seen straight down their axis.
   blender -b --python tools/parts/render.py -- <ply folder> <output folder> [only these names]
Everything that turns on the page is lit evenly from all round, so it can be rotated; the page adds the fixed shine (src/lib/parts.ts).
Writes parts.json: size in mm, and for gears the angle of a tooth, so they can be meshed."""
import bpy, json, math, os, sys
from mathutils import Matrix, Vector
src, out, *only = sys.argv[sys.argv.index('--') + 1:]
PX = 12  # pixels per mm
os.makedirs(out, exist_ok=True)

def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 96; s.cycles.use_denoising = True; s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    p = bpy.context.preferences.addons['cycles'].preferences
    try:
        p.compute_device_type = 'METAL'; p.get_devices()
        for d in p.devices: d.use = True
        s.cycles.device = 'GPU'
    except Exception: pass
    return s

def material(color, metal=1.0, rough=0.34, grain=0.02):
    m = bpy.data.materials.new('m'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    edge = n.new('ShaderNodeBevel'); edge.inputs['Radius'].default_value = 0.22; edge.samples = 6
    noise = n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 9; noise.inputs['Detail'].default_value = 4
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = grain; geo = n.new('ShaderNodeTexCoord')
    l.new(geo.outputs['Object'], noise.inputs['Vector']); l.new(noise.outputs['Fac'], bump.inputs['Height']); l.new(edge.outputs['Normal'], bump.inputs['Normal']); l.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m
ALU = dict(color=(0.78, 0.79, 0.81)); STEEL = dict(color=(0.52, 0.52, 0.54), rough=0.28); DARK = dict(color=(0.16, 0.16, 0.17), rough=0.32); BRASS = dict(color=(0.80, 0.42, 0.07), rough=0.26)
RED = dict(color=(0.34, 0.006, 0.028), metal=0, rough=0.42, grain=0.0); YELLOW = dict(color=(0.95, 0.80, 0.01), metal=0, rough=0.45); BLACK = dict(color=(0.02, 0.02, 0.022), metal=0, rough=0.5)

FACE = {'z': Matrix(), '-z': Matrix.Rotation(math.pi, 4, 'X'), 'y': Matrix.Rotation(math.pi / 2, 4, 'X'), '-y': Matrix.Rotation(-math.pi / 2, 4, 'X'), 'x': Matrix.Rotation(-math.pi / 2, 4, 'Y'), '-x': Matrix.Rotation(math.pi / 2, 4, 'Y')}
def smooth(o):
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(28)); o.select_set(False); return o
def part(name, face, mat, front=0.0, centre=None):
    """Load a part with its `face` side towards the viewer, its axis on the origin and its front at height `front`."""
    bpy.ops.wm.ply_import(filepath=f'{src}/{name}.ply'); o = bpy.context.object
    o.data.transform(FACE[face]); xs, ys, zs = zip(*(v.co for v in o.data.vertices))
    cx, cy = centre if centre else ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
    o.data.transform(Matrix.Translation((-cx, -cy, front - max(zs)))); o.data.materials.clear(); o.data.materials.append(material(**mat)); return smooth(o)
def prism(points, z0, z1, mat):
    n = len(points); me = bpy.data.meshes.new('p'); me.from_pydata([(x, y, z) for z in (z0, z1) for x, y in points], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])
    o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); me.materials.append(material(**mat)); return smooth(o)
def disc(r, z0, z1, mat, n=128): return prism([(r * math.cos(i * math.tau / n), r * math.sin(i * math.tau / n)) for i in range(n)], z0, z1, mat)
def rex(z0, z1):  # 8 mm REX: a hexagon with its corners rounded off
    pts = []
    for i in range(120):
        a = i * math.tau / 120; pts.append((min(4, 3.5 / math.cos((a % (math.pi / 3)) - math.pi / 6)), a))
    return prism([(r * math.cos(a), r * math.sin(a)) for r, a in pts], z0, z1, STEEL)

def light(directional):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    c, sep, ramp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB'); l.new(c.outputs['Generated'], sep.inputs[0]); l.new(sep.outputs['Z'], ramp.inputs[0]); l.new(ramp.outputs[0], n['Background'].inputs[0])
    e = ramp.color_ramp.elements; e[0].position = 0.0; e[0].color = (0.03, 0.03, 0.035, 1); e[1].position = 1.0; e[1].color = (0.44, 0.44, 0.45, 1)
    for at, v in ((0.35, 0.10), (0.58, 1.5), (0.80, 1.1), (0.94, 0.5)): e.new(at).color = (v, v, v, 1)
    n['Background'].inputs[1].default_value = 0.4 if directional else 1.0
    if directional:
        a = bpy.data.lights.new('a', 'AREA'); a.energy = 260000; a.size = 90; o = bpy.data.objects.new('a', a); o.location = (-130, 170, 190); o.rotation_euler = Vector(o.location).to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(o)

def shoot(name, size, tilt=0.0, high=None):
    """`size` mm of the plane z = 0 fill the image exactly. Slight perspective shows the walls of the holes."""
    s = bpy.context.scene; high = high or size; far = size * 5; c = bpy.data.cameras.new('c'); c.sensor_fit = 'HORIZONTAL'; c.angle = 2 * math.atan(size / 2 / far); c.clip_end = far * 3
    o = bpy.data.objects.new('c', c); o.location = (0, -far * math.sin(tilt), far * math.cos(tilt)); o.rotation_euler = (tilt, 0, 0); s.collection.objects.link(o); s.camera = o
    s.render.resolution_x = round(size * PX); s.render.resolution_y = round(high * PX); s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'{out}/{name}.png'
    bpy.ops.render.render(write_still=True)

def tooth_angle(o, teeth):
    """Angle of a tooth tip on screen (clockwise, y down), from the vertices at the rim."""
    top = max(math.hypot(v.co.x, v.co.y) for v in o.data.vertices); s = c = 0
    for v in o.data.vertices:
        if math.hypot(v.co.x, v.co.y) > top - 0.05: a = math.atan2(-v.co.y, v.co.x) * teeth; s += math.sin(a); c += math.cos(a)
    return math.atan2(s, c) / teeth

info = {}
def job(name, size, build, directional=False, **shot):
    if only and name not in only: return
    scene(); light(directional); extra = build() or {}; shoot(name, size, **shot); info[name] = {'mm': size, 'high': shot.get('high') or size, **extra}
def hub_gear(name, teeth):
    def build():
        g = part(name, 'z', ALU); part('hub', 'x', DARK, front=-6.05, centre=(0, 0)); rex(-30, 3)
        return {'teeth': teeth, 'tooth': tooth_angle(g, teeth)}
    return build
def pinion():
    g = part('pinion20', 'y', STEEL); disc(3, -20, 1.5, DARK); return {'teeth': 20, 'tooth': tooth_angle(g, 20)}
def brass():
    g = part('brass40', '-y', BRASS); disc(3.2, -12, -3, DARK); return {'teeth': 40, 'tooth': tooth_angle(g, 40)}
def bearing():
    part('race-out', 'z', STEEL); part('race-in', 'z', ALU, front=-0.1); disc(6.2, -4, -0.9, BLACK); rex(-20, 1.5)
def motor():
    disc(18.5, -40, -1.2, BLACK); disc(17.2, -5, 0, DARK); disc(11, -5, 0.8, STEEL)
    for i in range(4): a = math.pi / 4 + i * math.pi / 2; b = disc(1.7, -1, 0.7, STEEL, 48); b.location = (14 * math.cos(a), 12.5 * math.sin(a), 0)
def spool():
    disc(23, -12, 0, YELLOW); disc(20, -12, 0.01, YELLOW)
def brick(w, layers):
    H = 11.5
    def build():
        for k in range(layers):
            y = (k - layers / 2) * H; b = prism([(-w / 2, y + .06), (w / 2, y + .06), (w / 2, y + H - .06), (-w / 2, y + H - .06)], -16, 0, RED)
        n = round(w / 11)
        for i in range(n):
            for z in (-4.5, -11.5):
                s = disc(3.2, 0, 2.4, RED, 64); s.matrix_world = Matrix.Translation(((i - (n - 1) / 2) * w / n, layers / 2 * H, z)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
    return build

job('gear90', 75, hub_gear('gear90', 90)); job('gear48', 41, hub_gear('gear48', 48)); job('gear20', 18.5, pinion); job('gear40', 35, brass)
job('bearing', 16, bearing, True); job('motor', 38, motor, True); job('spool', 47, spool, True)
for kg, w, n in ((3, 24, 2), (9, 34, 3), (15, 45, 4)): job(f'brick{kg}', w + 5, brick(w, n), True, tilt=math.radians(-14), high=n * 11.5 + 12)
path = f'{out}/parts.json'
if os.path.exists(path): info = {**json.load(open(path)), **info}
json.dump(info, open(path, 'w'), indent=1)
