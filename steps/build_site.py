"""Builds the site folder for one scene: tiles of the painting and of its three sheets, the lists as one data file, and the viewer.
usage: build_site.py <picture> <x0> <y0> <x1> <y1> <sheets folder from layers.py> <site folder>

The painting is cut at its full size. The sheets are cut at the size layers.py was run at (half size, for now).
Each is cut into tiles 512 dots square at several sizes, so a phone loads only the part being looked at."""
import sys, os, json, shutil
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, x0, y0, x1, y1, sheets, site = sys.argv[1], *[int(v) for v in sys.argv[2:6]], sys.argv[6], sys.argv[7]
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILE, CARD = 512, (245, 242, 234)
def pyramid(im, name, top_level, quality):
    """level 0 is the painting's full size; each level after it is half the one before"""
    levels = {}; lv = top_level
    while True:
        folder = os.path.join(site, 'tiles', name, str(lv)); os.makedirs(folder, exist_ok=True)
        for ty in range(0, im.height, TILE):
            for tx in range(0, im.width, TILE):
                im.crop((tx, ty, min(tx + TILE, im.width), min(ty + TILE, im.height))).save(os.path.join(folder, f'{tx // TILE}_{ty // TILE}.jpg'), quality=quality, optimize=True, progressive=True)
        levels[lv] = [im.width, im.height]
        if im.width <= TILE: break
        im = im.resize((round(im.width / 2), round(im.height / 2)), Image.LANCZOS); lv += 1
    return levels
for old in ('tiles', 'sheets'):
    if os.path.isdir(os.path.join(site, old)): shutil.rmtree(os.path.join(site, old))
os.makedirs(site, exist_ok=True)
painting = Image.open(src).convert('RGB').crop((x0, y0, x1, y1))
out = {'painting': pyramid(painting, 'painting', 0, 84)}
def on_card(name, trace=None):
    s = Image.open(os.path.join(sheets, name)); v = Image.new('RGB', s.size, CARD)
    if trace:                                       # a faint trace of another sheet underneath, so a nearly empty sheet can still be placed
        g = Image.open(os.path.join(sheets, trace)); g.putalpha(g.getchannel('A').point(lambda a: int(a * 0.2))); v.paste(g, (0, 0), g)
    v.paste(s, (0, 0), s); return v
half = Image.open(os.path.join(sheets, 'silk.png')).convert('RGB')
assert abs(half.width * 2 - painting.width) <= 1, 'the sheets must be half the painting\'s size'
out['ink'] = pyramid(on_card('ink.png'), 'ink', 1, 86)
out['colour'] = pyramid(on_card('colour.png', trace='ink.png'), 'colour', 1, 86)
out['silk'] = pyramid(half, 'silk', 1, 80)
# the three sheets whole, with their clear ground kept, for the view where they stand apart
sh = os.path.join(site, 'sheets'); os.makedirs(sh, exist_ok=True)
painting.resize(half.size, Image.LANCZOS).save(os.path.join(sh, 'painting.jpg'), quality=84, optimize=True, progressive=True)
half.save(os.path.join(sh, 'silk.jpg'), quality=80, optimize=True)
for name in ('ink', 'colour'): Image.open(os.path.join(sheets, name + '.png')).save(os.path.join(sh, name + '.webp'), quality=86, method=6)
content = os.path.join(here, 'content')
data = {'painting': json.load(open(os.path.join(content, 'painting.json'), encoding='utf-8')),
        'sources': json.load(open(os.path.join(content, 'sources.json'), encoding='utf-8')),
        'scene': json.load(open(os.path.join(content, 'bridge.json'), encoding='utf-8')),
        'tiles': {'size': TILE, 'full': [painting.width, painting.height], 'levels': out}}
open(os.path.join(site, 'data.js'), 'w', encoding='utf-8').write('window.RIVER_ATLAS = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
for f in ('index.html', 'app.css', 'app.js'): shutil.copy(os.path.join(here, 'src', f), os.path.join(site, f))
n = sum(len(files) for _, _, files in os.walk(os.path.join(site, 'tiles'))); print('sheets', {f: os.path.getsize(os.path.join(sh, f)) // 1024 for f in sorted(os.listdir(sh))}, 'KB'); size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(site) for f in fs)
print(f'{n} tiles, site {size / 1e6:.1f} MB; levels', {k: {l: v for l, v in d.items()} for k, d in out.items()})
