"""Puts the 3D world together: checks world/data/ground.json, then copies world/ into site/world/, ready to be served.

    python3 -I steps/build_world.py

Nothing is worked out here about where things are: only world/src/painter.js turns painting dots into the world."""
import gzip, json, os, re, shutil, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W, OUT = os.path.join(ROOT, 'world'), os.path.join(ROOT, 'site', 'world')
MARKS = {'seen', 'documented', 'reading', 'uncertain', 'disagree'}
PLACE = {'building': ['footprint'], 'wall': ['footprint'], 'bridge': ['deck_near', 'deck_far', 'footings'], 'tree': ['at', 'top'], 'bank': ['line'], 'cover': ['shape']}

def check(ground):
    wrong, ids = [], set()
    for e in ground['entries']:
        i = e.get('id')
        if not i or i in ids: wrong.append(f'{i}: no id, or the same id twice')
        ids.add(i)
        if not e.get('kind'): wrong.append(f'{i}: no kind')
        if e.get('mark') not in MARKS: wrong.append(f'{i}: no mark')
        if e.get('mark') != 'seen' and not (e.get('why') and e.get('why_zh')): wrong.append(f'{i}: {e.get("mark")}, but no reason in both languages')
        if i != 'land':
            for k in PLACE.get(e.get('kind'), ['outline']):
                if not e.get(k): wrong.append(f'{i}: no {k}')
        if e.get('kind') == 'building' and len(e['footprint']) != 4: wrong.append(f'{i}: a footprint has four corners')
        if e.get('name') and not (e['name'].get('en') and e['name'].get('zh')): wrong.append(f'{i}: a name in one language only')
        for h in e.get('hidden', []):
            if not h.get('why'): wrong.append(f'{i}: a hidden edge with no reason')
    return wrong

