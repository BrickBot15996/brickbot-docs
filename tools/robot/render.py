"""Renders the whole robot for the home page and the course covers.
   blender -b --python tools/robot/render.py -- <robot.glb from unpack.mjs> <folder with decal-*.webp> <output folder> <job> [job ...]
Jobs: hero, top, build[:first:last:step], cover:<name>, wire, inside[:first:last:step], drive[:first:last:step]. Put DRAFT=1 before the command for quick, rough pictures. Parts are named "<mover>|<material>"; units are metres, y up in the CAD, z up here."""
import bmesh, bpy, json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import run
from mathutils import Matrix, Vector
glb, decals, out, *jobs = sys.argv[sys.argv.index('--') + 1:]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.view_settings.view_transform = 'Khronos PBR Neutral'
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
for d in p.devices: d.use = d.type == 'METAL'
S.cycles.device = 'GPU'; S.render.use_persistent_data = True
bpy.ops.import_scene.gltf(filepath=glb)
parts = [o for o in S.objects if o.type == 'MESH']
for o in parts:
    m = o.matrix_world.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix()

# ── Materials ──
def mat(name, color, metal=0.0, rough=0.5, coat=0.0, alpha=1.0, grain=0.0, image=None, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Alpha'].default_value = alpha
    if grain:
        t, u, c = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump'), n.new('ShaderNodeTexCoord'); t.inputs['Scale'].default_value = 900; u.inputs['Strength'].default_value = grain; u.inputs['Distance'].default_value = 0.0004
        l.new(c.outputs['Object'], t.inputs['Vector']); l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    if image:
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(image); l.new(t.outputs['Color'], b.inputs['Base Color']); l.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return m
lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
FIXED = {'carbon': dict(color=(.018, .018, .02), rough=.38, coat=.6), 'carbon-tube': dict(color=(.018, .018, .02), rough=.38, coat=.6), 'printed': dict(color=(.02, .02, .021), rough=.6, grain=.35), 'aluminium': dict(color=(.72, .73, .75), metal=1, rough=.34, grain=.12),
         'steel': dict(color=(.55, .55, .57), metal=1, rough=.24), 'rubber': dict(color=(.012, .012, .013), rough=.8, grain=.4), 'silicone': dict(color=(.30, .06, .62), rough=.42, grain=.15), 'poly': dict(color=(.85, .9, .95), rough=.05, alpha=.14), 'ball-purple': dict(color=(.16, .01, .55), rough=.35, coat=.3)}
made = {}
for o in parts:
    key = re.sub(r'\.\d+$', '', o.name).split('|')[1]; o['mover'], o['mat'] = o.name.split('|')[0], key
    if key not in made: made[key] = mat(key, **(FIXED.get(key) or FIXED['poly'] if key in FIXED or key.startswith('poly') else dict(color=lin(key[8:14]), rough=.42, grain=.1)))
    o.data.materials.clear(); o.data.materials.append(made[key])

# ── The printed panels: a second face just outside each polycarbonate plate, with the print on it ──
OUT = {'28': (0, 0, -1), '32': (-1, 0, 0), '34': (1, 0, 0), '61': (1, 0, 0), '62': (-1, 0, 0)}  # as in brick-web's scene.ts, in the CAD's axes
cad = lambda v: Vector((v[0], -v[2], v[1]))
for o in list(parts):
    k = o['mat'][5:] if o['mat'].startswith('poly-') else None
    if not k: continue
    n = cad(OUT[k]); up = Vector((0, 0, 1)); right = up.cross(n); polys = [f for f in o.data.polygons if f.normal.dot(n) > .9]
    pts = [[o.data.vertices[i].co.copy() for i in f.vertices] for f in polys]; hs = [q.dot(right) for f in pts for q in f]; vs = [q.z for f in pts for q in f]
    me = bpy.data.meshes.new('decal'); flat = [q + n * .0003 for f in pts for q in f]; at, faces = 0, []
    for f in pts: faces.append(tuple(range(at, at + len(f)))); at += len(f)
    me.from_pydata(flat, [], faces); uv = me.uv_layers.new()
    for l in me.loops: q = flat[l.vertex_index]; uv.data[l.index].uv = ((q.dot(right) - min(hs)) / (max(hs) - min(hs)), (q.z - min(vs)) / (max(vs) - min(vs)))
    d = bpy.data.objects.new(f'decal{k}', me); S.collection.objects.link(d); me.materials.append(mat(f'decal{k}', (1, 1, 1), rough=.4, coat=.3, image=f'{decals}/decal-{k}.webp', emit=.12)); d['mover'], d['mat'] = 'chassis', f'decal-{k}'; parts.append(d)
for o in parts:
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    if not o['mat'].startswith('decal'): bpy.ops.mesh.customdata_custom_splitnormals_clear(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32))
    o.select_set(False)
# one object per real part, so that they can fly apart or light up on their own
whole, parts = parts, []
for o in whole:
    if o['mat'].startswith(('decal', 'poly')): parts.append(o); continue
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT'); parts += list(bpy.context.selected_objects)
bpy.ops.object.select_all(action='DESELECT')
box = {}
for o in parts: q = [Vector(v) for v in o.bound_box]; box[o.name] = sum(q, Vector()) / 8
SKIN = [o for o in parts if o['mat'].startswith(('decal', 'poly-'))]

# ── Light: dark hall, one warm key, a yellow rim and a cool one ──
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .52, .6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .3
def area(at, power, size, color=(1, 1, 1), look=(0, 0, .2)):
    a = bpy.data.lights.new('a', 'AREA'); a.energy = power; a.size = size; a.color = color; o = bpy.data.objects.new('a', a); o.location = at; o.rotation_euler = (Vector(at) - Vector(look)).to_track_quat('Z', 'Y').to_euler(); S.collection.objects.link(o); return o
