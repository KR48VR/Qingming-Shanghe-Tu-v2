/* Things that lie on the ground and need nothing drawn: the painting's own brushwork, laid on the ground, shows them.
   In the bridge stretch hardly a hand's breadth of ground is left between the people, and the river everywhere has to flow: there the surface is drawn by us, and the card says so. */
const OURS = { ground: { mark: 'reading', en: 'The surface you see as you walk or fly is drawn by us, in plain silk and dry ink.', zh: '行走或飞行时看到的地面，是我们用素绢和干笔补画的。' }, water: { mark: 'reading', en: 'The lines on the water that you see as you walk or fly are drawn by us, after the painter’s own.', zh: '行走或飞行时看到的水纹，是我们依照画家的水纹画的。' }, land: { mark: 'reading', en: 'Where the painter crowded the ground with people and things, the ground between them is plain silk, drawn by us.', zh: '画中挤满人和物的地方，其间的地面是我们用素绢补画的。' } };
export const of = name => ({
  name,
  draw() {},
  says(e) {
    const s = [];
    if (e.id === 'land') return [OURS.land]; const ours = e.kind === 'water' ? OURS.water : e.stretch === 'bridge' ? OURS.ground : null;
    if (ours && e.mark === 'seen') s.push({ mark: 'seen', en: 'Where it lies is traced from the painting.', zh: '位置依画面描出。' }, ours);
    else if (e.mark === 'seen') s.push({ mark: 'seen', en: 'Traced from the painting. Its surface is the painting’s own brushwork.', zh: '依画面描出。表面就是原画的笔墨。' });
    else s.push({ mark: e.mark, en: e.why, zh: e.why_zh, work: true });
    if (e.hidden && e.hidden.length) s.push({ mark: 'reading', en: 'Parts of its edge are hidden in the painting. There we joined the parts that are seen with a simple line.', zh: '边缘有几处在画中被挡住，我们用简单的线条把看得见的部分连起来。' });
    return s;
  },
});
