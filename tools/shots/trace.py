# trace.py <shot> : reads the outline, pockets and round holes of a flat part back from its picture (src/assets/shots) and writes src/assets/shots/<shot>.json, in mm with y down
import json, math, sys
from collections import deque
import numpy as np
from PIL import Image
name = sys.argv[1]; d = 'src/assets/shots/'; im = Image.open(d + name + '.webp').convert('RGBA'); x0, y0, w, h = json.load(open(d + 'boxes.json'))[name]
solid = np.pad(np.array(im)[..., 3] > 128, 2); k = w / im.width; H, W = solid.shape; seen = np.zeros_like(solid, int); n = 0; groups = []
def flood(sy, sx, want):
    global n; n += 1; q = deque([(sy, sx)]); seen[sy, sx] = n; cells = 0; a = [sy, sx, sy, sx]
    while q:
        y, x = q.popleft(); cells += 1; a = [min(a[0], y), min(a[1], x), max(a[2], y), max(a[3], x)]
        for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= v < H and 0 <= u < W and not seen[v, u] and solid[v, u] == want: seen[v, u] = n; q.append((v, u))
    return n, cells, a
def edge(mask):  # walks round the first shape in the mask with the shape on the right hand, along pixel corners
    ys, xs = np.nonzero(mask); i = np.lexsort((xs, ys))[0]; y, x = int(ys[i]), int(xs[i]); p = (y, x); dy, dx = 0, 1; out = []; m = lambda a, b: 0 <= a < H and 0 <= b < W and mask[a, b]
    while True:
        out.append(p); p = (p[0] + dy, p[1] + dx)
        if p == (y, x): return out
        ahead = {(0, 1): ((0, 0), (-1, 0)), (1, 0): ((0, -1), (0, 0)), (0, -1): ((-1, -1), (0, -1)), (-1, 0): ((-1, 0), (-1, -1))}[(dy, dx)]; right, left = (m(p[0] + a, p[1] + b) for a, b in ahead)
        if left: dy, dx = -dx, dy
        elif not right: dy, dx = dx, -dy
def thin(p, tol):  # Ramer-Douglas-Peucker
    if len(p) < 3: return p
    (ay, ax), (by, bx) = p[0], p[-1]; L = math.hypot(by - ay, bx - ax) or 1; far = [abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L if L > 1 else math.hypot(y - ay, x - ax) for y, x in p]; i = int(np.argmax(far))
    return thin(p[:i + 1], tol)[:-1] + thin(p[i:], tol) if far[i] > tol else [p[0], p[-1]]
mm = lambda p: [[round((x - 2) * k + x0, 1), round((y - 2) * k + y0, 1)] for y, x in p]
sys.setrecursionlimit(9999); flood(0, 0, False); best = max((flood(y, x, True) for y, x in zip(*np.nonzero(solid)) if not seen[y, x]), key=lambda g: g[1]); half = lambda e: thin(e[:len(e) // 2 + 1], 1.5)[:-1] + thin(e[len(e) // 2:] + e[:1], 1.5)[:-1]
out = {'outline': mm(half(edge(seen == best[0]))), 'pockets': [], 'holes': []}
for y, x in zip(*np.nonzero(~solid)):
    if seen[y, x]: continue
    i, cells, (a, b, c, e) = flood(y, x, False); hh, ww = c - a + 1, e - b + 1
    if cells < 12: continue
    yy, xx = np.nonzero(seen[a:c + 1, b:e + 1] == i); far = np.hypot(yy - (hh - 1) / 2, xx - (ww - 1) / 2).max() + .5  # a circle reaches as far as its middle is wide
    if abs(hh - ww) <= 2 and (cells < 260 or far < max(hh, ww) / 2 * 1.06): out['holes'].append([round(((b + e + 1) / 2 - 2) * k + x0, 1), round(((a + c + 1) / 2 - 2) * k + y0, 1), round(math.sqrt(cells / math.pi) * k, 1)])
    else: out['pockets'].append(mm(half(edge(seen == i))))
json.dump(out, open(d + name + '.json', 'w'), separators=(',', ':')); print(len(out['outline']), 'points outline,', len(out['pockets']), 'pockets,', len(out['holes']), 'holes', sum(map(len, out['pockets'])))
