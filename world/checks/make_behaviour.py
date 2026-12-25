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
 'onlook': rule('street-onlookers', 'People crowd the rail and shout at the boat while others go on with their work. That they drift off when it is over is our reading.', '桥上的人挤在栏杆边呼喊，附近的人照常做事。事后渐渐散去，是我们的解读。'),
 'help': rule('street-helping', 'People of the capital were quick to step in when something happened. We carry that over to a boat in trouble.', '都人遇事好上前相助。用在遇险的船上，是我们的解读。'),
 'trouble': rule('boats-trouble-disagree', 'Accounts differ: a snapped tow line, careless haulers, or an ordinary lowering of the mast. Only what all of them allow is shown: the mast comes down and the boat goes through.', '说法不一：纤绳断了；纤夫大意；或只是照常放桅过桥。这里只演各家都容许的部分：放倒桅杆，船过桥洞。', 'disagree'),
 'mast': rule('boats-mast-lowers', 'The foot of the mast turns on a pin, so men on the roof can lay it down and raise it.', '桅脚有销可转，船顶的人能把桅放倒再立起。'),
 'under': rule('boats-under-a-bridge', 'To pass a bridge the mast comes down first, and the boat goes through by its poles and oars. Past the bridge the mast goes up again.', '过桥先放桅，用篙橹撑过桥洞；过桥后再把桅立起。'),
 'poles': rule('boats-poles', 'Long poles hold a boat off, push it and catch hold.', '长篙用来撑拒、推进和钩挂。'),
 'crew': rule('boats-crew', 'The same men hauled, poled or sculled, whichever the water asked for, and a steersman gave the orders.', '牵船、撑篙、摇橹是同一批人，看水情换活；由梢工指挥。'),
 'passenger': why('They take no part in the crew’s work, so we let them keep out of its way.', '他们不干船工的活，所以我们让他们待着，不妨碍船工。', 'reading'),
 'duck': why('Nothing tells it. They get down because the timbers pass close over the roof.', '没有依据。桥木离船顶很近，所以蹲低。'),
 'moored': rule('boats-anchor', 'Moored boats lie close to the bank on ropes made fast ashore. What each man aboard does is our reading.', '停泊的船用绳系在岸边。船上各人做什么，是我们的解读。'),
 'family': rule('boats-families', 'Boats were homes, and there was always work about them.', '船也是家，船上总有零活。'),
 'rope': rule('boats-trouble-disagree', 'Hansen and Yu Hui both see ropes thrown from the bridge. What becomes of them is not told. That men aboard catch them, and that they fall into the boat when it goes under, is our reading.', '韩森和余辉都说桥上有人抛下绳索。后来怎样，没有记载。船上的人接住绳，过桥洞时绳落进船里，是我们的解读。'),
 'walkway': rule('bridge-far-foot-seen', 'A walkway with people on it is seen under the bridge. What they do next is our reading.', '画中桥下有栈道，道上有人。他们接着做什么，是我们的解读。'),
 'way': rule('street-who-gives-way', 'Rank decided who gave way, says an edict of 1008. Yu Hui sees two officials; Hansen sees a rider who will not yield. No source says who gave way here. In this world a numbered draw decides.', '1008年的诏令说道路相逢依仪制让路。余辉认为是两位官员，韩森只说骑马者不肯让。没有资料说最后谁让了谁，这里由编号抽签决定。', 'disagree'),
 'aside': rule('street-who-gives-way', 'An edict of 1008 let rank decide who gives way. That people on foot make way for riders, chairs, carts and loaded animals is our own rule, drawn from that.', '1008年的诏令规定按身份高低让路。行人给骑马的、坐轿的、车辆和驮货的牲口让路，是我们据此定的规则。', 'uncertain'),
 'groom': rule('carts-horses', 'A rider had grooms on foot around him who cleared the way.', '骑马人身边有步行的牵马人开路。'),
 'chair': rule('carts-sedan', 'Two bearers carry the chair, one before and one behind, in step.', '轿子由两人一前一后抬着，步子一致。'),
 'load': rule('street-walking-pace', 'The building manual counts a day’s work by loads carried out and back. So a carrier goes, sets down, and comes back. Where this one is going is our reading.', '《营造法式》按往返担运计一日之功，所以挑夫送到便回。此人去哪里，是我们的解读。'),
 'sack': rule('street-porters-sacks', 'Sack men worked at the granaries that began by the Rainbow Bridge.', '虹桥一带起有粮仓，仓前有专门扛袋的人。'),
 'turn': why('No source says who crossed first. In this world a great party waits while another comes the other way over the bridge. That is our own rule.', '没有资料说谁先过桥。在这里，对面有大队人马过来时，这一队就先等着，这是我们自己定的规则。'),
 'donkey': rule('carts-packs', 'Pack donkeys carried grain in sacks across the back, with a man at the head or behind.', '驴驮布袋运粮，有人在前牵或在后赶。'),
 'flour': rule('street-flour', 'Flour came in to the city on donkeys. Where these are bound is our reading.', '麦面由驴马驮运入城。这几头去哪里，是我们的解读。'),
 'ridden': rule('carts-donkeys-ridden', 'Donkeys were the common riding animal, a little quicker than a man on foot.', '驴是常见的骑乘牲口，比步行略快。'),
 'barrow': rule('carts-chuanche', 'One man holds the barrow behind, one goes before, and a donkey pulls ahead. A heavy load rests every so often.', '串车一人在后扶把，一人在前，驴在最前面拉。载重时走一段歇一段。'),
 'cart': why('The painter shows them busy at the big cart. No source says that they go on working there.', '画中他们正在大车旁忙着。没有资料说接着还在那里干活。'),
 'look': why('Tools are laid out for sale close by. No source says that this person goes over to look.', '近旁地上摆着工具在卖。没有资料说此人会走过去看。'),
 'stall': rule('street-what-was-sold', 'Cheap street food was sold all through the day.', '街头小吃终日有卖。'),
 'order': rule('street-ordering-food', 'In an eating shop a man went round and asked each seated guest, then sang out the list. That this person serves here is our reading.', '食店里有人逐一问客，再把菜名唱给厨下。此人在这里招呼客人，是我们的解读。'),
 'eat': rule('street-chopsticks', 'Guests sat down to eat, with chopsticks. That this person stops to eat is our reading.', '客人坐下来，用筷子吃。此人停下来吃东西，是我们的解读。'),
 'pay': rule('street-money', 'Copper coins were counted out from hand to hand. Counting takes a moment.', '铜钱当面点数，要花一会儿工夫。'),
 'takeaway': rule('street-take-away', 'Shops sent food out. Hansen sees this man bringing two bowls to someone who has ordered.', '店家送外卖。韩森认为此人正把两只碗送给叫菜的客人。'),
 'drink': rule('street-peddlers', 'Hansen sees three workmen who have put down their loads to drink here.', '韩森认为是三个干活的人放下担子在此喝饮子。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 14'}], 'rule': None},
 'peddle': rule('street-peddlers', 'Peddlers worked a fixed round, stopping and going on.', '小贩各有走惯的路线，走走停停。'),
 'tools': rule('street-peddlers', 'Hansen sees a seller with tools laid out on a cloth.', '韩森认为是摊主把工具摆在布上卖。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 14'}], 'rule': None},
 'peddler15': rule('street-peddlers', 'Hansen sees a woman and a small child looking at a peddler’s wares.', '韩森认为是一位妇人带着孩子看小贩的货。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 15'}], 'rule': None},
 'hire': rule('street-hiring-corner', 'Labourers stood about at bridge markets waiting to be hired. That this one is waiting is our reading.', '桥市街口有人夫站着等雇。此人是否在等活，是我们的解读。'),
 'tied': rule('street-hire-horses', 'Hansen: its master has gone into the inn. No rope is seen; that the horse waits here for him is our reading.', '韩森认为主人进店去了。画中看不到拴马的绳；马在这里等他，是我们的解读。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 15'}], 'rule': None},
 'quiet': why('Nothing says what this person does next. Most people here simply stay as they are, so we let them.', '没有资料说此人接着做什么。这里多数人只是待着，我们也让他待着。'),
 'off': why('Nothing says where this person is going. Sooner or later a passer-by goes on their way, so we let them walk off along the road.', '没有资料说此人去哪里。路人迟早要走，所以让他沿路走开。'),
 'back': why('Nothing tells it. People who pass here one way often come back the other way.', '没有依据。从这里走过的人，常常还会走回来。'),
 'on': why('Nothing tells where the boat went. We let it go on upstream by its poles and make fast at the near bank, where there is room.', '没有资料说船去了哪里。我们让它撑篙往上游走，在近岸有空处系好。'),
 'cross': rule('street-onlookers', 'People crowd the rail to look at the boat. That some cross over to see it come out is our reading.', '人们挤在栏杆边看船。有人到另一侧看船出来，是我们的解读。'),
 'outside': why('The painter puts this person on the outer side of the rail. Nothing tells when or how they climbed back, so here they stay and hold on.', '画家把此人画在栏杆外侧。没有资料说后来何时、怎样翻回来，所以这里让此人留在原处，扶着栏杆。'),
 'driverless': why('No driver is seen with this animal, so it waits.', '画中看不到赶它的人，所以它等着。'),
 'pause': why('The painting shows people leaning at both rails of the bridge. That those who pass over later stop there too is our reading.', '画中桥两侧栏杆边都倚着人。后来过桥的人也在那里停一停，是我们的解读。', 'reading'),
 'thin': why('That about 30 people stand on the far end once time runs is our reading. It is about one person on every 4 square metres, half the painter’s own crowding on the near end, because he paints no stalls there and the boat draws people to the top of the bridge.', '时间走起来后，桥的远端约有30人，是我们的解读：大约每4平方米一人，为画家笔下近端拥挤程度的一半；因为他在远端没有画摊铺，而那条船又把人引到桥顶。', 'reading'),
 'traffic': why('The painting shows the bridge full, with people, loads and animals going both ways. That it stays about as full for the next minutes is our reading; nobody counted.', '画中桥上人满，行人、货担、牲口两边都有。随后一阵子仍差不多这样热闹，是我们的解读，没有人数过。', 'reading'),
 'neighbour': why('A word to the person beside them: the smallest life. The painting does not say it.', '和身旁的人说句话。只是一点小动作，画中没有说明。'),
 'rail': why('The painting shows this person leaning on the rail. That they stay there after the boat has gone is our reading.', '画中此人倚着栏杆。船过去以后仍留在那里，是我们的解读。', 'reading'),
 'crowded': why('The painting shows the bridge full of people. That this one waits until there is room is our reading.', '画中桥上人很多。等有空处再走，是我们的解读。', 'reading'),
 'room': why('The painting shows this part of the bridge crowded and fewer people at the far end. That this person looks for more room is our reading.', '画中这一段桥面很拥挤，远端人较少。此人想找宽敞些的地方，是我们的解读。', 'reading'),
 'shout': rule('street-onlookers', 'Yu Hui writes that people on the bridge shout loudly for the boatmen to lower the mast. That this person turns to see why is our reading.', '余辉写道，桥上的人大声呼叫，要船工赶紧放下桅杆。此人转身去看，是我们的解读。'),
 'riding': why('The painting shows the horse ridden. Where the ride goes is not told, so we let it go on at a walk along the road.', '画中有人骑着马。要去哪里没有说明，所以让马沿路慢慢走。'),
 'rider-stops': why('The painting shows the rider high above the crowd. That horse and rider have stopped to look is our reading.', '画中骑者高出人群。人和马停下来张望，是我们的解读。', 'reading'),
 'party': why('In this world those who belong together stop and go together. That is our own rule.', '在这里，同行的人和牲口一起停、一起走。这是我们自己定的规则。'),
 'stooping': why('The painting shows this person stooping on the side deck. Nothing tells whether they are one of the crew, so we give them no work.', '画中此人在船舷甲板上弯着腰。没有说明是不是船工，所以我们不让此人干活。'),
 'alarm': why('The painting shows her bent over a small child. That she calls out while the mast comes down is our reading.', '画中她向一个小孩俯下身去。桅杆放倒时她呼喊，是我们的解读。', 'reading'),
 'table': why('The painting shows this person at a table. That they stay there and take their time is our reading.', '画中此人在桌边。仍留在那里，不慌不忙，是我们的解读。', 'reading'),
 'by-stall': why('The painting shows this person at the food stall. That they stay there and take their time is our reading.', '画中此人在食摊旁。仍留在那里，不慌不忙，是我们的解读。', 'reading'),
 'sits': why('The painting shows this person sitting here. That they stay there and take their time is our reading.', '画中此人坐在这里。仍留在那里，不慌不忙，是我们的解读。', 'reading'),
 'bent': why('The painting shows this person bent over a table. What they do there cannot be told, so we let them go on.', '画中此人俯在桌上。在做什么看不出来，所以让此人照旧。'),
 'dim': why('Little of this person shows in the painting, and nothing tells what they do there. So we let them stay.', '画中此人露出得很少，看不出在做什么，所以让此人留在原处。'),
 'browse': why('The painting shows this person close to the stalls with their back to us. That they are looking at what is for sale is our reading.', '画中此人背朝我们站在摊铺近旁。说此人在看卖的东西，是我们的解读。', 'reading'),
 'served': why('The painting shows this person close to the big umbrella and its trays. That they are waiting to be served is our reading.', '画中此人紧挨着大伞和食盘。说此人在等着买吃的，是我们的解读。', 'reading'),
 'awning': why('The painting shows this person at the mat awning. What they do there cannot be told, so we let them stay a while.', '画中此人在席棚边。在做什么看不出来，所以让此人在那里待一阵。'),
 'coils': why('The painting shows coiled goods heaped close to this person. That they are minding them is our reading.', '画中此人近旁堆着成盘的货物。说此人在看货，是我们的解读。', 'reading'),
 'hung-tray': why('The painting shows a tray of goods hanging from the pole. Whether this person is selling the goods or only carrying them cannot be told, so we let them stand.', '画中杆子上挂着一盘货。是在卖货还是只是挑货，看不出来，所以让此人站着。'),
 'board': why('The painting shows this person bent over a board, close to the tools laid out for sale. What they do at it cannot be told.', '画中此人俯在一块板上，近旁摆着出售的工具。在板上做什么，看不出来。'),
 'tub': why('The painting shows this person crouching over a wide tray beside a tub. What they do at it cannot be told.', '画中此人蹲在桶边，俯向一只大浅盘。在做什么，看不出来。'),
 'counter': why('The painting shows this person at the counter of an open building. That they mind the shop is our reading.', '画中此人在敞开的店屋柜台边。说此人在看店，是我们的解读。', 'reading'),
 'serves': rule('street-peddlers', 'Hansen sees workmen who have stopped to drink at this stand. That this person serves them is our reading.', '韩森认为有干活的人停在这个摊上喝饮子。说此人在招呼他们，是我们的解读。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 14'}], 'rule': None},
 'arm': rule('street-who-gives-way', 'The painting shows one arm held straight out, close to the loaded donkeys. That it keeps people clear of them is our reading. An edict of 1008 let rank decide who gives way; it does not speak of donkeys.', '画中此人在驮货的驴近旁直直伸出一臂。说这是拦开行人，是我们的解读。1008年的诏令只按身份高低定谁让路，没有说到驴。', 'reading'),
 'two-parties': why('In this world the two parties have stopped face to face. That those close by look round is our reading.', '在这里，两拨人迎面停住了。近旁的人转头去看，是我们的解读。', 'reading'),
 # whom a scholar names, where the count names nobody
 'who-tracker': rule('bridge-far-foot-seen', 'Hansen calls the people on this walkway trackers, men who haul boats. No tow rope is seen in their hands.', '韩森称这条走道上的人为纤夫，也就是拉船的人。画中看不到他们手里有纤绳。'),
 'who-tools': rule('street-peddlers', 'Hansen sees a seller here, and this person bends beside the tools laid out on the cloth.', '韩森认为这里有个摊主，而此人正俯身在布上摆着的工具旁。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 14'}], 'rule': None},
 'who-workman': rule('street-peddlers', 'Hansen sees three workmen drinking at this stand. That this is one of them is our reading.', '韩森认为有三个干活的人在这个摊上喝饮子。说此人是其中一个，是我们的解读。') | {'sources': [{'id': 'hansen-1996', 'where': 'section 14'}], 'rule': None},
 'pressed': why('This is our rule for everyone: keep a body’s width from others, slow down, and go round.', '这是我们给所有人定的规则：与人隔开一身宽，放慢，绕行。'),
}
B = {k: {a: b for a, b in v.items() if b is not None} for k, v in B.items()}
# whoever begins on one of these grounds, for as long as they like, keeps their place: they are not asked to step aside (life/people.js, firm)
FIRM = {'outside', 'stall', 'tied', 'driverless', 'eat', 'table', 'by-stall', 'sits', 'bent', 'dim', 'served', 'awning', 'coils', 'tub', 'counter'}

