"""Writes world/data/sections/bridge/behaviour.json: one card for each of the 199 people and 13 animals.

    python3 -I world/checks/make_behaviour.py

What is seen comes from the count. Who does what next is decided below, group by group, after looking at the painting, and
every such step names its grounds in BECAUSE. Sources and their places are copied from the rule books, not typed again."""
import json, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); S = os.path.join(ROOT, 'world/data/sections/bridge')
J = lambda p: json.load(open(os.path.join(ROOT, p)))
count = {e['id']: e for e in J('world/data/sections/bridge/census.json')['entries']}; figures = J('world/data/sections/bridge/figures.json')['figures']
rules = {r['id']: r for b in ('street', 'boats', 'carts-and-animals', 'bridge', 'dress') for r in J(f'world/data/rules/{b}.json')['rules']}

# ---------- grounds: a rule of the rule books (mark and sources copied from it), or a stated reason ----------
def rule(i, en, zh, mark=None): r = rules[i]; return {'mark': mark or 'reading', 'rule': i, 'sources': [{'id': s['id'], 'where': s['where']} for s in r['sources']], 'en': en, 'zh': zh}
def why(en, zh, mark='uncertain'): return {'mark': mark, 'en': en, 'zh': zh}
B = {
 'seen': {'mark': 'seen', 'sources': [{'id': 'dpm-record', 'where': 'the painting itself'}], 'en': 'Seen in the painting.', 'zh': '画中可见。'},
 'onlook': rule('street-onlookers', 'People crowd the rail and shout at the boat while others go on with their work. That they drift off when it is over is our reading.', '桥上的人挤在栏杆边呼喊，附近的人照常做事。事后渐渐散去，是我们的推想。'),
 'help': rule('street-helping', 'People of the capital were quick to step in when something happened. We carry that over to a boat in trouble.', '都人遇事好上前相助。用在遇险的船上，是我们的推想。'),
 'trouble': rule('boats-trouble-disagree', 'Accounts differ: a snapped tow line, careless haulers, or an ordinary lowering of the mast. Only what all of them allow is shown: the mast comes down and the boat goes through.', '说法不一：纤绳断了；纤夫大意；或只是照常放桅过桥。这里只演各家都容许的部分：放倒桅杆，船过桥洞。', 'disagree'),
 'mast': rule('boats-mast-lowers', 'The foot of the mast turns on a pin, so men on the roof can lay it down and raise it.', '桅脚有销可转，船顶的人能把桅放倒再立起。'),
 'under': rule('boats-under-a-bridge', 'To pass a bridge the mast comes down first, and the boat goes through by its poles and oars. Past the bridge the mast goes up again.', '过桥先放桅，用篙橹撑过桥洞；过桥后再把桅立起。'),
 'poles': rule('boats-poles', 'Long poles hold a boat off, push it and catch hold.', '长篙用来撑拒、推进和钩挂。'),
 'crew': rule('boats-crew', 'The same men hauled, poled or sculled, whichever the water asked for, and a steersman gave the orders.', '牵船、撑篙、摇橹是同一批人，看水情换活；由梢工指挥。'),
 'passenger': rule('boats-passengers', 'Yu Hui takes this for a passenger boat, with people sitting inside; the museum calls it a grain boat.', '余辉认为这是客船，舱里坐着人；故宫条目称它为漕船。'),
 'duck': why('Nothing tells it. They get down because the timbers pass close over the roof.', '没有依据。桥木离船顶很近，所以蹲低。'),
 'moored': rule('boats-anchor', 'Moored boats lie close to the bank on ropes made fast ashore. What each man aboard does is our guess.', '停泊的船用绳系在岸边。船上各人做什么，是我们的猜想。'),
 'family': rule('boats-families', 'Boats were homes, and there was always work about them.', '船也是家，船上总有零活。'),
 'rope': rule('boats-trouble-disagree', 'Hansen and Yu Hui both see ropes thrown from the bridge. What becomes of them is not told.', '韩森和余辉都说桥上有人抛下绳索。后来怎样，没有记载。'),
 'walkway': rule('bridge-far-foot-seen', 'A walkway with people on it is seen under the bridge. Hansen calls them trackers; what they do next is our guess.', '画中桥下有栈道，道上有人。韩森称他们为纤夫；接着做什么是我们的猜想。'),
 'way': rule('street-who-gives-way', 'Rank decided who gave way, says an edict of 1008. Yu Hui sees two officials; Hansen sees a rider who will not yield. No source says who gave way here. In this world a numbered draw decides.', '1008年的诏令说道路相逢依仪制让路。余辉认为是两位官员，韩森只说骑马者不肯让。没有资料说最后谁让了谁，这里由编号抽签决定。', 'disagree'),
 'aside': rule('street-who-gives-way', 'Ordinary people step aside for riders, chairs and carts. This is our working rule, not a source’s.', '寻常行人给骑马的、坐轿的和车辆让路。这是我们定的规则，不是出自文献。', 'uncertain'),
 'groom': rule('carts-horses', 'A rider had grooms on foot around him who cleared the way.', '骑马人身边有步行的随从开路。'),
 'chair': rule('carts-sedan', 'Two bearers carry the chair, one before and one behind, in step.', '轿子由两人一前一后抬着，步子一致。'),
 'load': rule('street-walking-pace', 'The building manual counts a day’s work by loads carried out and back. So a carrier goes, sets down, and comes back. Where this one is going is our guess.', '《营造法式》按往返担运计一日之功，所以挑夫送到便回。此人去哪里，是我们的猜想。'),
 'sack': rule('street-porters-sacks', 'Sack men worked at the granaries that began by the Rainbow Bridge.', '虹桥一带起有粮仓，仓前有专门扛袋的人。'),
 'donkey': rule('carts-packs', 'Pack donkeys carried grain in sacks across the back, with a man at the head or behind.', '驴驮布袋运粮，有人在前牵或在后赶。'),
 'flour': rule('street-flour', 'Flour came in to the city on donkeys. Where these are bound is our guess.', '麦面由驴马驮运入城。这几头去哪里，是我们的猜想。'),
 'ridden': rule('carts-donkeys-ridden', 'Donkeys were the common riding animal, a little quicker than a man on foot.', '驴是常见的骑乘牲口，比步行略快。'),
 'barrow': rule('carts-chuanche', 'One man holds the barrow behind, one goes before, and a donkey pulls ahead. A heavy load rests every so often.', '串车一人在后扶把，一人在前，驴在最前面拉。载重时走一段歇一段。'),
 'stall': rule('street-what-was-sold', 'Cheap street food was sold all through the day.', '街头小吃终日有卖。'),
 'order': rule('street-ordering-food', 'In an eating shop a man went round and asked each seated guest, then sang out the list.', '食店里有人逐一问客，再把菜名唱给厨下。'),
 'eat': rule('street-chopsticks', 'People ate with chopsticks, seated, with long pauses for talk.', '人们坐着用筷子吃，边吃边聊。'),
 'pay': rule('street-money', 'Copper coins were counted out from hand to hand. Counting takes a moment.', '铜钱当面点数，要花一会儿工夫。'),
 'takeaway': rule('street-take-away', 'Shops sent food out. Hansen sees this man bringing two bowls to someone who has ordered.', '店家送外卖。韩森认为此人正把两只碗送给叫菜的客人。'),
 'drink': rule('street-peddlers', 'Hansen sees three workmen who have put down their loads to drink here.', '韩森认为是三个干活的人放下担子在此喝饮子。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 14'}], 'rule': None},
 'peddle': rule('street-peddlers', 'Peddlers worked a fixed round, stopping and going on.', '小贩各有走惯的路线，走走停停。'),
 'tools': rule('street-peddlers', 'Hansen sees a seller with tools laid out on a cloth.', '韩森认为是摊主把工具摆在布上卖。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 14'}], 'rule': None},
 'peddler15': rule('street-peddlers', 'Hansen sees a woman and a small child looking at a peddler’s wares.', '韩森认为是一位妇人带着孩子看小贩的货。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 15'}], 'rule': None},
 'hire': rule('street-hiring-corner', 'Labourers stood about at bridge markets waiting to be hired. That this one is waiting is our guess.', '桥市街口有人夫站着等雇。此人是否在等活，是我们的猜想。'),
 'tied': rule('street-hire-horses', 'Hansen: its master has gone into the inn.', '韩森认为主人进店去了。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 15'}], 'rule': None},
 'quiet': why('Nothing says what this person does next. Most people here simply stay as they are, so we let them.', '没有资料说此人接着做什么。这里多数人只是待着，我们也让他待着。'),
 'off': why('Nothing says where this person is going. Sooner or later a passer-by goes on their way, so we let them walk off along the road.', '没有资料说此人去哪里。路人迟早要走，所以让他沿路走开。'),
 'back': why('Nothing tells it. People who pass here one way often come back the other way.', '没有依据。从这里走过的人，常常还会走回来。'),
 'outside': why('The painter puts this person on the outer side of the rail, holding on. We have no movement for climbing back over, so they stay.', '画家把此人画在栏杆外侧，用手扶着。我们还没有翻回栏杆的动作，所以他留在原处。'),
 'driverless': why('No driver is seen with this animal, so it waits.', '画中看不到赶它的人，所以它等着。'),
 'neighbour': why('A word to the person beside them: the smallest life, and a guess.', '和身旁的人说句话。只是一点小动作，是我们的猜想。'),
 'pressed': why('This is our rule for everyone: keep a body’s width from others, slow down, and go round.', '这是我们给所有人定的规则：与人隔开一身宽，放慢，绕行。'),
}
B = {k: {a: b for a, b in v.items() if b is not None} for k, v in B.items()}

