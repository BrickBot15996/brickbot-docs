"""One made-up BIOBUZZ match as a small simulation, for the match film. Metres and seconds in the field CAD's axes: x to the right, z towards the audience, y up; red on the left.
   python3 tools/match/play.py <frames.json> [seed]
Rules it keeps (Competition Manual TU15): starts at the wall outside the loading zone with 4 pollen (10.3), stays on its own side in autonomous (G402), stands still in the 8 seconds after it (G403),
holds 4 at most (G407), picks a ball up only once it has touched the floor (G409), tips a hive only by launching into the cell that points up (G417), takes pollen out of the bottom of a flower (G418).
A hive tips with 8 pollen, or with 3 nectar and 3 pollen. Our own numbers: how often a shot misses, how fast the robots drive.
Each robot keeps to one end of the field, so the two of an alliance take turns: one fills the cell on its side while the other collects for the next one."""
import heapq, json, math, random, sys
FPS, LAST = 24, 158
AUTO, DRIVE = 30, 38
DT = 1 / 60
POLLEN, NECTAR, WALL = .0355, .0458, 1.795
PIVOT, TILT, HIVE_X = 1.1165, math.radians(30), {'red': -.3238, 'blue': .3238}
NEED, WEIGHT, MISS = 7.99, {'pollen': 1, 'nectar': 5 / 3}, .03
FRONT, BACK, HALF = .2426, .170, .184  # the robot, measured from the middle of its wheels
TURRET = -.049  # ahead of that middle
SLOTS = [(.0409, .3215), (.0623, .252), (.0838, .1825), (.124, .122)]  # y, z in the robot's CAD: tools/shots/pick.mjs
STOPPER, GAP = .25, .1  # seconds: the stopper swings away, then ball after ball
MUZZLE = (.075, .25)  # it shoots from under the flywheel: a ball leaves on the hood's side, this far from the turret's axis and this high
MID, FLOOR_Y = .167, .0119
BAR = (.578, .628, .495)  # the feet of the frame: x from, x to, half their length
FLOWERS = [(-.594, -1.722), (.594, 1.722), (-1.722, .594), (1.722, -.594)]
TOP, TURN, TAKE = 1.35, 3.6, .2  # metres a second, radians a second, seconds between two balls in the intake
turn = lambda a: (a + math.pi) % math.tau - math.pi
class Ball:
    def __init__(s, kind, x, y, z, state='floor'): s.kind, s.x, s.y, s.z, s.state, s.vx, s.vy, s.vz, s.r, s.touched = kind, x, y, z, state, 0., 0., 0., NECTAR if 'nectar' in kind else POLLEN, True
class Robot:
    def __init__(s, side, i, x, z, h):
        s.side, s.i, s.x, s.z, s.h, s.vx, s.vz, s.w, s.held, s.yaw, s.ramp, s.job, s.wait, s.path, s.plan, s.fire, s.burst, s.mark, s.stuck, s.aside, s.spun = side, i, x, z, h, 0., 0., 0., [], math.pi, 0., None, 0., [], 0., 0., False, (0., x, z), False, (0., x, z), [0.] * 4
    def at(s, ahead, left=0): return s.x + math.sin(s.h) * ahead + math.cos(s.h) * left, s.z + math.cos(s.h) * ahead - math.sin(s.h) * left
    def local(s, x, z): dx, dz = x - s.x, z - s.z; return dx * math.sin(s.h) + dz * math.cos(s.h), dx * math.cos(s.h) - dz * math.sin(s.h)
    def corners(s): return [s.at(a, b) for a, b in ((FRONT, HALF), (FRONT, -HALF), (-BACK, -HALF), (-BACK, HALF))]
def apart(a, b):
    """How far two robots are from each other (separating axes; negative when they overlap)."""
    A, B, best = a.corners(), b.corners(), -9
    for h in (a.h, b.h):
        for ux, uz in ((math.sin(h), math.cos(h)), (math.cos(h), -math.sin(h))):
            p, q = [x * ux + z * uz for x, z in A], [x * ux + z * uz for x, z in B]; best = max(best, min(q) - max(p), min(p) - max(q))
    return best
