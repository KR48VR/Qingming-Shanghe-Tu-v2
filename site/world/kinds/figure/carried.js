/* Things of the count that a person holds or carries. They are made with that person (things.js), so that they go where the
   person goes; the fixed copies made in goods.js and boats.js are not drawn as well. The two ropes at the bridge (o-13,
   o-14) stay with the bridge. */
export const carried = new Set(['bridge-o-01', 'bridge-o-12', 'bridge-o-15', 'bridge-o-17', 'bridge-o-18', 'bridge-o-19', 'bridge-o-29', 'bridge-o-31', 'bridge-o-32', 'bridge-o-34', 'bridge-o-36', 'bridge-o-39',
  'bridge-b-03/pole-1', 'bridge-b-03/pole-2', 'bridge-b-03/pole-3', 'bridge-b-03/pole-4']);
export const isCarried = id => carried.has(id) || carried.has(id.split('/')[0]);
