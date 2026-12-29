"""Films our Into The Deep robot on the official field: it takes a sample, puts it in the high basket and hangs from the low rung.
   blender -b --python tools/deep/film.py -- <folder from model.mjs> <output folder> [first last step]
Pictures: 0000.png and so on. SAMPLES=n and SIZE=width in front of the command change the quality, ONLY=n,n,n picks single pictures,
FILM=up films only the slides going up, FILM=out only the slides reaching out. The times of the steps are in src/lib/deep.ts too.
Lengths are in mm in the robot's own axes (x to its left, y up, z to its front); angles are about x, and a positive one tips something forward and down."""
import bpy, json, math, os, re, sys
import numpy as np
from mathutils import Matrix, Quaternion, Vector
src, out, *span = sys.argv[sys.argv.index('--') + 1:]; FPS, FILM = 24, os.environ.get('FILM', 'sample'); SECONDS = 14.5 if FILM == 'sample' else 3; COUNT = int(FPS * SECONDS) + 1; a, b, step = (list(map(int, span)) + [0, COUNT, 1][len(span):])[:3]
rad, up = math.radians, lambda x, y, z: Vector((x, -z, y)) / 1000
# ── the robot's joints, from its CAD: (y, z) of each axis ──
MID, FLOOR = (99, 27), 100  # the middle of the chassis (x, z), and how far the CAD's zero is above the field's
SLIDES, ARM, WRIST, HANG, HOOK = (20.6, -33.3), (204.5, -33), (211, 117), (143.5, -106), (150, 150)
CRANK, PIN, LINK = (-16, 95), (60.2, 15.1), (153.5, -83)  # tube, crank pin, and the link's end on the slides: in one line when the slides stand, so they can't fall
SPIN, FINGER, LEVEL = (99.1, 228), (9.5, 155), rad(15.5)  # the claw's own axis (x, y); a finger's axis (to the side, z); how far the claw is turned in the CAD
HOLD = 210  # z of the middle of a held sample, with the claw level
RUNG, BAR, RUNG_IN_HOOK = (512.3, 358.8), 13, (179.6, 162.1)  # the low rung on the field (y, z), its radius, and where it lies in the hook (y, z)
MASS = (0, 35)  # shortcut: the robot's centre of mass is a guess (y, z), weigh the CAD when the angle it hangs at matters
turn = lambda p, about, t: (about[0] + (p[0] - about[0]) * math.cos(t) - (p[1] - about[1]) * math.sin(t), about[1] + (p[0] - about[0]) * math.sin(t) + (p[1] - about[1]) * math.cos(t))
def linkage(tilt):
    """The angles of the crank and the link for slides that lean `tilt` forward."""
    end = turn(LINK, SLIDES, tilt); r, l, d = math.dist(CRANK, PIN), math.dist(PIN, LINK), math.dist(CRANK, end); assert d <= r + l + .5, 'the link does not reach'
    k = math.acos(max(-1, min(1, (r * r + d * d - l * l) / (2 * r * d)))); to = math.atan2(end[0] - CRANK[0], end[1] - CRANK[1]) - k  # the crank stays on the front side
    pin = (CRANK[0] + r * math.sin(to), CRANK[1] + r * math.cos(to)); ang = lambda p, q: math.atan2(q[0] - p[0], q[1] - p[1]); return ang(CRANK, PIN) - to, ang(PIN, LINK) - ang(pin, end), pin
assert abs(linkage(0)[0]) < .06 and abs(math.degrees(linkage(rad(89.8))[0]) - 135) < 1
def sample_at(s):
    """The middle of the held sample in the robot's axes (y, z), for the state s."""
    p = turn((ARM[0] + s['ext'], ARM[1]), SLIDES, s['tilt']); w = (p[0] + (WRIST[0] - ARM[0]) * math.cos(s['arm']) - (WRIST[1] - ARM[1]) * math.sin(s['arm']), p[1] + (WRIST[0] - ARM[0]) * math.sin(s['arm']) + (WRIST[1] - ARM[1]) * math.cos(s['arm']))
    q = turn((SPIN[1], HOLD), WRIST, s['claw']); return w[0] + q[0] - WRIST[0], w[1] + q[1] - WRIST[1]