PLACES = {  # metres of the place (src/place.js), a fourth number in front of the words: the height there, on the bridge's way up. Three ways out lie beyond the edge of the stretch
 'near-left': (141, 15.4, [9, 2.4], 'the road into the city, along the near bank', '近岸往城里去的路'), 'near-right': (246.5, 28, [3, 1.4], 'the road along the near bank, away from the city', '近岸出城方向的路'),
 'far-right': (251, -14.8, [4, 1.4], 'the road along the far bank, away from the city', '对岸出城方向的路'),
 'far-square': (216, -13, [.8, .6], 'the open ground at the far end of the bridge', '桥对岸桥头的空地', True), 'far-open': (245.8, -12.6, [.8, .5], 'the road along the far bank, away from the city', '对岸出城方向的路'), 'far-out': (251, -15.4, [1, .5], 'the road along the far bank, away from the city', '对岸出城方向的路'),
 'far-street': (222, -18.6, [4.6, .8], 'the street behind the shops on the far bank', '对岸店铺后的街', True), 'far-shops': (209, -13.9, [2.4, .5], 'the shops on the far bank', '对岸的店铺', True), 'far-sheds': (209.5, -7.9, [2, .8], 'the far end of the bridge', '桥的对岸一头', True),
 'far-front': (181, -11.1, [2.6, .5], 'the front of the shops on the far bank', '对岸店铺门前', True),
 'wine-street': (197.5, 26.5, [1.2, 1], 'the open street before the wineshop', '脚店前的空地', True),
 'landing': (223, -6, [1.1, 1.1], 'the stone landing at the far foot of the bridge', '桥对岸脚下的石砌平台', True),
 'near-market': (203.5, 21.8, [5, 1.6], 'the market at the near end of the bridge', '桥头近岸的市集', True), 'teahouse': (213, 19, [1.6, .4], 'the mat-roofed teahouse by the bridge', '桥边的席棚茶店', True), 'wineshop': (191, 28.2, [1.5, 1], 'the wineshop door', '脚店门前', True),
 'by-the-shed': (197.6, 19.3, [.6, .4], 'the mat shed by the river', '河边的席棚', True), 'food-stall': (203.6, 9.9, [.5, .5], 'the food stall on the bridge', '桥上的食摊', True, 1.9), 'drinks': (204, 23.9, [1.2, .4], 'the drinks stand', '饮子摊', True),
 'umbrella': (204.6, 12.9, [.5, .5], 'the big umbrella at the bridge foot', '桥头的大伞下', True, 1.3), 'tools': (199.9, 16.5, [.5, .6], 'the tools laid out for sale', '卖工具的地摊', True),
}
P = {k: {'X': v[0], 'Z': v[1], 'about': v[2], 'en': v[3], 'zh': v[4], **({'within': True} if len(v) > 5 else {}), **({'Y': v[6]} if len(v) > 6 else {})} for k, v in PLACES.items()}
# free seats at a table, from the built shops: middle of the seat, which way a guest faces, its height, the height of the table and how far off its edge is, and where one stands at the end of the bench; metres
SEATS = [('s-15', 212.42, 15.13, 0, .42, (.74, .34), (211.87, 15.14)), ('s-15', 212.84, 15.13, 0, .42, (.74, .34), (213.38, 15.13)), ('s-36', 195.82, 14.54, 3, .42, (.75, .34), (195.29, 14.57)), ('s-14', 212.41, 32.13, -14, .42, (.74, .36), (211.82, 31.98)), ('s-14', 213.11, 30.42, -14, .42, (.74, .36), (212.52, 30.28))]
SHOP = {'s-06': ('the open eating shop', '敞开的食店'), 's-15': ('the mat shed by the bridge', '桥边的席棚'), 's-36': ('the shed by the river', '河边的棚子'), 's-14': ('the tiled house by the mat sheds', '席棚旁的瓦屋')}

