/* What each animal, and each thing that people carry or push, IS, in one sentence a teacher could read out. The card opens with it (src/card.js, `whole`), whatever
   was tapped. Read as `about` on the entry: { en, zh, mark, src, where }, src and where only together. At most 90 letters in English and 40 characters in Chinese.
   The kind of an animal is marked a reading where the count says it could be another. world/checks/try_people_cards.mjs holds every line to this.
   People have none: the first line of their card already speaks of the whole person. The big cart (bridge-v-04) is a built thing: its sentence belongs in kinds/about.js. */
const LIST = {
  'v-01': ['seen', 'A barrow with one great wheel on the far bank, pulled in front and pushed from behind.', '对岸的一辆独轮大车，前面有拉的，后面有推的。'],
  'v-02': ['seen', 'A closed sedan chair with a dark curved roof, carried on two poles by two bearers.', '一顶深色弧顶的轿子，四面遮起，由两人用两根轿杆抬着。'],
  'v-03': ['seen', 'A heavily loaded barrow with one great wheel, pulled in front and held from behind.', '一辆装得满满的独轮大车，前面有拉的，后面有扶把的。'],
  'a-02': ['reading', 'A small dark animal, taken for a donkey, that pulls the barrow on the far bank.', '一头深色的小牲口，看作驴，在对岸拉着独轮车。'],
  'a-03': ['reading', 'An animal loaded with pale sacks behind the bridge rail, taken for a donkey.', '桥栏后面一头驮着浅色布袋的牲口，看作驴。'],
  'a-04': ['seen', 'A donkey without a load beside a tree on the far bank, only faintly painted.', '对岸树旁一头没有驮货的驴，画得很淡。'],
  'a-05': ['seen', 'A horse with a rider in the crowd on the bridge; only its mane and bridle show.', '桥上人群中一匹有人骑的马，只露出鬃毛和笼头。'],
  'a-06': ['reading', 'A large brown horse, perhaps a mule, with a rider at the top of the bridge.', '桥顶上一匹有人骑的褐色大马，也可能是骡子。'],
  'a-07': ['seen', 'A small donkey on the bridge, with light rounded sacks on both sides.', '桥上的一头小驴，两侧驮着鼓鼓的浅色布袋。'],
  'a-08': ['seen', 'A donkey on the bridge with its head held low, most of its body behind its load.', '桥上一头低着头的驴，身子大半被驮的货遮住。'],
  'a-09': ['seen', 'A donkey with a long pale sack laid across its back, near the drinks stand.', '饮子摊附近的一头驴，背上横着一只浅色长布袋。'],
  'a-10': ['seen', 'A long-eared donkey carrying a rider on the slope of the bridge.', '桥坡上一头长耳朵的驴，背上骑着人。'],
  'a-11': ['seen', 'A donkey at the foot of the bridge, with a long pale sack laid across its back.', '桥脚下的一头驴，背上横着一只浅色长布袋。'],
  'a-12': ['reading', 'A brown horse, perhaps a mule, ridden along the street with a groom beside it.', '街上一匹有人骑的褐色马，也可能是骡子，旁边有随从。'],
  'a-13': ['reading', 'A brown animal, taken for a donkey, that pulls the big barrow by two long lines.', '一头褐色牲口，看作驴，用两条长绳拉着独轮大车。'],
  'a-14': ['seen', 'A pale horse, saddled but without a rider, tied close to the fence.', '一匹浅色的马，备着鞍，没有人骑，拴在栅栏近旁。'],
};
export const about = id => { const q = LIST[id.replace(/^bridge-/, '')]; return q ? { en: q[1], zh: q[2], mark: q[0], ...(q[3] ? { src: q[3], where: q[4] } : {}) } : null; };