PLACES = {  # metres; the four ways out lie beyond the edge of the stretch
 'near-left': (173.5, 14, [6, 4], 'the road into the city, along the near bank', '近岸往城里去的路'), 'near-right': (240, 25.5, [4, 3], 'the road along the near bank, away from the city', '近岸出城方向的路'),
 'far-right': (229.8, -14.4, [4.4, 1.3], 'the road along the far bank, away from the city', '对岸出城方向的路'), 'far-left': (179.5, -11.6, [2.6, 1.6], 'the path along the far bank, toward the city', '对岸往城里去的小路'),
 'wineshop': (191, 28.2, [1.5, 1], 'the wineshop door', '脚店门前'), 'far-sheds': (212.5, -8.2, [2.5, 1.2], 'the far end of the bridge', '桥的对岸一头'),
 'by-the-shed': (196.4, 19.3, [.6, .4], 'the mat shed by the river', '河边的席棚'), 'food-stall': (204.2, 9.7, [.5, .5], 'the food stall on the bridge', '桥上的食摊'), 'drinks': (202.8, 25, [1, .8], 'the drinks stand', '饮子摊'),
 'umbrella': (205.2, 12.4, [.4, .4], 'the big umbrella at the bridge foot', '桥头的大伞下'), 'tools': (200.6, 16.6, [.4, .4], 'the tools laid out for sale', '卖工具的地摊'),
}
P = {k: {'X': v[0], 'Z': v[1], 'about': v[2], 'en': v[3], 'zh': v[4]} for k, v in PLACES.items()}
# benches with a table before them, from the built shops: middle of the bench, which way a guest faces, height in metres; each takes two
SEATS = [('s-06', 223.6, 24.18, 180, .54), ('s-06', 223.6, 22.84, 0, .54), ('s-06', 226.11, 24.67, 180, .54), ('s-06', 226.11, 23.33, 0, .54), ('s-15', 211.63, 17.16, 180, .53), ('s-15', 211.63, 15.83, 0, .53), ('s-36', 194.64, 16.7, 180, .53), ('s-36', 194.64, 15.36, 0, .53)]
SHOP = {'s-06': ('the open eating shop', '敞开的食店'), 's-15': ('the mat shed by the bridge', '桥边的席棚'), 's-36': ('the shed by the river', '河边的棚子')}

