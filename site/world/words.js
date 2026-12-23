/* Every word on the page, in English and simplified Chinese. What each thing says when tapped is with its kind. */
export const words = {
  title: ['River Atlas in 3D · Along the River During the Qingming Festival', '清明上河图 · 立体长卷'],
  banner: ['A reconstruction in progress, not the painting.', '这是还在搭建中的复原，不是原画。'],
  back: ['Back to the painting', '回到原画'],
  loading: ['Unrolling the silk…', '正在展开绢本……'],
  failed: ['This device could not draw the 3D world. The painting itself is one tap away.', '这台设备无法显示立体画面。点一下即可回到原画。'],
  walk: ['Walk', '行走'], fly: ['Fly', '飞行'], soar: ['Soar', '翱翔'],
  ways: ['Ways of moving', '移动方式'],
  stretch: ['Go to a part of the scroll', '前往画卷的一段'],
  opening: ['The opening', '卷首'], river: ['The river', '汴河'], bridge: ['The bridge', '虹桥'], street: ['The street', '街市'], gate: ['The city gate', '城门'], city: ['The city', '城内'],
  painter: ['Painter’s view', '画家视角'], painterOff: ['Leave the painter’s view', '离开画家视角'],
  strength: ['The painting laid over', '叠上原画'],
  evidence: ['Evidence', '依据'],
  evidenceNote: ['Share of what is on screen', '当前画面中的比例'],
  time: ['Let time run', '让时间流动'], pause: ['Hold still', '让时间停住'],
  moment: ['Back to the painted moment', '回到画中的一刻'],
  atMoment: ['The painted moment', '画中的一刻'], after: ['{n} s after the painted moment', '画中一刻之后 {n} 秒'],
  help: ['How to move', '怎样移动'], close: ['Close', '关闭'],
  helpText: [
    'Touch: slide the round pad to move, drag the picture to look about, tap anything to ask what it is. Keyboard: W A S D or the arrow keys to move and turn, Q and E to sidestep, R and F to go up and down (or tilt your head when walking), T and G to tilt, Shift to hurry. 1, 2, 3 change how you move, P is the painter’s view, V the evidence, Enter asks about what is in the middle.',
    '触屏：滑动圆盘移动，拖动画面四处看，点一下任何东西可以问它是什么。键盘：W A S D 或方向键移动和转身，Q、E 向旁边移动，R、F 升降（行走时为抬头低头），T、G 俯仰，按住 Shift 加快。1、2、3 换移动方式，P 是画家视角，V 看依据，回车键询问画面正中的东西。'],
  pad: ['Move', '移动'], up: ['Up', '上升'], down: ['Down', '下降'],
  next: ['Next view', '下一处'], prev: ['Previous view', '上一处'],
  still: ['Your device asks for less movement, so the world is still. Step from view to view.', '您的设备要求减少动态效果，所以画面静止，请一处一处地看。'],
  stage: ['The world of the scroll in 3D. Use the keys to move; press Enter to ask what is in the middle of the view.', '画卷的立体世界。用键盘移动，按回车键询问画面正中的东西。'],
  detail: ['The painting’s own detail of this place', '原画中的这一处'],
  bare: ['Bare silk', '空白的绢'], bareSay: ['Beyond the edge of the painting. Nothing is known here, so nothing is shown but silk.', '已在画外。这里没有依据，所以只留一片素绢。'],
  hidden: ['In the painting something stands in front of this ground. It is shown as plain silk, carried on by the plainest line.', '原画中这块地面被别的东西挡住了，这里只用素绢补上。'],
  brush: ['This surface is the painting’s own brushwork, laid on the ground.', '这里的表面是原画的笔墨，铺在地面上。'],
  bank: ['The bank', '岸'],
  seen: ['Seen in the painting', '画中可见'], documented: ['Documented', '有文献记载'], reading: ['A reading', '一种解读'], uncertain: ['Uncertain', '尚不确定'], disagree: ['Scholars disagree', '学者看法不一'],
  stood: ['In the painting {thing} stands in front of this place.', '原画中，{thing}挡在这里。'],
  boat: ['a boat', '一条船'], people: ['a figure or a group of people', '人物'], person: ['a figure', '一个人'], animal: ['an animal', '牲口'], cart: ['a cart', '一辆车'], stall: ['a stall or awning', '摊棚'], umbrella: ['a big umbrella', '一把大伞'], goods: ['a load of goods', '货物'], plant: ['a shrub or reeds', '灌木或芦苇'], seal: ['a collector’s seal, printed on the silk,', '钤在绢上的收藏印'], other: ['something else', '别的东西'],
};
export let lang = 'en';
export const setLang = l => { lang = l === 'zh' ? 'zh' : 'en'; };
export const t = k => { if (!words[k]) throw new Error('no words for ' + k); return words[k][lang === 'zh' ? 1 : 0]; };
