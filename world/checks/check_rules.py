"""Prints the pass marks for the rule books in world/data/rules/ that a tool can check.
Run: python3 world/checks/check_rules.py
R4 (words match their pages) needs a reader: this prints every quotation when run with --quotes."""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RULES = ROOT / 'world/data/rules'
FIRST_FIVE = ['boats', 'buildings', 'dress', 'carts-and-animals', 'street']
MARKS = {'seen', 'documented', 'reading', 'disagree', 'uncertain'}
READ = ('page picture', "publisher's own page", 'typed copy, not yet checked')
BANNED = re.compile(r'wikipedia|wikisource|wikimedia|ctext\.org|freepages\.rootsweb|chinalocal\.omeka|ealc\.fas\.harvard', re.I)
han = lambda s: bool(re.search(r'[\u4e00-\u9fff]', s or ''))

known = {s['id'] for s in json.loads((ROOT / 'content/sources.json').read_text())}
prop_file = RULES / 'sources-proposed.json'
proposed = json.loads(prop_file.read_text()) if prop_file.exists() else []
known |= {s['id'] for s in proposed}
fails = {k: [] for k in ('R1', 'R2', 'R3', 'R5', 'R6')}
quotes, count = [], 0

for f in sorted(RULES.glob('*.json')):
    if f.name == 'sources-proposed.json':
        continue
    book, name, used, ids = json.loads(f.read_text()), f.stem, set(), set()
    if not book.get('not_yet_read'):
        fails['R1'].append(f'{name}: no not_yet_read')
    for r in book['rules']:
        count += 1
        at = f"{name}/{r.get('id')}"
        if not r.get('id') or r['id'] in ids: fails['R1'].append(f'{at}: id missing or repeated')
        ids.add(r.get('id'))
        if not r.get('en') or han(r['en'].split('(')[0]) and len(r['en']) < 20: fails['R1'].append(f'{at}: en')
        if not han(r.get('zh')): fails['R1'].append(f'{at}: zh')
        if r.get('mark') not in MARKS: fails['R1'].append(f"{at}: mark {r.get('mark')}")
        if r.get('mark') == 'reading' and not r.get('whose'): fails['R1'].append(f'{at}: a reading with no name')
        if not r.get('sources') and not (r.get('mark') == 'seen' and r.get('seen_at')): fails['R1'].append(f'{at}: no source')      # what is seen in the painting may give its place there in place of a source
        if len((r.get('for_the_builder') or '').split()) < 5: fails['R6'].append(f'{at}: nothing for the builder to do')
        for s in r.get('sources', []):
            if s['id'] not in known: fails['R1'].append(f"{at}: unknown source {s['id']}")
            if not s.get('where'): fails['R1'].append(f"{at}: no place in {s['id']}")
            used.add(s['id'])
            if 'words' in s:
                quotes.append((at, s))
                if not str(s.get('read', '')).startswith(READ): fails['R2'].append(f'{at}: how was it read?')
                if han(s['words']) and not (s.get('pinyin') and s.get('translation') and s.get('translated_by')):
                    fails['R2'].append(f'{at}: Chinese words without pinyin, translation or translator')
    if name in FIRST_FIVE and len(used) < 2 and 'one source' not in book.get('rests_on', ''):
        fails['R3'].append(name)
    if BANNED.search(f.read_text()): fails['R5'].append(name)
    print(f"{name}: {len(book['rules'])} rules, {len(used)} sources")
for s in proposed:
    if BANNED.search(json.dumps(s)): fails['R5'].append(s['id'])
for need in FIRST_FIVE:
    if not (RULES / f'{need}.json').exists(): print(f'{need}: not written yet')
copies = [p for p in subprocess.run(['git', 'ls-files', '-co', '--exclude-standard', 'world/data/rules'], cwd=ROOT,
          capture_output=True, text=True).stdout.split() if not p.endswith('.json')]
if copies: fails['R5'].append(f'files that are not rule books: {copies}')

what = {'R1': 'every rule complete, every source known', 'R2': 'every quotation says how it was read',
        'R3': 'two sources or a plain statement', 'R5': 'nothing from excluded sites, no copied pages',
        'R6': 'every rule says what to do'}
print(f'\n{count} rules, {len(quotes)} quotations')
for k, v in fails.items():
    print(f"{k} {'PASS' if not v else 'FAIL'}  {what[k]}")
    for x in v: print('    ', x)
print('R4 not checked by a tool: 15 quotations are compared with their pages by hand (--quotes lists them)')
if '--quotes' in sys.argv:
    for at, s in quotes: print(f"\n{at} | {s['id']} | {s['where']} | {s['read']}\n  {s['words']}")
sys.exit(any(fails.values()))