# ---------- the words for a step ----------
def keep(b='quiet', en='Stays as they are.', zh='待在原处。', **k):
    if b == 'quiet' and k.get('for'): k = {'hold': True, **k}      # and a little longer where the deck would grow thin: rule 12
    return {'do': 'keep', 'en': en, 'zh': zh, 'because': b, **k}
def cross(): return {'do': 'cross', 'en': 'Crosses the deck to the far rail to see the boat come out.', 'zh': '穿过桥面到另一侧栏杆，看船从桥下出来。', 'because': 'cross'}
def watch(drift=(3, 80), b='onlook', **k): return {'do': 'watch', 'drift': list(drift), 'en': 'Watches the boat until it is safely through the bridge.', 'zh': '看着那条船，直到它平安过桥。', 'because': b, **k}
def look(b='help', **k): return {'do': 'look', **k, 'en': 'Goes to the rail to see what is happening to the boat.', 'zh': '走到栏杆边，看船出了什么事。', 'because': b}
def leave(by, b='off', away=(4, 24), **k): return {'do': 'leave', 'by': by, 'away': list(away), 'en': f'{"Goes over to" if P[by].get("within") else "Walks off by"} {P[by]["en"]}.', 'zh': f'{"往" if P[by].get("within") else "沿"}{P[by]["zh"]}走去。', 'because': b, **k}
def pause(secs=(70, 180)): return {'do': 'pause', 'mid': False, 'for': list(secs), 'en': 'Goes where there is room on the bridge, by the rail if there is a place, and stops to look at the river.', 'zh': '到桥上宽敞处停下来看河，能靠栏杆就靠栏杆。', 'because': 'pause'}
def stop(secs=(50, 140)): return {'do': 'pause', 'mid': True, 'for': list(secs), 'en': 'Goes where there is room on the bridge, and stops there to look about.', 'zh': '到桥上宽敞处停下来，四处看看。', 'because': 'pause'}
# the three parts of the deck: metres along from the near foot, and about how many people rule 12 keeps on each (the painted moment has 52, 29 and 8)
PARTS = [{'from': -5.56, 'to': 6.17, 'want': 38}, {'from': 6.17, 'to': 12.33, 'want': 23}, {'from': 12.33, 'to': 24.07, 'want': 27}]
def over(at, secs=(70, 170)): return [keep('room', 'Looks round for a place with more room.', '四下看看，找个宽敞些的地方。', **{'for': [at, at + 3]}), {'do': 'pause', 'part': 2, 'for': list(secs), 'en': 'Goes over the top to the far part of the bridge, where there is more room, and stops there.', 'zh': '走过桥顶，到桥的远端宽敞些的地方停下来。', 'because': 'thin'}]
def rest(en='Carries the load over the top, and rests with it on the far part of the bridge, where there is room.', zh='挑着货走过桥顶，在桥的远端宽敞处歇一歇。', secs=(35, 80)): return {'do': 'pause', 'part': 2, 'for': list(secs), 'en': en, 'zh': zh, 'because': 'thin'}
WAITS = {'p-072': 2, 'p-116': 1, 'p-101': 4, 'p-105': 5, 'p-120': 6, 'p-082': 3}
# what each carrier bears, as the count has it: in the waiting line, over the top and onward, and back again. Nothing for those with whom no load is seen
BEARS = {'p-101': ('the sack on the pole', '挑着布袋', ' for the next load', '，去取下一担'), 'p-108': ('the load that hangs from the pole', '挑着货', ' for the next load', '，去取下一担'), 'p-152': ('the tubs on the pole', '挑着桶', ' for the next load', '，去取下一担'), 'p-160': ('the two baskets on the pole', '挑着两只筐', ' for the next load', '，去取下一担'),
 'p-072': ('what may be a load', '带着像是货物的东西', ', perhaps for another load', '，也许再取一次货'), 'p-082': ('what may be a load', '带着像是货物的东西', ', perhaps for another load', '，也许再取一次货')}