# ---------- the words for a step ----------
def keep(b='quiet', en='Stays as they are.', zh='待在原处。', **k): return {'do': 'keep', 'en': en, 'zh': zh, 'because': b, **k}
def watch(drift=(3, 95), b='onlook', **k): return {'do': 'watch', 'drift': list(drift), 'en': 'Watches the boat until it is safely through the bridge.', 'zh': '看着那条船，直到它平安过桥。', 'because': b, **k}
def look(b='help'): return {'do': 'look', 'en': 'Goes to the rail to see what is happening to the boat.', 'zh': '走到栏杆边，看船出了什么事。', 'because': b}
def leave(by, b='off', away=(70, 200), **k): return {'do': 'leave', 'by': by, 'away': list(away), 'en': f'Walks off by {P[by]["en"]}.', 'zh': f'沿{P[by]["zh"]}走去。', 'because': b, **k}
def go(to, b, en=None, zh=None, wait=(10, 25), **k): return {'do': 'go', 'to': to, 'wait': list(wait), 'en': en or f'Goes to {P[to]["en"]}.', 'zh': zh or f'走到{P[to]["zh"]}。', 'because': b, **k}
def home(b='back', en='Comes back to the place where the painter saw them.', zh='回到画家看见他的地方。', **k): return {'do': 'home', 'en': en, 'zh': zh, 'because': b, **k}
def act(move, b, en, zh, secs=(6, 12), **k): return {'do': 'act', 'move': move, 'for': list(secs), 'en': en, 'zh': zh, 'because': b, **k}
def eat(at, b='eat'): return {'do': 'eat', 'at': at, 'for': [70, 130], 'en': f'Sits down to eat at {SHOP[at][0]}, then pays and goes.', 'zh': f'在{SHOP[at][1]}坐下吃东西，付钱后离开。', 'because': b}
def buy(at, b='pay'): return {'do': 'buy', 'to': at, 'wait': [12, 25], 'en': f'Buys something at {P[at]["en"]} and pays.', 'zh': f'在{P[at]["zh"]}买点东西，付钱。', 'because': b}
def along(who, b, en, zh, **k): return {'do': 'with', 'who': 'bridge-' + who, 'en': en, 'zh': zh, 'because': b, **k}
def talk(who, secs=(5, 9)): return act('talk', 'neighbour', 'Says a word to a neighbour.', '和旁边的人说句话。', secs, face='bridge-' + who)
def crew(lower, through, up, easy, b=('mast', 'under', 'mast', 'crew')):
    W = {'pull': ('Hauls on the ropes of the mast', '拉着桅杆的绳索'), 'push': ('Bears down on the pole', '用力撑篙'), 'point': ('Points and gives orders', '指点着喊话'), 'call': ('Shouts and waves', '挥手呼喊'), 'bend': ('Bends to the ropes and gear', '弯腰收拾绳索和用具'), 'squat': ('Gets down low', '蹲低身子'), 'stand': ('Stands and gets their breath back', '站着喘口气'), 'keep': ('Stays in their place aboard', '待在船上原处')}
    T = [('while the mast comes down', '桅杆正在放倒'), ('while the boat goes under the bridge', '船正过桥洞'), ('while the mast goes up again', '桅杆重新立起'), ('now that the boat is through', '船已过桥')]
    return {'do': 'crew', 'parts': [{'move': m, 'en': f'{W[m][0]} {t[0]}.', 'zh': f'{t[1]}，{W[m][1]}。', 'because': 'duck' if m == 'squat' else 'passenger' if m == 'keep' else 'poles' if m == 'push' else q} for m, t, q in zip((lower, through, up, easy), T, b)]}

