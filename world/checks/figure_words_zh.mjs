/* The Chinese beside the English of figures.json, each sentence written once. Simplified characters, plain words, the same
   meaning, nothing added. Written by an AI assistant; no native reader has checked it. make_figures.mjs puts it in. */
const NEAR = '画在此人近旁，但并没有谁拿着：', NEAR_EN = 'painted near this person but held by no one: ';
export const WHY = {
  'Nothing read so far tells it; the plainest form that joins what is seen.': '目前读过的资料都没有说明；取能与可见部分相接的最朴素的样式。',
  'A hidden hand is made like a seen one.': '看不见的手，照看得见的手来做。',
  'The far cheek is the near one turned over.': '另一侧的脸颊，是把近的这一侧翻转过去做成的。',
  'The painter shows this person from behind or hidden; the face is a plain one, made in his manner.': '画家画的是此人的背面，或者此人被遮住了；这张脸是照画家的手法做的一张普通的脸。',
  'Carried over from the side the painter shows, on the ordinary build of the animal.': '依照这种牲畜平常的体形，从画家画出的一侧推到另一侧。',
  'Marked doubtful in the count: not built until someone decides.': '清点时标为拿不准：有人作出决定之前不做。',
  'Its far side is carried round from the side that is painted.': '另一侧是从画出的一侧顺着延续过去的。',
  'drawn once, with the sedan chair (bridge-v-02), which both bearers share': '两名轿夫共抬一顶轿子（bridge-v-02），轿杆随轿子只画一次',
  'made with the bridge, from which it hangs': '它挂在桥上，随桥一起做',
  'Looked at again at six times its size: the pole lies in the ropes of a load that stands on the ground, his arm is laid over it, and no pole shows beyond his body. It is set down beside him, not carried (bridge-o-34).': '放大六倍再看：杆子搁在地上一担货物的绳子里，他的手臂搭在上面，身体另一边看不到杆子。这担货是放在他身旁的，并没有挑着（bridge-o-34）。',
  [NEAR_EN + 'pole end meets the figure under the chin; not clear that a hand holds it']: NEAR + '杆子的一头碰到此人下巴底下；看不清有没有手握着它',
  [NEAR_EN + 'tall twisted stem hung with leaf-shaped wares; it ends right behind and above this head, hands not seen']: NEAR + '一根高高的、扭曲的杆子，挂着叶子形状的货品；杆子的末端正好在此人头的后上方，看不见手',
  [NEAR_EN + "upright staff by the basket, perhaps the porter's prop"]: NEAR + '篮筐旁竖着一根棍子，也许是脚夫用来支撑担子的',
  [NEAR_EN + 'short rod slanting into the back of the belt; a small bent shape beside it may be a hand or the tied belt end']: NEAR + '一根短棍斜插在腰带背后；旁边一个弯弯的小形状，可能是手，也可能是腰带打结后的末端',
  [NEAR_EN + 'trace running down to the harnessed donkey in front, passes before his legs']: NEAR + '一条拉车的绳套，向下连到前面套着的驴，从他腿前经过',
  [NEAR_EN + 'second trace to the same donkey, from the barrow']: NEAR + '第二条拉车的绳套，从独轮车连到同一头驴',
  [NEAR_EN + 'wide shallow tray on the ground in front']: NEAR + '前面地上放着一只又宽又浅的托盘',
};
/* what the count says is seen of each animal and vehicle: the English is census.json's */
export const SEEN = {
  'small dark animal; could be a mule': '一头深色的小牲口；也可能是骡子',
  'back, sacks and hanging tail show behind the bridge rail; head and legs hidden': '桥栏后面露出背、驮袋和垂下的尾巴；头和腿被遮住',
  'slim legs and long face; faint': '细腿、长脸；画迹很淡',
  'mane and bridle seen; the body is hidden by the crowd': '看得见鬃毛和笼头；身体被人群遮住',
  'large brown body, dark mane and tail; could be a mule': '褐色的身体很大，鬃毛和尾巴颜色深；也可能是骡子',
  'small dark body, thin legs, head lowered': '深色的小身体，细腿，低着头',
  'dark head held low; most of the body is behind the load': '深色的头低垂着；身体大半在驮的货物后面',
  'long ears just above the sack; brown body with a breeching strap': '长耳朵刚好露在袋子上面；身体褐色，臀后有一条后鞧带',
  'long ears, short legs': '长耳朵，短腿',
  'long ears, dark mane': '长耳朵，深色鬃毛',
  'dark mane and lowered head left, brown body, dark thin legs; mostly behind the rider and groom; could be a mule': '左边是深色鬃毛和低下的头，身体褐色，腿细而深色；大半在骑者和牵马人后面；也可能是骡子',
  'brown body, collar, thin legs; the head is worn; could be a mule': '身体褐色，戴着套具，腿细；头部的画面已经磨损；也可能是骡子',
  'pale body, dark mane and tail, saddle cloth': '身体浅色，鬃毛和尾巴深色，有鞍褥',
  'dark curved roof, closed sides; nobody is seen inside': '深色的弧形顶，四周封闭；里面看不到人',
  'one large spoked wheel seen; covered or slatted load': '看得见一只有辐条的大轮子；货物盖着，或用条板围着',
  'one large spoked wheel in the middle; large basketwork and rope-bound load on both sides of the wheel': '中间一只有辐条的大轮子；轮子两侧都是大件货物，有编筐，用绳子捆着',
};
export function putChinese(out, census) {
  const missing = new Set(), why = o => { if (Array.isArray(o)) return o.forEach(why); if (!o || typeof o !== 'object') return; if (typeof o.why === 'string') { if (WHY[o.why]) o.why_zh = WHY[o.why]; else missing.add(o.why); } Object.values(o).forEach(why); }; why(out);
  const byId = new Map(census.entries.map(e => [e.id, e])); for (const r of [...out.figures, ...out.things]) { if (r.kind === 'person') continue; const c = byId.get(r.id), en = r.kind === 'thing' ? (c.wheels === 'none' ? '' : c.wheels + '; ') + c.load : c.seen; if (SEEN[en]) r.seen_zh = SEEN[en]; else missing.add(en); }
  if (missing.size) throw new Error('no Chinese for: ' + [...missing].join(' | ')); return out;
}
