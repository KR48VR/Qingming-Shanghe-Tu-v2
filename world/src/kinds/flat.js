/* Things that lie on the ground and need nothing drawn: the painting's own brushwork, laid on the ground, shows them. */
export const of = name => ({
  name,
  draw() {},
  says(e) {
    const s = [];
    if (e.mark === 'seen') s.push({ mark: 'seen', en: 'Traced from the painting. Its surface is the painting’s own brushwork.', zh: '依画面描出，表面就是原画的笔墨。' });
    else s.push({ mark: e.mark, en: e.why, zh: e.why_zh });
    if (e.hidden && e.hidden.length) s.push({ mark: 'reading', en: 'Parts of its edge are hidden in the painting. There it is carried on by the plainest line.', zh: '边缘有几处在画中被挡住，这里按最简单的线条补接。' });
    return s;
  },
});
