"""Checks for the count of the bridge stretch.

  python3 world/checks/census_bridge.py            print marks C1, C2 and C6
  python3 world/checks/census_bridge.py sheets     make the contact sheets again
  python3 world/checks/census_bridge.py draw DIR   draw 30 people (fixed seed) and save a 4x view of each in DIR
  python3 world/checks/census_bridge.py draw DIR 7 seen   the same with seed 7, only people whose head and foot both show
"""
import json, os, random, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TILES = ROOT + "/site/tiles/painting/0/"
CENSUS = ROOT + "/world/data/sections/bridge/census.json"
SHOTS = ROOT + "/world/shots/census-bridge/"
L, T, R, B = 15926, 0, 19846, 1757
COLS = [19446 - 300 * i for i in range(12)] + [15926]
ROWS = [0, 300, 600, 900, 1200, 1357]
PANELS = [(f"c{i+1:02d}r{j+1}", x, y) for i, x in enumerate(COLS) for j, y in enumerate(ROWS)]
SIZE = 400
NEED = {
    "person": "box head foot foot_hidden on posture facing doing carrying dress size with activity clear mark",
    "animal": "animal box foot foot_hidden facing use with activity clear mark",
    "boat": "box bow stern waterline heads state mast parts people with clear mark",
    "vehicle": "vehicle box foot wheels moved_by with clear mark",
    "structure": "structure box foot seen front floors under writing with clear mark",
    "bridge": "box parts with clear mark", "object": "object box foot seen with clear mark",
    "tree": "box foot crown with clear mark"}
POSTURES = "standing walking running sitting squatting bending leaning pulling pushing carrying-pole carrying-back riding carried climbing lying other".split()
COLOUR = dict(person="#d00000", animal="#0050d0", boat="#008060", vehicle="#a000a0", structure="#806000",
              object="#505050", tree="#207020", bridge="#000000")

