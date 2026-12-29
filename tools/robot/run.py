"""One autonomous run as a small simulation, for the driving film: the robot chases a point on the planned path with limited grip,
so it lags, runs wide, overshoots and corrects. Balls go in as on brickbot.ro (brick-web's scene.ts). Plain Python, metres, seconds, z up."""
import math
FPS, SUB = 30, 16
P = [(.60, -.40), (.02, -.48), (.36, .30), (-.12, .30)]  # the plan's curve
FLOOR, BALL_R = -.0075, .0635
TOUCH, GRAB = .265, 2.6  # where a ball meets the first roller, ahead of the robot's middle, and how fast the rollers carry it
WAY = [(.265, .056), (.1875, .0715), (.064, .1005), (-.002, .138), (-.021, .1945)]  # ahead, up
LINE, BEND = .36, .72  # the plan ends in a straight line, so that the balls meet the intake head on; BEND is the curve's share
def plan(s):
    s = max(0, min(1, s)); J = P[3]
    if s > BEND: return J[0] - LINE * (s - BEND) / (1 - BEND), J[1], math.pi
    s /= BEND; u = 1 - s; q = [P[0][k] * u**3 + P[1][k] * 3 * u * u * s + P[2][k] * 3 * u * s * s + P[3][k] * s**3 for k in (0, 1)]
    d = [(P[1][k] - P[0][k]) * u * u + (P[2][k] - P[1][k]) * 2 * u * s + (P[3][k] - P[2][k]) * s * s for k in (0, 1)]; return q[0], q[1], math.atan2(d[1], d[0]) % math.tau