def waits(i, secs):
    b = BEARS.get(i); return keep('crowded', f'Waits for room to get through with {b[0]}.' if b else 'Waits for room to get through.', f'{b[1]}，等人让出路来。' if b else '等人让出路来。', **{'for': list(secs)})
def onward(i):
    b = BEARS.get(i); return rest(f'Goes over the top with {b[0]}, and rests on the far part of the bridge, where there is room.', f'{b[1]}走过桥顶，在桥的远端宽敞处歇一歇。') if b else rest('Goes over the top to the far part of the bridge, where there is more room, and stops there.', '走过桥顶，到桥的远端宽敞些的地方停下来。')
def bears(i, by, b, back):
    q = BEARS.get(i); return [leave(by, b, (6, 30), en=f'Goes on with {q[0]}, by way of {P[by]["en"]}.', zh=f'{q[1]}往{P[by]["zh"]}走去。'), leave(back, 'load', (6, 30), en=f'Comes back over the bridge{q[2]}.', zh=f'过桥回来{q[3]}。')] if q else [leave(by, 'off', (6, 30)), leave(back, 'back', (6, 30), en='Comes back over the bridge.', zh='过桥回来。')]
def round_(a, b, stay=(60, 200), rest=(70, 180)): return [stop(rest), leave(a, 'traffic', (4, 20)), pause(rest), home('back'), keep('quiet', 'Looks at the river for a while.', '看一会儿河水。', **{'for': list(stay)})]      # a stop on the deck, off one end of the bridge, back to a stop, and to the painted place
def round2(a, b): return round_(b, a)
def go(to, b, en=None, zh=None, wait=(10, 25), **k): return {'do': 'go', 'to': to, 'wait': list(wait), 'en': en or f'Goes to {P[to]["en"]}.', 'zh': zh or f'走到{P[to]["zh"]}。', 'because': b, **k}
def home(b='back', en='Comes back to the place where the painter saw them.', zh='回到画家看见他的地方。', **k): return {'do': 'home', 'en': en, 'zh': zh, 'because': b, **k}
def act(move, b, en, zh, secs=(6, 12), **k): return {'do': 'act', 'move': move, 'for': list(secs), 'en': en, 'zh': zh, 'because': b, **k}
def eat(at, b='eat'): return {'do': 'eat', 'at': at, 'for': [70, 130], 'en': f'Sits down to eat at {SHOP[at][0]}, then pays and goes.', 'zh': f'在{SHOP[at][1]}坐下吃东西，付钱后离开。', 'because': b}
def buy(at, b='pay'): return {'do': 'buy', 'to': at, 'wait': [12, 25], 'en': f'Buys something at {P[at]["en"]} and pays.', 'zh': f'在{P[at]["zh"]}买点东西，付钱。', 'because': b}
def along(who, b, en, zh, still, **k): return {'do': 'with', 'who': 'bridge-' + who, 'en': en, 'zh': zh, 'because': b, 'still': {'en': still[0], 'zh': still[1], 'because': k.pop('stays', 'party')}, **k}      # still: what is said while the one they go with stands
def talk(who, secs=(5, 9)): return act('talk', 'neighbour', 'Says a word to a neighbour.', '和旁边的人说句话。', secs, face='bridge-' + who)
def crew(lower, through, up, on, b=('mast', 'under', 'mast', 'on'), last='stand'):
    b = tuple(b[:3]) + ('on', 'on')
    W = {'pull': ('Hauls on the ropes of the mast', '拉着桅杆的绳索'), 'push': ('Bears down on the pole', '用力撑篙'), 'point': ('Points and gives orders', '指点着喊话'), 'call': ('Shouts and waves', '挥手呼喊'), 'bend': ('Bends to the ropes and gear', '弯腰收拾绳索和用具'), 'squat': ('Gets down low', '蹲低身子'), 'stand': ('Stands and gets their breath back', '站着喘口气'), 'keep': ('Stays in their place aboard', '待在船上原处')}
    T = [('while the mast comes down', '桅杆正在放倒'), ('while the boat goes under the bridge', '船正过桥洞'), ('while the mast goes up again', '桅杆重新立起'), ('as the boat goes on upstream', '船继续往上游走'), ('now that the boat has made fast at the bank', '船已在岸边系好')]
    return {'do': 'crew', 'parts': [{'move': m, 'en': f'{W[m][0]} {t[0]}.', 'zh': f'{t[1]}，{W[m][1]}。', 'because': 'on' if q == 'on' else 'duck' if m == 'squat' else 'passenger' if m == 'keep' else 'poles' if m == 'push' else q} for m, t, q in zip((lower, through, up, on, last), T, b)]}

ROLE = {'boatman': '船工', 'porter': '脚夫', 'onlooker': '看热闹的人', 'child': '孩童', 'woman': '妇女', 'groom': '牵马人', 'carter': '车夫', 'attendant': '随从', 'peddler': '小贩', 'stallholder': '摊主', 'barrow man': '推车人', 'donkey driver': '赶驴人', 'chair-bearer': '轿夫', 'shop servant': '店伙计', 'traveller of some standing': '有身份的行人', 'guest': '食客', 'passer-by': '过路人', 'worker': '干活的人', 'rider': '骑驴的人'}
WHO = {'who-tracker': ('tracker', '纤夫'), 'who-tools': ('seller of tools', '卖工具的人'), 'who-workman': ('workman', '干活的人')}
# where the count gives no role and no scholar names one, the card says so once, and gives none
NOBODY = {'en': 'a person', 'zh': '人物', 'mark': 'uncertain', 'why': 'the painting does not say who this person is', 'why_zh': '画中没有说明此人是谁', 'none': True}
cards = {}
def card(ids, group, then, role=None, pace=1.0, again=0, **k):
    for i in ids.split():
        i = 'bridge-' + i; assert i not in cards, i; e = count[i]; steps = then(i) if callable(then) else then
        if e['kind'] == 'animal': r = {'en': {'donkey': 'a donkey', 'horse': 'a horse'}.get(e['animal'], 'an animal'), 'zh': {'donkey': '驴', 'horse': '马'}.get(e['animal'], '牲口'), 'mark': 'seen', 'why': 'Seen in the painting.', 'why_zh': '画中可见。'}; doing = {'en': f'Painted here: {e["use"]}. {e["seen"][0].upper()}{e["seen"][1:]}.', 'zh': f'{e["use_zh"]}。{e["seen_zh"]}。', **({'mark': e['use_mark']} if e.get('use_mark') else {})}
        else:
            g = e.get('role'); assert not (g and role), (i, 'the count has a role; none is given here')
            r = {'en': g['guess'], 'zh': ROLE[g['guess']], 'mark': g['mark'], 'why': g['why'], 'why_zh': g['why_zh']} if g else {'en': WHO[role][0], 'zh': WHO[role][1], 'mark': B[role]['mark'], 'why': B[role]['en'][:-1], 'why_zh': B[role]['zh'][:-1], 'because': role} if role else NOBODY
            doing = {**e['doing'], **({'mark': e['doing_mark']} if e.get('doing_mark') else {})}
        cards[i] = {'id': i, 'group': group, 'role': r, 'now': {**doing, 'because': 'seen', 'at': e['foot']}, 'then': [dict(s) for s in steps], 'again': again, 'pace': pace, **k}

