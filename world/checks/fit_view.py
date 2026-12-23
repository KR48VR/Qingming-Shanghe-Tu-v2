"""Works out the painter's scale, and how far he lays back the ground, from the measurements kept in world/data/painter.json, and writes them back
there. Run it again after adding or correcting a measurement:  python3 -I world/checks/fit_view.py
Needs numpy. The curves are fitted to the logarithm of each figure's height, so that a miss of a tenth counts the
same for a small far figure and a tall near one; a few far-off figures are turned down, not thrown away."""
import json, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); FILE = os.path.join(HERE, '..', 'data', 'painter.json')
MAN, REF, WATER = 1.6, 600, -1.0
XK = np.array([0, 2500, 5000, 7500, 10000, 12500, 15000, 17500, 20000, 23000, 26000, 29500, 33000, 36824.])
GK = np.array([0, 250, 500, 750, 1000, 1300, 1757.])
d = json.load(open(FILE)); M = d['measurements']
people = [m for m in M if m['of'] == 'standing figure' and m['used']]; rounds = [m for m in M if m['of'] == 'level round thing' and m['used']]
X = np.array([m['feet'][0] for m in people], float); Y = np.array([m['feet'][1] for m in people], float)
L = np.log([m['dots'] for m in people]); S = np.array([1. if m['sure'] == 'good' else .5 for m in people])
hat = lambda k, v: np.array([np.interp(v, k, row) for row in np.eye(len(k))]).T
A, C = hat(XK, X), hat(GK, Y); n, m = len(XK), len(GK)

def solve(w):
    rows, want = [np.c_[A, C] * w[:, None]], [L * w]
    def soft(k, at, parts, pull):
        Q = np.zeros((k, n + m))
        for i in range(k): Q[i, at + i:at + i + len(parts)] = parts
        rows.append(Q * pull); want.append(np.zeros(k))
    soft(n - 2, 0, [1, -2, 1], 4); soft(n - 1, 0, [1, -1], 1.2); soft(m - 2, n, [1, -2, 1], 1)     # smooth along, smooth up
    Q = np.zeros((1, n + m)); Q[0, n:] = hat(GK, np.array([REF]))[0]; rows.append(Q * 50); want.append(np.zeros(1))   # 1 at REF
    s = np.linalg.lstsq(np.vstack(rows), np.concatenate(want), rcond=None)[0]; return s[:n], s[n:]

w = S.copy()
for _ in range(10):
    a, g = solve(w); r = L - A @ a - C @ g; spread = 1.48 * np.median(abs(r)); w = S / np.maximum(1, abs(r) / (1.5 * spread))
G = np.maximum.accumulate(np.exp(g)); al = np.exp(a) / MAN
size = lambda y: float(np.interp(y, GK, G))
def length(p, q, y): return np.array([abs(q[0] - p[0]), abs(q[1] - p[1])]) / size(y)
lay = d['layout']; along = float(np.median([np.hypot(*length(*q['places'], q['at'])) for q in lay if q['how'] == 'along']))
for q in lay:
    P, v = q['places'], None
    if q['how'] == 'into': x, y = length(*P, q['at']); v = y / np.sqrt(along ** 2 - x ** 2)
    if q['how'] == 'ring': v = (P[3][1] - P[2][1]) / (P[1][0] - P[0][0])
    if q['how'] == 'corner': (ax, ay), (bx, by), (cx, cy) = P; v = np.sqrt(-(ay - by) * (cy - by) / ((ax - bx) * (cx - bx)))
    if q['how'] == 'square': wide = P[1][0] - P[0][0]; v = abs(P[2][1] - P[1][1]) / np.sqrt(wide ** 2 - (P[2][0] - P[1][0]) ** 2)
    if q['how'] == 'boat': x, y = length(*P, q['at']); l = np.hypot(*length(*q['like'], q['like_at'])); v = y / np.sqrt(l ** 2 - x ** 2)
    if v is not None: q['depth'] = round(float(v), 3)