class Match:
    def __init__(m, seed):
        m.R = random.Random(seed); m.t = 0.; m.events = []; m.tilt = {'red': 1., 'blue': -1.}; m.up = {'red': 1, 'blue': -1}; m.tipping = {'red': 0., 'blue': 0.}; m.cell = {'red': [], 'blue': []}; m.balls = []; m.missed = 0
        for side, k in (('red', 1), ('blue', -1)):
            for j in range(4): b = Ball('pollen', k * (-1.7596 + .0734 * j), POLLEN, k * 1.7595); m.balls.append(b)
            for j in range(3): m.put(side, Ball(f'nectar-{side}', 0, 0, 0), k * (-.0252 - .16 + .0925 * j) if side == 'red' else .0252 + .16 - .0925 * j)
        for i, (x, z) in enumerate(FLOWERS):
            for j in range(4): b = Ball('pollen', x, POLLEN + .009 + .0711 * j, z, f'flower{i}'); m.balls.append(b)
        # The first robot of each alliance empties itself, takes the corner and waits by the flower on its wall; the second one waits at the other flower for the hive to tip. Written for red; blue is red turned half round, and starts elsewhere.
        m.bots = []
        for side, k, a0, b0 in (('red', 1, -.72, -1.0), ('blue', -1, -.98, -1.18)):
            at = lambda x, z, h, k=k: (k * x, k * z, turn(h + (0 if k > 0 else math.pi))); wall = WALL - FRONT; near, far = (2, 0) if k > 0 else (3, 1)
            wait = at(-1.2, 1.0, -math.pi / 2) if k > 0 else at(-1.06, 1.13, -2.0); flower = at(-.594, -1.392, math.pi)
            plans = ([('shoot', at(a0, wall, 0) if k > 0 else at(-1.12, 1.08, .5), k, 'all'), ('go', at(-1.6, 1.2, 0)), ('garden', at(-1.611, wall, 0)), ('shoot', wait, k), ('flower', at(-1.392, .594, -math.pi / 2), near), ('shoot', wait, k)],
                     [('go', at(b0, -1.36, math.pi)), ('shoot', flower if k > 0 else at(-1.02, -1.02, 2.5), -k), ('flower', flower, far), ('shoot', flower, -k)])
            for i, (pose, plan) in enumerate(zip((at(a0, wall, 0), at(b0, -wall, math.pi)), plans)): b = Robot(side, len(m.bots), *pose); b.plans, b.end, b.k = plan, (k, -k)[i], k; m.bots.append(b)
        for r in m.bots: r.held = [Ball('pollen', 0, 0, 0, 'held') for _ in range(4)]; m.balls += r.held; r.at0 = [3 - j for j in range(4)]; r.wait = (.5, .3, .8, .6)[r.i]; r.step0 = 0.; r.skip = {}
        for r in m.bots: r.job = r.plans[0]
        m.left = [False] * 4; m.dry = {'red': 0., 'blue': 0.}; m.swaps = m.aside = m.bumps = 0
    # ── the hive ──
    def put(m, side, b, x=None):
        """A place in the cell that points up, in the hive's own frame: lowest against the back wall first."""
        if x is None:
            spots = sorted(((o + .02 * abs(x), x, o, l) for l in (0, 1) for o in (0, .072, .144) for x in (-.18, -.108, -.036, .036, .108, .18)), key=lambda q: (q[3], q[0]))
            x, o, l = next(((x, o, l) for _, x, o, l in spots if all(math.dist((x, .239 + b.r + o, .06 * l), (c.cx, c.co, c.cy)) > (b.r + c.r) * .93 for c in m.cell[side])), (0, .1, 2))
        else: o = l = 0
        b.cx, b.co, b.cy, b.side, b.state, b.touched = x, .239 + b.r + o, .06 * l, side, 'cell', False; b.end = m.up[side]; m.cell[side].append(b)
        if b not in m.balls: m.balls.append(b)
    def target(m, side, end): a = TILT; return HIVE_X[side], PIVOT + .47 * math.sin(a) + .13 * math.cos(a), end * (.47 * math.cos(a) - .13 * math.sin(a))
    def need(m, side): return math.ceil(NEED - m.load(side) - sum(b.state == 'fly' and b.aim == side and not b.miss for b in m.balls) - .01)
    # ── ways round things ──
    def blocked(m, r, x, z, pad=.0):
        if abs(x) > WALL - .19 or abs(z) > WALL - .19: return True
        if m.t < DRIVE and (x if r.side == 'red' else -x) > -.2: return True
        if abs(z) < BAR[2] + .20 + pad and BAR[0] - .20 - pad < abs(x) < BAR[1] + .20 + pad: return True
        if any(math.hypot(x - a, z - b) < .30 for a, b in FLOWERS): return True
        return False
    def clear(m, r, x, z, gx, gz):
        n = max(1, int(math.hypot(gx - x, gz - z) / .06)); return all(not m.blocked(r, x + (gx - x) * i / n, z + (gz - z) * i / n) and all(math.hypot(x + (gx - x) * i / n - o.x, z + (gz - z) * i / n - o.z) > .56 for o in m.bots if o is not r) for i in range(1, n))
    def way(m, r, gx, gz):
        N, S = 34, .1; cell = lambda v: round((v + 1.65) / S); real = lambda i: i * S - 1.65; a, g = (cell(r.x), cell(r.z)), (cell(gx), cell(gz)); others = [(o.x + o.vx * .3, o.z + o.vz * .3) for o in m.bots if o is not r]
        def cost(i, j):
            x, z = real(i), real(j); c = 1
            if (i, j) not in (a, g) and m.blocked(r, x, z): c += 40
            for ox, oz in others:
                d = math.hypot(x - ox, z - oz)
                if d < .62: c += 25 * (.72 - d) / .1
            return c
        best, came, heap = {a: 0}, {}, [(0, a)]
        while heap:
            _, q = heapq.heappop(heap)
            if q == g: break
            for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                n = q[0] + dx, q[1] + dz
                if not (0 <= n[0] < N and 0 <= n[1] < N): continue
                c = best[q] + cost(*n) * math.hypot(dx, dz)
                if c < best.get(n, 1e9): best[n] = c; came[n] = q; heapq.heappush(heap, (c + math.dist(n, g), n))
        out, q = [(gx, gz)], g
        while q in came and came[q] != a: q = came[q]; out.append((real(q[0]), real(q[1])))
        return out[::-1]
    # ── what to do next ──
    def spot(m, r):
        """The best place to launch from: on the side its cell opens to, near, and not where another robot is or goes."""
        best = None; tx, _, tz = m.target(r.side, r.end)
        for a in range(-60, 61, 10):
            for d in (1.0, 1.15, 1.3):
                x, z = tx + d * math.sin(math.radians(a)), tz + r.end * d * math.cos(math.radians(a))
                if m.blocked(r, x, z, .08) or max(abs(x), abs(z)) > WALL - .32 or m.t < AUTO and r.k * x > -.32 or any(math.hypot(x - o.x, z - o.z) < .6 or o.job[0] in ('shoot', 'collect') and math.dist((x, z), o.job[1][:2]) < .6 for o in m.bots if o is not r): continue
                c = math.hypot(x - r.x, z - r.z) + .3 * abs(d - 1.15) + (.8 if r.k * x > .1 else 0)
                if best is None or c < best[0]: best = c, x, z
        if best:
            _, x, z = best; to = math.atan2(tx - x, tz - z); h = r.h
            if abs(turn(to - h)) < math.radians(60): h = to + math.radians(75) * (1 if turn(h - to) > 0 else -1)
            return ('shoot', (x, z, h), r.end)
    def loose(m, r):
        """The pollen this robot may go for."""
        free = [b for b in m.balls if b.kind == 'pollen' and b.state == 'floor' and b.touched and math.hypot(b.vx, b.vz) < .6]
        return free if m.t >= AUTO else [b for b in free if r.k * b.x < -.17 and r.end * b.z > -.1]
    def swap(m, side):
        """The cell that points up needs balls, but there are none at that end: the partner brings its own there, and they trade ends."""
        a, b = sorted((r for r in m.bots if r.side == side), key=lambda r: r.end != m.up[side]); t = m.t; need = m.need(side)
        ok = m.tipping[side] or need <= 0 or len(a.held) >= min(need, 4) or a.plans or a.burst or b.burst or len(b.held) < min(need, 4) and not (b.held and b.job[0] in ('stay', 'shoot')) or b.plans and b.plans[0][0] != 'shoot' or 'park' in (a.job[0], b.job[0]) or not (a.job[0] == 'stay' or a.job[0] == 'collect' and a.end * a.job[1][4] < -.1) or any(q.state == 'fly' and q.aim == side for q in m.balls)
        full = m.t > DRIVE and b.held and b.job[0] == 'shoot' and b.near < .1; b.full = getattr(b, 'full', t) if full else t
        if t - b.full > 1.5 and not (m.tipping[side] or need <= 0 or len(a.held) >= min(need, 3) or a.burst or 'park' in (a.job[0], b.job[0])) and t > m.dry[side]: ok = False; m.dry[side] = t - 1  # full, and nothing to do here
        if ok: m.dry[side] = max(t, m.dry[side])
        elif t - m.dry[side] > .4: a.end, b.end = b.end, a.end; b.plans = []; a.full = b.full = t; a.job = ('stay', (a.x, a.z, a.h)); b.job = ('stay', (b.x, b.z, b.h)); m.dry[side] = t + 2; m.swaps += 1
    def parking(m, r):
        """Side by side, each in its own lane: first in front of the lane, then straight in."""
        z = r.k * (-.69 if r.end == r.k else -1.12); h = min((math.pi / 2, -math.pi / 2), key=lambda q: abs(turn(q - r.h))); into = r.job[0] == 'park' and r.job[2] or abs(r.z - z) < .10 and abs(turn(h - r.h)) < .3
        return ('park', (r.k * (-1.50 if into else min(-1.0, max(-1.12, r.k * r.x))), z, r.job[1][2] if r.job[0] == 'park' else h), into)
    def think(m, r):
        t = m.t; mine = m.up[r.side] == r.end and m.tipping[r.side] == 0; need = m.need(r.side); left = (AUTO if t < AUTO else LAST) - t; go = (abs(r.x + r.k * 1.5) + abs(r.z + r.k * .9)) / TOP + 1.0
        if r.job[0] == 'park' and left > 0 and left < 9: return m.parking(r)
        if left < go + .3 or left < go + 1.9 and not (r.job[0] == 'shoot' and r.held and mine): return m.parking(r)
        if t >= AUTO: r.plans = []
        while r.plans:
            now = r.plans[0]; done = {'go': r.job is now and r.near < .12 and abs(turn(r.h - now[1][2])) < .25, 'shoot': not r.held, 'garden': len(r.held) == 4 or r.job is now and t - r.step0 > 2.5, 'flower': len(r.held) == 4 or not any(b.state == f'flower{now[2]}' for b in m.balls) if now[0] == 'flower' else False}[now[0]]
            if not done:
                if r.job is not now: r.step0 = t
                return now
            r.plans.pop(0)
        if r.job[0] == 'shoot' and r.held and not (mine and need <= 0) and (r.near < .06 or t - r.step0 < 3): return r.job  # there already, or on its way
        if len(r.held) >= (max(1, min(4, need)) if mine and need > 0 else 4):
            spot = m.spot(r)
            if spot: r.step0 = t; return spot
        if len(r.held) >= 4: return ('stay', (r.x, r.z, r.h))
        # nearest pollen that is free and on the floor, best where several lie together
        free = m.loose(r)
        if r.job[0] == 'collect' and r.job[2] in free and r.near < .4:  # on the last bit it only follows the ball
            b, h = r.job[2], r.job[1][2]; x, z = b.x - math.sin(h) * .19, b.z - math.cos(h) * .19
            if not m.blocked(r, x, z) and t - r.step0 < 3: return ('collect', (x, z, h, b.x, b.z), b)
        if r.job[0] == 'collect' and t - r.step0 > 3: r.skip[id(r.job[2])] = t + 6  # out of reach: another one
        best = None
        for b in free:
            if any(o.job[0] == 'collect' and math.dist((b.x, b.z), o.job[1][3:5]) < .35 for o in m.bots if o is not r): continue
            if t < r.skip.get(id(b), 0): continue
            near = sum(1 for c in free if math.dist((b.x, b.z), (c.x, c.z)) < .35); d = math.hypot(b.x - r.x, b.z - r.z)
            for off in (0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2, 3.1):
                h = math.atan2(b.x - r.x, b.z - r.z) + off; x, z = b.x - math.sin(h) * .19, b.z - math.cos(h) * .19
                if m.blocked(r, x, z) or m.blocked(r, b.x - math.sin(h) * .4, b.z - math.cos(h) * .4): continue
                c = d - .16 * near + .15 * abs(off) + (.9 if r.k * b.x > .1 else 0) + (2 if r.end * b.z < -.1 else 0) + .12 * abs(turn(h - r.h)) - (.35 if r.job[0] == 'collect' and r.job[2] is b else 0)
                if best is None or c < best[0]: best = c, x, z, h, b
                break
        if best is None: return m.spot(r) or ('stay', (r.x, r.z, r.h)) if r.held else ('stay', (r.x, r.z, r.h))
        c, x, z, h, b = best
        if r.job[0] != 'collect' or r.job[2] is not b: r.step0 = t
        return ('collect', (x, z, h, b.x, b.z), b)
    def drive(m, r):
        still = AUTO <= m.t < DRIVE or m.t >= LAST - .3 or m.t < .4
        if not still and r.wait <= 0: r.job = r.job if r.busy() else m.think(r)
        r.wait -= DT if m.t >= .4 else 0; gx, gz, gh = r.job[1][:3]
        if still: gx, gz, gh = r.x, r.z, r.h
        # two robots in each other's way: after a second without getting closer, this one steps aside for a moment
        if m.t > r.mark[0] + 1.1: r.stuck = math.dist((r.x, r.z), r.mark[1:]) < .05 and math.hypot(gx - r.x, gz - r.z) > .12 and not still and not r.burst and r.job[0] in ('shoot', 'collect'); r.mark = (m.t, r.x, r.z)
        if r.stuck:
            r.stuck = False; m.aside += 1; free = [(r.x + .7 * math.cos(a), r.z + .7 * math.sin(a)) for a in (m.R.random() * math.tau for _ in range(24))]; free = [q for q in free if not m.blocked(r, *q) and all(math.dist(q, (o.x, o.z)) > .6 for o in m.bots if o is not r)]
            if free: r.aside = (m.t + .7, *free[0])
        if m.t < r.aside[0] and not still: gx, gz, gh = *r.aside[1:], r.h
        far = math.hypot(gx - r.x, gz - r.z); straight = far < .30 and r.job[0] != 'shoot'
        if far > .12 and not straight:
            if m.t > r.plan: r.path = m.way(r, gx, gz); r.plan = m.t + .15
            px, pz = next((p for p in reversed(r.path) if m.clear(r, r.x, r.z, *p)), next((p for p in r.path if math.hypot(p[0] - r.x, p[1] - r.z) > .22), (gx, gz)))
        else: px, pz = gx, gz
        top = TOP if far > .5 else 1.1; d = math.hypot(px - r.x, pz - r.z) or 1; v = min(top, math.sqrt(2 * 2.4 * far) * .8, far * 6); ux, uz = (px - r.x) / d * v, (pz - r.z) / d * v
        if still: ux = uz = 0
        for o in m.bots:
            if o is r or still or far < .1 or r.job[0] == 'park' and o.job[0] == 'park': continue
            dx, dz = r.x - o.x, r.z - o.z; q = math.hypot(dx, dz)
            if q < .66: k = min(1.2, (.66 - q) * 7); ux += dx / q * k - dz / q * k * .5; uz += dz / q * k + dx / q * k * .5
        ax, az = (ux - r.vx) / DT, (uz - r.vz) / DT; g = math.hypot(ax, az); lim = 9 if still else 3.6
        if g > lim: ax, az = ax * lim / g, az * lim / g
        r.vx += ax * DT; r.vz += az * DT; want = 0 if still else max(-TURN, min(TURN, 6 * turn(gh - r.h))) * (1 if far < 1.2 else .7); r.w += max(-30 * DT, min(30 * DT, want - r.w))
        ox, oz, oh = r.x, r.z, r.h; r.x += r.vx * DT; r.z += r.vz * DT; r.h = turn(r.h + r.w * DT)
        for x, z in r.corners():  # the walls
            if abs(x) > WALL: r.x -= x - math.copysign(WALL, x)
            if abs(z) > WALL: r.z -= z - math.copysign(WALL, z)
            over = (x if r.side == 'red' else -x) + .02
            if m.t < AUTO and over > 0: r.x -= over if r.side == 'red' else -over; r.vx = 0  # the middle of the field counts as a wall in autonomous
        others = [o for o in m.bots if o is not r]; free = lambda: all(apart(r, o) >= .01 for o in others)
        if not free():  # two robots touch: this one slides along, or backs off a little
            o = min(others, key=lambda o: apart(r, o)); nx, nz, nh = r.x, r.z, r.h; q = math.hypot(ox - o.x, oz - o.z); ux, uz = (ox - o.x) / q * .003, (oz - o.z) / q * .003
            for r.x, r.z, r.h in ((nx, nz, oh), (nx, oz, oh), (ox, nz, oh), (ox, oz, nh), (ox + ux, oz + uz, oh), (ox + ux - uz, oz + uz + ux, oh), (ox + ux + uz, oz + uz - ux, oh)):
                if free() and all(abs(v) <= WALL for c in r.corners() for v in c) and not (m.t < AUTO and any(r.k * x > -.02 for x, _ in r.corners())): break
            else: r.x, r.z, r.h = ox, oz, oh
            r.vx = (r.x - ox) / DT * .5; r.vz = (r.z - oz) / DT * .5; r.w *= .5; r.path = []; m.bumps += m.t > getattr(r, 'hit', 0); r.hit = m.t + .5
        f = r.vx * math.sin(r.h) + r.vz * math.cos(r.h); l = r.vx * math.cos(r.h) - r.vz * math.sin(r.h)
        for i, (sf, sl) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))): r.spun[i] += (f - sf * sl * l * 1 - sl * r.w * .26 * 1) / .052 * DT  # wheels l1, l2, r1, r2
        # the turret keeps looking at the cell, 135 degrees to either side of straight back
        if not (AUTO <= m.t < DRIVE or m.t >= LAST - .3):
            tx, _, tz = m.target(r.side, r.end); bx, bz = r.at(TURRET); to = turn(math.atan2(tx - bx, tz - bz) - r.h - math.pi); to = max(-math.radians(135), min(math.radians(135), to)); now = turn(r.yaw - math.pi)
            r.yaw = math.pi + now + max(-9 * DT, min(9 * DT, to - now)); r.aimed = abs(to - now) < .04 and abs(to) < math.radians(134)
        else: r.aimed = False
        low = (r.job[0] == 'flower' or r.job[0] == 'shoot' and len(r.plans) > 1 and r.plans[1][0] == 'flower' and r.plans[1][1] == r.job[1]) and math.dist(r.job[1][:2], (r.x, r.z)) < .5 and not still; r.ramp += max(-DT / .5, min(DT / .5, (1 if low else 0) - r.ramp))
        r.near = math.dist(r.job[1][:2], (r.x, r.z))
    def step(m):
        for r in m.bots: m.drive(r)
        for i, r in enumerate(m.bots):
            if not m.left[i] and all(abs(x) < WALL - .01 and abs(z) < WALL - .01 for x, z in r.corners()): m.left[i] = True; m.events.append((m.t, r.side, 'leave', i))
            for j, b in enumerate(r.held): want = 3 - j; r.at0[j] += max(-DT / TAKE, min(DT / TAKE, want - r.at0[j])) if len(r.at0) > j else 0
            # shooting
            r.fire -= DT; live = m.t < AUTO or DRIVE <= m.t < LAST - .5
            # the stopper opens, then everything goes in one burst, like the robot on the home page of brickbot.ro; not while the partner's shot is still on its way to tipping the hive
            ready = r.job[0] == 'shoot' and r.held and r.near < .06 and math.hypot(r.vx, r.vz) < .25 and r.aimed and r.wait <= 0 and live and m.tipping[r.side] == 0 and r.end == m.up[r.side] and m.need(r.side) > 0 and abs(r.w) < .4
            if ready and not r.burst: r.burst = True; r.fire = STOPPER
            if r.burst and not r.held and m.t > DRIVE: r.wait = m.R.uniform(.15, .5)  # a driver needs a moment to look for the next balls
            if not r.held or r.burst and r.job[-1] != 'all' and m.need(r.side) <= 0: r.burst = False  # what isn't needed stays for the next one
            if r.burst and r.fire <= 0:
                b = r.held.pop(0); r.at0.pop(0); r.fire = GAP; x, z = r.at(TURRET); y = MUZZLE[1]; tx, ty, tz = m.target(r.side, r.end); far = math.hypot(tx - x, tz - z); x += (tx - x) / far * MUZZLE[0]; z += (tz - z) / far * MUZZLE[0]; miss = m.R.random() < MISS; m.missed += miss
                if miss: k = m.R.choice((.80, 1.32)); tx, tz = x + (tx - x) * k, z + (tz - z) * k
                top = max(ty + .28, 1.95); vy = math.sqrt(2 * 9.81 * (top - y)); T = vy / 9.81 + math.sqrt(2 * (top - ty) / 9.81); b.x, b.y, b.z, b.vx, b.vy, b.vz, b.state, b.due, b.miss, b.aim, b.touched = x, y, z, (tx - x) / T, vy, (tz - z) / T, 'fly', m.t + T, miss, r.side, False
            # taking a ball from the floor, or the lowest one out of a flower
            if live and len(r.held) < 4 and r.job[0] in ('collect', 'flower', 'garden', 'go'):
                for b in m.balls:
                    if b.kind != 'pollen' or len(r.held) >= 4: continue
                    a, l = r.local(b.x, b.z)
                    if m.t > getattr(r, 'next', 0) and (b.state == 'floor' and b.touched and b.y < .06 and FRONT - .07 < a < FRONT + .045 and abs(l) < .15 or b.state.startswith('flower') and r.job[0] == 'flower' and b.state == f'flower{r.job[2]}' and b.y < .05 and r.near < .05 and r.ramp > .95):
                        r.next = m.t + TAKE; b.state = 'held'; r.held.append(b); r.at0.append(-1.); b.fx, b.fz = a, l
        for r in m.bots:  # where held balls are: from the floor in front of the intake up to their place
            for j, b in enumerate(r.held):
                k = r.at0[j]; pts = [(POLLEN, FRONT + .03)] + [(y + FLOOR_Y, z - MID) for y, z in SLOTS]; k = max(0, min(4, k + 1)); q = min(3, int(k)); e = k - q; y, z = (pts[q][n] + (pts[q + 1][n] - pts[q][n]) * e for n in (0, 1)); side = getattr(b, 'fz', 0) * max(0, 1 - k); b.y = y; b.x, b.z = r.at(z, side); b.vx = b.vy = b.vz = 0
        for side in ('red', 'blue'): m.hive(side); m.swap(side)
        for i, (fx, fz) in enumerate(FLOWERS):
            for j, b in enumerate(sorted((b for b in m.balls if b.state == f'flower{i}'), key=lambda b: b.y)): b.y += max(-1.8 * DT, POLLEN + .009 + .0711 * j - b.y)
        m.roll()
        m.t += DT
    def load(m, side): return sum(WEIGHT[b.kind.split('-')[0]] for b in m.cell[side])
    def hive(m, side):
        if m.tipping[side] == 0 and m.load(side) >= NEED: m.tipping[side] = 1e-9; m.throw = getattr(m, 'throw', {}); m.throw[side] = m.R.uniform(-.8, .8), m.R.uniform(.6, 1.6)
        if m.tipping[side]:
            m.tipping[side] += DT / 1.1; k = min(1, m.tipping[side]); e = k * k * (3 - 2 * k); m.tilt[side] = m.up[side] * (1 - 2 * e)
            if k >= 1: m.up[side] *= -1; m.tilt[side] = m.up[side]; m.tipping[side] = 0; m.events.append((m.t, side, 'tip', None))
        for b in list(m.cell[side]):
            a = TILT * m.tilt[side] * b.end; b.x, b.z, b.y = HIVE_X[side] + b.cx, b.end * (b.co * math.cos(a) - b.cy * math.sin(a)), PIVOT + b.co * math.sin(a) + b.cy * math.cos(a)
            if a < math.radians(-6):  # the cell points down now: the ball slides out along it
                b.slide = getattr(b, 'slide', 0) + m.R.uniform(.6, 4.4) * DT * (1.5 if b.co > .33 else 1); b.co += b.slide * DT
                if b.co > .56: m.cell[side].remove(b); b.state = 'floor'; aside, hard = m.throw[side]; b.vz = b.end * hard * b.slide * math.cos(a) + m.R.uniform(-.4, .4); b.vy = b.slide * math.sin(a); b.vx = aside + m.R.uniform(-.7, .7); b.touched = False; b.slide = 0
    def roll(m):
        for b in m.balls:
            if b.state == 'fly':
                b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT; b.vy -= 9.81 * DT
                if m.t >= b.due:
                    if b.miss or m.tipping[b.aim] > .3: b.state = 'floor'; b.vx *= -.3; b.vz *= -.3
                    else: m.put(b.aim, b)
        free = [b for b in m.balls if b.state == 'floor']
        for b in free:
            if b.y > b.r + .001 or b.vy > .05:
                b.vy -= 9.81 * DT; b.y += b.vy * DT
                if b.y < b.r: b.y = b.r; b.vy = -b.vy * .42 if b.vy < -.5 else 0; b.vx *= .8; b.vz *= .8; b.touched = True
            else:
                b.y = b.r; b.vy = 0; v = math.hypot(b.vx, b.vz)
                if v: k = max(0, v - .22 * DT) / v; b.vx *= k; b.vz *= k
            b.x += b.vx * DT; b.z += b.vz * DT
            if b.y > .5: continue
            for lim in (WALL - b.r,):
                if abs(b.x) > lim: b.x = math.copysign(lim, b.x); b.vx *= -.5
                if abs(b.z) > lim: b.z = math.copysign(lim, b.z); b.vz *= -.5
            if b.y < .1:
                for s in (1, -1):  # the frame's feet
                    dx, dz = b.x - s * .603, b.z
                    if abs(dx) < .025 + b.r and abs(dz) < BAR[2] + b.r:
                        if .025 + b.r - abs(dx) < BAR[2] + b.r - abs(dz): b.x = s * .603 + math.copysign(.025 + b.r, dx); b.vx *= -.4
                        else: b.z = math.copysign(BAR[2] + b.r, dz); b.vz *= -.4
            for fx, fz in FLOWERS:
                d = math.hypot(b.x - fx, b.z - fz)
                if 0 < d < .075 + b.r: nx, nz = (b.x - fx) / d, (b.z - fz) / d; b.x, b.z = fx + nx * (.075 + b.r), fz + nz * (.075 + b.r); q = b.vx * nx + b.vz * nz; b.vx -= 1.4 * q * nx; b.vz -= 1.4 * q * nz
            if b.y < .3:
                for r in m.bots:
                    a, l = r.local(b.x, b.z); ca, cl = max(-BACK, min(FRONT, a)), max(-HALF, min(HALF, l)); da, dl = a - ca, l - cl; d = math.hypot(da, dl)
                    if d >= b.r: continue
                    if d == 0: gaps = [(FRONT - a, 1, 0), (a + BACK, -1, 0), (HALF - l, 0, 1), (l + HALF, 0, -1)]; g, na, nl = min(gaps); push = g + b.r
                    else: na, nl, push = da / d, dl / d, b.r - d
                    nx, nz = na * math.sin(r.h) + nl * math.cos(r.h), na * math.cos(r.h) - nl * math.sin(r.h); b.x += nx * push; b.z += nz * push; q = (b.vx - r.vx) * nx + (b.vz - r.vz) * nz
                    if q < 0: b.vx -= 1.2 * q * nx; b.vz -= 1.2 * q * nz
        for i, a in enumerate(free):
            for b in free[i + 1:]:
                dx, dy, dz = b.x - a.x, b.y - a.y, b.z - a.z; R = a.r + b.r
                if abs(dx) > R or abs(dz) > R or abs(dy) > R: continue
                d = math.sqrt(dx * dx + dy * dy + dz * dz)
                if 0 < d < R:
                    nx, nz = dx / d, dz / d; p = (R - d) / 2; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; q = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz
                    if q < 0: a.vx += .7 * q * nx; a.vz += .7 * q * nz; b.vx -= .7 * q * nx; b.vz -= .7 * q * nz