# ── what it does when. arm and claw are angles to the floor: 0 is level to the front, 90 down, -90 up, -180 to the back ──
TARGET = 53; SAMPLE = (46, 30, -25, 63)  # the sample it takes: its number in the field's CAD, its middle (x, y, z) and how it is turned there
BASKET, LIP = 1788 - 218 / math.sqrt(2), 1107
low = dict(tilt=rad(89.8), arm=rad(1.6), claw=rad(90), ext=0); Z0 = 400 + 205 - MID[1]  # where the robot stands to reach in
low['ext'] = (Z0 + MID[1] - SAMPLE[2]) - sample_at(low)[1]
high = dict(tilt=0, arm=rad(-118), claw=rad(-196), ext=0); high['ext'] = LIP + 62 - FLOOR - sample_at(high)[0]; BACK = MID[1] - sample_at(high)[1]
corner = BASKET - BACK / math.sqrt(2)
EDGE = [(-80, z) for z in range(-123, 178, 6)] + [(y, -123) for y in range(-80, 150, 5)] + [(-85, 126), (-85, -72), (2, 200), (2, 302)]  # the robot's outline from the side: bottom, back, wheels, tip of the slides lying flat
def swing(arms):
    """The robot hanging by its hooks while the arms turn: `arms` gives their angle at a time. Yields how far it leans and where its zero is on the field (y, z), picture by picture.
    A damped pendulum that can't go through the floor or the barrier (y up to 70, z up to 375), so its back slides up the barrier and then swings in over it."""
    def pose(l, r): q = turn(r, (0, 0), l); return RUNG[0] - q[0], RUNG[1] - q[1]
    def free(l, r): y0, z0 = pose(l, r); return all(y + y0 > 14 and (y + y0 > 70 or z + z0 > 375) for y, z in (turn(p, (0, 0), l) for p in EDGE))
    l = v = 0.; sub = 10; dt = 1 / FPS / sub
    for i in range(10 ** 6):
        r = turn(RUNG_IN_HOOK, HANG, arms(i * dt)); m = turn(MASS, (0, 0), l); q = turn(r, (0, 0), l); arm = (m[0] - q[0]) / 1000, (m[1] - q[1]) / 1000  # from the rung to the centre of mass
        v += (9.81 * arm[1] / (arm[0] ** 2 + arm[1] ** 2 + .15 ** 2) - 7 * v) * dt; new = l + v * dt
        if not free(new, r): new = next((n for k in range(1, 400) for n in (new - k * 5e-4, new + k * 5e-4) if free(n, r)), new); v = max(-1.5, min(1.5, (new - l) / dt))
        l = new
        if i % sub == 0: yield l, *pose(l, r)
def ease(u, a, d):
    """From 0 to 1: speeds up during the first `a` of the time, holds its speed, and slows down during the last `d`."""
    f = lambda x: x * x * x - x ** 4 / 2; u = max(0, min(1, u)); return (a * f(u / a) if u < a else u - a / 2 if u < 1 - d else 1 - a / 2 - d / 2 - d * f((1 - u) / d)) / (1 - a / 2 - d / 2)
assert abs(ease(.3, .3, .4) - ease(.3 - 1e-9, .3, .4)) < 1e-6 and abs(ease(.6, .3, .4) - ease(.6 - 1e-9, .3, .4)) < 1e-6 and ease(1, .3, .4) == 1
RAMP = {'h': (.3, .4), 'tilt': (.3, .45), 'ext': (.2, .4), 'arm': (.25, .45), 'claw': (.2, .4), 'spin': (.2, .4), 'grip': (.2, .2), 'hang': (.3, .4)}  # motors with a load start slower than servos, and all of them brake softer than they start
GRAB, DROP, ON = 3.05, 7.25, 10.75  # when the claw has the sample, when it lets go, and when the strings start to pull
STAND = RUNG[1] - turn(RUNG_IN_HOOK, HANG, rad(-90))[1] + MID[1]  # where the robot stands when its hooks close
WAY = [(0, 1.25, [(SAMPLE[0], 1050), (SAMPLE[0], 900), (SAMPLE[0], 750), (SAMPLE[0], Z0)]),  # from second to second, along a curve with these four points (x, z)
       (4.5, 6.45, [(SAMPLE[0], Z0), (SAMPLE[0], Z0 + 450), (corner - 450, corner - 450), (corner, corner)]),
       (8.2, 10.55, [(corner, corner), (corner - 500, corner - 500), (60, 1150), (60, STAND)])]