ROLE = {'boatman': '船工', 'porter': '脚夫', 'onlooker': '看热闹的人', 'child': '孩童', 'woman': '妇女', 'groom': '牵马人', 'carter': '车夫', 'attendant': '随从', 'peddler': '小贩', 'stallholder': '摊主', 'barrow man': '推车人', 'donkey driver': '赶驴人', 'chair-bearer': '轿夫', 'shop servant': '店伙计', 'traveller of some standing': '有身份的行人', 'the mounted traveller of the atlas note': '骑马的行人', 'guest': '食客', 'passer-by': '过路人', 'worker': '干活的人', 'rider': '骑驴的人'}
cards = {}
def card(ids, group, then, role=None, pace=1.0, again=0, **k):
    for i in ids.split():
        i = 'bridge-' + i; assert i not in cards, i; e = count[i]; steps = then(i) if callable(then) else then
        if e['kind'] == 'animal': r = {'en': {'donkey': 'a donkey', 'horse': 'a horse'}.get(e['animal'], 'an animal'), 'zh': {'donkey': '驴', 'horse': '马'}.get(e['animal'], '牲口'), 'mark': 'seen', 'why': 'Seen in the painting.'}; doing = {'en': f'Painted here: {e["use"]}.', 'zh': {'donkey': '画中的驴。', 'horse': '画中的马。'}[e['animal']]}
        else:
            g = e.get('role'); r = {'en': g['guess'], 'zh': ROLE[g['guess']], 'mark': 'reading', 'why': g['why']} if g and not role else {'en': role or 'passer-by', 'zh': ROLE[role or 'passer-by'], 'mark': 'uncertain', 'why': 'Our guess from where they are and what they do; the painting does not say.'}; doing = e['doing']
            if r['en'] == 'the mounted traveller of the atlas note': r['en'] = 'a mounted traveller'
        cards[i] = {'id': i, 'group': group, 'role': r, 'now': {**doing, 'because': 'seen', 'at': e['foot']}, 'then': [dict(s) for s in steps], 'again': again, 'pace': pace, **k}