Robot.busy = lambda r: r.burst
def score(m):
    """The whole count by table 10-2, as [second, side, points, what]."""
    ev, out, tips = m.events, [], {}
    for side in ('red', 'blue'):
        two = sorted(t for t, s, w, _ in ev if s == side and w == 'leave' and t < AUTO)
        if len(two) == 2 and two[1] - two[0] < 6: out.append((two[1], side, 6, 'leave2'))
        else: out += [(t, side, 3, 'leave1') for t in two]
        for t, s, w, _ in ev:
            if s == side and w == 'tip': out.append((t, side, 20, 'tipAuto' if t < DRIVE else 'tip'))
        out += [(AUTO, side, 5, 'park')] * m.parked[side]
        cell, garden, park = len([b for b in m.cell[side]]), sum(1 for b in m.balls if b.state == 'floor' and in_garden(b, side)), sum(in_zone(r) for r in m.bots if r.side == side)
        out.append((LAST, side, 2 * cell + garden + 5 * park, 'end')); m.count = getattr(m, 'count', {}); m.count[side] = dict(cell=cell, garden=garden, park=park)
    return sorted(out)
def in_garden(b, side): k = 1 if side == 'red' else -1; return k * b.z + b.r > 1.7298 and k * b.x - b.r < -1.2042
def in_zone(r): k = 1 if r.side == 'red' else -1; return any(k * x < -1.5012 and -1.2042 < k * z < -.6072 for x, z in [r.at(a / 10 * (FRONT + BACK) - BACK, b / 10 * 2 * HALF - HALF) for a in range(11) for b in range(11)])
def play(seed):
    m = Match(seed); Match.now = m; frames, worst, n = [], 9, 0; m.parked = dict(red=0, blue=0); done = False; m.hive('red'); m.hive('blue')
    while m.t < LAST + 1e-6:
        before = [(r.x, r.z) for r in m.bots]; m.step()
        if m.t >= len(frames) * 1 / FPS: frames.append(dict(b=[[round(v, 4) for v in (r.x, r.z, r.h, r.yaw, r.ramp, *r.spun)] for r in m.bots], h=[round(m.tilt[s], 4) for s in ('red', 'blue')], o=[[round(b.x, 4), round(b.y, 4), round(b.z, 4)] for b in m.balls]))
        worst = min(worst, *(apart(a, b) for i, a in enumerate(m.bots) for b in m.bots[i + 1:]))
        assert all(len(r.held) <= 4 for r in m.bots), 'more than 4 (G407)'
        if m.t < AUTO: assert all((x if r.side == 'red' else -x) < 0 for r in m.bots for x, _ in r.corners()), 'over the middle in autonomous (G402)'
        if not done and m.t >= AUTO: done = True; m.parked = {s: sum(in_zone(r) for r in m.bots if r.side == s) for s in ('red', 'blue')}
        if AUTO + 1 < m.t < DRIVE: assert all(math.dist(a, (r.x, r.z)) < 1e-4 for a, r in zip(before, m.bots)), 'moves between the periods (G403)'
    frames.append(frames[-1]) if len(frames) == FPS * LAST else None
    return m, frames, worst
if __name__ == '__main__':
    out = sys.argv[1]; seed = int(sys.argv[2]) if len(sys.argv) > 2 else 1; m, frames, worst = play(seed); s = score(m); total = {k: sum(p for _, a, p, _ in s if a == k) for k in ('red', 'blue')}
    json.dump(dict(fps=FPS, kinds=[b.kind for b in m.balls], frames=frames, scores=[[round(t, 1), a, p, w] for t, a, p, w in s], count=m.count), open(out, 'w'))
    print(seed, len(frames), 'frames', total, 'tips', {k: sum(w.startswith('tip') for _, a, _, w in s if a == k) for k in total}, 'robots at least', round(worst * 100, 1), 'cm apart, missed', m.missed, 'stepped aside', m.aside, 'swapped ends', m.swaps, 'bumps', m.bumps, m.count, [(round(t), a, w) for t, a, _, w in s])