def where(t):
    k = max([i for i, w in enumerate(WAY) if t >= w[0]] or [0]); t0, t1, p = WAY[k]
    at = [tuple(sum(c * q[i] for c, q in zip(((1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3), p)) for i in (0, 1)) for u in (j / 200 for j in range(201))]
    run = np.cumsum([0] + [math.dist(q, r) for q, r in zip(at, at[1:])]); d = run[-1] * ease((t - t0) / (t1 - t0), .3, .45); return tuple(float(np.interp(d, run, [q[i] for q in at])) for i in (0, 1))
KEYS = {  # channel: (second, value), eased from one to the next
    'h': [(4.6, 180), (6.2, 225), (8.3, 225), (9.8, 360)],
    'tilt': [(.65, 0), (1.5, 89.8), (4.0, 89.8), (4.85, 0), (8.6, 0), (9.5, 89.8)],
    'ext': [(1.3, 0), (2.15, low['ext']), (3.3, low['ext']), (4.05, 0), (6.0, 0), (6.95, high['ext']), (7.7, high['ext']), (8.5, 0)],
    'arm': [(.65, -60), (1.55, -22), (2.1, -22), (2.6, 1.6), (3.1, 1.6), (3.45, -20), (4.0, -20), (4.8, -60), (6.4, -60), (7.05, -118), (7.4, -118), (8.0, -60), (8.6, -60), (9.4, -15)],
    'claw': [(.65, 0), (1.55, -10), (2.05, -10), (2.55, 90), (3.1, 90), (3.55, 30), (4.1, 0), (6.4, 0), (7.05, -196), (7.4, -196), (8.0, -60), (9.4, 0)],
    'spin': [(1.75, 0), (2.4, SAMPLE[3] - 90), (3.35, SAMPLE[3] - 90), (3.9, 0)],
    'grip': [(1.75, 1), (1.87, 0), (2.8, 0), (GRAB, 1), (DROP - .1, 1), (DROP + .05, 0), (8.1, 0), (8.4, 1)],
    'hang': [(9.1, 0), (9.65, -90), (ON, -90), (13.0, -12)],
}
if FILM != 'sample':  # the robot alone, standing still; out: as far as the 42 inch limit (R104) lets it reach
    flat = FILM == 'out'; KEYS = {k: [(0, 0)] for k in KEYS} | {'tilt': [(0, 89.8 if flat else 0)], 'arm': [(0, 0 if flat else -60)], 'grip': [(0, 1)], 'ext': [(.1, 0), (2.8, 600 if flat else 780)]}; WAY = [(0, 1, [(MID[0], 0)] * 4)]
def out_by(ext, i):
    """How far stage i has moved when the last one has moved `ext`. Going up, the last stage carries the least and leaves first."""
    return sum(max(0, min(195, ext - 195 * (4 - k))) for k in range(1, i + 1)) if FILM == 'up' else ext * i / 4
def key(name, t):
    ks = KEYS[name]
    for (t0, v0), (t1, v1) in zip(ks, ks[1:]):
        if t < t0: return v0
        if t < t1: return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0), *RAMP[name])
    return ks[-1][1]
def state(t): s = {k: key(k, t) for k in KEYS}; s.update({k: rad(s[k]) for k in ('h', 'tilt', 'arm', 'claw', 'spin', 'hang')}); s['x'], s['z'] = where(t); return s
# ── scene ──
os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.denoising_use_gpu = True; S.cycles.samples = int(os.environ.get('SAMPLES', 24)); S.cycles.max_bounces = 4; S.cycles.transparent_max_bounces = 12; S.render.use_persistent_data = True; S.view_settings.view_transform = 'Khronos PBR Neutral'
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
for d in p.devices: d.use = d.type == 'METAL'
S.cycles.device = 'GPU'
LOOKS = {'printed': dict(color=(.03, .03, .032), rough=.55), 'aluminium': dict(color=(.72, .73, .75), metal=1, rough=.38), 'rubber': dict(color=(.02, .02, .021), rough=.8), 'poly': dict(color=(.85, .9, .95), rough=.08, alpha=.13), 'band': dict(color=(.8, .62, .3), rough=.6), 'string': dict(color=(1, .82, .02), rough=.5, emit=.35),
         'string-back': dict(color=(.42, .16, .95), rough=.5, emit=.5), 'foam': dict(color=(.075, .075, .08), rough=.95), 'tape-red': dict(color=(.8, .01, .01), rough=.6), 'tape-blue': dict(color=(.01, .06, .8), rough=.6), 'tape-white': dict(color=(.8, .8, .8), rough=.6), 'sample-yellow': dict(color=(1, .68, .0), rough=.4), 'sample-red': dict(color=(.75, .012, .01), rough=.4), 'sample-blue': dict(color=(.01, .06, .75), rough=.4)}
