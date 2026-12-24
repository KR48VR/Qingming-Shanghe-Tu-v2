/* The kinds of thing in the world, one file each. To add one: write a file here that exports

     draw(entry, { P, pen, draws })   put it in place with pen.face and pen.ink, in world metres. P is painter.js,
                                      `draws()` gives this entry's own numbered chance draws, the same every time.
     says(entry)                      what a visitor is told on tapping it: a list of { mark, en, zh, part? }
     name                             the plain name used when an entry has none of its own: { en, zh }
     walls(entry, P)   (optional)     the outline on the ground, [[X, Z], ...], that a walker cannot enter
     deck(entry, P)    (optional)     a surface to walk on above the ground: see bridge.js

   and add it to the list below. An entry is one item of world/data/ground.json. */
import * as shade from '../shade.js';
import * as building from './building.js';
import * as tree from './tree.js';
import * as wall from './wall.js';
import * as bridge from './bridge.js';
import * as flat from './flat.js';
import * as built from './built.js';
import * as figure from './figure.js';               // people and animals: not from ground.json, see figure.js
import * as doubtful from './doubtful.js';           // what the count could not make out: flat cut-outs of the painting

export const kinds = {
  building, tree, wall, bridge, built, figure, doubtful, shade,
  bank: flat.of({ en: 'The water’s edge', zh: '水边' }), water: flat.of({ en: 'Water', zh: '水面' }), land: flat.of({ en: 'Open ground', zh: '空地' }),
  road: flat.of({ en: 'Road', zh: '道路' }), path: flat.of({ en: 'Path', zh: '小路' }), square: flat.of({ en: 'Open square', zh: '空场' }), field: flat.of({ en: 'Field', zh: '田地' }),
};