# ---------- 1. the boat in trouble ----------
b3 = 'boat in trouble'
card('p-028 p-016', b3, [crew('pull', 'squat', 'pull', 'stand')]); card('p-013 p-011', b3, [crew('pull', 'bend', 'pull', 'stand')]); card('p-009 p-007 p-006', b3, [crew('bend', 'squat', 'bend', 'stand')])
card('p-019', b3, [crew('call', 'squat', 'pull', 'stand')]); card('p-031 p-046', b3, [crew('point', 'squat', 'point', 'stand')]); card('p-050', b3, [crew('call', 'point', 'stand', 'stand', last='bend')]); card('p-059', b3, [crew('call', 'point', 'bend', 'stand')])
card('p-036 p-040 p-052', b3, [crew('push', 'push', 'push', 'push', ('poles', 'poles', 'poles', 'crew'))]); card('p-038', b3, [crew('keep', 'squat', 'stand', 'stand', ('poles', 'poles', 'crew', 'crew'))]); card('p-008 p-030 p-020', b3, [crew('bend', 'bend', 'stand', 'stand')])
card('p-037', b3, [crew('call', 'squat', 'stand', 'stand', ('passenger',) * 4)]); card('p-039', b3, [crew('keep', 'squat', 'stand', 'stand', ('passenger',) * 4)]); card('p-022 p-023', b3, [crew('keep', 'keep', 'keep', 'keep', last='keep')])
for i in ('p-022', 'p-023', 'p-037', 'p-039'): cards['bridge-' + i]['tells'] = ['kind-yuhui', 'kind-museum']      # what kind of boat carries them: the two sides of kinds/evidence.js, as the boat itself tells them
for c in cards.values():
    c['then'] = [{**s, 'parts': [dict(q) for q in s['parts']]} if s.get('parts') else s for s in c['then']]      # each their own, so that a line changed for one does not change another's
# p-031 bears down as those with the ropes do (he moved so before), but no rope reaches him: his line is that of the men at the mast
cards['bridge-p-031']['then'][0]['parts'][0] = {'move': 'hold', 'en': 'Hauls on the ropes of the mast while the mast comes down.', 'zh': '桅杆正在放倒，拉着桅杆的绳索。', 'because': 'mast'}
WHEN = [('while the mast comes down', '桅杆正在放倒'), ('while the boat goes under the bridge', '船正过桥洞'), ('while the mast goes up again', '桅杆重新立起'), ('as the boat goes on upstream', '船继续往上游走'), ('now that the boat has made fast at the bank', '船已在岸边系好')]
def words(i, k, en, zh, b=None): cards['bridge-' + i]['then'][0]['parts'][k].update(en=f'{en} {WHEN[k][0]}.', zh=f'{WHEN[k][1]}，{zh}。', **({'because': b} if b else {}))
for k in range(5): words('p-020', k, *(('Stays stooped on the side deck', '仍在船舷甲板上弯着腰') if k < 2 else ('Stands on the side deck', '站在船舷甲板上')), 'stooping')
words('p-037', 0, 'Calls out and waves', '挥手呼喊', 'alarm')
for i in ('p-037', 'p-039'):
    for k in (2, 3, 4): words(i, k, 'Stands on the roof, out of the crew’s way', '站在船顶，不妨碍船工', 'passenger')
for i in ('046', '059'): cards['bridge-p-' + i]['then'][0]['parts'][0] = {'move': 'hold', 'en': 'Has caught the rope from the bridge, and holds the boat by it until the mast is down.', 'zh': '接住了桥上来的绳，桅杆放倒之前用它稳住船。', 'because': 'rope'}
for s in cards['bridge-p-038']['then'][0]['parts'][:1]: s.update(en='Holds a long pole up against the timbers of the bridge.', zh='举着长篙，顶住桥木。', because='poles')
# ---------- 2. rope and walkway ----------
card('p-067', 'ropes from the bridge', [{'do': 'watch', 'until': 'freed', 'en': 'Holds the rope thrown from the bridge to the boat, while the mast comes down.', 'zh': '桅杆放倒之前，拿着从桥上抛给船的绳索。', 'because': 'rope'}, {'do': 'watch', 'drift': [2, 20], 'en': 'Has let go of the rope, which fell into the boat, and watches the boat go under.', 'zh': '松了手，绳落进船里；看着船过桥洞。', 'because': 'rope'}, keep('outside', 'Keeps hold of the rail, another coil of rope in his hands.', '扶着栏杆，手里还有一盘绳。')], again=2)
card('p-065', 'ropes from the bridge', [{'do': 'watch', 'until': 'freed', 'en': 'Has a hand on the thin rope that runs down from the bridge to the boat.', 'zh': '一手搭着从桥上连到船上的细绳。', 'because': 'rope'}, {'do': 'watch', 'drift': [1, 2], 'en': 'Has let the thin rope fall into the boat, and watches the boat go under.', 'zh': '松开细绳，让它落进船里；看着船过桥洞。', 'because': 'rope'}, keep('outside', 'Keeps hold of the rail; the boat has gone through.', '船已过去，仍扶着栏杆。')], again=2)
card('p-063', 'men on the walkway', [act('call', 'walkway', 'Calls out to the boat as it comes toward the opening.', '船近桥洞，朝它喊话。', (7, 10), face='boat'), {'do': 'abreast', 'en': 'Goes along the walkway, keeping level with the bow of the boat.', 'zh': '沿栈道走，和船头保持齐平。', 'because': 'walkway'}, home('walkway', 'Goes back along the walkway to his place at the rail.', '沿栈道走回原处。'), keep('walkway', 'Leans on the rail of the walkway.', '倚着栈道的栏杆。')], role='who-tracker', again=3)
card('p-069', 'men on the walkway', [watch((4, 12), 'walkway'), act('point', 'walkway', 'Points after the boat.', '指着远去的船。', (5, 8), face='boat'), home('walkway'), keep('walkway', 'Leans on the rail of the walkway.', '倚着栈道的栏杆。')], role='who-tracker', again=3)
# ---------- 3. the rail ----------
card('p-058 p-060 p-074', 'at the rail', [{**watch((1, 2))}, keep('outside', 'Stays, holding the rail; the boat has gone through.', '船已过去，仍扶着栏杆。')], again=1); card('p-025 p-029', 'at the rail', [{**watch((1, 2))}, keep('rail', 'Stays, leaning on the rail; the boat has gone through.', '船已过去，仍倚着栏杆。')], again=1)
card('p-081 p-110', 'at the rail', [watch((5, 60)), *round_('near-market', 'far-street')], again=1); card('p-121 p-124', 'at the rail', [watch((5, 30)), keep('quiet', 'Goes on leaning at the rail, looking at the water.', '仍倚着栏杆看水。')], again=1)
rail = 'at the rail'
for ids, a, b in (('p-035 p-056', 'far-street', 'near-market'), ('p-045', 'near-market', 'far-shops'), ('p-061', 'landing', 'drinks'), ('p-048', 'near-left', 'far-street'), ('p-095', 'far-street', 'tools'), ('p-092 p-080', 'far-shops', 'landing'), ('p-066', 'far-right', 'near-market'), ('p-098', 'teahouse', 'landing'), ('p-102', 'near-right', 'far-street')): card(ids, rail, [watch((3, 70)), *(round2 if a in ('landing', 'far-street', 'far-shops') else round_)(a, b)], again=1)
for i in ('p-035', 'p-045', 'p-048', 'p-056'): cards['bridge-' + i]['then'][1]['part'] = 2      # from the far part of the rail: they stop on the far part first, and do not all leave it at once
card('p-084 p-070', rail, [watch(until='under'), cross(), *round_('landing', 'far-street')], again=2)
card('p-073', rail, [watch((2, 40)), eat('s-15'), pause(), leave('far-shops', 'traffic'), home(), keep(**{'for': [60, 160]})], again=1); card('p-090', rail, [watch((10, 60)), leave('landing', 'traffic'), eat('s-36'), pause(), home(), keep(**{'for': [60, 160]})], again=1); card('p-106 p-087', rail, [watch((2, 60)), buy('umbrella'), pause(), leave('far-street', 'traffic'), home(), keep(**{'for': [60, 160]})], again=1)
card('p-077', 'in the crowd', [*over(6), *round2('far-street', 'landing')], again=2); card('p-078', 'in the crowd', [*over(9), *round2('far-street', 'landing')], again=2); card('p-085', 'in the crowd', [watch(until='under'), cross(), *round_('drinks', 'landing')], again=2)
card('p-104 p-111 p-113', 'come to look', [keep('shout', 'Turns to see what the shouting is about.', '转身看大家在喊什么。', **{'for': [3, 14]}), look(until='under'), cross(), *round_('landing', 'near-market')], again=3)
for i, at, a, b in (('p-126', 1, 'far-street', 'near-market'), ('p-131', 3, 'near-market', 'landing'), ('p-134', 7, 'near-left', 'far-street'), ('p-137', 6, 'far-shops', 'tools'), ('p-146', 11, 'drinks', 'far-street')): card(i, 'at the far rail', [*over(at), *round2(a, b)], again=2)
card('p-141', 'at the far rail', [keep('quiet'), ], again=0); 
for i, at in (('p-091', 0), ('p-094', 3), ('p-097', 2)): card(i, 'come to look', [*over(at), *round_('far-street', 'near-market')], again=2)

