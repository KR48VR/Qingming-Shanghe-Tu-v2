"""Builds the site folder: the whole scroll as one long picture, cut into tiles; a thin strip of it for finding your way;
the bridge's three sheets, its activities and their pieces; for a place that can be set moving, the moving piece and the same place
with the piece taken out; the lists for every stretch of the scroll as one data file; and the viewer.
usage: build_site.py <sheets folder from layers_scroll.py, for the whole scroll> <site folder>

The picture is read from the five parts named in content/painting.json and trimmed to the painted silk.
The painting is cut at its full size. The three sheets are cut at the size the layers step was run at (half size, for now).
The bridge's own sheets and pieces, for pulling apart, are cut from the same sheets at the bridge's place.
Each is cut into tiles 512 dots square at several sizes, so a phone loads only the part being looked at."""
import sys, os, json, shutil, re, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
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
for old in ('tiles', 'sheets', 'pieces', 'moving'):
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
        for n in act.get('moving', {}).get('notes', []):        # what is said about a movement keeps the same rules, and one more
            assert n['kind'] == 'moves' and n['mark'] in ('seen', 'reading', 'documented', 'uncertain', 'disagree') and n['en'].strip() and n['zh'].strip() and all(s['id'] in known for s in n['sources']), f'{act["tag"]}: a note on its movement without its mark, a language or a known source'
            assert n['mark'] in ('seen', 'reading') or n['sources'], f'{act["tag"]}: what is said about how a thing moved names its source, or is marked as a reading'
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
# A place that can be set moving. Two things are laid over the painting while it moves, and nothing else is touched:
# the piece, cut from the painting along its outline (nothing in it is drawn afresh), and under it a patch that covers the place where the piece
# stood. Nothing is painted behind the piece, so the patch is only the silk's tone, estimated from the bare places near by.
# Both are cut to the painting's own tiles, size by size, so that on the screen they fall exactly where the painting's tiles fall.
# Piece over patch over painting, at rest, gives the painting again.
def near_silk(P, m):
    tone = P.filter(ImageFilter.RankFilter(9, int(81 * 0.65)))            # thin dark ink is left out: of each small neighbourhood, a tone from its lighter side is kept
    w = ImageChops.invert(m.filter(ImageFilter.MaxFilter(7)))              # only places outside the outline may speak for the silk
    ta = np.asarray(tone).astype(np.float32); wa = np.asarray(w).astype(np.float32) / 255
    est = np.zeros_like(ta); done = np.zeros(wa.shape, bool)
    for sigma in (6, 14, 32, 80):                                          # from near to far: a spot takes the nearest bare silk that can be found for it
        den = np.asarray(Image.fromarray((wa * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(sigma))).astype(np.float32) / 255
        num = np.stack([np.asarray(Image.fromarray((ta[..., c] * wa).astype('uint8')).filter(ImageFilter.GaussianBlur(sigma))).astype(np.float32) for c in range(3)], -1)
        ok = (den > 0.2) & ~done; est[ok] = num[ok] / den[ok][:, None]; done |= ok
    assert done[np.asarray(m) > 0].all(), 'a spot inside the outline found no bare silk near enough'
    return Image.fromarray(np.clip(est, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2))
SIZES = 4                                            # the moving pieces are cut at the painting's four largest sizes
def far(pc):                                         # how far the point of a piece farthest from where it turns travels, each way, in dots
    px, py = pc['turns_about_dots']; return 2 * max(math.hypot(x - px, y - py) for x, y in pc['outline_dots']) * math.sin(math.radians(pc['swing_degrees']) / 2)
for st in stretches.values():
    for act in st['activities']:
        mv = act.get('moving')
        if not mv: continue
        b = mv['box_dots']; mbox = (b['left'], b['top'], b['right'], b['bottom']); P = whole.crop(mbox); masks = []
        swept = []                                   # every outline, as painted and swung to the ends of its movement
        for pc in mv['pieces']:                      # a place may hold more than one moving piece, each turning about its own point
            px, py = pc['turns_about_dots']; reach = max(math.hypot(x - px, y - py) for x, y in pc['outline_dots'])
            most = 15 if pc.get('stroke') == 'tap' else 10 if reach <= 40 else 5      # a small thing, such as an arm, may turn further than a long one: its far end still travels only a few dots
            assert pc.get('stroke') in ('sway', 'tap') and 0 < pc['swing_degrees'] <= most, f'{act["tag"]}: a long piece sways by no more than 5 degrees, a small one (no point more than 40 dots from where it turns) by no more than 10, and a tap is no more than 15'
            for sign in ((-1, 1) if pc['stroke'] == 'sway' else (1,)):      # swung to the end of its movement, it must stay inside its place
                t = math.radians(sign * pc['swing_degrees'])
                for x, y in pc['outline_dots']:
                    X = px + (x - px) * math.cos(t) - (y - py) * math.sin(t); Y = py + (x - px) * math.sin(t) + (y - py) * math.cos(t); swept += [(X, Y), (x, y)]
                    assert mbox[0] + 4 < X < mbox[2] - 4 and mbox[1] + 4 < Y < mbox[3] - 4, f'{act["tag"]}: a moving piece swings out of its place'
            m = Image.new('L', P.size, 0); ImageDraw.Draw(m).polygon([(x - mbox[0], y - mbox[1]) for x, y in pc['outline_dots']], fill=255); masks.append(m)
        union = masks[0]
        for m in masks[1:]:
            assert not (np.asarray(union.filter(ImageFilter.MaxFilter(13))) & np.asarray(m)).any(), f'{act["tag"]}: two moving pieces touch'
            union = ImageChops.lighter(union, m)
        fill = near_silk(P, union)
        # a strip of the scroll, its full height, that holds the place and begins and ends on a tile's edge at every size
        span = TILE << (SIZES - 1); sx0 = mbox[0] // span * span; sx1 = min(whole.width, -(-mbox[2] // span) * span)
        assert mbox[0] - sx0 > 40 and sx1 - mbox[2] > 40, 'the place lies too near the edge of its strip'
        def on_strip(im, ground): big = Image.new(im.mode, (sx1 - sx0, whole.height), ground); big.paste(im, (mbox[0] - sx0, mbox[1])); return big
        F = on_strip(fill, CARD); Ms = [on_strip(m, 0) for m in masks]
        folder = os.path.join(site, 'moving', act['tag']); os.makedirs(folder, exist_ok=True); weight = 0
        patch_tiles = {}; piece_tiles = [{} for _ in masks]
        def save(name, rgb, al, lv, col, rowno):
            near = np.asarray(Image.fromarray((al * 255).round().astype('uint8')).filter(ImageFilter.MaxFilter(13))) > 0        # far from the outline it is clear: one flat tone there keeps the file small
            rgb = rgb.copy(); rgb[~near] = rgb[near].mean(0)
            path = os.path.join(folder, f'{name}-{lv}-{col}_{rowno}.webp'); Image.fromarray(np.dstack([rgb, al * 255]).round().astype('uint8'), 'RGBA').save(path, quality=94, method=6, exact=True); return os.path.getsize(path)
        for lv in range(SIZES):
            if lv:                                   # each smaller size is half the one before, made the same way as the painting's own
                size = (F.width // 2, out['painting'][lv][1]); F = F.resize(size, Image.LANCZOS); Ms = [m.resize(size, Image.LANCZOS) for m in Ms]
            lx0 = sx0 >> lv; f_all = np.asarray(F).astype(np.float32); als = [np.asarray(m).astype(np.float32) / 255 for m in Ms]; al_u = np.clip(sum(als), 0, 1)
            patch_tiles[lv] = []
            for pt in piece_tiles: pt[lv] = []
            for ty in range(0, F.height, TILE):
                for tx in range(0, F.width, TILE):
                    if al_u[ty:ty + TILE, tx:tx + TILE].max() < 0.004: continue
                    col, rowno = (lx0 + tx) // TILE, ty // TILE
                    Tl = np.asarray(Image.open(os.path.join(site, 'tiles', 'painting', str(lv), f'{col}_{rowno}.jpg')).convert('RGB')).astype(np.float32)     # the painting's own tile, as a visitor is served it
                    Fl = f_all[ty:ty + TILE, tx:tx + TILE]; AU = al_u[ty:ty + TILE, tx:tx + TILE]; assert Tl.shape[:2] == AU.shape, 'a tile of a moving piece is not the size of the painting\'s tile'
                    weight += save('patch', Fl, AU, lv, col, rowno); patch_tiles[lv].append([col, rowno]); again = Tl * (1 - AU[..., None]) + Fl * AU[..., None]
                    for k, alk in enumerate(als):
                        al = alk[ty:ty + TILE, tx:tx + TILE]
                        if al.max() < 0.004: continue
                        A3 = al[..., None]; C = np.clip(np.where(A3 > 0.02, Tl * (2 - A3) - Fl * (1 - A3), Tl), 0, 255)       # where the outline's edge is soft, the piece's colour is set so that piece over patch over painting is the painting again
                        again = again * (1 - A3) + C * A3; weight += save(f'piece{k}', C, al, lv, col, rowno); piece_tiles[k][lv].append([col, rowno])
                    assert np.abs(again - Tl).max() < (1.5 if lv == 0 else 40) and np.abs(again - Tl).mean() < 0.05, 'pieces over patch over painting must give the painting again'
        span = [min(x for x, _ in swept) - 12, min(y for _, y in swept) - 12, max(x for x, _ in swept) + 12, max(y for _, y in swept) + 12]      # all that moves, with a little room: what must stay in view if the painting is brought closer
        act['moving'] = {'box': [mbox[0] / L, mbox[1] / H, mbox[2] / L, mbox[3] / H], 'span': [round(span[0] / L, 6), round(span[1] / H, 6), round(span[2] / L, 6), round(span[3] / H, 6)], 'patch': patch_tiles, 'sweeps': mv['sweeps'], 'seconds': mv['seconds_each'], 'notes': mv['notes'],
                         'pieces': [{'pivot': [pc['turns_about_dots'][0] / L, pc['turns_about_dots'][1] / H], 'swing': pc['swing_degrees'], 'stroke': pc['stroke'], 'late': pc.get('starts_late', 0), 'travel': round(far(pc), 2), 'tiles': piece_tiles[k]} for k, pc in enumerate(mv['pieces'])]}    # what the page needs, in shares of the scroll; `travel` is how far the piece's far end goes each way, in dots of the painting
        print('moving:', act['tag'], len(masks), 'piece(s);', {lv: len(v) for lv, v in patch_tiles.items()}, 'tiles at each size,', weight // 1024, 'KB in all; far ends travel', [round(far(pc), 1) for pc in mv['pieces']], 'dots')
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