made = {}
def mat(name):
    if name in made: return made[name]
    k = LOOKS.get(name) or dict(color=tuple((int(name[i:i + 2], 16) / 255) ** 2.2 for i in (8, 10, 12)), rough=.45); m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes['Principled BSDF'].inputs
    if name == 'plastic-000000': n['Specular IOR Level'].default_value = 0
    n['Base Color'].default_value = (*k['color'], 1); n['Metallic'].default_value = k.get('metal', 0); n['Roughness'].default_value = k['rough']; n['Alpha'].default_value = k.get('alpha', 1); n['Emission Color'].default_value = (*k['color'], 1); n['Emission Strength'].default_value = k.get('emit', 0); made[name] = m; return m
def add(name, data, parent=None): o = bpy.data.objects.new(name, data); S.collection.objects.link(o); o.parent = parent; return o
def load(file):
    had = set(S.objects); bpy.ops.import_scene.gltf(filepath=f'{src}/{file}.glb'); got = {}
    for o in [o for o in S.objects if o not in had]:
        if o.type != 'MESH': continue
        o.data.transform(o.matrix_world); who, look = re.sub(r'\.\d+$', '', o.name).split('|'); o.data.materials.clear(); o.data.materials.append(mat(look if look != 'tag' else 'tape-white'))
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=rad(32)); o.select_set(False); got.setdefault(who, []).append(o.data); S.collection.objects.unlink(o)
    return got
robot, field = load('robot'), load('field')
# ── the robot: joints inside joints, each one an empty at its axis ──
root = add('robot', None); lean = add('lean', None, root); J = {'base': (lean, Vector())}
def joint(name, parent, at): e = add(name, None, J[parent][0]); e.location = at - J[parent][1]; e.rotation_mode = 'QUATERNION'; J[name] = (e, at); return e
yz = lambda p, x=0: up(x, *p)
joint('slides', 'base', yz(SLIDES)); joint('crank', 'base', yz(CRANK)); joint('link', 'base', yz(PIN)); joint('hang', 'base', yz(HANG)); joint('hook', 'hang', yz(HOOK))
def open_by(at):
    """How far the bar, at (y, z) in the arms' own axes, pushes the sprung hook open: as little as lets it pass without cutting into it."""
    for a in range(0, 120):
        c = np.array(turn(at, HOOK, -rad(a / 2))); u = np.clip(((c - HOOK_A) * HOOK_D).sum(1) / np.maximum((HOOK_D ** 2).sum(1), 1e-9), 0, 1)
        if np.hypot(*(HOOK_A + HOOK_D * u[:, None] - c).T).min() >= BAR - .1: return rad(a / 2)
    raise AssertionError(f'the hook cannot pass the bar at {at}')
vs = np.array([(v.co.z * 1000, -v.co.y * 1000) for me in robot['hook'] for v in me.vertices]); es = np.array([e.vertices[:] for e in robot['hook'][0].edges]); HOOK_A = vs[es[:, 0]]; HOOK_D = vs[es[:, 1]] - HOOK_A; assert len(robot['hook']) == 1
for i in range(5): joint(f'stage{i}', 'slides', yz(SLIDES))
joint('arm', 'stage4', yz(ARM)); joint('wrist', 'arm', yz(WRIST)); joint('claw', 'wrist', up(*SPIN, 0)); side = Vector((math.cos(LEVEL), 0, math.sin(LEVEL))); AXIS = Vector((-math.sin(LEVEL), 0, math.cos(LEVEL)))
for n, k in (('l', 1), ('r', -1)): joint(f'finger-{n}', 'claw', up(*SPIN, FINGER[1]) + side * k * FINGER[0] / 1000)
for n in ('l1', 'l2', 'r1', 'r2'): vs = [v.co for me in robot[f'wheel-{n}'] for v in me.vertices]; joint(f'wheel-{n}', 'base', Vector([(min(v[i] for v in vs) + max(v[i] for v in vs)) / 2 for i in range(3)]))
for who, meshes in robot.items():
    for me in meshes: o = add(who, me, J[who][0]); o.location = -J[who][1]