# ---------- 4. the chair and the rider ----------
card('p-118', 'the sedan chair', [leave('far-open', 'chair', (6, 30)), leave('near-left', 'chair', (6, 30))], pace=.8, heavy='chair', order=1)
card('p-138', 'the sedan chair', [along('p-118', 'chair', 'Carries the back of the sedan chair, in step with the man in front.', '抬着轿子后头，和前面的人步子一致。', ('Stands at the back of the sedan chair, the pole on the shoulder.', '站在轿后，肩上扛着轿杆。'), trail=True)], pace=.8, heavy='chair')
card('p-115', 'the sedan chair', [along('p-118', 'way', 'Goes before the sedan chair and clears the way.', '走在轿前开路。', ('Stands in front of the sedan chair.', '站在轿前。'), ahead=1.5, side=.35)], heavy='chair'); card('p-107', 'the sedan chair', [along('p-118', 'way', 'Goes beside the sedan chair and waves people back.', '走在轿旁，挥手让人让开。', ('Stands beside the sedan chair.', '站在轿旁。'), ahead=.9, side=-.75)], heavy='chair')
R1 = 'the rider at the top of the bridge'; card('a-06', R1, [leave('near-left', 'riding', (6, 30)), leave('near-right', 'riding', (6, 30)), leave('far-street', 'riding', (6, 30))], heavy='rider', order=1); card('p-086', R1, [along('a-06', 'riding', 'Rides on at a walk.', '骑着马慢慢走。', ('Sits on the horse, which stands still.', '坐在马上，马停着不动。'), mount=True)])
card('p-088', R1, [along('a-06', 'groom', 'Walks at the horse’s neck.', '走在马颈旁。', ('Stands at the horse’s neck.', '站在马颈旁。'), ahead=.45, side=.42)], heavy='rider'); card('p-093', R1, [along('a-06', 'way', 'Goes ahead of the horse with his arms wide, asking for room.', '张开双臂走在马前，请人让路。', ('Stands in front of the horse.', '站在马前。'), ahead=1.6, side=-.3)], heavy='rider')
card('a-05', 'the second rider', [keep('rider-stops', 'Stands still while its rider looks over the heads of the crowd.', '停着不动，骑者越过人群张望。', **{'for': [48, 60]}), leave('near-left', 'riding', (6, 30)), leave('far-street', 'riding', (6, 30))], heavy='rider', again=1); card('p-076', 'the second rider', [along('a-05', 'riding', 'Rides at a walk, hands in his sleeves.', '袖着手，骑马缓行。', ('Sits on the horse, which has stopped, hands in the sleeves.', '袖着手坐在马上，马停着不动。'), mount=True)])
R3 = 'the rider in the street'; card('a-12', R3, [leave('near-left', 'riding', (6, 30)), leave('near-right', 'riding', (6, 30))], heavy='rider'); card('p-182', R3, [along('a-12', 'riding', 'Rides on at a walk along the road.', '骑马沿路缓行。', ('Sits on the horse, which stands still.', '坐在马背上，马停着不动。'), mount=True)]); card('p-190', R3, [along('a-12', 'groom', 'Walks at the horse’s head.', '走在马头旁。', ('Stands at the horse’s head.', '站在马头旁。'), ahead=.7, side=.36)], heavy='rider'); card('p-175', R3, [along('a-12', 'groom', 'Walks behind the horse.', '跟在马后。', ('Stands behind the horse.', '站在马后。'), trail=True, gap=.95)], heavy='rider')
# ---------- 5. carriers ----------
D = 'loaded donkeys'; card('a-08', D, [leave('near-left', 'donkey', (6, 30)), leave('far-right', 'donkey', (6, 30))], pace=.8, heavy='pack'); card('a-07', D, [along('a-08', 'donkey', 'Follows the donkey in front.', '跟着前面的驴。', ('Stands behind the donkey in front.', '站在前面那头驴后面。'), trail=True, gap=1.35)], pace=.8, heavy='pack'); card('p-114', D, [along('a-07', 'donkey', 'Walks behind the two loaded donkeys.', '跟在两头驮货的驴后面。', ('Stands behind the two loaded donkeys.', '站在两头驮货的驴后面。'), trail=True, gap=.9)], pace=.8)
D2 = 'donkeys with long sacks'; card('a-11', D2, [keep('crowded', 'Stands at the foot of the bridge until there is room for the donkeys to go up.', '站在桥头，等驴能上桥。', **{'for': [60, 66]}), leave('far-street', 'flour', (6, 30)), leave('near-left', 'flour', (6, 30))], pace=.8, heavy='pack', again=1); card('a-09', D2, [along('a-11', 'flour', 'Follows the donkey in front.', '跟着前面的驴。', ('Stands behind the donkey in front.', '站在前面那头驴后面。'), trail=True, gap=1.3)], pace=.8, heavy='pack'); card('p-150', D2, [along('a-09', 'flour', 'Drives the two donkeys on; what is in the hand may be a short stick.', '赶着两头驴，手里也许是一根短棍。', ('Stands by the two donkeys.', '站在两头驴旁边。'), trail=True, gap=.95)], pace=.8)
card('a-10', 'the man on the donkey', [leave('far-right', 'ridden', (6, 30)), leave('far-street', 'ridden', (6, 30)), leave('near-left', 'ridden', (6, 30))], heavy='pack'); card('p-143', 'the man on the donkey', [along('a-10', 'ridden', 'Rides on at a walk.', '骑着驴慢慢走。', ('Sits on the donkey, which stands still.', '坐在驴背上，驴停着不动。'), mount=True)])
V = 'the big wheelbarrow'; card('a-13', V, [go('wine-street', 'barrow', 'Pulls the barrow toward the wineshop, where it stops to rest.', '拉着串车往脚店去，到门前歇脚。', wait=(45, 70)), leave('near-left', 'barrow', (6, 30)), leave('near-right', 'barrow', (6, 30))], pace=.65, heavy='barrow', again=1); card('p-176', V, [along('a-13', 'barrow', 'Hauls in front of the barrow with straps over his shoulders.', '肩上套着带子，在串车前面拉。', ('Stands in front of the barrow, the straps over the shoulders.', '肩上套着带子，站在串车前面。'), trail=True)], pace=.65, heavy='barrow'); card('p-165', V, [along('p-176', 'barrow', 'Holds up the shafts and pushes.', '抬起车把往前推。', ('Stands behind the barrow.', '站在串车后面。'), trail=True)], pace=.65, heavy='barrow')
V1 = 'the wheelbarrow on the far bank'; card('a-02', V1, [leave('far-out', 'barrow', (60, 100)), leave('far-square', 'barrow', (40, 80))], pace=.65, heavy='barrow'); card('p-034', V1, [along('a-02', 'barrow', 'Hauls in front of the barrow.', '在串车前面拉。', ('Stands in front of the barrow.', '站在串车前面。'), trail=True)], pace=.65, heavy='barrow'); card('p-027', V1, [along('p-034', 'barrow', 'Holds up the shafts and pushes.', '抬起车把往前推。', ('Stands behind the barrow.', '站在串车后面。'), trail=True)], pace=.65, heavy='barrow')
C = 'carriers on the bridge'
# on the way: p-105, p-116 and p-120 go as the carriers go, but no load is seen with them, so nothing is said of one
for i, by, b in (('p-072', 'near-left', 'load'), ('p-108', 'near-left', 'load'), ('p-116', 'near-market', 'load'), ('p-082', 'far-street', 'load'), ('p-105', 'far-street', 'load'), ('p-120', 'far-shops', 'load'), ('p-101', 'far-street', 'sack')):
    card(i, C if i in BEARS else 'in the crowd', [waits(i, (WAITS[i], WAITS[i] + 3) if i in WAITS else (4, 40)), *([onward(i)] if i in WAITS else []), *bears(i, by, b, 'far-street' if by.startswith('near') else 'near-market' if i in ('p-120', 'p-101') else 'near-left')], pace=.8, again=1)