# Benches and rings compare lengths directly, so they count double; the others lean on a further guess (a true corner, a square, boats alike).
WEIGHT = {'like benches': 2, 'rings of people': 2, 'a square platform': 1, 'corners of things set askew': 1, 'like boats': 1}
alone = {k: round(float(np.median([q['depth'] for q in lay if q['kind'] == k and 'depth' in q])), 3) for k in WEIGHT}
depth = round(float(np.median([v for k, v in alone.items() for _ in range(WEIGHT[k])])), 2); plain = round(float(np.median(list(alone.values()))), 2)
flat = np.array([q['drop_over_half_width'] for q in rounds])
rng = np.random.default_rng(1); boot = [np.concatenate(solve(w * np.sqrt(rng.exponential(1, len(w))))) for _ in range(300)]

sd = np.std(boot, 0)
low = G[0] - .30 * (G[1] - G[0]) / 250 * 400
d['view'] = {'upright': 1, 'depth': depth, 'ref': REF, 'water_level_m': WATER,
  'along': [{'x': int(x), 'a': round(float(v), 2)} for x, v in zip(XK, al)],
  'up': [{'g': -1600, 's': round(float(low * .8), 4)}, {'g': -400, 's': round(float(low), 4)}] + [{'g': int(y), 's': round(float(v), 4)} for y, v in zip(GK, G)] + [{'g': 3600, 's': round(float(G[-1]), 4)}]}
d['uncertainty'] = {
  'depth': {'used': depth, 'range': [min(alone.values()), max(alone.values())], 'each_kind_alone': alone, 'weights': WEIGHT, 'without_weights': plain, 'things': sum('depth' in q for q in lay),
            'in_words': 'The kinds of evidence do not agree. The value used is the weighted middle one; any depth inside the range can be defended, so distances into the picture may be out by a third either way.'},
  'scale': {'figures_used': len(people), 'figures_measured': sum(q['of'] == 'standing figure' for q in M), 'one_figure_off_the_curve_percent': round(float(100 * np.std(r)), 1), 'curve_along_percent': [round(float(100 * v), 1) for v in sd[:n]], 'curve_up_percent': [round(float(100 * v), 1) for v in sd[n:]],
            'in_words': 'Within a stretch the curve is good to about 3 or 4 parts in 100, before the reading that a standing grown person is 1.6 m; if people were 1.5 or 1.7 m, every length in the world changes by about 6 parts in 100.'}}
d['disagreements'] = [{'mark': 'disagree', 'matter': 'how much the ground is laid back', 'sides': [
  {'evidence': 'how things are laid out on the ground', 'depth': depth, 'range': d['uncertainty']['depth']['range']},
  {'evidence': 'small round things lying level (umbrellas, trays, tubs, a cart wheel)', 'depth': round(float(np.median(flat)), 2), 'range': [round(float(np.quantile(flat, .1)), 2), round(float(np.quantile(flat, .9)), 2)], 'things': len(flat)}],
  'settled_as': 'The world follows the layout. Level round things are built level and round, so in the painter\'s view they look rounder than he painted them.'}]
rows = {k: v for k, v in d.items() if k not in ('measurements', 'layout')}
with open(FILE, 'w') as f:
    f.write(json.dumps(rows, ensure_ascii=False, indent=1)[:-2] + ',\n "layout": [\n  ' + ',\n  '.join(json.dumps(q, ensure_ascii=False) for q in lay) + '\n ],\n "measurements": [\n  ' + ',\n  '.join(json.dumps(q, ensure_ascii=False) for q in M) + '\n ]\n}\n')
print('depth', d['uncertainty']['depth'], d['disagreements'][0]['sides'][1]); print('scale at mid picture', [k['a'] for k in d['view']['along']]); print('up the picture', [(k['g'], k['s']) for k in d['view']['up']]); print(d['uncertainty']['scale'])
