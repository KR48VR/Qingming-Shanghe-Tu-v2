"""Joins the marks made by eye (one file a figure, in the folder given) into world/data/sections/bridge/figure-marks.json,
and reads each part's colour off the painting at the clean spot marked for it: the middle of the lighter dots of a small
square, so that ink lines and the dark threads of the silk do not count.    python3 world/checks/gather_marks.py FOLDER"""
import glob, json, os, statistics, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = ROOT + "/world/data/sections/bridge/figure-marks.json"
tiles = {}
def dot(x, y):
    k = (x // 512, y // 512)
    if k not in tiles: tiles[k] = Image.open(f"{ROOT}/site/tiles/painting/0/{k[0]}_{k[1]}.jpg").convert("RGB").load()
    return tiles[k][x % 512, y % 512]
def colour(at, dark=False):
    x, y = map(round, at[:2]); r = 3
    c = sorted((dot(i, j) for i in range(x - r, x + r + 1) for j in range(max(0, y - r), min(1756, y + r) + 1)), key=sum)
    c = c[: len(c) * 2 // 3] if dark else c[len(c) // 4:]
    return "#%02x%02x%02x" % tuple(round(statistics.median(v[i] for v in c)) for i in range(3))
out = {}
for f in sorted(glob.glob(sys.argv[1] + "/[pa]-*.json")):
    m = json.load(open(f)); m["colours"] = {k: colour(v, k in ("head", "mane")) for k, v in m.pop("colour_at").items()}; out["bridge-" + m.pop("id")] = m
    m["joints"] = {k: v for k, v in m["joints"].items() if v}
head = {"about": "The joints of every painted person and animal of the bridge stretch, marked by eye on the painting at four to eight times its size, in whole-scroll dots: [x, y, seen (1) or guessed (0)]. R and L are the figure's own right and left. fit_figures.mjs turns them into poses.", "marks": out}
s = json.dumps(head, ensure_ascii=False, separators=(",", ":")).replace('"bridge-', '\n"bridge-'); open(OUT, "w").write(s + "\n"); print(len(out), "figures,", len(s) // 1024, "KB")
