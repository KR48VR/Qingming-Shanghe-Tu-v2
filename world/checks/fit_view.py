"""Works out the painter's tilt and scale from the measurements kept in world/data/painter.json, and writes them back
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
ratio = np.array([q['drop_over_half_width'] for q in rounds]); s = float(np.median(ratio)); tilt = np.degrees(np.arcsin(s))
rng = np.random.default_rng(1); boot = [np.concatenate(solve(w * np.sqrt(rng.exponential(1, len(w))))) for _ in range(300)]
b2 = [np.median(rng.choice(ratio, len(ratio))) for _ in range(2000)]; deg = lambda v: round(float(np.degrees(np.arcsin(v))), 1)
sd = np.std(boot, 0); G = np.maximum.accumulate(np.exp(g)); cos = np.cos(np.radians(tilt)); al = np.exp(a) / (MAN * cos)
low = G[0] - .30 * (G[1] - G[0]) / 250 * 400
d['view'] = {'tilt_degrees': round(float(tilt), 2), 'ref': REF, 'water_level_m': WATER,
  'along': [{'x': int(x), 'a': round(float(v), 2)} for x, v in zip(XK, al)],
  'up': [{'g': -1600, 's': round(float(low * .8), 4)}, {'g': -400, 's': round(float(low), 4)}] + [{'g': int(y), 's': round(float(v), 4)} for y, v in zip(GK, G)] + [{'g': 3600, 's': round(float(G[-1]), 4)}]}
d['uncertainty'] = {
  'tilt': {'most_likely_degrees': deg(s), 'nine_times_in_ten_between': [deg(np.quantile(b2, .05)), deg(np.quantile(b2, .95))], 'single_things_range_10_to_90_percent': [deg(np.quantile(ratio, .1)), deg(np.quantile(ratio, .9))], 'things_measured': len(rounds),
           'in_words': 'The round things do not agree with one another: umbrellas look flatter, trays on tables look rounder. One tilt for the whole scroll is our simplification.'},
  'scale': {'figures_used': len(people), 'figures_measured': sum(q['of'] == 'standing figure' for q in M), 'one_figure_off_the_curve_percent': round(float(100 * np.std(r)), 1), 'curve_along_percent': [round(float(100 * v), 1) for v in sd[:n]], 'curve_up_percent': [round(float(100 * v), 1) for v in sd[n:]],
            'in_words': 'Within a stretch the curve is good to about 3 or 4 parts in 100, before the reading that a standing grown person is 1.6 m; if people were 1.5 or 1.7 m, every length in the world changes by about 6 parts in 100.'}}
rows = {k: v for k, v in d.items() if k != 'measurements'}
with open(FILE, 'w') as f:
    f.write(json.dumps(rows, ensure_ascii=False, indent=1)[:-2] + ',\n "measurements": [\n  ' + ',\n  '.join(json.dumps(q, ensure_ascii=False) for q in M) + '\n ]\n}\n')
print('tilt', d['uncertainty']['tilt']); print('scale at mid picture', [k['a'] for k in d['view']['along']]); print('up the picture', [(k['g'], k['s']) for k in d['view']['up']]); print(d['uncertainty']['scale'])