for i, secs in (('p-152', (42, 45)), ('p-160', (58, 62))): card(i, C, [waits(i, secs), *bears(i, 'far-street', 'load', 'near-left')], pace=.8, again=1)
card('p-172', 'at the drinks stand', [keep('drink', 'Rests with the load while the others drink.', '别人喝饮子，此人挑着担歇一歇。', **{'for': [25, 45]}), leave('far-shops', 'load', (6, 30), en='Carries the two big baskets over the bridge.', zh='挑着两只大筐过桥。'), leave('near-left', 'load', (6, 30), en='Comes back the other way for the next load.', zh='往回走，去取下一担。')], pace=.8, again=1)
card('p-161', 'at the drinks stand', [keep('drink', 'Stops at the drinks stand, the load set down.', '放下担子，在饮子摊歇脚。')]); card('p-163', 'at the drinks stand', [keep('drink', 'Stops at the drinks stand.', '在饮子摊歇脚。')], role='who-workman'); card('p-144', 'at the drinks stand', [keep('serves', 'Keeps the stand and serves.', '看着摊子招呼客人。', **{'for': [30, 60]}), ])
card('p-032', 'carriers on the far bank', [rest('Brings the loads on to the far part of the bridge from the bank, and rests there.', '带着两边的货从对岸走上桥的远端，歇一歇。'), leave('far-street', 'load', (6, 30), en='Goes on along the far bank with the loads.', zh='带着货沿对岸走去。'), leave('far-right', 'load', (6, 30), en='Comes back along the far bank for the next load.', zh='沿对岸回来取下一担。')], pace=.8)
card('p-043', 'carriers on the far bank', [rest('Brings the two baskets on to the far part of the bridge from the bank, and rests there.', '挑着两只筐从对岸走上桥的远端，歇一歇。', (60, 110)), leave('far-street', 'load', (6, 30), en='Carries the load on along the far bank.', zh='挑着货沿对岸走去。'), leave('far-right', 'load', (6, 30), en='Comes back along the far bank for the next load.', zh='沿对岸回来取下一担。')], pace=.8)
card('p-005', 'by the big tree', [leave('near-right', 'load', (6, 30), en='Goes on along the near road with the bag on the pole.', zh='挑着口袋沿近岸的路走去。'), home(), keep(**{'for': [40, 90]})], pace=.9); card('p-002', 'by the big tree', [leave('near-right', 'off'), leave('near-left', 'back')])
# ---------- 6. stalls and eating places ----------
F = 'food stall on the bridge'; card('p-151 p-159', F, [keep('stall', 'Stays by the stall and serves.', '守着摊子招呼客人。')]); card('p-154 p-162', F, [keep('browse', 'Chooses something to eat.', '在挑吃的。', **{'for': [35, 90]}), leave('far-shops', 'pay', en='Has paid, and goes over the bridge to the shops on the far bank.', zh='付了钱，过桥往对岸店铺去。'), pause(), home(), ]); card('p-155', F, [keep('by-stall', 'Stays at the food stall and takes their time.', '待在食摊旁，不慌不忙。')]); card('p-168', F, [keep('sits', 'Stays on the bench beside the big umbrella.', '仍坐在大伞旁的长凳上。')]); card('p-169 p-170', F, [keep('sits', 'Stays sitting by the mat awning.', '仍坐在席棚旁。')]); card('p-157 p-166', F, [watch((9, 30)), keep('quiet', 'Looks out over the river.', '望着河面。')], again=1)
U = 'under the big umbrella'; card('p-142', U, [keep('stall', 'Minds the trays and serves.', '看着食盘招呼客人。')]); card('p-128 p-133 p-129', U, [keep('dim', 'Stays under the umbrella.', '待在伞下。')]); card('p-135 p-140', U, [keep('served', 'Waits to be served, in the press behind the trays.', '挤在食盘后面，等着买吃的。')]); card('p-148', U, [keep()]); card('p-139', U, [keep('browse', 'Looks over what is for sale.', '看看卖些什么。', **{'for': [2, 5]}), over(0)[1], leave('teahouse', 'traffic'), pause(), home()]); card('p-127', U, [keep('browse', 'Looks over what is for sale.', '看看卖些什么。', **{'for': [20, 70]}), look(), leave('teahouse', 'traffic'), pause(), home()])
card('p-119', 'under the awning', [keep('awning', 'Stays behind the awning.', '待在棚后。')]); card('p-132', 'under the awning', [keep('awning', 'Waits at the awning.', '在棚边等着。', **{'for': [50, 120]}), leave('far-shops', 'traffic'), home()]); card('p-145', 'under the awning', [keep('coils', 'Minds the coiled goods beside the umbrella.', '看着伞边成盘的货物。')]); card('p-149', 'on the slope', [*over(1), leave('far-street', 'traffic'), pause(), leave('near-market', 'traffic'), home(), keep(**{'for': [40, 90]})], again=2); card('p-158', 'on the slope', [keep('hung-tray', 'Stands with the pole on the shoulder, the tray of goods hanging from it.', '挑着担站着，杆子上挂着一盘货。')])
T = 'tools for sale'; card('p-174', T, [keep('tools', 'Bends over the goods and calls to passers-by.', '俯身招呼过路人看货。')], role='who-tools'); card('p-177', T, [keep('board', 'Stays bent over the board.', '仍俯在板上。')]); card('p-180', T, [keep('quiet')])
card('p-185', 'the shed by the river', [keep('order', 'Looks out for guests.', '招呼着客人。')]); card('p-189 p-196', 'the shed by the river', [keep('table', 'Sits at the table.', '坐在桌边。')])
card('p-021', 'the open eating shop', [act('stand', 'order', 'Takes the round bowl or tray to a guest.', '把圆碗或圆盘端给客人。', (10, 18), face='bridge-p-024'), home('order', 'Goes back to his place to call out the next order.', '回到原处，报下一道菜。'), keep('order', 'Waits on the guests.', '伺候客人。', **{'for': [15, 35]})]); card('p-024', 'the open eating shop', [keep('dim', 'Stays in the open shop.', '待在敞开的店里。')]); card('p-033 p-042', 'the open eating shop', [keep('table', 'Sits at the table in the open shop.', '坐在敞开的店里，在桌边。')]); card('p-010 p-015', 'the table under two umbrellas', [keep('table', 'Sits at the table.', '坐在桌边。')])
card('p-075', 'the mat shed by the bridge', [keep('order', 'Waits on the guests.', '伺候客人。')]); card('p-079', 'the mat shed by the bridge', [keep('table', 'Sits at the table.', '坐在桌边。')]); card('p-083', 'the mat shed by the bridge', [keep('table', 'Stays at the table with the long dish or tray.', '拿着长盘，待在桌边。')])
card('p-207', 'the wineshop', [go('by-the-shed', 'takeaway', 'Takes two bowls to a guest who has ordered.', '把两只碗送给叫菜的客人。', wait=(10, 16)), home('takeaway', 'Walks back to the wineshop.', '走回脚店。'), keep('takeaway', 'Waits for the next order.', '等下一单。', **{'for': [20, 45]})]); card('p-213', 'the wineshop', [keep('bent', 'Stays bent over the table.', '仍伏在桌上。')]); card('p-206', 'the wineshop', [keep('quiet', **{'for': [28, 32], 'hold': False}), stop((80, 160)), leave('far-shops', 'traffic'), pause(), home(), keep(**{'for': [40, 90]})]); card('p-208', 'the wineshop', [go('tools', 'look', 'Walks over to look at the tools laid out for sale.', '走过去看地上摆的工具。', wait=(20, 40)), pause(), leave('far-shops', 'traffic'), home(), keep(**{'for': [30, 80]})])
card('a-14', 'the wineshop', [keep('tied', 'Stands by the fence, waiting for its master.', '站在栅栏边，等主人出来。')])
card('p-199 p-202 p-205', 'the big cart', [keep('cart', 'Works at the load of the big cart.', '在大车边收拾货物。')]); card('p-194', 'the peddler', [keep('peddler15', 'Holds up his wares for the woman and the child.', '举着货给妇人和孩子看。', **{'for': [35, 60]}), go('drinks', 'peddle', 'Goes on along his round, toward the drinks stand.', '沿惯走的路线往饮子摊去。', wait=(30, 50)), home('peddle', 'Comes back round to the wineshop.', '又转回脚店门前。')]); card('p-203', 'the peddler', [keep('peddler15', 'Looks at the peddler’s wares with the child.', '和孩子一起看货。', **{'for': [45, 70]}), leave('near-right', 'off', (6, 20)), home('back')], pace=.75); card('p-204', 'the peddler', [along('p-203', 'peddler15', 'Walks close to the grown-up in the long robe.', '紧跟着穿长衣的大人走。', ('Stays close to the grown-up in the long robe.', '紧挨着穿长衣的大人。'), stays='peddler15', trail=True, gap=.62)])
# ---------- 7. the near bank ----------
N = 'watching from the near bank'; card('p-055', N, [act('call', 'help', 'Calls and waves to the boat.', '朝船挥手呼喊。', (14, 22), face='boat'), home('onlook'), watch((4, 40)), keep()], again=3); card('p-047', N, [watch((8, 70)), leave('near-right', 'onlook'), home(), keep(**{'for': [60, 150]})], again=1)
card('p-112 p-099', N, [watch((5, 60)), pause(), leave('far-shops', 'traffic'), home(), keep(**{'for': [60, 150]})], again=1); card('p-117 p-109', N, [watch((5, 40)), stop((80, 160)), leave('far-street', 'traffic'), pause(), home(), keep(**{'for': [60, 150]})], again=1); card('p-122', N, [watch((10, 70)), eat('s-14'), pause(), home(), keep(**{'for': [60, 150]})], again=1); card('p-103 p-096 p-130', N, [watch((5, 60), 'onlook'), keep('hire', 'Stands about by the bridge, perhaps waiting for work.', '站在桥头，也许在等活。')], again=1)
card('p-136', N, [keep('onlook', 'Shouts, one sleeve flung out.', '张口大喊，一袖甩开。', **{'for': [8, 14]}), act('point', 'help', 'Points people to the boat.', '指着船叫人看。', (8, 14), face='boat'), home('onlook'), keep()], again=3); card('p-100 p-071 p-049', 'behind the roofs', [keep()]); card('p-123', 'behind the roofs', [keep('peddle', 'Stands under the tall stem of goods, waiting for buyers.', '站在高挑的货架下等买主。')])
card('p-068 p-089', 'by the mat shed', [watch((5, 60)), eat('s-15'), home(), keep(**{'for': [60, 150]})], again=1); card('p-153', 'at the foot of the bridge', [keep('arm', 'Holds out an arm to keep people clear of the donkeys.', '伸臂拦住行人，免得碰上驴。', **{'for': [12, 25]}), eat('s-15'), home(), keep(**{'for': [50, 120]})], again=1); card('p-156', 'at the foot of the bridge', [*over(18, (90, 160)), leave('far-shops', 'traffic'), pause(), home(), keep(**{'for': [50, 150]})], again=1); card('p-164', 'at the foot of the bridge', [keep()])
# ---------- 8. the far bank ----------
FB = 'the far bank'; card('p-041', FB, [rest('Comes on to the far part of the bridge from the bank, and stops there.', '从对岸走上桥的远端，停在那里。', (80, 160)), go('far-sheds', 'off', wait=(30, 60)), leave('far-right', 'back')]); card('p-017 p-167 p-214', FB, [keep('table', 'Sits at the table.', '坐在桌边。')]); card('p-054', FB, [keep('bent', 'Stays bent over the table.', '仍伏在桌上。')]); card('p-179 p-183 p-210 p-212', FB, [keep('counter', 'Stays at the counter and minds the shop.', '守在柜台边看店。')]); card('p-057', FB, [keep()]); card('p-197', FB, [keep('tub', 'Stays bent over the wide tray beside the tub.', '仍在桶边俯向大浅盘。')]); card('p-216 p-217', FB, [keep(**{'for': [15, 90]}), leave('far-front', away=(5, 15)), home(), keep(**{'for': [50, 100]})], again=1)
card('a-03 a-04', 'animals with no driver seen', [keep('driverless', 'Stands and waits.', '站着等。')])
# ---------- 9. the other boats ----------
card('p-001', 'the boat by the far bank', [keep('moored', 'Stays squatting on the boat, arms folded.', '仍蹲在船上，双臂交在身前。')]); card('p-003', 'the boat by the far bank', [keep('family', 'Stays low by the side of the boat, at some small work.', '低身在船边做些零活。')]); card('p-004', 'the boat by the far bank', [{**watch((4, 9), 'help')}, keep('moored')], again=1)
card('p-026', 'the boat by the near bank', [act('call', 'help', 'Shouts across the water to the boat in trouble.', '隔水朝遇险的船呼喊。', (16, 26), face='boat', aboard=True), act('stand', 'onlook', 'Watches the boat from the roof.', '站在船顶看着那条船。', (60, 80), face='boat', aboard=True), home('moored', 'Goes back to his place on the roof.', '回到船顶原处。', aboard=True), keep('moored')], again=3)
card('p-018', 'the boat by the near bank', [watch((3, 10), 'help'), keep('moored')], again=1); card('p-014', 'the boat by the near bank', [keep('moored', 'Stands on the moored boat.', '站在停泊的船上。')])
card('p-173', 'the moored boat across the river', [keep('family', 'Bends to some work in the open part of the boat.', '弯腰在船的敞口处做活。')]); card('p-184 p-186 p-187 p-188 p-191', 'the boat below the bridge', [keep('moored', 'Stands talking with the others at one end of the boat.', '和同伴在船的一端说话。')]); card('p-193 p-195', 'the boat below the bridge', [keep('moored', 'Works at the gear at one end of the boat.', '在船的一端收拾用具。')])

