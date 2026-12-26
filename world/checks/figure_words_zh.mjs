/* The Chinese beside the English of figures.json, each sentence written once. Simplified characters, plain words, the same
   meaning, nothing added. Written by an AI assistant; no native reader has checked it. make_figures.mjs puts it in. */
const NEAR = '画在此人近旁，但并没有谁拿着：', NEAR_EN = 'painted near this person but held by no one: ';
export const WHY = {
  'Nothing read so far tells it; the plainest form that joins what is seen.': '目前读过的资料都没有说明；取能与可见部分相接的最朴素的样式。',
  'A hidden hand is made like a seen one.': '看不见的手，照看得见的手来做。',
  'What the painter does not show of the face is made to match what he shows.': '脸上画家没有画出的部分，照着画出的部分补成。',
  'A pale patch shows where the face would be, and nothing of a face can be told in it; this one is a plain one, made in the painter’s manner.': '脸的位置只有一块浅色，看不出五官；这张脸是照画家的手法做的一张普通的脸。',
  'Whether a face shows beside the hair cannot be told; this one is a plain one, made in the painter’s manner.': '头发旁边是不是一张脸，看不清；这张脸是照画家的手法做的一张普通的脸。',
  'Only a short dark stroke shows at the hand; whether it is a stick cannot be told.': '手边只有一道短短的深色笔画，看不清是不是棍子。',
  'The end of the pole is hidden there; whose basket it is cannot be told.': '杆子的那一头被挡住了；这只筐是谁的，看不出。',
  'A round ribbed thing with a tassel shows at the hand; whether it is a fan cannot be told.': '手边是一件带穗的圆形有棱之物；是不是扇子，看不出。',
  'A tall brown shape stands up behind the shoulders; whether it is a load cannot be told.': '肩后竖着一件高高的褐色东西；是不是货物，看不出。',
  'A slatted or striped thing slopes down there; how it is carried, and by whom, cannot be told.': '那里有一件带条纹的东西斜着；怎样携带、由谁携带，看不出。',
  'Left of the big wheel, under the shafts, a smaller curved line shows; whether it is a second wheel cannot be told.': '大轮子左边、车把下面有一道较小的弧线；是不是第二只轮子，看不出。',
  'The painter shows this person from behind or hidden; the face is a plain one, made in his manner.': '画家画的是此人的背面，或者此人被遮住了；这张脸是照画家的手法做的一张普通的脸。',
  'Carried over from the side the painter shows, on the ordinary build of the animal.': '依照这种牲畜平常的体形，从画家画出的一侧推到另一侧。',
  'Marked doubtful in the count: not built until someone decides.': '清点时标为拿不准：有人作出决定之前不做。',
  'Its far side is carried round from the side that is painted.': '另一侧是从画出的一侧顺着延续过去的。',
  'drawn once, with the sedan chair (bridge-v-02), which both bearers share': '两名轿夫共抬一顶轿子（bridge-v-02），轿杆随轿子只画一次',
  'made with the bridge, from which it hangs': '它挂在桥上，随桥一起做',
  'Looked at again at six times its size: the pole lies in the ropes of a load that stands on the ground, his arm is laid over it, and no pole shows beyond his body. It is set down beside him, not carried (bridge-o-34).': '放大六倍再看：杆子搁在地上一担货物的绳子里，他的手臂搭在上面，身体另一边看不到杆子。这担货是放在他身旁的，并没有挑着（bridge-o-34）。',
  [NEAR_EN + 'pole end meets the figure under the chin; not clear that a hand holds it']: NEAR + '杆子的一头碰到此人下巴底下；看不清有没有手握着它',
  [NEAR_EN + 'tall twisted stem hung with leaf-shaped wares; it ends right behind and above this head, hands not seen']: NEAR + '一根高高的、扭曲的杆子，挂着叶子形状的货品；杆子的末端正好在此人头的后上方，看不见手',
  [NEAR_EN + "upright staff by the basket, perhaps the porter's prop"]: NEAR + '筐旁竖着一根棍子，也许是脚夫用来支撑担子的',
  [NEAR_EN + 'short rod slanting into the back of the belt; a small bent shape beside it may be a hand or the tied belt end']: NEAR + '一根短棍斜插在腰带背后；旁边一个弯弯的小形状，可能是手，也可能是腰带打结后的末端',
  [NEAR_EN + 'trace running down to the harnessed donkey in front, passes before his legs']: NEAR + '一条拉车的绳套，向下连到前面套着的驴，从他腿前经过',
  [NEAR_EN + 'second trace to the same donkey, from the barrow']: NEAR + '第二条拉车的绳套，从独轮车连到同一头驴',
  [NEAR_EN + 'wide shallow tray on the ground in front']: NEAR + '前面地上放着一只又宽又浅的托盘',
};
/* what the count says is seen of each vehicle: the English is census.json's. (Of the animals the count itself has the Chinese.) */
export const SEEN = {
  'dark curved roof, closed sides; nobody is seen inside': '深色的弧形顶，四周封闭；里面看不到人',
  'one large wheel seen; covered or slatted load': '看得见一只大轮子；货物盖着，或用条板围着',
  'one large spoked wheel in the middle; large basketwork and rope-bound load on both sides of the wheel': '中间一只有辐条的大轮子；轮子两侧都是大件货物，有编筐，用绳子捆着',
};
export function putChinese(out, census) {
  const missing = new Set(), why = o => { if (Array.isArray(o)) return o.forEach(why); if (!o || typeof o !== 'object') return; if (typeof o.why === 'string') { if (WHY[o.why]) o.why_zh = WHY[o.why]; else missing.add(o.why); } Object.values(o).forEach(why); }; why(out);
  const byId = new Map(census.entries.map(e => [e.id, e])); for (const r of [...out.figures, ...out.things]) { const c = byId.get(r.id); if (r.kind === 'animal') { if (!c.use_zh || !c.seen_zh) missing.add(r.id + ': ' + c.use + '; ' + c.seen); continue; } if (r.kind !== 'thing') continue; const en = (c.wheels === 'none' ? '' : c.wheels + '; ') + c.load; if (SEEN[en]) r.seen_zh = SEEN[en]; else missing.add(en); }
  if (missing.size) throw new Error('no Chinese for: ' + [...missing].join(' | ')); return out;
}