_len = [0.0]
for i in range(400): a, b = plan(i / 400), plan((i + 1) / 400); _len.append(_len[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
LENGTH = _len[-1]
def share(d):  # distance along the plan to its 0..1
    d = max(0, min(LENGTH, d)); i = next((i for i in range(400) if _len[i + 1] >= d), 399); return (i + (d - _len[i]) / (_len[i + 1] - _len[i])) / 400
def gone(t, top, up, down):  # distance of a run that speeds up, cruises and brakes
    t1, t3 = top / up, top / down; t2 = (LENGTH - top * (t1 + t3) / 2) / top; total = t1 + t2 + t3
    if t <= 0: return 0
    if t < t1: return up * t * t / 2
    if t < t1 + t2: return top * t1 / 2 + top * (t - t1)
    return LENGTH - down * max(0, total - t) ** 2 / 2
_way = [0.0]
def _curve(u):  # smooth line through WAY, u from 0 to 4
    i = min(3, int(u)); f = u - i; p = [WAY[max(0, min(4, i + k))] for k in (-1, 0, 1, 2)]
    return tuple(.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * f + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * f * f + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * f**3) for k in (0, 1))
for i in range(400): a, b = _curve(i / 100), _curve((i + 1) / 100); _way.append(_way[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
def inside(d): i = next((i for i in range(400) if _way[i + 1] >= d), 399); return _curve(min(4, (i + max(0, min(1, (d - _way[i]) / (_way[i + 1] - _way[i])))) / 100))
REST = [_way[400], _way[200], _way[100]]  # the first ball ends on top
END = plan(1); ROW = [tuple(END[k] + (math.cos, math.sin)[k](END[2]) * d for k in (0, 1)) for d in (-.07, .08, .23)]
OUT, BACK, FRAMES = .2, 2.15, 120
def simulate():
    x, y, h = plan(0); h0 = h; vx = vy = w = tx = tw = 0.0; goal = (1.1, 2.2); dt = 1 / FPS / SUB; frames, balls = [], [None] * 3; view = None; rollers = 0.0; ax = 0.0
    for n in range(FRAMES * SUB):
        t = n * dt
        if n % SUB == 0: pass
        d = gone(t - OUT, 1.6, 6.0, 4.2) if t < BACK else LENGTH - gone(t - BACK, 1.8, 6.0, 4.2)
        gx, gy, gh = plan(share(d)); d2 = gone(t + .02 - OUT, 1.6, 6.0, 4.2) if t < BACK else LENGTH - gone(t + .02 - BACK, 1.8, 6.0, 4.2); ox, oy, oh = plan(share(d2))
        turn = lambda a: (a + math.pi) % math.tau - math.pi
        fx, fy, fh = (ox - gx) / .02, (oy - gy) / .02, turn(oh - gh) / .02
        speed = math.hypot(vx, vy); rough = min(1, speed / 1.2)
        # follower: spring to the plan, a little underdamped, with a grip limit; wheels slip more sideways, tiles and rollers nudge it
        k, c = 95, 11.5; ux = k * (gx - x) + c * (fx * .9 - vx); uy = k * (gy - y) + c * (fy * .9 - vy); g = math.hypot(ux, uy); lim = 9.5
        if g > lim: ux, uy = ux * lim / g, uy * lim / g
        nx = rough * (1.1 * math.sin(23 * t + 1) + .8 * math.sin(41 * t)); ny = rough * (1.0 * math.sin(19 * t + 2) + .9 * math.sin(37 * t + .5))
        a = 170 * turn(gh - h) + 15 * (fh * .85 - w) + rough * (9 * math.sin(27 * t) + 7 * math.sin(47 * t + 1)); a = max(-60, min(60, a))
        vx += (ux + nx) * dt; vy += (uy + ny) * dt; w += a * dt; x += vx * dt; y += vy * dt; h += w * dt
        push = ux * math.cos(h) + uy * math.sin(h); ax += (push - ax) * min(1, dt * 22)
        want = math.atan2(goal[1] - y, goal[0] - x)
        if view is None: view = want
        tw += (260 * turn(want - view) - 18 * tw) * dt; view += tw * dt
        near = min((((bx - x) * math.cos(h) + (by - y) * math.sin(h)) for (bx, by), b in zip(ROW, balls) if b is None), default=9) if t < BACK else 9
        busy = near < .75 or any(b and t - b['at'] < .3 for b in balls); rollers += ((9 if busy else 0) - rollers) * min(1, dt * 9)  # rad/s; much faster and they seem to run backwards on film
        for i, b in enumerate(balls):
            if b: continue
            rx, ry = ROW[i][0] - x, ROW[i][1] - y; ahead, side = rx * math.cos(h) + ry * math.sin(h), -rx * math.sin(h) + ry * math.cos(h)
            if t > .1 and ahead <= TOUCH: balls[i] = dict(at=t, side=side, speed=max(.3, vx * math.cos(h) + vy * math.sin(h)), takes=max(.13, REST[i] / GRAB))
        if n % SUB: continue
        spots = []
        for i, b in enumerate(balls):
            if not b: spots.append((*ROW[i], FLOOR + BALL_R, 0.0)); continue
            u = min(1, (t - b['at']) / b['takes']); s = REST[i] * u * u * (3 - 2 * u) + b['speed'] * b['takes'] * u * (1 - u) ** 2; f, z = inside(s); side = b['side'] * (1 - u)
            spots.append((x + f * math.cos(h) - side * math.sin(h), y + f * math.sin(h) + side * math.cos(h), z, s))
        frames.append(dict(x=x, y=y, h=h, turret=view, tilt=max(-1, min(1, ax / 9)) * .02, rollers=rollers, speed=speed, along=d, out=t < BACK, balls=spots, off=math.hypot(gx - x, gy - y)))
    # the last frames glide exactly onto the first, for the loop
    a, z = frames[0], frames[-1]; gap = {k: a[k] - z[k] for k in ('x', 'y', 'h', 'turret')}
    for i in range(24):
        e = (i + 1) / 24; e = e * e * (3 - 2 * e); f = frames[FRAMES - 24 + i]
        for k in gap: f[k] += gap[k] * e
    return frames, [(b['at'], b['side']) for b in balls], gap
if __name__ == '__main__':
    f, at, gap = simulate(); print('length', round(LENGTH, 2), 'caught at', [(round(a, 2), round(d * 100, 1)) for a, d in at], '(s, cm to the side) loop gap', {k: round(v, 4) for k, v in gap.items()})
    assert all(abs(d) < .1 for _, d in at), 'a ball would miss the intake'
    for i in range(0, FRAMES, 4): q = f[i]; print(i, *(round(q[k], 3) for k in ('x', 'y')), round(math.degrees(q['h'])), 'v', round(q['speed'], 2), 'off cm', round(q['off'] * 100, 1), 'roll', round(q['rollers']), [tuple(round(v, 2) for v in b[2:]) for b in q['balls']])
