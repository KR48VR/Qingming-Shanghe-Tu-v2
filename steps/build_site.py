"""Builds the site folder: the whole scroll as one long picture, cut into tiles; a thin strip of it for finding your way;
the bridge's three sheets, its activities and their pieces; the lists for every stretch of the scroll as one data file; and the viewer.
usage: build_site.py <sheets folder from layers_scroll.py, for the whole scroll> <site folder>

The picture is read from the five parts named in content/painting.json and trimmed to the painted silk.
The painting is cut at its full size. The three sheets are cut at the size the layers step was run at (half size, for now).
The bridge's own sheets and pieces, for pulling apart, are cut from the same sheets at the bridge's place.
Each is cut into tiles 512 dots square at several sizes, so a phone loads only the part being looked at."""
import sys, os, json, shutil, re
from PIL import Image, ImageDraw, ImageFilter
Image.MAX_IMAGE_PIXELS = None
sheets, site = sys.argv[1], sys.argv[2]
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
for old in ('tiles', 'sheets', 'pieces'):
    if os.path.isdir(os.path.join(site, old)): shutil.rmtree(os.path.join(site, old))
os.makedirs(site, exist_ok=True)
content = os.path.join(here, 'content')
load = lambda name: json.load(open(os.path.join(content, name + '.json'), encoding='utf-8'))
about = load('painting'); scene = load('bridge'); sources = load('sources'); order = load('scroll')['order']
stretches = {tag: (scene if tag == scene['tag'] else load(tag)) for tag in order}
# The lists are held to their own rules before anything is built from them.
known = {s['id'] for s in sources}; seen_tags = set(); edge = 0.0
for tag in order:
    st = stretches[tag]; a0, a1 = st['along']
    assert st['tag'] == tag and abs(a0 - edge) < 2e-5, f'{tag} does not begin where the stretch before it ends'; edge = a1
    for act in st['activities']:
        assert act['tag'] not in seen_tags and re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', act['tag']), f'{act["tag"]}: a name used twice, or not a plain name'; seen_tags.add(act['tag'])
        assert act['name']['en'] and act['name']['zh'] and act['areas'] and any(n['kind'] == 'seen' for n in act['notes']), f'{act["tag"]}: a name, a place and something seen are all needed'
        for area in act['areas']:
            assert all(a0 - 1e-4 <= al <= a1 + 1e-4 and -0.01 <= dn <= 1.01 for al, dn in area), f'{act["tag"]} lies outside its stretch'
        for holder in [act] + act['parts']:
            for n in holder['notes']:
                assert n['kind'] in ('seen', 'said', 'time') and n['mark'] in ('seen', 'reading', 'documented', 'uncertain', 'disagree') and n['en'].strip() and n['zh'].strip(), f'{act["tag"]}: a note without its kind, its mark or one of its languages'
                assert all(s['id'] in known for s in n['sources']), f'{act["tag"]}: a source that is not in the list of sources'
                assert (n['mark'] == 'seen') == (n['kind'] == 'seen') and (n['kind'] == 'seen' or n['sources']), f'{act["tag"]}: every note that is not simply seen in the picture must name its source'
assert abs(edge - 1) < 2e-5, 'the stretches do not reach the left-hand end'
parts = [Image.open(os.path.join(here, f)).convert('RGB') for f in about['picture']['parts']['files']]       # part 1 is the left-hand end
row = Image.new('RGB', (sum(p.width for p in parts), parts[0].height)); x = 0
for p in parts: row.paste(p, (x, 0)); x += p.width
silk = about['picture']['painted_silk_in_this_picture']; whole = row.crop((silk['left'], silk['top'], silk['right'], silk['bottom']))
out = {'painting': pyramid(whole, 'painting', 0, 84)}
STRIP = 1800; strip = whole.resize((STRIP, round(STRIP * whole.height / whole.width)), Image.LANCZOS); strip.save(os.path.join(site, 'strip.jpg'), quality=82, optimize=True, progressive=True)
box = scene['picture_box_dots']; painting = row.crop((box['left'], box['top'], box['right'], box['bottom']))    # the bridge, for its sheets and pieces
# the bridge's place must agree with where its lists say it is, to within a dot
L = silk['right'] - silk['left']; H = silk['bottom'] - silk['top']
assert abs((silk['right'] - box['right']) / L - scene['along'][0]) < 1.5 / L and abs((silk['right'] - box['left']) / L - scene['along'][1]) < 1.5 / L, 'the bridge is not where its list says'
assert abs((box['top'] - silk['top']) / H - scene['down'][0]) < 1.5 / H and abs((box['bottom'] - silk['top']) / H - scene['down'][1]) < 1.5 / H, 'the bridge is not where its list says'
def on_card(name, trace=None):
    s = Image.open(os.path.join(sheets, name)); v = Image.new('RGB', s.size, CARD)
    if trace:                                       # a faint trace of another sheet underneath, so a nearly empty sheet can still be placed
        g = Image.open(os.path.join(sheets, trace)); g.putalpha(g.getchannel('A').point(lambda a: int(a * 0.2))); v.paste(g, (0, 0), g)
    v.paste(s, (0, 0), s); return v