def joined():
    im = Image.new("RGB", (R - L, B - T))
    for c in range(L // 512, R // 512 + 1):
        for r in range(4):
            im.paste(Image.open(f"{TILES}{c}_{r}.jpg"), (c * 512 - L, r * 512))
    return im

def anchor(e):
    if e.get("foot"):
        return e["foot"]
    b = e["box"]
    return [(b[0] + b[2]) // 2, (b[1] + b[3]) // 2]

def on_panel(e, x, y):
    ax, ay = anchor(e)
    ax, ay = min(max(ax, L), R - 1), min(max(ay, T), B - 1)
    return x <= ax < x + SIZE and y <= ay < y + SIZE

def inside(p, poly):
    c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i - 1]
        if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1:
            c = not c
    return c

def check(es):
    bad, ids = [], {e["id"] for e in es}
    if len(ids) != len(es):
        bad.append("an id is used twice")
    for e in es:
        i = e["id"]
        bad += [f"{i}: no {k}" for k in NEED[e["kind"]].split() if k not in e]
        x, y = anchor(e)
        if not (L <= x <= R and T <= y <= B):
            bad.append(f"{i}: place {x},{y} outside the stretch")
        if not (e["box"][0] < e["box"][2] and e["box"][1] < e["box"][3]):
            bad.append(f"{i}: box turned round")
        bad += [f"{i}: with {w} unknown" for w in e["with"] if w not in ids]
        if ":" in str(e.get("on", "")) and e["on"].split(":")[1] not in ids:
            bad.append(f"{i}: on {e['on']} unknown")
        if e["kind"] == "person":
            if e["posture"] not in POSTURES: bad.append(f"{i}: posture {e['posture']}")
            if not (e["doing"].get("en") and e["doing"].get("zh")): bad.append(f"{i}: doing needs both languages")
            if not e.get("head_hidden"):
                hx, hy = e["head"]; b = e["box"]
                if not (b[0] - 6 <= hx <= b[2] + 6 and b[1] - 6 <= hy <= b[3] + 6): bad.append(f"{i}: head outside its box")
    ps = [e for e in es if e["kind"] == "person"]
    for a in range(len(ps)):
        for b in ps[a + 1:]:
            if ((ps[a]["head"][0] - b["head"][0]) ** 2 + (ps[a]["head"][1] - b["head"][1]) ** 2) ** .5 <= 4:
                bad.append(f"{ps[a]['id']} and {b['id']} share a head point")
    print("C1", "PASS" if not bad else "FAIL", len(es), "entries;", len(bad), "faults"); print("\n".join("   " + b for b in bad))
    cover = Image.new("1", (R - L, B - T))
    for _, x, y in PANELS: cover.paste(1, (x - L, y, x - L + SIZE, y + SIZE))
    gap = cover.width * cover.height - sum(cover.convert("L").histogram()[1:])
    lost = [e["id"] for e in es if not any(on_panel(e, x, y) for _, x, y in PANELS)]
    files = [n for n, _, _ in PANELS if not os.path.exists(f"{SHOTS}{n}.jpg")]
    big = [n for n in os.listdir(SHOTS) if os.path.getsize(SHOTS + n) > 400000] if os.path.isdir(SHOTS) else []
    print("C2", "PASS" if not (gap or lost or files or big) else "FAIL", f"{len(PANELS)} sheets; dots not covered {gap}; numbers on no sheet {lost}; sheets missing {files}; over 400 KB {big}")
    acts = json.load(open(ROOT + "/content/bridge.json"))["activities"]
    wrong, tagged = [], 0
    for e in ps:
        t = [a["tag"] for a in acts if any(inside(e["foot"], [((1 - x) * 36824, y * 1757) for x, y in p]) for p in a["areas"])]
        tagged += bool(t)
        if (t and e["activity"] not in t) or (not t and e["activity"]): wrong.append(e["id"])
    print("C6", "PASS" if not wrong else "FAIL", tagged, "people inside an activity; wrong or missing tag:", wrong)

def sheets(es):
    os.makedirs(SHOTS, exist_ok=True)
    im = joined(); k = 2.5; f = ImageFont.load_default(15)
    for n, x, y in PANELS:
        p = im.crop((x - L, y, x - L + SIZE, y + SIZE)).resize((int(SIZE * k),) * 2, Image.LANCZOS)
        d = ImageDraw.Draw(p)
        for g in range(0, SIZE, 50):
            d.line((g * k, 0, g * k, 6), fill="blue"); d.text((g * k + 2, 4), str(x + g), fill="blue", font=ImageFont.load_default(11))
            d.line((0, g * k, 6, g * k), fill="blue"); d.text((8, g * k - 6), str(y + g), fill="blue", font=ImageFont.load_default(11))
        for e in sorted(es, key=lambda e: e["kind"] == "person"):
            b = e["box"]
            if b[2] < x or b[0] > x + SIZE or b[3] < y or b[1] > y + SIZE or e["kind"] == "bridge": continue
            c = COLOUR[e["kind"]]
            d.rectangle([(b[0] - x) * k, (b[1] - y) * k, (b[2] - x) * k, (b[3] - y) * k], outline=c)
            if e["kind"] == "person":
                hx, hy = (e["head"][0] - x) * k, (e["head"][1] - y) * k
                d.line((hx - 5, hy, hx + 5, hy), fill="cyan", width=2); d.line((hx, hy - 5, hx, hy + 5), fill="cyan", width=2)
        for e in es:
            if on_panel(e, x, y):
                ax, ay = anchor(e); ax, ay = min(max(ax, x), x + SIZE - 1), min(max(ay, y), y + SIZE - 1)
                q = e["id"].replace("bridge-", ""); X, Y = (ax - x) * k, (ay - y) * k
                d.ellipse((X - 3, Y - 3, X + 3, Y + 3), fill="yellow", outline=COLOUR[e["kind"]])
                w = d.textlength(q, font=f); tx, ty = min(X + 4, p.width - w - 2), min(Y - 8, p.height - 18)
                d.rectangle((tx - 1, ty + 1, tx + w + 1, ty + 17), fill="white"); d.text((tx, ty), q, fill=COLOUR[e["kind"]], font=f)
        for q in (80, 72, 64, 56, 48):
            p.save(f"{SHOTS}{n}.jpg", quality=q)
            if os.path.getsize(f"{SHOTS}{n}.jpg") < 390000: break
    p = im.resize(((R - L) // 2, B // 2)); d = ImageDraw.Draw(p); f = ImageFont.load_default(15)
    for i, (n, x, y) in enumerate(PANELS):
        o = (i % 3) * 2
        d.rectangle([(x - L) / 2 + o, y / 2 + o, (x - L + SIZE) / 2 - 1 - o, min(y + SIZE, B) / 2 - 1 - o], outline=["red", "blue", "darkgreen"][i % 3])
        d.text(((x - L) / 2 + 60, y / 2 + (40 if y != 1357 else 170)), n, fill="black", font=f, stroke_width=2, stroke_fill="white")
    p.save(SHOTS + "index.jpg", quality=55)

def draw(es, out, seed=20261223, seen_feet=False):
    os.makedirs(out, exist_ok=True); im = joined(); k = 4
    ps = random.Random(seed).sample([e for e in es if e["kind"] == "person" and not (seen_feet and (e["foot_hidden"] or e["head_hidden"]))], 30)
    for e in ps:
        xs = [e["box"][0], e["box"][2], e["foot"][0], e["head"][0]]; ys = [e["box"][1], e["box"][3], e["foot"][1], e["head"][1]]
        l, t, r, b = max(L, min(xs) - 15), max(0, min(ys) - 15), min(R, max(xs) + 15), min(B, max(ys) + 15)
        p = im.crop((l - L, t, r - L, b)).resize(((r - l) * k, (b - t) * k), Image.LANCZOS); d = ImageDraw.Draw(p)
        for q, c in (("head", "cyan"), ("foot", "yellow")):
            X, Y = (e[q][0] - l) * k, (e[q][1] - t) * k
            d.ellipse((X - 6 * k, Y - 6 * k, X + 6 * k, Y + 6 * k), outline=c); d.point((X, Y), fill=c)
        p.save(f"{out}/{e['id']}.jpg"); print(e["id"], e["head"], e["foot"], "hidden" if e["foot_hidden"] else "")

if __name__ == "__main__":
    es = json.load(open(CENSUS))["entries"]
    a = sys.argv[1:]
    if a and a[0] == "sheets": sheets(es)
    if a and a[0] == "draw": draw(es, a[1], int(a[2]) if len(a) > 2 else 20261223, len(a) > 3)
    else: check(es)