# ---------- 1. the boat in trouble ----------
b3 = 'boat in trouble'
card('p-028 p-016', b3, [crew('pull', 'squat', 'pull', 'stand')]); card('p-013 p-011', b3, [crew('pull', 'bend', 'pull', 'stand')]); card('p-009 p-007 p-006', b3, [crew('bend', 'squat', 'bend', 'stand')])
card('p-019', b3, [crew('call', 'squat', 'pull', 'stand')]); card('p-031 p-046', b3, [crew('point', 'squat', 'point', 'stand')]); card('p-050', b3, [crew('call', 'point', 'stand', 'stand')]); card('p-059', b3, [crew('call', 'point', 'bend', 'stand')])
card('p-036 p-040 p-052', b3, [crew('push', 'push', 'push', 'stand', ('poles', 'poles', 'poles', 'crew'))]); card('p-038', b3, [crew('keep', 'squat', 'stand', 'stand', ('poles', 'poles', 'crew', 'crew'))]); card('p-008 p-030 p-020', b3, [crew('bend', 'bend', 'stand', 'stand')])
card('p-037', b3, [crew('call', 'squat', 'stand', 'stand', ('passenger',) * 4)]); card('p-039', b3, [crew('keep', 'squat', 'stand', 'stand', ('passenger',) * 4)]); card('p-022 p-023', b3, [crew('keep', 'keep', 'keep', 'keep')])
for s in cards['bridge-p-038']['then'][0]['parts'][:1]: s.update(en='Holds a long pole up against the timbers of the bridge.', zh='举着长篙，顶住桥木。', because='poles')
# ---------- 2. rope and walkway ----------
card('p-067 p-065', 'ropes from the bridge', [{'do': 'watch', 'drift': [1, 2], 'en': 'Holds the rope that hangs from the bridge toward the boat.', 'zh': '拿着从桥上垂向船的绳索。', 'because': 'rope'}, keep('outside', 'Keeps hold of the rail; the boat has gone through.', '船已过去，仍扶着栏杆。')], again=1)
card('p-063', 'men on the walkway', [act('call', 'walkway', 'Calls out to the boat as it comes toward the opening.', '船近桥洞，朝它喊话。', (7, 10), face='boat'), {'do': 'abreast', 'en': 'Goes along the walkway, keeping level with the bow of the boat.', 'zh': '沿栈道走，和船头保持齐平。', 'because': 'walkway'}, home('walkway', 'Goes back along the walkway to his place at the rail.', '沿栈道走回原处。'), keep('walkway', 'Leans on the rail of the walkway.', '倚着栈道的栏杆。')], role='worker', again=3)
card('p-069', 'men on the walkway', [watch((4, 12), 'walkway'), act('point', 'walkway', 'Points after the boat.', '指着远去的船。', (5, 8), face='boat'), home('walkway'), keep('walkway', 'Leans on the rail of the walkway.', '倚着栈道的栏杆。')], role='worker', again=3)
# ---------- 3. the rail ----------
card('p-058 p-060 p-074 p-025 p-029', 'at the rail', [{**watch((1, 2))}, keep('outside', 'Stays, holding the rail; the boat has gone through.', '船已过去，仍扶着栏杆。')], again=1)
card('p-081 p-102 p-110 p-121 p-124', 'at the rail', [watch((5, 30)), keep('quiet', 'Goes on leaning at the rail, looking at the water.', '仍倚着栏杆看水。')], again=1)
rail = 'at the rail'
for ids, by in (('p-035 p-045 p-056 p-066 p-098', 'far-right'), ('p-048 p-070 p-084 p-092', 'near-left'), ('p-061 p-080 p-095', 'near-right')): card(ids, rail, [watch(), leave(by, 'onlook'), home('back'), keep('quiet', 'Looks at the river for a while.', '看一会儿河水。', **{'for': [60, 200]})], again=1)
card('p-073 p-090', rail, [watch((2, 40)), eat('s-15'), leave('near-right'), home(), keep(**{'for': [60, 160]})], again=1); card('p-106 p-087', rail, [watch((2, 60)), buy('umbrella'), leave('near-left'), home(), keep(**{'for': [60, 160]})], again=1)
card('p-077 p-078 p-085', 'in the crowd', [watch((6, 60)), leave('near-left', 'onlook'), home(), keep(**{'for': [50, 160]})], again=1)
card('p-104 p-111 p-113', 'come to look', [keep('neighbour', 'Turns to see what the shouting is about.', '转身看大家在喊什么。', **{'for': [3, 14]}), look(), leave('near-right'), home(), keep(**{'for': [60, 200]})], again=2)
card('p-126 p-131 p-134 p-137 p-146', 'at the far rail', [keep('quiet', 'Leans at the far rail, looking upstream, where the boat will come out.', '倚着另一侧栏杆望向上游，船将从那边出来。', **{'for': [95, 230]}), leave('far-right'), home(), keep(**{'for': [80, 200]})], again=1)
card('p-141', 'at the far rail', [keep('quiet'), ], again=0); card('p-097 p-091 p-094', 'in the crowd', [keep('quiet', 'Waits in the press at the back of the crowd.', '在人群后面等着。', **{'for': [25, 110]}), leave('far-right'), home(), keep(**{'for': [80, 200]})], again=1)
# ---------- 4. the chair and the rider ----------
card('p-118', 'the sedan chair', [leave('far-right', 'chair', (50, 90)), leave('near-left', 'chair', (50, 90))], pace=.8, heavy='chair', order=1)
card('p-138', 'the sedan chair', [along('p-118', 'chair', 'Carries the back of the sedan chair, in step with the man in front.', '抬着轿子后头，和前面的人步子一致。', trail=True)], pace=.8, heavy='chair')
card('p-115', 'the sedan chair', [along('p-118', 'way', 'Goes before the sedan chair and clears the way.', '走在轿前开路。', ahead=1.5, side=.35)], heavy='chair'); card('p-107', 'the sedan chair', [along('p-118', 'way', 'Goes beside the sedan chair and waves people back.', '走在轿旁，挥手让人让开。', ahead=.9, side=-.75)], heavy='chair')
R1 = 'the rider at the top of the bridge'; card('a-06', R1, [leave('near-left', 'groom', (60, 110)), leave('far-right', 'groom', (60, 110))], heavy='rider', order=1); card('p-086', R1, [along('a-06', 'groom', 'Rides on at a walk.', '骑着马慢慢走。', mount=True)])
card('p-088', R1, [along('a-06', 'groom', 'Walks at the horse’s neck.', '走在马颈旁。', ahead=.45, side=.42)], heavy='rider'); card('p-093', R1, [along('a-06', 'way', 'Goes ahead of the horse with his arms wide, asking for room.', '张开双臂走在马前，请人让路。', ahead=1.6, side=-.3)], heavy='rider')
card('a-05', 'the second rider', [keep('onlook', 'Its rider has stopped to look over the heads of the crowd.', '骑者停下来，越过人群张望。', **{'for': [48, 60]}), leave('near-left', 'groom', (90, 140)), leave('far-right', 'groom', (90, 140))], heavy='rider', again=1); card('p-076', 'the second rider', [along('a-05', 'groom', 'Rides at a walk, hands in his sleeves.', '袖着手，骑马缓行。', mount=True)])
R3 = 'the rider in the street'; card('a-12', R3, [leave('near-left', 'groom', (80, 150)), leave('near-right', 'groom', (80, 150))], heavy='rider'); card('p-182', R3, [along('a-12', 'groom', 'Rides on at a walk along the road.', '骑马沿路缓行。', mount=True)]); card('p-190', R3, [along('a-12', 'groom', 'Walks at the horse’s head.', '走在马头旁。', ahead=.7, side=.36)], heavy='rider'); card('p-175', R3, [along('a-12', 'groom', 'Walks behind the horse.', '跟在马后。', trail=True, gap=.95)], heavy='rider')
# ---------- 5. carriers ----------
D = 'loaded donkeys'; card('a-08', D, [leave('near-left', 'donkey', (70, 120)), leave('far-right', 'donkey', (70, 120))], pace=.8, heavy='pack'); card('a-07', D, [along('a-08', 'donkey', 'Follows the donkey in front.', '跟着前面的驴。', trail=True, gap=1.35)], pace=.8, heavy='pack'); card('p-114', D, [along('a-07', 'donkey', 'Walks behind his two loaded donkeys.', '跟在两头驮货的驴后面。', trail=True, gap=.9)], pace=.8)
D2 = 'donkeys with long sacks'; card('a-11', D2, [leave('far-right', 'flour', (70, 120)), leave('near-left', 'flour', (70, 120))], pace=.8, heavy='pack'); card('a-09', D2, [along('a-11', 'flour', 'Follows the donkey in front.', '跟着前面的驴。', trail=True, gap=1.3)], pace=.8, heavy='pack'); card('p-150', D2, [along('a-09', 'flour', 'Drives his two donkeys on with a short stick.', '拿短棍赶着两头驴。', trail=True, gap=.95)], pace=.8)
card('a-10', 'the man on the donkey', [leave('far-right', 'ridden', (60, 120)), leave('near-left', 'ridden', (60, 120))], heavy='pack'); card('p-143', 'the man on the donkey', [along('a-10', 'ridden', 'Rides over the bridge.', '骑驴过桥。', mount=True)], role='rider')
V = 'the big wheelbarrow'; card('a-13', V, [go('wineshop', 'barrow', 'Pulls the barrow toward the wineshop, where it stops to rest.', '拉着串车往脚店去，到门前歇脚。', wait=(45, 70)), leave('near-left', 'barrow', (90, 150)), leave('near-right', 'barrow', (90, 150))], pace=.65, heavy='barrow', again=1); card('p-176', V, [along('a-13', 'barrow', 'Hauls in front of the barrow with straps over his shoulders.', '肩上套着带子，在串车前面拉。', trail=True)], pace=.65, heavy='barrow'); card('p-165', V, [along('p-176', 'barrow', 'Holds up the shafts and pushes.', '抬起车把往前推。', trail=True)], pace=.65, heavy='barrow')
V1 = 'the wheelbarrow on the far bank'; card('a-02', V1, [go('far-sheds', 'barrow', 'Pulls the barrow to the end of the bridge, where it rests.', '拉着串车到桥头，停下歇脚。', wait=(60, 90)), leave('far-right', 'barrow', (90, 160))], pace=.65, heavy='barrow'); card('p-034', V1, [along('a-02', 'barrow', 'Hauls in front of the barrow.', '在串车前面拉。', trail=True)], pace=.65, heavy='barrow'); card('p-027', V1, [along('p-034', 'barrow', 'Holds up the shafts and pushes.', '抬起车把往前推。', trail=True)], pace=.65, heavy='barrow')
C = 'carriers on the bridge'
for ids, by, b in (('p-072 p-108 p-116', 'near-left', 'load'), ('p-082 p-105 p-120', 'far-right', 'load'), ('p-101', 'far-right', 'sack')): card(ids, C, [keep('load', 'Waits for room to get through with the load.', '背着货，等人让出路来。', **{'for': [4, 40]}), leave(by, b, (40, 80), en=f'Carries the load on by {P[by]["en"]}.', zh=f'带着货沿{P[by]["zh"]}走去。'), leave('far-right' if by == 'near-left' else 'near-left', 'load', (40, 90), en='Comes back over the bridge for the next load.', zh='过桥回来取下一担。')], role=None if count['bridge-' + ids.split()[0]].get('role') and ids != 'p-082 p-105 p-120' else 'porter', pace=.8, again=1)
card('p-152', C, [leave('far-right', 'load', (40, 80), en='Carries his tubs over the bridge.', zh='挑着桶过桥。'), leave('near-left', 'load', (40, 80), en='Comes back over the bridge for the next load.', zh='过桥回来取下一担。')], pace=.8); card('p-160', C, [leave('far-right', 'load', (40, 80), en='Carries his two baskets over the bridge.', zh='挑着两只筐过桥。'), leave('near-left', 'load', (40, 80), en='Comes back over the bridge for the next load.', zh='过桥回来取下一担。')], pace=.8)
card('p-172', 'at the drinks stand', [keep('drink', 'Rests under the load while his friends drink.', '同伴喝饮子，他挑着担歇一歇。', **{'for': [25, 45]}), leave('near-right', 'load', (50, 90), en='Goes on along the road with his two big baskets.', zh='挑着两只大筐沿路走去。'), leave('near-left', 'load', (50, 90), en='Comes back the other way for the next load.', zh='往回走，去取下一担。')], pace=.8, again=1)
card('p-161 p-163', 'at the drinks stand', [keep('drink', 'Stops at the drinks stand, the loads set down.', '放下担子，在饮子摊歇脚。')], role=None); card('p-144', 'at the drinks stand', [keep('stall', 'Keeps the stand and serves.', '看着摊子招呼客人。', **{'for': [30, 60]}), ], role='stallholder')
card('p-043 p-032', 'carriers on the far bank', [leave('far-right', 'load', (40, 80), en='Carries the load on along the far bank.', zh='挑着货沿对岸走去。'), go('far-sheds', 'load', 'Comes back along the far bank for the next load.', '沿对岸回来取下一担。', wait=(15, 30))], pace=.8)
card('p-005', 'by the big tree', [leave('near-right', 'load', (60, 120), en='Goes on along the near road with his bag.', zh='带着口袋沿近岸的路走去。'), home(), keep(**{'for': [40, 90]})], pace=.9); card('p-002', 'by the big tree', [leave('near-right', 'off'), leave('near-left', 'back')])
# ---------- 6. stalls and eating places ----------
F = 'food stall on the bridge'; card('p-151 p-159', F, [keep('stall', 'Stays by the stall and serves.', '守着摊子招呼客人。')]); card('p-154 p-162', F, [keep('stall', 'Chooses something to eat.', '在挑吃的。', **{'for': [35, 90]}), leave('near-left', 'pay', en='Has paid, and walks off along the near bank.', zh='付了钱，沿近岸走去。'), home('stall'), ], role='guest'); card('p-155 p-168 p-169 p-170', F, [keep('eat', 'Sits by the stall and takes their time.', '坐在摊边，不慌不忙。')], role='guest'); card('p-157 p-166', F, [watch((9, 30)), keep('quiet', 'Looks out over the river.', '望着河面。')], again=1)
U = 'under the big umbrella'; card('p-142', U, [keep('stall', 'Minds the trays and serves.', '看着食盘招呼客人。')]); card('p-128 p-133 p-129', U, [keep('eat', 'Eats and talks under the umbrella.', '在伞下边吃边聊。')], role='guest'); card('p-135 p-140', U, [keep('stall', 'Waits to be served.', '等着买吃的。', **{'for': [30, 100]}), leave('near-right', 'pay', en='Has paid, and walks off along the near bank.', zh='付了钱，沿近岸走去。'), home('stall')], role='guest'); card('p-148', U, [keep()]); card('p-139 p-127', U, [keep('stall', 'Looks over what is for sale.', '看看卖些什么。', **{'for': [20, 70]}), look(), leave('near-left'), home('stall')], role='guest')
card('p-119', 'under the awning', [keep('stall', 'Points out something under the awning.', '在棚下指点着什么。')], role='stallholder'); card('p-132', 'under the awning', [keep('stall', 'Waits at the awning.', '在棚边等着。', **{'for': [50, 120]}), leave('far-right'), home('stall')], role='guest'); card('p-145', 'under the awning', [keep('stall', 'Minds the coiled goods beside the umbrella.', '看着伞边成盘的货物。')], role='stallholder'); card('p-149', 'on the slope', [look(), leave('far-right'), home(), keep(**{'for': [40, 90]})], again=1); card('p-158', 'on the slope', [keep('peddle', 'Stands with his tray and waits for buyers.', '挑着货盘站着等买主。')])
T = 'tools for sale'; card('p-174', T, [keep('tools', 'Bends over his goods and calls to passers-by.', '俯身招呼过路人看货。')], role='stallholder'); card('p-177', T, [keep('tools', 'Works at a board, head down.', '低头在板上做活。')], role='worker'); card('p-180', T, [keep('quiet', **{'for': [30, 70]}), eat('s-36'), home(), ], role='passer-by')
card('p-185', 'the shed by the river', [keep('order', 'Looks out for guests.', '招呼着客人。')], role='shop servant'); card('p-189 p-196', 'the shed by the river', [keep('eat', 'Sits at the table.', '坐在桌边。')], role='guest')
card('p-021', 'the open eating shop', [act('stand', 'order', 'Takes a bowl to a guest.', '给客人端碗。', (10, 18), face='bridge-p-024'), home('order', 'Goes back to his place to call out the next order.', '回到原处，报下一道菜。'), keep('order', 'Waits on the guests.', '伺候客人。', **{'for': [15, 35]})], role='shop servant'); card('p-024 p-033 p-042', 'the open eating shop', [keep('eat', 'Sits in the shop, eating and talking.', '坐在店里边吃边聊。')], role='guest'); card('p-010 p-015', 'the table under two umbrellas', [keep('eat', 'Sits at the table and talks.', '坐在桌边说话。')], role='guest')
card('p-075', 'the mat shed by the bridge', [keep('order', 'Waits on the guests.', '伺候客人。')], role='shop servant'); card('p-079 p-083', 'the mat shed by the bridge', [keep('eat', 'Talks over the table.', '隔着桌子说话。')], role='guest')
card('p-207', 'the wineshop', [go('by-the-shed', 'takeaway', 'Takes two bowls to a guest who has ordered.', '把两只碗送给叫菜的客人。', wait=(10, 16)), home('takeaway', 'Walks back to the wineshop.', '走回脚店。'), keep('takeaway', 'Waits for the next order.', '等下一单。', **{'for': [20, 45]})]); card('p-213', 'the wineshop', [keep('eat', 'Bends over the table.', '伏在桌上。')], role='guest'); card('p-206', 'the wineshop', [leave('near-left'), home(), keep(**{'for': [40, 90]})]); card('p-208', 'the wineshop', [go('tools', 'peddle', 'Walks over to look at the tools laid out for sale.', '走过去看地上摆的工具。', wait=(20, 40)), leave('near-right'), home(), keep(**{'for': [30, 80]})])
card('a-14', 'the wineshop', [keep('tied', 'Stands tied, waiting for its master.', '拴着，等主人出来。')])
card('p-199 p-202 p-205', 'the big cart', [keep('barrow', 'Works at the load of the big cart.', '在大车边收拾货物。')], role='carter'); card('p-194', 'the peddler', [keep('peddler15', 'Holds up his wares for the woman and the child.', '举着货给妇人和孩子看。', **{'for': [35, 60]}), go('drinks', 'peddle', 'Goes on along his round, toward the drinks stand.', '沿惯走的路线往饮子摊去。', wait=(30, 50)), home('peddle', 'Comes back round to the wineshop.', '又转回脚店门前。')]); card('p-203', 'the peddler', [keep('peddler15', 'Looks at the peddler’s wares with the child.', '带着孩子看货。', **{'for': [45, 70]}), leave('near-right', 'off', (80, 160)), home('back')], pace=.75); card('p-204', 'the peddler', [along('p-203', 'peddler15', 'Stays close to the grown-up in the long robe.', '紧跟着穿长衣的大人。', trail=True, gap=.62)])
# ---------- 7. the near bank ----------
N = 'watching from the near bank'; card('p-055', N, [act('call', 'help', 'Calls and waves to the boat.', '朝船挥手呼喊。', (14, 22), face='boat'), home('onlook'), watch((4, 40)), keep()], again=3); card('p-047', N, [watch((8, 70)), leave('near-right', 'onlook'), home(), keep(**{'for': [60, 150]})], again=1)
card('p-112 p-099', N, [watch((5, 60)), leave('near-right', 'onlook'), home(), keep(**{'for': [60, 150]})], again=1); card('p-117 p-109', N, [watch((5, 70)), leave('near-left', 'onlook'), home(), keep(**{'for': [60, 150]})], again=1); card('p-122', N, [watch((10, 70)), eat('s-36'), leave('near-left'), home(), keep(**{'for': [60, 150]})], again=1); card('p-103 p-096 p-130', N, [watch((5, 60), 'onlook'), keep('hire', 'Stands about by the bridge, perhaps waiting for work.', '站在桥头，也许在等活。')], again=1)
card('p-136', N, [keep('onlook', 'Shouts, one sleeve flung out.', '张口大喊，一袖甩开。', **{'for': [8, 14]}), act('point', 'help', 'Points people to the boat.', '指着船叫人看。', (8, 14), face='boat'), home('onlook'), keep()], again=3); card('p-100 p-071 p-049', 'behind the roofs', [keep()]); card('p-123', 'behind the roofs', [keep('peddle', 'Stands under the tall stem of goods, waiting for buyers.', '站在高挑的货架下等买主。')])
card('p-068 p-089', 'by the mat shed', [watch((5, 60)), eat('s-15'), home(), keep(**{'for': [60, 150]})], again=1); card('p-153', 'at the foot of the bridge', [keep('aside', 'Holds out an arm to keep people clear of the donkeys.', '伸臂拦住行人，免得碰上驴。', **{'for': [12, 25]}), eat('s-15'), home(), keep(**{'for': [50, 120]})], again=1); card('p-156', 'at the foot of the bridge', [keep('quiet', **{'for': [20, 60]}), leave('near-left'), home(), keep(**{'for': [50, 150]})], again=1); card('p-164', 'at the foot of the bridge', [keep('quiet', 'Greets people with both sleeves held out.', '张开双袖招呼人。')])
# ---------- 8. the far bank ----------
FB = 'the far bank'; card('p-041', FB, [go('far-sheds', 'off', wait=(30, 60)), leave('far-right', 'back')]); card('p-017 p-167 p-214', FB, [keep('eat', 'Sits at the table.', '坐在桌边。')], role='guest'); card('p-054 p-179 p-183 p-210 p-212', FB, [keep('stall', 'Minds the shop.', '看着店。')], role='stallholder'); card('p-057', FB, [keep()]); card('p-197', FB, [keep('stall', 'Works over a wide tray beside a tub.', '在桶边的大盘上做活。')], role='worker'); card('p-216 p-217', FB, [keep(**{'for': [15, 90]}), leave('far-left', away=(60, 120)), home(), keep(**{'for': [50, 100]})], again=1)
card('a-03 a-04', 'animals with no driver seen', [keep('driverless', 'Stands and waits.', '站着等。')])
# ---------- 9. the other boats ----------
card('p-001 p-003', 'the boat by the far bank', [keep('family', 'Stays low by the side of the boat, at some small work.', '低身在船边做些零活。')]); card('p-004', 'the boat by the far bank', [{**watch((4, 9), 'help')}, keep('family')], again=1)
card('p-026', 'the boat by the near bank', [act('call', 'help', 'Shouts across the water to the boat in trouble.', '隔水朝遇险的船呼喊。', (16, 26), face='boat', aboard=True), act('stand', 'onlook', 'Watches the boat from the roof.', '站在船顶看着那条船。', (60, 80), face='boat', aboard=True), home('moored', 'Goes back to his place on the roof.', '回到船顶原处。', aboard=True), keep('moored')], again=3)
card('p-018', 'the boat by the near bank', [watch((3, 10), 'help'), keep('moored')], again=1); card('p-014', 'the boat by the near bank', [keep('moored', 'Stands on the moored boat.', '站在停泊的船上。')])
card('p-173', 'the moored boat across the river', [keep('family', 'Bends to some work in the open part of the boat.', '弯腰在船的敞口处做活。')]); card('p-184 p-186 p-187 p-188 p-191', 'the boat below the bridge', [keep('moored', 'Stands talking with the others at the bow.', '和同伴在船头说话。')]); card('p-193 p-195', 'the boat below the bridge', [keep('moored', 'Works at the gear on the bow.', '收拾船头的用具。')])

have = {f['id'] for f in figures}; assert set(cards) == have, (have - set(cards), set(cards) - have)
out = {'about': 'What everyone in the bridge stretch does after the painted moment. Everything after t = 0 is an interpretation. Made by world/checks/make_behaviour.py: change it there. now: what the painting shows. then: the steps that follow, one after another; when they are done it goes on from step `again`. because: the grounds, in `because`. pace: against the pace of someone with no load. Times are seconds, places metres; [a, b] is a numbered draw between a and b.',
  'because': B, 'places': P, 'seats': [{'at': s[0], 'X': s[1], 'Z': s[2], 'face': s[3], 'high': s[4], 'en': SHOP[s[0]][0], 'zh': SHOP[s[0]][1]} for s in SEATS], 'cards': [cards[k] for k in sorted(cards)]}
json.dump(out, open(os.path.join(S, 'behaviour.json'), 'w'), ensure_ascii=False, indent=0, separators=(',', ':'))
print(f'behaviour.json: {len(cards)} cards, {len(B)} grounds, {len({c["group"] for c in cards.values()})} groups')