def figures():                                            # the people: what the page needs of the records and of the count, in one file
    S = os.path.join(W, 'data', 'sections', 'bridge'); f = json.load(open(os.path.join(S, 'figures.json'))); c = json.load(open(os.path.join(S, 'census.json'))); keep = {r['id'] for r in f['figures']}
    out = {'figures': [{k: v for k, v in r.items() if k not in ('fit', 'pose_note', 'not_drawn', 'differs_from_count')} for r in f['figures']],
           'things': f['things'], 'count': {'entries': [{k: e[k] for k in ('id', 'box', 'head', 'head_hidden', 'foot', 'foot_hidden', 'doing', 'doing_mark', 'use_mark', 'role', 'seen', 'size', 'wheels', 'load') if k in e and e[k] is not False} for e in c['entries'] if e['id'] in keep or e['kind'] == 'vehicle']}}
    left = {r['id'] for r in f['left_out']}; out['doubtful'] = [{k: e[k] for k in ('id', 'kind', 'box', 'foot', 'foot_hidden', 'on', 'doing', 'seen') if k in e} for e in c['entries'] if e['id'] in left]      # the count could not tell: kinds/doubtful.js
    json.dump(out, open(os.path.join(OUT, 'data', 'figures-bridge.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

def sources():                                            # the sources in words, for the cards: each one's name, where in it (in both languages), and which places a rule rests on
    book = {'names': {}, 'where': {}, 'rules': {}}
    for q in json.load(open(os.path.join(ROOT, 'content', 'sources.json'))): book['names'][q['id']] = {**q['name'], 'from': 'en' if '英文' in q['cite']['zh'] or '人工智能助手' in q['cite']['zh'] else 'zh'}      # from: the language it is written in, for the line on who translated
    def places(o):
        for v in (o.values() if isinstance(o, dict) else o if isinstance(o, list) else []): places(v)
        if isinstance(o, dict) and o.get('where') and o.get('where_zh'): book['where'][o['where']] = o['where_zh']
        if isinstance(o, dict) and o.get('id') and isinstance(o.get('sources'), list): book['rules'][o['id']] = [{'id': q['id'], 'where': q.get('where')} for q in o['sources']]
    for n in sorted(os.listdir(os.path.join(W, 'data', 'rules'))): places(json.load(open(os.path.join(W, 'data', 'rules', n))))
    json.dump(book, open(os.path.join(OUT, 'data', 'sources.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

def first():                                              # what loading has to bring, for the sign of progress (src/first.js), and the links that let a browser fetch every program file at once
    main, seen = 'main.js', []
    def follow(n):
        if n in seen: return
        seen.append(n); s = open(os.path.join(OUT, n), encoding='utf-8').read()
        for m in re.findall(r"^(?:import|export)[^'\n]*?from '([^']+)'|^import '([^']+)'", s, re.M):
            t = m[0] or m[1]; follow(os.path.normpath('vendor/three/three.module.js' if t == 'three' else os.path.join(os.path.dirname(n), t)))
    follow(main); data = ['data/' + n for n in ('painter.json', 'ground.json', 'place-bridge.json', 'figures-bridge.json', 'behaviour-bridge.json', 'walk-bridge.json', 'sources.json', 'river.png')]
    size = lambda n: len(gzip.compress(open(os.path.join(OUT, n), 'rb').read(), 6, mtime=0)) if not n.endswith('.png') else os.path.getsize(os.path.join(OUT, n))
    p = os.path.join(OUT, 'first.js'); s = open(p, encoding='utf-8').read(); put = lambda a, d: s.replace(a + ' = {}', a + ' = ' + json.dumps(d, separators=(',', ':')), 1)
    s = put('PARTS', {n: size(n) for n in seen + data}); s = put('WHOLE', {n: os.path.getsize(os.path.join(OUT, n)) for n in data}); open(p, 'w', encoding='utf-8').write(s)
    p = os.path.join(OUT, 'index.html'); s = open(p, encoding='utf-8').read(); s = s.replace('<!-- the program files -->', ''.join(f'<link rel="modulepreload" href="{n}">' for n in seen)); open(p, 'w', encoding='utf-8').write(s)

def near():                                               # the three samples of the second kit of people, with the words of the rules their dress rests on
    n = json.load(open(os.path.join(W, 'data', 'sections', 'bridge', 'figures-near.json'))); rules = json.load(open(os.path.join(W, 'data', 'rules', 'dress.json'))); rules = rules if isinstance(rules, list) else next(v for v in rules.values() if isinstance(v, list))
    used = {p[k]['rule'] for s in n['samples'].values() for r in s['people'] for p in r['parts'] for k in ('rest', 'seam') if p.get(k, {}).get('rule')}
    n['rules'] = {r['id']: {'mark': r['mark'], 'en': r['en'], 'zh': r['zh']} for r in rules if r['id'] in used}
    json.dump(n, open(os.path.join(OUT, 'data', 'figures-near.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

def main():
    ground = json.load(open(os.path.join(W, 'data', 'ground.json'))); wrong = check(ground)
    if wrong: sys.exit('ground.json:\n  ' + '\n  '.join(wrong))
    shutil.rmtree(OUT, ignore_errors=True); shutil.copytree(os.path.join(W, 'src'), OUT); shutil.copytree(os.path.join(W, 'vendor'), os.path.join(OUT, 'vendor')); os.makedirs(os.path.join(OUT, 'data'))
    for n in ('ground', 'painter'):
        d = json.load(open(os.path.join(W, 'data', n + '.json')))
        if n == 'painter': d.pop('measurements')          # the page needs the result, not the working; that stays in world/data
        json.dump(d, open(os.path.join(OUT, 'data', n + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    figures(); near(); sources()
    for n in ('river.png', 'river-far.png'): shutil.copy(os.path.join(W, 'data', n), os.path.join(OUT, 'data', n))      # the painter's water lines (checks/make_river.py)
    for n in ('behaviour', 'walk'): json.dump(json.load(open(os.path.join(W, 'data', 'sections', 'bridge', n + '.json'))), open(os.path.join(OUT, 'data', n + '-bridge.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    B = os.path.join(W, 'data', 'sections', 'bridge'); have = os.path.exists(os.path.join(B, 'place.json')); q = json.load(open(os.path.join(B, 'place.json'))) if have else {}      # where things stand: src/place.js
    json.dump({'moves': q.get('moves', {}), 'sizes': q.get('sizes', {}), 'parents': q.get('parents', {}), 'heights': q.get('heights', {}), 'frame': json.load(open(os.path.join(B, 'bridge-frame.json'))), 'deck': json.load(open(os.path.join(B, 'painted-deck.json')))}, open(os.path.join(OUT, 'data', 'place-bridge.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    first()
    print(f'site/world built: {len(ground["entries"])} entries, every one with its id, kind, place, mark and reason')

if __name__ == '__main__': main()