def lights(turn=0.0):
    r = Matrix.Rotation(turn, 3, 'Z')
    for at, power, size, color in (((-1.1, -1.5, 1.5), 95, .9, (1, .97, .92)), ((1.4, -.9, .7), 42, 1.2, (.9, .93, 1)), ((1.1, 1.3, 1.0), 75, .7, (1, .86, .1)), ((-1.3, 1.1, .8), 34, .7, (.75, .82, 1)), ((0, 0, 1.9), 34, 1.4, (1, 1, 1))): area(r @ Vector(at), power, size, color)
def camera(angle, dist, lift=.17, look=(0, 0, .2), lens=50, res=(1600, 1000), shift=(0, 0)):
    a = math.radians(angle); eye = Vector((math.cos(a) * math.cos(lift), -math.sin(a) * math.cos(lift), math.sin(lift))) * dist + Vector(look)
    c = bpy.data.cameras.new('c'); c.lens = lens; c.shift_x, c.shift_y = shift; o = bpy.data.objects.new('c', c); o.location = eye; o.rotation_euler = (eye - Vector(look)).to_track_quat('Z', 'Y').to_euler(); S.collection.objects.link(o); S.camera = o; c.clip_start = .01
    S.render.resolution_x, S.render.resolution_y = res; return a
DRAFT = 'DRAFT' in os.environ
def still(name, samples=160, transparent=True):
    S.cycles.samples = 16 if DRAFT else samples; S.render.resolution_percentage = 50 if DRAFT else 100; S.render.film_transparent = transparent; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'; S.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
def clear():
    for o in list(S.objects):
        if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o)

HERO = dict(angle=52, dist=1.95, lift=.2, look=(0, 0, .19), res=(1920, 1200))
COVER = {  # name: camera; bare: without the printed side panels; cad: as it looks in Onshape
    'wheel': dict(angle=22, dist=.8, lift=.2, look=(.12, -.05, .09), bare=1),
    'intake': dict(angle=72, dist=.85, lift=.42, look=(0, -.17, .17)),
    'shooter': dict(angle=-50, dist=.85, lift=.35, look=(0, .03, .30)),
    'plates': dict(angle=14, dist=1.15, lift=.12, look=(0, 0, .17), bare=1),
    'wiring': dict(angle=168, dist=.9, lift=.25, look=(-.05, -.03, .16), bare=1),
    'panels': dict(angle=-22, dist=1.25, lift=.16, look=(0, 0, .19)),
    'cad': dict(angle=48, dist=1.35, lift=.5, look=(0, 0, .17), cad=1),
    'cad-real': dict(angle=48, dist=1.35, lift=.5, look=(0, 0, .17)),
    'plan': dict(angle=0, dist=1.3, lift=math.pi / 2 - .001, look=(0, 0, .17), cad=1),
}
# ── What moves (measurements from brick-web's rig.ts, turned to z up) ──
TURRET, FACING = Vector((0, .021, 0)), math.degrees(math.atan2(.8407, -.5415))  # the turret's axis, and where it faces in the CAD
WHEELS = [Vector((x, -z, y)) for x, y, z in ((-.146, .044, .1106), (.146, .044, .1106), (-.146, .044, -.1136), (.146, .044, -.1136))]
WHEEL_R, FLOOR, BALL_R = .0515, -.0075, .0635
rigged = {}
def rig():
    """Hangs every part on the thing it moves with, once."""
    if rigged: return rigged
    def empty(name, at=Vector(), parent=None): e = bpy.data.objects.new(name, None); S.collection.objects.link(e); e.parent = parent; e.location = at; return e
    rigged['robot'] = r = empty('robot'); rigged['turret'] = t = empty('turret', TURRET, r); rigged['wheels'] = ws = [empty(f'wheel{i}', at, r) for i, at in enumerate(WHEELS)]; axes = [Vector((0, -z, y)) for y, z, _ in SHAFTS]; rigged['shafts'] = hs = [empty(f'shaft{i}', at, r) for i, at in enumerate(axes)]
    for o in parts:
        if o['mover'] == 'ball': continue
        e, at = (t, TURRET) if o['mover'] in ('turret', 'flywheel', 'stopper') else (ws[int(o['mover'][5])], WHEELS[int(o['mover'][5])]) if o['mover'].startswith('wheel') else (hs[int(o['mover'][5])], axes[int(o['mover'][5])]) if o['mover'].startswith('shaft') else (r, Vector())
        o.parent = e; o.matrix_parent_inverse = Matrix.Translation(-at)
    return rigged
