/* What those people sit on whom the painter shows seated, or by a head and a back low enough for someone seated, while
   what bears them is hidden or left out. Plain and low: a board on four legs, or a block. Each stands in the place, in true
   metres, under the hips of its sitter at the painted moment (hips: where the underside of the hips is; foot: where the sitter
   stands). laid: where the sitter's feet are in the painter's layout, and how much larger he drew them there than they stand
   in the place; so the stool also has its place in the painting. When a sitter is moved, move the seat (try_rest.mjs, L4). */
import { V } from './craft.js';
const { add } = V;

/* who: hips [X, Y, Z], face in degrees, foot [X, Y, Z], laid [X, Y, Z, times], wide and deep in metres, on: shift of the seat from the hips [forward, to the left], how many degrees it is turned */
const SEATS = {
  '024': { hips: [221.14, .30, 30.20], face: -86, foot: [220.83, 0, 30.16], laid: [221.172, 0, 29.417, 1.343], name: ['Stool in the open eating shop', '敞开食店里的凳子'] },
  100: { hips: [209.76, .20, 19.31], face: 174, foot: [209.72, 0, 18.68], laid: [209.723, 0, 18.672, 1.467], wide: .36, deep: .26, name: ['Low stool behind the roof ridge', '屋脊后的矮凳'] },
  129: { hips: [206.38, 2.33, 12.77], face: 110, foot: [206.64, 1.97, 12.60], laid: [206.984, 1.28, 11.749, 1.026], wide: .32, deep: .24, name: ['Low stool under the big umbrella', '大伞下的矮凳'] },
  144: { hips: [205.22, .40, 26.86], face: -91, foot: [204.96, 0, 26.78], laid: [205.144, 0, 26.917, 1.128], name: ['Stool behind the drinks stand', '饮子摊后的凳子'] },
  155: { hips: [203.207, 2.91, 8.453], face: 129, foot: [203.283, 2.27, 8.328], laid: [203.059, 1.96, 8.664, 1.149], wide: .26, deep: .2, name: ['Stool at the back of the food stall', '食摊后面的凳子'] },
  159: { hips: [202.34, 2.41, 7.59], face: 5, foot: [202.35, 2.16, 7.90], laid: [202.104, 1.72, 8.478, 1.112], wide: .32, deep: .24, name: ['Low stool behind the round tray', '大圆盘后的矮凳'] },
  169: { hips: [201.70, 2.08, 7.99], face: 9, foot: [201.73, 1.88, 8.24], laid: [201.378, 1.12, 8.882, 1.19], wide: .24, deep: .24, on: [0, -.09], name: ['Low stool behind the mat awning', '席棚后的矮凳'] },
  170: { hips: [201.126, 2.27, 7.763], face: -77, foot: [200.917, 1.83, 7.587], laid: [200.496, 1, 8.641, 1.112], wide: .32, deep: .24, name: ['Stool behind the mat awning', '席棚后的凳子'] },
  177: { hips: [198.52, .21, 17.69], face: -2, foot: [198.49, 0, 17.89], laid: [198.487, 0, 17.888, 1.719], wide: .36, deep: .26, name: ['Low stool at the work board', '案板前的矮凳'] },
  183: { hips: [189.45, 1.00, -12.79], face: 1, foot: [189.46, .74, -12.43], laid: [197.115, 0, -11.863, .53], wide: .34, deep: .22, name: ['Low stool behind the counter', '柜台后的矮凳'] },
  213: { hips: [190.01, .475, 22.11], face: 62, foot: [190.18, 0, 21.97], laid: [190.023, 0, 21.801, 1.342], wide: .32, deep: .26, name: ['Stool at the wineshop table', '脚店桌边的凳子'] },
};
export const seatOf = id => 'bridge-p-' + id + '-seat';

export function build(c) {
  const start = (n, name, box) => { const t = c.begin(seatOf(n), 'object', { name, box }); t.sitter = 'bridge-p-' + n; return t; };
  for (const [n, q] of Object.entries(SEATS).sort()) {
    const [x, y] = c.P.toPainting(q.laid[0], q.laid[1], q.laid[2]), a = q.face * Math.PI / 180, f = [Math.sin(a), 0, Math.cos(a)], l = [f[2], 0, -f[0]], [go, by] = q.on || [0, 0], w = (q.wide || .36) / 2, d = (q.deep || .28) / 2, top = q.hips[1] + .005, floor = q.foot[1];
    const t = start(n, q.name, [Math.round(x - 40), Math.round(y - 70), Math.round(x + 40), Math.round(y)]); t.placed = true; c.metres = true; c.restOf = p => p.map((v, i) => q.laid[i] + (v - q.foot[i]) * q.laid[3]);
    const at = (i, j, Y) => { const p = add(q.hips, add(f.map(v => v * (i + go)), l.map(v => v * (j + by)))); return [p[0], Y, p[2]]; };
    c.as('it', q.name, 'seat-' + n, 'seat-' + n); c.block([at(-d, -w), at(-d, w), at(d, w), at(d, -w)], top - .04, top, { tone: 'plank', line: .014 });
    for (const i of [-1, 1]) for (const j of [-1, 1]) c.timber(at(i * (d - .03), j * (w - .03), floor - (floor > 1 ? .07 : 0)), at(i * (d - .04), j * (w - .04), top - .04), .04, .04, { ends: false, few: true, line: .012 });
    if (top - floor > .36) for (const j of [-1, 1]) c.timber(at(-d + .04, j * (w - .035), floor + .14), at(d - .04, j * (w - .035), floor + .14), .025, .03, { ends: false, few: true, line: .01 });
    if (n === '177') { c.as('board', ['Work board on two blocks', '两块垫木上的案板'], 'work-board', 'work-board-blocks'); c.block([at(.52, -.3), at(.52, .3), at(.8, .3), at(.8, -.3)], .24, .28, { tone: 'plank', line: .014 }); for (const f of c.part.faces) f.cut = true; for (const j of [-.24, .24]) c.block([at(.55, j - .04), at(.55, j + .04), at(.77, j + .04), at(.77, j - .04)], 0, .24, { tone: 'timber', line: .012, r: 'work-board-blocks' }); }
    for (const p of t.parts) p.kept = true;      // its place in the painting goes with it to the painter's map (built.js, put), so that it hides nothing there
    c.metres = false; c.restOf = null;
  }
  /* The table and the bench by the tall post on the far landing are painted, both of them. Their sitter rests on the landing's edge. */
  start('017', ['Table and bench by the tall post', '高杆旁的桌子和长凳'], [19300, 198, 19408, 268]); c.as('it', ['Table and bench by the tall post', '高杆旁的桌子和长凳'], 'goods', 'back'); c.table(19341, 257, 50, 27, 30, 16); c.table(19305, 265, 20, 19, 25, 10);
  for (const f of c.thing.parts[0].faces) f.cut = true;      // drawn so small that his brush, brought to true size, is a blur: it is worn in the painter's view only
}