long_silk = Image.open(os.path.join(sheets, 'silk.png')).convert('RGB')
assert abs(long_silk.width * 2 - whole.width) <= 1 and abs(long_silk.height * 2 - whole.height) <= 1, 'the sheets must be half the painting\'s size'
out['ink'] = pyramid(on_card('ink.png'), 'ink', 1, 86); out['colour'] = pyramid(on_card('colour.png', trace='ink.png'), 'colour', 1, 86); out['silk'] = pyramid(long_silk, 'silk', 1, 80)
# the bridge's own sheets: the same sheets, cut at the bridge's place
bx, by = round((box['left'] - silk['left']) / 2), round((box['top'] - silk['top']) / 2); cut = (bx, by, bx + painting.width // 2, by + painting.height // 2)
half = long_silk.crop(cut)
# the three sheets whole, with their clear ground kept, for the view where they stand apart
sh = os.path.join(site, 'sheets'); os.makedirs(sh, exist_ok=True)
painting.resize(half.size, Image.LANCZOS).save(os.path.join(sh, 'painting.jpg'), quality=84, optimize=True, progressive=True)
half.save(os.path.join(sh, 'silk.jpg'), quality=80, optimize=True)
for name in ('ink', 'colour'): Image.open(os.path.join(sheets, name + '.png')).crop(cut).save(os.path.join(sh, name + '.webp'), quality=86, method=6)
# a fourth sheet: the activities, left as painted and with a soft edge, everything else clear. Their places come from the lists.
(a0, a1), (d0, d1) = scene['along'], scene['down']
lit = Image.new('L', half.size, 0); pen = ImageDraw.Draw(lit)
for act in scene['activities']:
    for area in act['areas']: pen.polygon([((a1 - al) / (a1 - a0) * half.width, (dn - d0) / (d1 - d0) * half.height) for al, dn in area], fill=255)
acts = painting.resize(half.size, Image.LANCZOS).convert('RGBA'); acts.putalpha(lit.filter(ImageFilter.GaussianBlur(7))); acts.save(os.path.join(sh, 'activities.webp'), quality=84, method=6)
# and each activity as a piece of its own, cut from the painting at full size, for when the activities are pulled apart again
pieces = os.path.join(site, 'pieces'); os.makedirs(pieces, exist_ok=True)
for act in scene['activities']:
    xs = [(a1 - al) / (a1 - a0) for area in act['areas'] for al, dn in area]; ys = [(dn - d0) / (d1 - d0) for area in act['areas'] for al, dn in area]
    piece = painting.crop((round(min(xs) * painting.width), round(max(0, min(ys)) * painting.height), round(max(xs) * painting.width), round(min(1, max(ys)) * painting.height)))
    if piece.width > 720: piece = piece.resize((720, round(720 * piece.height / piece.width)), Image.LANCZOS)
    piece.save(os.path.join(pieces, act['tag'] + '.jpg'), quality=84, optimize=True, progressive=True)
data = {'painting': about,
        'sources': sources,
        'scene': scene,                                 # the bridge: the one stretch that can be pulled apart so far
        'order': order, 'stretches': {t: s for t, s in stretches.items() if s is not scene},
        'tiles': {'size': TILE, 'full': [whole.width, whole.height], 'levels': out, 'strip': list(strip.size), 'scene': {'full': [painting.width, painting.height]}}}
open(os.path.join(site, 'data.js'), 'w', encoding='utf-8').write('window.RIVER_ATLAS = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
for f in ('index.html', 'app.css', 'app.js'): shutil.copy(os.path.join(here, 'src', f), os.path.join(site, f))
n = sum(len(files) for _, _, files in os.walk(os.path.join(site, 'tiles'))); print('sheets', {f: os.path.getsize(os.path.join(sh, f)) // 1024 for f in sorted(os.listdir(sh))}, 'KB'); size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(site) for f in fs)
print(sum(len(s['activities']) for s in stretches.values()), 'places in', len(order), 'stretches;', sum(len(a['notes']) + sum(len(p['notes']) for p in a['parts']) for s in stretches.values() for a in s['activities']), 'notes')
print(f'{n} tiles, site {size / 1e6:.1f} MB; the whole scroll', {k: len(v) for k, v in out.items()}, 'sizes each; painting', out['painting'])