# how each stays put, and on what: world/checks/make_rest.mjs
RESTS = J('world/data/sections/bridge/rest.json') if os.path.exists(os.path.join(S, 'rest.json')) else {'rest': {}, 'easy': {}}
for i, c in cards.items():
    if i in RESTS['rest']: c['rest'] = RESTS['rest'][i]
    if i in RESTS['easy']: c['easy'] = RESTS['easy'][i]
for c in cards.values():
    if c['then'][0].get('because') in FIRM and not c['then'][0].get('for'): c['firm'] = True
have = {f['id'] for f in figures}; assert set(cards) == have, (have - set(cards), set(cards) - have)
out = {'about': 'What everyone in the bridge stretch does after the painted moment. Everything after t = 0 is an interpretation. Made by world/checks/make_behaviour.py: change it there. now: what the painting shows. then: the steps that follow, one after another; when they are done it goes on from step `again`. because: the grounds, in `because`. pace: against the pace of someone with no load. Times are seconds, places metres; [a, b] is a numbered draw between a and b.',
  'because': B, 'parts': PARTS, 'places': P, 'seats': [{'at': s[0], 'X': s[1], 'Z': s[2], 'face': s[3], 'high': s[4], 'table': list(s[5]), 'from': list(s[6]), 'en': SHOP[s[0]][0], 'zh': SHOP[s[0]][1]} for s in SEATS], 'cards': [cards[k] for k in sorted(cards)]}
json.dump(out, open(os.path.join(S, 'behaviour.json'), 'w'), ensure_ascii=False, indent=0, separators=(',', ':'))
print(f'behaviour.json: {len(cards)} cards, {len(B)} grounds, {len({c["group"] for c in cards.values()})} groups')
