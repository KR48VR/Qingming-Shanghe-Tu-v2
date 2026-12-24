"""The first sentence of the cards of the ground, the river, the walls and the trees: written here, kept as `about` in world/data/ground.json.
    python3 world/checks/write_about.py        world/checks/try_ground_about.mjs holds them to their lengths, their marks and their sources"""
import json, os, re
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'ground.json')
BANK = lambda en, zh, mark='reading': (mark, en, zh)
SAY = {
 'land': ('seen', 'This is open ground: the painter left it bare, and so do we.', '这是空地：画家没有在上面画什么，我们也照样留空。'),
 'river-water-1': ('documented', 'This is the Bian river, which carried the grain of the south-east to the capital.', '这是汴河，东南的粮食经这条河运进京城。', 'dongjing-meng-hua-lu', 'chapter 1, on rivers (河道): image 10, left page'),
 'opening-water-1': ('seen', 'This is a small stream in the country, which runs on past the end of the scroll.', '这是乡间的一条小溪，一直流出画卷之外。'),
 'gate-water-1': ('seen', 'This is the moat before the city gate, with a bridge to carry the road over it.', '这是城门前的护城河，道路从桥上跨过去。'),
 'bridge-bank-1': BANK('This is the far bank beyond the bridge, where moored boats hide the edge of the land.', '这是桥那边的对岸，岸线被停泊的船挡住了。'),
 'bridge-bank-2': BANK('This is the foot of the timber quay, hidden in the painting by the great boat and crew.', '这是木岸的脚下，画中被大船和船工挡住了。'),
 'bridge-bank-3': BANK('This is a quay faced with timber, where the far bank passes under the bridge.', '这是对岸从桥下经过的一段，岸边用木料护着。', 'seen'),
 'bridge-bank-4': BANK('This is the bank behind the bridge, which its deck and its crowd hide in the painting.', '这是桥背后的河岸，画中被桥面和人群挡住了。'),
 'bridge-bank-5': BANK('This is the far bank before the tavern, a slope of bare earth down to the water.', '这是酒家前的对岸，光秃的土坡一直斜到水边。', 'seen'),
 'bridge-bank-6': BANK('This is a stretch of the far bank that a moored boat hides in the painting.', '这是对岸的一段，画中被停泊的船挡住了。'),
 'bridge-bank-7': BANK('This is the far bank of the river, where the edge of the land shows between the boats.', '这是河的对岸，在船与船之间露出了岸边。', 'seen'),
 'bridge-bank-8': BANK('This is the bank behind the long moored boat; its earth shows above the roof.', '这是长船背后的河岸，船顶上方露出了岸上的土。'),
 'bridge-bank-9': BANK('This is the near bank under the old willow, where boats lie close alongside.', '这是老柳树下的近岸，船只紧靠着岸边停泊。'),
 'bridge-bank-10': BANK('This is the near bank at the foot of the bridge, hidden by stalls and people.', '这是桥头的近岸，画中被摊棚和行人挡住了。'),
 'bridge-bank-11': BANK('This is the bank under the way up to the bridge, which nobody can see in the painting.', '这是上桥坡道底下的河岸，画中看不到。'),
 'bridge-bank-12': BANK('This is the near bank behind the umbrella and the mat roofs, with a boat moored to it.', '这是大伞和席棚后面的近岸，旁边停着一条船。'),
 'bridge-bank-13': BANK('This is the near bank beside the market, where the ground ends at the river.', '这是市集旁边的近岸，地面到河边为止。', 'seen'),
 'bridge-bank-14': BANK('This is the near bank behind the wine shop, hidden by its tall frame of poles.', '这是酒店背后的近岸，画中被高高的木架挡住了。'),
 'bridge-road-1': ('seen', 'This is the street that leads away from the bridge on the far side of the river.', '这是河对岸从桥头通出去的街道。'),
 'bridge-path-1': ('reading', 'This is a lane behind the riverside stalls; people sit and walk there.', '这是岸边摊棚后面的小路，有人坐着，有人走过。'),
 'bridge-path-2': ('seen', 'This is a small yard of bare earth under the old willow.', '这是老柳树下的一小块泥土院子。'),
 'bridge-square-1': ('seen', 'This is the open ground at the foot of the bridge, full of stalls and passers-by.', '这是桥头的空场，摆满了摊子，行人来来往往。'),
 'bridge-wall-1': ('seen', 'This is the plain wall of a courtyard on the far bank, near the leaning willow.', '这是对岸一处院子的素面墙，离那棵斜柳不远。'),
 'bridge-wall-2': ('seen', 'This is a fence made of matting.', '这是用席子围成的篱笆。'),
 'bridge-wall-3': ('reading', 'This is a yard wall with a cap of tiles; the painting shows its top but not its foot.', '这是顶上盖瓦的院墙，画中看得到墙顶，看不到墙脚。'),
 'bridge-wall-4': ('reading', 'This is a woven fence beside the wine shop, cut off by the lower edge of the painting.', '这是酒店旁边编成的栅栏，下部被画的底边截断了。'),
 'bridge-tree-1': ('seen', 'This is a leaning willow on the far bank, its foot near the water, its twigs still thin.', '这是对岸一棵斜着长的柳树，树根靠近水边，枝条细细的。'),
 'bridge-tree-2': ('seen', 'This is an old willow on the far bank, with a rough, hollow trunk and fans of thin twigs.', '这是对岸的一棵老柳，树干粗糙凹陷，细枝散开如扇。'),
 'bridge-tree-3': ('reading', 'This is a great old willow with a broken head, and thin young branches rising from it.', '这是一棵断了头的大老柳，断处又长出细细的新枝。'),
 'bridge-tree-5': ('seen', 'This is a tree beside the far-bank street; the top edge of the painting cuts it off.', '这是对岸街边的一棵树，上部被画的顶边截断了。'),
 'bridge-tree-6': ('seen', 'This is an old trunk by the far-bank street, cut off by the top edge of the painting.', '这是对岸街边的一截老树干，被画的顶边截断了。'),
 'bridge-tree-7': ('seen', 'This is the second of two old trunks side by side near the street on the far bank.', '这是对岸街边并排两截老树干中的第二截。'),
 'bridge-tree-8': ('reading', 'This is a willow behind the crowd: its twigs show over their heads, its trunk is hidden.', '这是人群后面的柳树，枝条露在头顶上，树干被挡住。'),
 'bridge-tree-9': ('seen', 'This is a small dark willow on the far bank, close beside the leaning one.', '这是对岸一棵颜色较深的小柳树，紧挨着那棵斜柳。'),
}
KIND = {'field': ('seen', 'This is farmland outside the city, painted as open fields.', '这是城外的农田，画中是一片片开阔的田地。'),
        'ditch': ('reading', 'This is a ditch beside the street, lined with planks; no waves are drawn in it.', '这是街边的水沟，两边用木板护着，里面没有画水波。')}
lines = open(P, encoding='utf-8').read().split('\n'); done = set()
for k, line in enumerate(lines):
    if not line.startswith('{"id":'): continue
    tail = ',' if line.endswith(',') else ''; e = json.loads(line[:-1] if tail else line); e.pop('about', None)
    q = SAY.get(e['id']) or (KIND['field'] if e['kind'] == 'field' else KIND['ditch'] if e['id'].startswith('street-water') else None)
    if not q: continue
    e['about'] = {'en': q[1], 'zh': q[2], 'mark': q[0], **({'src': q[3], 'where': q[4]} if len(q) > 3 else {})}; done.add(e['id'])
    old = line[:-1] if tail else line; old = re.sub(r',"about":\{[^{}]*\}', '', old)
    lines[k] = old[:-1] + ',"about":' + json.dumps(e['about'], ensure_ascii=False, separators=(',', ':')) + '}' + tail
assert not set(SAY) - done, set(SAY) - done
s = '\n'.join(lines); json.loads(s); open(P, 'w', encoding='utf-8').write(s); print(len(done), 'sentences written')