# one string on each side, over the pulleys of every stage: (y, z, stage) from the spool to the foot of the last one, seen from the back
def string(parent, look='string', w=.0008 if FILM == 'sample' else .0013): c = bpy.data.curves.new('string', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = w; c.bevel_resolution = 1; c.materials.append(mat(look)); s = c.splines.new('POLY'); add('string', c, parent); return c, s
ROUTE = [(20, 20, -52, 0), (20, 42, -71, 0), (17, 314, -71, 0), (17, 343, -51, 0)] + [q for k in (1, 2, 3) for q in ((10 + 10 * k, 66, -51, k), (17 + 10 * k, 343, -51, k))] + [(50, 72, -51, 4)]
HOME = [(56, 38, -45, 0), (56, 72, -51, 4)]  # the way back needs no pulleys: from the inner drum straight to the last stage
strings = [(route, left, string(J['slides'][0], look)[1]) for route, look in ((ROUTE, 'string'), (HOME, 'string-back')) for left in (0, 1)]
for route, _, sp in strings: sp.points.add(len(route) - 1)
# ── the field, with the printed AprilTag sheets that its CAD leaves blank ──
for who, meshes in field.items() if FILM == 'sample' else ():
    if who.startswith('sample-') and int(who[7:]) == TARGET: continue
    if who.startswith('tag-'):
        me = meshes[0]; vs = [v.co for v in me.vertices]; lo, hi = [min(v[i] for v in vs) for i in range(3)], [max(v[i] for v in vs) for i in range(3)]; c = Vector([(p + q) / 2 for p, q in zip(lo, hi)]); n = Vector((-c.x, 0, 0) if abs(c.x) > abs(c.y) else (0, -c.y, 0)).normalized(); r = Vector((0, 0, 1)).cross(n); w = max(hi[0] - lo[0], hi[1] - lo[1]) / 2; h = (hi[2] - lo[2]) / 2; z = Vector((0, 0, h))
        q = bpy.data.meshes.new(who); q.from_pydata([c + n * .0006 + r * w * i + z * j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [], [(0, 1, 2, 3)]); uv = q.uv_layers.new()
        for l, at in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = at
        m = bpy.data.materials.new(who); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{os.path.abspath(src)}/{who}.png'); m.node_tree.links.new(t.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); q.materials.append(m); add(who, q)
    for me in meshes: add(who, me)
piece = add('piece', None); piece.rotation_mode = 'QUATERNION'; home = Matrix.Translation(up(*SAMPLE[:3]))
for me in field[f'sample-{TARGET}'] if FILM == 'sample' else (): o = add('piece', me, piece); o.location = -up(*SAMPLE[:3])
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .52, .6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .3 if FILM == 'sample' else 1.1
# the hall is only seen as light: behind the field it stays black
n, l = w.node_tree.nodes, w.node_tree.links; ray, dark, both = n.new('ShaderNodeLightPath'), n.new('ShaderNodeBackground'), n.new('ShaderNodeMixShader'); dark.inputs[0].default_value = (0, 0, 0, 1); l.new(ray.outputs['Is Camera Ray'], both.inputs[0]); l.new(n['Background'].outputs[0], both.inputs[1]); l.new(dark.outputs[0], both.inputs[2]); l.new(both.outputs[0], n['World Output'].inputs[0])
floor = bpy.data.meshes.new('floor'); floor.from_pydata([(-30, -30, -.03), (30, -30, -.03), (30, 30, -.03), (-30, 30, -.03)], [], [(0, 1, 2, 3)]); floor.materials.append(mat('plastic-000000')); add('floor', floor)
for at, power, size, color in (((3.6, -3.6, 4.2), 420, 2.4, (1, .97, .92)), ((-2.4, -3.4, 3.6), 260, 2.4, (.92, .95, 1)), ((.5, 3.6, 3.4), 240, 2.0, (1, .93, .7))):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = color; o = add('lamp', l); o.location = at; o.rotation_euler = (Vector(at) - Vector((.6, -.6, .3))).to_track_quat('Z', 'Y').to_euler()
# camera: (second, from, to), metres, in Blender's axes
CAM = [(0, (-1.25, -1.95, .95), (.02, -.68, .24)), (1.5, (-1.0, -1.6, .85), (.04, -.36, .2)), (2.6, (-.72, -1.22, .8), (.06, -.17, .12)), (3.4, (-.72, -1.22, .8), (.06, -.2, .15)), (4.8, (-1.15, -1.7, .9), (.12, -.6, .3)), (6.5, (-.5, -2.35, 1.2), (1.32, -1.42, .7)), (7.8, (-.5, -2.35, 1.2), (1.32, -1.42, .7)), (9.9, (-1.2, -1.65, .7), (.05, -.58, .32)), (14.5, (-1.05, -1.5, .6), (.05, -.46, .33))]
if FILM == 'up': CAM = [(0, (.7, 1.5, .92), (0, 0, .655)), (4, (.7, 1.5, .92), (0, 0, .655))]
if FILM == 'out': CAM = [(0, (1.3, -1.12, .86), (0, -.37, .13)), (4, (1.3, -1.12, .86), (0, -.37, .13))]
CAM = json.loads(os.environ['CAM']) if 'CAM' in os.environ else CAM
def mix(i, t):
    for q, r in zip(CAM, CAM[1:]):
        if t <= r[0]: u = max(0, (t - q[0]) / (r[0] - q[0])); u = u * u * (3 - 2 * u); return Vector(q[i]).lerp(Vector(r[i]), u)
    return Vector(CAM[-1][i])
c = bpy.data.cameras.new('c'); c.lens = 40; cam = add('c', c); S.camera = cam; W = int(os.environ.get('SIZE', 1280)); S.render.resolution_x, S.render.resolution_y = W, {'up': W, 'out': W // 2}.get(FILM, W * 3 // 4); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB'
X = Vector((1, 0, 0)); held = None; spin = dict(l1=0., l2=0., r1=0., r2=0.); was = None; fell = None; hangs = swing(lambda t: rad(key('hang', math.ceil(ON * FPS) / FPS + t)))
for n in range(COUNT):
    t = n / FPS; s = state(t); y, z, l = 0, s['z'], 0.
    on = FILM == 'sample' and t >= ON
    if on: l, y, z = next(hangs); y -= FLOOR
    root.location = up(s['x'], FLOOR + y, z); root.rotation_euler.z = s['h']; lean.rotation_mode = 'XYZ'; lean.rotation_euler.x = l; lean.location = up(-MID[0], 0, 0 if on else -MID[1])
    q = lambda who, ang, axis=X: setattr(J[who][0], 'rotation_quaternion', Quaternion(axis, ang))
    crank, link, pin = linkage(s['tilt']); q('slides', s['tilt']); q('crank', crank); q('link', link); J['link'][0].location = yz(pin)
    for i in range(5): J[f'stage{i}'][0].location = up(0, out_by(s['ext'], i), 0)
    q('arm', s['arm'] - s['tilt']); q('wrist', s['claw'] - s['arm']); q('claw', s['spin'] + LEVEL, Vector((0, 1, 0)))
    for n_, k in (('l', 1), ('r', -1)): q(f'finger-{n_}', -k * rad(33) * s['grip'], AXIS)
    q('hang', s['hang']); q('hook', open_by(turn((RUNG[0] - FLOOR, RUNG[1] - z + MID[1]), HANG, -s['hang'])) if FILM == 'sample' and not on else 0)
    for route, left, sp in strings:
        for pt, (x, py, pz, k) in zip(sp.points, route): pt.co = (*(up(198 - x if left else x, py + out_by(s['ext'], k), pz) - yz(SLIDES)), 1)
    now = (s['x'], z, s['h'])
    if was and not on:
        dx, dz, dh = now[0] - was[0], now[1] - was[1], now[2] - was[2]; f, g = dx * math.sin(now[2]) + dz * math.cos(now[2]), dx * math.cos(now[2]) - dz * math.sin(now[2])
        for w_, left, front in (('l1', -1, 1), ('l2', 1, 1), ('r1', -1, -1), ('r2', 1, -1)): spin[w_] += (f - g * left * front - dh * left * 200) / 48
    was = now
    for k, v in spin.items(): q(f'wheel-{k}', v)
    bpy.context.view_layer.update()
    hand = J['claw'][0].matrix_world @ Matrix.Rotation(-LEVEL, 4, Vector((0, 1, 0)))
    if t < GRAB: piece.matrix_world = Matrix.Translation(up(*SAMPLE[:3]))
    elif t < DROP: held = held or hand.inverted() @ piece.matrix_world; piece.matrix_world = hand @ held; fell = piece.matrix_world.copy()
    else: d = min(.5 * 9.81 * (t - DROP) ** 2, fell.translation.z - 1.02); piece.matrix_world = Matrix.Translation(Vector((0, 0, -d))) @ fell
    if (str(n) not in os.environ['ONLY'].split(',') if 'ONLY' in os.environ else not (a <= n < b and (n - a) % step == 0)) or os.path.exists(f'{out}/{n:04d}.png'): continue
    cam.location = mix(1, t); cam.rotation_euler = (cam.location - mix(2, t)).to_track_quat('Z', 'Y').to_euler(); S.render.filepath = f'{out}/{n:04d}.png'; bpy.ops.render.render(write_still=True)