def aim(view): rig()['turret'].rotation_euler.z = math.radians(90 - view - FACING)  # view: degrees clockwise from the robot's right side, seen from above. The real one reaches -225 to 45
def span(job, n): a = list(map(int, job.split(':')[1:])); return range(*(a + [n, 1][len(a) - 1:] if a else [n]))
def plane(size, m, z=FLOOR): me = bpy.data.meshes.new('floor'); h = size / 2; me.from_pydata([(-h, -h, z), (h, -h, z), (h, h, z), (-h, h, z)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('floor', me); S.collection.objects.link(o); me.materials.append(m); return o
def bare_ball(m): o = balls[0].copy(); o.data = balls[0].data.copy(); o.data.transform(Matrix.Translation(-box[balls[0].name])); o.parent = None; o.matrix_world = Matrix(); o.data.materials.clear(); o.data.materials.append(m); o.hide_render = False; S.collection.objects.link(o); return o
def world(color, strength): b = w.node_tree.nodes['Background'].inputs; b[0].default_value = (*color, 1); b[1].default_value = strength
XRAY = dict(angle=180, dist=2, lift=0, look=(0, -.12, .2502), res=(1600, 1326))  # flat, straight from the left: .64 m wide, the frame BallPath.astro counts on
SHAFTS = [(.1377, .2304, 1), (.1656, .1592, 1), (.181, .0865, 1), (.1946, .0544, 1), (.1616, -.103, 1), (.1318, -.0887, -1), (.1946, -.1019, -1)]  # y, z in the CAD, and which way each turns
FLY, FLY_AXIS = Vector((.0789, .0734, .274)), Vector((.5478, -.8366, 0)).normalized()
extra = []  # things a job adds, taken away again after it
def show_skin(on):
    for o in SKIN: o.hide_render = not on
balls = [o for o in parts if o['mover'] == 'ball']
for o in balls: o.hide_render = True
for job in jobs:
    clear()
    for o in extra: bpy.data.objects.remove(o)
    extra = []
    world((.5, .52, .6), .3)
    if job == 'hero': lights(math.radians(90 - HERO['angle'])); camera(**HERO); still('hero')
    elif job == 'top':
        lights(); area((0, 0, 1.6), 30, 1.2); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = .52; o = bpy.data.objects.new('c', c); o.location = (0, 0, 2); S.collection.objects.link(o); S.camera = o; S.render.resolution_x = S.render.resolution_y = 640; still('top')
    elif job.startswith('cover:'):
        k = dict(COVER[job[6:]]); show_skin(not k.pop('bare', 0)); cad = k.pop('cad', 0); lights(math.radians(90 - k['angle'])); camera(**k, res=(1600, 1000))
        if cad:
            S.render.engine = 'BLENDER_WORKBENCH'; h = S.display.shading; h.light = 'STUDIO'; h.color_type = 'OBJECT'; h.show_cavity = True; h.cavity_type = 'BOTH'; h.show_object_outline = True; h.object_outline_color = (.02, .02, .02); h.show_shadows = True; h.shadow_intensity = .25; S.display.render_aa = '32'; S.view_settings.view_transform = 'Standard'
            for o in parts: m = o['mat']; c = (.93, .84, .1) if o['mover'].startswith('wheel') and m.startswith('plastic') else (.62, .4, .82) if m == 'silicone' else (.36, .37, .39) if m in ('printed', 'rubber', 'carbon') else (.78, .8, .83); o.color = (*c, 1)
        still(f'cover-{job[6:]}'); show_skin(True); S.render.engine = 'CYCLES'; S.view_settings.view_transform = 'Khronos PBR Neutral'
    elif job == 'wire':  # the "cad-real" cover as a line drawing: every real edge that nothing hides
        k = COVER['cad-real']; camera(**k, res=(1600, 1000)); lines = bpy.data.curves.new('wire', 'CURVE'); lines.dimensions = '3D'; bpy.context.view_layer.update(); lines.bevel_depth = .0006; lines.bevel_resolution = 0
        for o in parts:
            if o.hide_render or o['mat'].startswith('decal'): continue
            bm = bmesh.new(); bm.from_mesh(o.data); big = max(o.dimensions)
            for e in bm.edges:
                if e.is_boundary or (len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(28)):
                    if big < .012: continue  # screws turn into blots
                    sp = lines.splines.new('POLY'); sp.points.add(1)
                    for i in (0, 1): sp.points[i].co = (*(o.matrix_world @ e.verts[i].co), 1)
            bm.free()
        o = bpy.data.objects.new('wire', lines); S.collection.objects.link(o); extra.append(o); lines.materials.append(mat('wire', (0, 0, 0))); n = lines.materials[0].node_tree.nodes['Principled BSDF']; n.inputs['Emission Color'].default_value = (*lin('ffec17'), 1); n.inputs['Emission Strength'].default_value = 1
        world((0, 0, 0), 0); S.view_settings.view_transform = 'Standard'
        for q in parts: q.is_holdout = True
        still('wire', 48)
        for q in parts: q.is_holdout = False
        S.view_settings.view_transform = 'Khronos PBR Neutral'
    elif job.startswith('inside'):  # what is running inside the robot: 60 frames, a perfect loop
        lights(math.radians(90 - XRAY['angle'])); camera(**XRAY); S.camera.data.type = 'ORTHO'; S.camera.data.ortho_scale = .64; world((.5, .52, .6), .35)
        face = Matrix.Rotation(math.radians(-FACING), 4, 'Z'); ahead = Matrix.Translation(TURRET) @ face @ Matrix.Translation(-TURRET)  # the turret looks over the intake, so that the shot stays in the picture's plane
        for o in parts:
            if o['mover'] in ('turret', 'flywheel', 'stopper'): o.data.transform(ahead)
        ghost = bpy.data.materials.new('ghost'); ghost.use_nodes = True; n, l = ghost.node_tree.nodes, ghost.node_tree.links; e, t, x, f, k = (n.new('ShaderNode' + q) for q in ('Emission', 'BsdfTransparent', 'MixShader', 'LayerWeight', 'Math'))
        e.inputs[0].default_value = (*lin('ffec17'), 1); e.inputs[1].default_value = .3; f.inputs[0].default_value = .5; k.operation = 'POWER'; k.inputs[1].default_value = 4; l.new(f.outputs['Facing'], k.inputs[0]); l.new(k.outputs[0], x.inputs[0]); l.new(t.outputs[0], x.inputs[1]); l.new(e.outputs[0], x.inputs[2]); l.new(x.outputs[0], n['Material Output'].inputs[0])
        S.cycles.transparent_max_bounces = 48; bright = mat('bright', lin('ffec17'), rough=.38, coat=.3); grey = mat('grey', (.16, .16, .17), rough=.45); metal = made['aluminium']
        for o in SKIN: o.hide_render = True
        turning, ghosts = {}, []
        for o in parts:
            g = o['mover']
            if g == 'ball' or o in SKIN: continue
            if g.startswith(('shaft', 'wheel', 'flywheel')): o.data.materials[0] = metal if o['mat'] in ('aluminium', 'steel') else grey if o['mat'] in ('printed', 'rubber') and g != 'flywheel' else bright; turning.setdefault(g, []).append(o)
            elif max(o.dimensions) < .014: o.hide_render = True  # screws only make noise
            else: ghosts.append(o); o.data.materials[0] = ghost; o.visible_shadow = False; o.visible_diffuse = o.visible_glossy = False
        axes = {f'shaft{i}': (Vector((0, -z, y)), Vector((d, 0, 0)), 1) for i, (y, z, d) in enumerate(SHAFTS)} | {f'wheel{i}': (c, Vector((1, 0, 0)), 1) for i, c in enumerate(WHEELS)} | {'flywheel': (ahead @ FLY, face @ FLY_AXIS, -1)}
        for some in (ghosts, *turning.values()):  # one object for each thing that turns: quick to draw
            bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in some]; bpy.context.view_layer.objects.active = some[0]; gone = set(some[1:]); parts[:] = [o for o in parts if o not in gone]; bpy.ops.object.join(); del some[1:]
        moving = [o for some in turning.values() for o in some]  # the body stands still, so it is drawn once and pack.sh lays the wheels over it
        for o in moving: o.hide_render = True
        still('inside-body', 48, True)
        for o in moving: o.hide_render = False
        for o in ghosts: o.hide_render = True
        for f in span(job, 60):
            for g, some in turning.items():
                c, axis, turns = axes[g]
                for o in some: o.matrix_world = Matrix.Translation(c) @ Matrix.Rotation(f / 60 * math.tau * turns, 4, axis) @ Matrix.Translation(-c)
            still(f'inside/{f:04d}', 12, True)
    elif job.startswith('build'):  # the home page's film: the robot built as a list of CAD steps, then waking up. build.json says where the steps are and where the sketch and dimensions fall on the picture
        from mathutils import Euler
        FAR = dict(angle=30, dist=1.75, lift=.27, look=(0, -.03, .2)); RES = (1280, 960)
        CAMS = [dict(angle=9, dist=1.0, lift=.1, look=(.17, -.006, .07)), dict(angle=50, dist=1.0, lift=.3, look=(.17, -.03, .075)), dict(angle=26, dist=.98, lift=.16, look=(.17, -.004, .07)), FAR, FAR, FAR, FAR]
        LONG = [44, 54, 78, 44, 40, 30]; STOPS = [sum(LONG[:i]) for i in range(7)]; WAKE = 96; N = STOPS[-1] + WAKE  # pictures for each step
        smooth = lambda t: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(max(0, min(1, t))); land = lambda t: 1 - (1 - max(0, min(1, t))) ** 3.2
        lights(math.radians(60)); camera(**FAR, lens=74, res=RES); cam = S.camera
        def view(k):  # puts the camera at a set of numbers
            a, l = math.radians(k['angle']), k['lift']; look = Vector(k['look']); eye = Vector((math.cos(a) * math.cos(l), -math.sin(a) * math.cos(l), math.sin(l))) * k['dist'] + look; cam.location = eye; cam.rotation_euler = (eye - look).to_track_quat('Z', 'Y').to_euler()
        def between(a, b, t): return {k: tuple(x + (y - x) * t for x, y in zip(a[k], b[k])) if k == 'look' else a[k] + (b[k] - a[k]) * t for k in a}
        def eyes(): bpy.context.view_layer.update(); return cam.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=1600, y=1200) @ cam.matrix_world.inverted()
        # the honeycomb side plate, traced from its outer face: the outline and every hole in it
        bm = bmesh.new(); bm.from_mesh(bpy.data.objects['chassis|aluminium.057'].data); face = {f for f in bm.faces if f.normal.x > .99 and abs(f.calc_center_median().x - .17) < .0003}; to = {}
        for f in face:
            for l in f.loops:
                if sum(g in face for g in l.edge.link_faces) == 1: to.setdefault(l.vert, []).append(l.link_loop_next.vert)
        rings = []
        while to:
            q = [next(iter(to))]
            while True:
                n = to[q[-1]].pop()
                if not to[q[-1]]: del to[q[-1]]
                if n is q[0] or n not in to: break
                q.append(n)
            rings.append([(v.co.y, v.co.z) for v in q])
        bm.free(); size = lambda q: abs(sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q)))) / 2
        rings.sort(key=size, reverse=True); outline, pockets, holes = rings[0], [q for q in rings[1:] if size(q) > 1e-4], [q for q in rings[1:] if size(q) <= 1e-4]
        # every round hole is 4 mm in the team's sketch, though some come out wider in the exported mesh
        # the mesh is coarse, so the sketch is drawn again from its measurements: exact lines, arcs and circles, in mm
        def arc(y, z, rad, a, b): n = max(3, int(abs(b - a) / 6)); return [((y + rad * math.cos(math.radians(a + (b - a) * i / n))) / 1000, (z + rad * math.sin(math.radians(a + (b - a) * i / n))) / 1000) for i in range(n + 1)]
        def fit(q):  # the circle through a hole's points
            q = [(y * 1000, z * 1000) for y, z in q]; n = len(q); my, mz = sum(v[0] for v in q) / n, sum(v[1] for v in q) / n; u = [(y - my, z - mz) for y, z in q]
            a, b, c = sum(y * y for y, _ in u), sum(y * z for y, z in u), sum(z * z for _, z in u); d, e = sum(y * (y * y + z * z) for y, z in u) / 2, sum(z * (y * y + z * z) for y, z in u) / 2; k = a * c - b * b
            y, z = (d * c - e * b) / k, (e * a - d * b) / k; rad = math.sqrt(y * y + z * z + (a + c) / n); return my + y, mz + z, rad, max(abs(math.hypot(v[0] - y, v[1] - z) - rad) for v in u)
        outline = arc(-165.6, 3, 3, 180, 270) + arc(165.6, 3, 3, 270, 360) + arc(165.6, 102, 3, 0, 90) + arc(-38.9, 135, 30, 270, 180) + arc(-72.9, 135.2, 4, 0, 38.6) + arc(-90.4, 153.9, 6, 38.6, 141.4) + arc(-107.9, 135.2, 4, 141.4, 180) + arc(-141.9, 135, 30, 0, -90) + arc(-165.6, 102, 3, 90, 180)
        circles = [(y, z, 2.0) for y, z, _, off in map(fit, holes) if off < .35]; slots = [q for q in holes if fit(q)[3] >= .35]; pockets += slots; holes = [arc(y, z, rad, 0, 354) for y, z, rad in circles]; rings = [outline, *pockets, *holes]
        print('circles', [tuple(round(v, 2) for v in k) for k in circles], len(slots), 'slots')
        def sheet(some, thick=.003, m=None):  # a plate whose outer face lies in the sketch
            k = bpy.data.curves.new('plate', 'CURVE'); k.dimensions = '2D'; k.fill_mode = 'BOTH'; k.extrude = thick / 2; k.materials.append(m or made['aluminium'])
            for q in some:
                sp = k.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = True
                for pt, (y, z) in zip(sp.points, q): pt.co = (y, z, 0, 1)
            o = bpy.data.objects.new('plate', k); o.matrix_world = Matrix(((0, 0, 1, .17 - thick / 2), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))); S.collection.objects.link(o); extra.append(o); return o
        glow = mat('sketch', (0, 0, 0)); ink = glow.node_tree.nodes['Principled BSDF'].inputs; ink['Emission Color'].default_value = (*lin('ffec17'), 1); ink['Emission Strength'].default_value = 1
        def wire(q, wide):
            k = bpy.data.curves.new('line', 'CURVE'); k.dimensions = '3D'; k.bevel_depth = wide; k.materials.append(glow); sp = k.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = True
            for pt, (y, z) in zip(sp.points, q): pt.co = (.1704, y, z, 1)
            o = bpy.data.objects.new('line', k); S.collection.objects.link(o); extra.append(o); return o
        solid, cut = sheet([outline, *holes]), sheet(rings); lines = [wire(q, .00055) for q in (outline, *holes)]
        pockets.sort(key=lambda q: sum(v[0] for v in q) / len(q)); scraps = []
        for q in pockets:  # each scrap turns around its own middle
            y, z = (sum(v[i] for v in q) / len(q) for i in (0, 1)); o = sheet([[(v[0] - y, v[1] - z) for v in q]]); o.matrix_world = Matrix.Translation((0, y, z)) @ o.matrix_world; scraps.append((o, o.matrix_world.copy(), wire(q, .0006)))
        # the outer plate is ours, so it comes off the CAD's
        o = bpy.data.objects['chassis|aluminium.057']; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.x > .1668 for v in f.verts)], context='FACES'); bm.to_mesh(o.data); bm.free()
        # what slides in: (object, from where, first picture, pictures, turns on the way)
        def join(some):
            bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in some]; bpy.context.view_layer.objects.active = some[0]; some[0]['mover'] = some[0]['mover']; gone = set(some[1:]); parts[:] = [q for q in parts if q not in gone]; bpy.ops.object.join(); return some[0]
        movers = {}
        for o in parts: movers.setdefault(o['mover'], []).append(o)
        chassis = [o for o in movers['chassis'] if o not in SKIN]; ramp = [bpy.data.objects['chassis|carbon.004']]; chassis = [o for o in chassis if o not in ramp]
        roof = [o for o in chassis if box[o.name].z > .2 and abs(box[o.name].x) < .06]; rest = sorted((o for o in chassis if o not in roof), key=lambda o: -box[o.name].x); bins = {}
        for o in rest: bins.setdefault(max(0, min(13, int((.175 - box[o.name].x) / .35 * 14))), []).append(o)
        whole = {g: join(movers[g]) for g in list(movers) if g not in ('chassis', 'ball')}; slides = []; t3, t4, t5, t6 = STOPS[2:6]
        steps3 = [('x', whole['wheel1'], 2), ('x', whole['wheel3'], 5)] + [('x', join(bins[k]), 8 + 38 * i / max(1, len(bins) - 1)) for i, k in enumerate(sorted(bins))] + [('x', whole['wheel0'], 44), ('x', whole['wheel2'], 47), ('z', join(roof), 50)]
        WAY = {'x': (-1.9, 0, 0), 'z': (0, 0, .75), '-y': (-.12, -1.0, 0), 'y': (0, 1.1, 0)}
        for way, o, at in steps3: slides.append((o, WAY[way], t3 + 5 + at, 20))
        for way, o, at in [('-y', join(ramp), 0), ('x', whole['shaft6'], 0), ('x', whole['shaft5'], 2), ('x', whole['shaft4'], 4), ('x', whole['shaft3'], 6), ('x', whole['shaft2'], 8), ('-y', whole['shaft1'], 9), ('-y', whole['intake'], 13), ('-y', whole['shaft0'], 13)]: slides.append((o, WAY[way], t4 + 4 + at, 24))
        dome = [whole['turret'], whole['flywheel'], whole['stopper']]
        for o in dome: slides.append((o, WAY['z'], t5 + 4, 33))
        skins = {}
        for o in SKIN: skins.setdefault(o['mat'][-2:], []).append(o)
        for k, way, at in (('62', 'x', 0), ('32', 'x', 2), ('28', 'z', 0), ('34', 'z', 3), ('61', 'y', 5)):
            for o in skins[k]: slides.append((o, WAY[way], t6 + 3 + at, 20))
        # what turns, and about what
        spins = {f'shaft{i}': (Vector((0, -z, y)), Vector((d, 0, 0))) for i, (y, z, d) in enumerate(SHAFTS)} | {f'wheel{i}': (q, Vector((1, 0, 0))) for i, q in enumerate(WHEELS)} | {'flywheel': (FLY, FLY_AXIS)}; name = {o: g for g, o in whole.items()}
        def awake(f):  # how far things have turned since the robot woke up (0 to 1, softly on and off), and where the turret looks, in degrees
            u = (f - STOPS[-1]) / WAKE
            if u <= 0: return 0, 0
            keys = [(0, 0), (.1, 0), (.3, 34), (.42, 34), (.68, -26), (.78, -26), (.96, 0), (1, 0)]; i = next((i for i in range(len(keys) - 1) if keys[i + 1][0] >= u), len(keys) - 2); (a, x), (b, y) = keys[i], keys[i + 1]
            return smooth(u), x + (y - x) * smooth((u - a) / (b - a))
        about = lambda c, axis, angle: Matrix.Translation(c) @ Matrix.Rotation(angle, 4, axis) @ Matrix.Translation(-c)
        bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'; moving = [o for o, *_ in slides]; wanted = span(job, N)
        # what spins gets its origin on its own axle: Blender moves the origin in a straight line between two pictures, so a wheel that turns about a far-away origin jumps out of place in the motion blur
        pivot = {o: Matrix.Translation(spins[g][0]) for o, g in name.items() if g in spins}; turned = {}
        for o, m in pivot.items(): o.data.transform(m.inverted()); o.matrix_world = m
        def key(o, m, f):
            o.rotation_mode = 'QUATERNION'; o.matrix_world = m @ pivot.get(o, Matrix()); q = o.rotation_quaternion.copy()
            if o in turned: q.make_compatible(turned[o]); o.rotation_quaternion = q  # the same turn can be written two ways; keep to one, or the blur goes the long way round
            turned[o] = q; [o.keyframe_insert(k, frame=f) for k in ('location', 'rotation_quaternion')]
        near = sorted({g for f in wanted for g in (f - 1, f, f + 1)}); shown = {}
        for f in near:
            i = next((i for i in range(6) if f < STOPS[i + 1]), 6); u = (f - STOPS[i]) / LONG[i] if i < 6 else 0; t = smooth((u - .1) / .84)
            view(between(CAMS[i], CAMS[min(6, i + 1)], t) if i != 1 else between(CAMS[1], CAMS[2], smooth((u - .1) / .5))); cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)
            turn, look = awake(f)
            for o, off, first, takes in slides:
                k = 1 - land((f - first) / takes); g = name.get(o); m = Matrix.Translation(Vector(off) * k)
                if g in spins: m = m @ about(*spins[g], turn * math.tau * 2 + k * 4)  # any faster and the rollers, with 8 equal spokes, seem to run backwards
                if o in dome: m = Matrix.Translation(Vector(off) * k) @ about(TURRET, Vector((0, 0, 1)), math.radians(look) + k * 1.9) @ (about(*spins[g], -turn * math.tau * 4) if g in spins else Matrix())
                key(o, m, f); shown[o, f] = f >= first
            for j, (o, home, _) in enumerate(scraps):  # cut free one after another, pushed out and dropped
                s = (f - STOPS[1] - 9 - j * 1.15) / 30; k = max(0, s - .1)
                key(o, Matrix.Translation((min(k, .5) * .5, 0, -4.9 * k * k)) @ Matrix.Translation(home.translation) @ Euler((k * (3 + j % 3), k * (4 - j % 5), 0)).to_matrix().to_4x4() @ Matrix.Translation(-home.translation) @ home, f)
        S.render.use_motion_blur = True; S.render.motion_blur_shutter = .35; S.frame_start, S.frame_end = 0, N
        for f in wanted:
            S.frame_set(f); u = f / LONG[0]; deep = .003 + .027 * math.sin(math.pi * smooth((u - .22) / .62)) if u > .22 else 0  # pulled out too far, then set to 3 mm
            solid.data.extrude = max(deep, 1e-5) / 2; solid.matrix_world.translation.x = .17 - max(deep, 1e-5) / 2; solid.hide_render = u <= .16 or f >= STOPS[1] + 1; cut.hide_render = f < STOPS[1] + 1; ink['Emission Strength'].default_value = 1 if f >= STOPS[1] else 1 - smooth((u - .5) / .4)
            for o in lines: o.hide_render = u > .9
            for j, (o, _, line) in enumerate(scraps): s = f - STOPS[1] - 9 - j * 1.15; o.hide_render = f < STOPS[1] + 1 or s > 21; line.hide_render = not -6 < s < 3.5
            for o in parts: o.hide_render = o['mover'] == 'ball' or not shown.get((o, f), False)
            still(f'build/{f:04d}', 56)
        S.render.use_motion_blur = False
        # ── the drawing on top ──
        for o in moving: o.animation_data_clear(); o.matrix_world = pivot.get(o, Matrix())
        cam.animation_data_clear(); m = [None] * 7
        for i in range(7): view(CAMS[i]); m[i] = eyes().copy()
        def on(v, i=0): q = m[i] @ Vector((*v, 1)); return [round((q.x / q.w + 1) * 800, 1), round((1 - q.y / q.w) * 600, 1)]
        def dim(i, a, b, off, n, small=False): a, b, off = map(Vector, (a, b, off)); return dict(a=on(a, i), b=on(b, i), c=on(a + off, i), d=on(b + off, i), n=round(n * 1000), small=small)
        def lead(yz, off, sign, n, small=False): return dict(at=on((.17, *yz)), to=on((.17, yz[0] + off[0], yz[1] + off[1])), sign=sign, n=n, small=small)
        def span3(some): q = [o.matrix_world @ Vector(v) for o in some for v in o.bound_box]; return [(min(v[i] for v in q), max(v[i] for v in q)) for i in range(3)]
        rim = lambda y, z, rad, a: ((y + rad * math.cos(math.radians(a))) / 1000, (z + rad * math.sin(math.radians(a))) / 1000); one = max(circles, key=lambda k: k[0] + k[1])
        y0, y1, z0, z1, back = -.1686, .1686, 0, .1599, .105; I = span3([whole['intake'], whole['shaft0']]); T = span3(dome)
        # the plate's front corner from close by, to show how thick it is
        for o in parts: o.hide_render = True
        for o, _, line in scraps: o.hide_render = line.hide_render = True
        for o in lines: o.hide_render = True
        solid.data.extrude = .0015; solid.matrix_world.translation.x = .1685; solid.hide_render, cut.hide_render = False, True; view(CAMS[1]); look = Vector((.1685, y0 + .0006, .1036)); solid.data.materials[0] = mat('near', (.55, .56, .58), metal=1, rough=.42)
        k = bpy.data.cameras.new('near'); k.type = 'ORTHO'; k.ortho_scale = .0086; o = bpy.data.objects.new('near', k); d = (cam.location - look).normalized(); o.location = look + d * .5; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); S.collection.objects.link(o); S.camera = o; S.render.resolution_x = S.render.resolution_y = 560; still('detail', 128); bpy.context.view_layer.update()
        m2 = o.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=560, y=560) @ o.matrix_world.inverted()
        def close(v): q = m2 @ Vector((*v, 1)); return [round((q.x + 1) / 2, 4), round((1 - q.y) / 2, 4)]
        mid = lambda q: [sum(v[i] for v in q) / len(q) for i in (0, 1)]
        json.dump(dict(stops=STOPS, frames=N, detail=dict(at=on(look, 1), left=close((.167, y0 + .0009, .1041)), right=close((.17, y0 + .0009, .1041))), equal=[on((.17, y / 1000, z / 1000)) for y, z, _ in circles if (y, z) != one[:2]], leads=[
            lead(rim(-141.9, 135, 30, -40), (-.022, .022), 'R', 30), lead(rim(-90.4, 153.9, 6, 60), (.02, .02), 'R', 6, True), lead(rim(165.6, 3, 3, -45), (.022, -.016), 'R', 3, True), lead(rim(*one, 135), (-.03, .03), '\u00d8', round(one[2] * 2))],
            outline=[on((.17, *q)) for q in outline], holes=[[on((.17, *q)) for q in r] for r in holes], pockets=[[on((.17, *q), 2) for q in r] for r in pockets], count=len(pockets), dims=[
            [dim(0, (.17, y0, z0), (.17, y1, z0), (0, 0, -.032), y1 - y0), dim(0, (.17, y1, z0), (.17, y1, back), (0, .042, 0), back - z0), dict(a=on((.17, y0, z0)), b=on((.17, -.0904, z1)), c=on((.17, y0 - .028, z0)), d=on((.17, y0 - .028, z1)), n=round(z1 * 1000), small=True)],
            [], [], [dim(3, (.17, WHEELS[1].y, .044), (.17, WHEELS[3].y, .044), (0, 0, -.095), WHEELS[3].y - WHEELS[1].y)],
            [dim(4, (I[0][0], I[1][0], I[2][0]), (I[0][1], I[1][0], I[2][0]), (0, 0, -.09), I[0][1] - I[0][0])], [dim(5, (T[0][1], .168, 0), (T[0][1], .168, T[2][1]), (.05, .06, 0), T[2][1] - FLOOR)], []]), open(f'{out}/build.json', 'w'))
    elif job.startswith('drive'):  # one autonomous run at 30 pictures a second, a perfect loop. run.py decides where everything is
        # carbon and bare aluminium mirror the big lamps from above and flash white, so they are duller here
        for name, rough in (('carbon', .75), ('carbon-tube', .6), ('aluminium', .72)):
            b = made[name].node_tree.nodes['Principled BSDF'].inputs; b['Coat Weight'].default_value = 0; b['Roughness'].default_value = rough
            if name == 'aluminium': b['Base Color'].default_value = (.2, .203, .212, 1)
            else: b['Specular IOR Level'].default_value = .2
        # thousands of parts make every frame slow, so weld together what moves together
        group = lambda o: {'flywheel': 'turret', 'stopper': 'turret', 'intake': 'chassis'}.get(o['mover'], o['mover'])
        for key in {group(o) for o in parts} - {'ball'}:
            some = [o for o in parts if group(o) == key]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in some]; bpy.context.view_layer.objects.active = some[0]; some[0]['mover'] = key; gone = set(some[1:]); parts[:] = [o for o in parts if o not in gone]; bpy.ops.object.join()
        r, (sim, caught, _) = rig(), run.simulate(); N = len(sim); print('caught', caught)
        side = plane(9, mat('tiles', (.0075, .0073, .0065), rough=.9, grain=.5)); extra.append(side); side.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .12
        def glow(name, a): m = mat(name, (0, 0, 0)); b = m.node_tree.nodes['Principled BSDF'].inputs; b['Emission Color'].default_value = (*lin('ffec17'), 1); b['Emission Strength'].default_value = a; return m
        def strip(a, b, wide, m, z): d = (b - a).normalized(); n = Vector((-d.y, d.x)) * wide / 2; me = bpy.data.meshes.new('s'); me.from_pydata([(*(a - n), z), (*(b - n), z), (*(b + n), z), (*(a + n), z)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('s', me); S.collection.objects.link(o); me.materials.append(m); extra.append(o); return o
        seam = mat('seam', (.03, .029, .025), rough=.9)
        for i in range(-7, 8): v = i * .61 + .2; strip(Vector((v, -4.4)), Vector((v, 4.4)), .012, seam, FLOOR + .0004); strip(Vector((-4.4, v)), Vector((4.4, v)), .012, seam, FLOOR + .0004)
        # dashes: the plan. Solid: where the robot really went
        on, off, K = glow('path-on', 1.1), glow('path-off', .22), 156; pt = lambda d: Vector(run.plan(run.share(d))[:2])
        for i in range(0, K, 6): strip(pt(i / K * run.LENGTH), pt((i + 3) / K * run.LENGTH), .012, off, FLOOR + .0008)
        def smooth(q, u): i = max(0, min(len(q) - 2, int(u))); f = u - i; a, b, c, d = (q[max(0, min(len(q) - 1, i + k))] for k in (-1, 0, 1, 2)); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f**3)
        way = [Vector((q['x'], q['y'])) for q in sim if q['out']]; trail = []
        for i in range((len(way) - 1) * 6):
            a, b = smooth(way, i / 6), smooth(way, (i + 1.15) / 6)
            if (b - a).length > .0015: trail.append((i / 6, sim[int(i / 6)]['along'], strip(a, b, .022, on, FLOOR + .0012)))
        got = [bare_ball(m) for m in (made['ball-purple'], mat('ball-green2', (.01, .32, .06), rough=.35, coat=.3), made['ball-purple'])]; extra += got
        area((-1.2, -1.8, 2.4), 170, 1.2, (1, .97, .92), (0, 0, 0)); area((1.9, 1.5, 1.5), 36, 1.4, (1, .95, .8), (0, 0, .1)); area((-1.9, 1.2, 1.4), 45, 1.2, (.85, .9, 1), (0, 0, .1)); area((0, -.3, 2.6), 90, 1.4)
        camera(angle=90, dist=3.55, lift=.72, look=(-.03, .22, .05), lens=58, res=(1080, 1000))
        # how far each wheel and the rollers have turned; the totals end where they started, or the loop would jump
        turned, steps = [[0] for _ in WHEELS], [[] for _ in WHEELS]
        for a, b in zip(sim, sim[1:]):
            fwd = (b['x'] - a['x']) * math.cos(a['h']) + (b['y'] - a['y']) * math.sin(a['h'])
            for i, c in enumerate(WHEELS): steps[i].append(max(-.23, min(.23, (fwd - math.copysign(abs(c.x) + abs(c.y), c.x) * (b['h'] - a['h'])) / WHEEL_R)))
        for i, q in enumerate(steps):
            rest = math.remainder(sum(q), math.tau / 11); whole = sum(map(abs, q))
            for v in q: turned[i].append(turned[i][-1] + v - rest * abs(v) / whole)
        rolled = [0]
        for q in sim[1:]: rolled.append(rolled[-1] + q['rollers'] / 30)
        fit = round(rolled[-1] / math.tau) * math.tau / rolled[-1]
        bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'; poses, grow = [], lambda t: max(1e-3, min(1, t) ** 2 * (3 - 2 * min(1, t)) if t > 0 else 0); lay = [q for q in sim[0]['balls']]
        for o in got: o.rotation_mode = 'QUATERNION'
        for i, o in enumerate(got): o['start'] = i
        for f, q in enumerate(sim):
            yaw = q['h'] + math.pi / 2; b = r['robot']; b.location = (q['x'], q['y'], 0); b.rotation_euler = (q['tilt'], 0, yaw); b.keyframe_insert('location', frame=f); b.keyframe_insert('rotation_euler', frame=f)
            r['turret'].rotation_euler.z = q['turret'] - yaw + math.pi / 2 - math.radians(FACING) ; r['turret'].keyframe_insert('rotation_euler', frame=f)
            for e, v in zip(r['wheels'], turned): e.rotation_euler.x = v[f]; e.keyframe_insert('rotation_euler', frame=f)
            for e, k in zip(r['shafts'], SHAFTS): e.rotation_euler.x = k[2] * rolled[f] * fit; e.keyframe_insert('rotation_euler', frame=f)
            for i, o in enumerate(got):
                x, y, z, gone = q['balls'][i]; size = 1
                if f >= N - 18: size = grow((N - 11 - f) / 7)  # at rest again: these go, and new ones appear on the floor
                if f >= N - 11: x, y, z, gone = lay[i]; size = grow((f - N + 11) / 10)
                axis = Vector((math.sin(q['h']), -math.cos(q['h']), 0)); from mathutils import Euler, Quaternion
                o.location = (x, y, z); o.rotation_quaternion = Quaternion(axis, gone / BALL_R) @ Euler((i, .4 * i, i * 2)).to_quaternion(); o.scale = (size,) * 3
                for what in ('location', 'rotation_quaternion', 'scale'): o.keyframe_insert(what, frame=f)
            poses.append([round(72 + q['x'] / .0254, 1), round(72 + q['y'] / .0254, 1), round(math.degrees(q['h'])) % 360])
        S.render.use_motion_blur = True; S.render.motion_blur_shutter = .3; S.frame_start, S.frame_end = 0, N - 1
        for f in span(job, N):
            S.frame_set(f); q = sim[f]
            for i, d, o in trail: o.hide_render = (i > f if q['out'] else d > q['along'])
            still(f'drive/{f:04d}', 40, False)
        S.render.use_motion_blur = False; json.dump(poses, open(f'{out}/drive.json', 'w'))
