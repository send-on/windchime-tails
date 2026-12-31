// The gliding races: one course for each place. A course never changes and every run starts from the same spot, so two runs can always be compared.
// at: where the race post stands [x, z, facing]. go: the starting point. way: rings in order, [x, y, z, options].
// options: via (the path bends here, no ring) · r (size) · gust (a push) · blast [speed, lift] · note (step of the tune)
const spin = (cx, cz, a, r, y, o) => { const q = (a * Math.PI) / 180; return [cx + Math.sin(q) * r, y, cz + Math.cos(q) * r, o || {}]; };
export const COURSES = {
  hub: { name: 'The Morning Post', line: 'Every ring gets a letter. Down past the windmill, through the village, and out to the lighthouse.', hoop: 'post', at: [-5.5, 36, -2.6], go: [10, 28, -19],
    way: [[-4, 26, -13], [-17, 22, -12], [-32, 17.5, -5], [-35, 13.5, 10], [-20, 11.5, 11], [-1, 7.6, 9.4], [12, 8.6, 10.6], [27, 8.4, 8], [45, 7, 4], [57, 5.5, 20], [49, 7, 40], [32, 10.8, 51], [15, 6, 60], [-6, 5.4, 53], [-28, 7, 50], [-49, 11, 55], [-71, 15.5, 48], [-74, 20, 27], [-58, 24.5, 34]],
    tune: [1, 3, 5, 3, 6, 5, 8, 6, 5, 3, 5, 6, 8, 9, 8, 6, 5, 6, 8], gold: 28, silver: 34, bronze: 48 },
  wash: { name: 'Spin Cycle', line: 'Round and round the hill like a sock in a drum, then up on the steam to the clouds.', hoop: 'soap', at: [7.6, 40.5, -0.4], go: spin(0, -12, 62, 14, 36),
    way: [spin(0, -12, 0, 15, 34), spin(0, -12, -70, 17, 31), spin(0, -12, -140, 20, 27.5), spin(0, -12, -210, 23, 24), spin(0, -12, -280, 26, 20.5), spin(0, -12, -350, 29, 18.5), spin(0, -12, -415, 33, 18.5), [-34, 17, -24], [-38, 16, -46], [-20, 26, -64], [-38, 30, -76], [-57, 28, -62], [-60, 24.5, -44], [-60, 23, -22], [-48, 20, -3], [-30, 17, 18], [-8, 13, 34]],
    lifts: [[-38, -46, 9, 4, 26, 8.5], [-19, -64, 10, 6, 34, 8.5]], tune: [1, 3, 5, 8, 7, 5, 6, 8, 1, 5, 8, 10, 9, 8, 6, 5, 8], gold: 30, silver: 36, bronze: 50 },
  dog: { name: 'The Big Sneeze', line: 'Along the back, between the ears, and whatever you do, do not tickle the nose.', hoop: 'bone', at: [6, 66, 2.7], go: [-42, 21, -50],
    way: [[-22, 22, -57], [-2, 23.5, -49], [3, 23.5, -30], [-3, 23, -11], [3, 24, 6], [-1, 26.7, 24], [-6, 21.5, 40], [-5, 13.5, 57, { blast: [33, 10] }], [2, 25, 100], [28, 21, 107], [56, 17, 86], [67, 13.5, 54], [61, 12, 26], [52, 11, 5], [47, 13, -22], [24, 13.5, -58], [0, 15.5, -73], [-23, 14, -62], [-43, 18, -44]],
    tune: [1, 1, 3, 3, 5, 5, 6, 8, 12, 10, 8, 6, 5, 3, 5, 6, 3, 5, 8], gold: 33, silver: 40, bronze: 55 },
  tea: { name: 'Through the Handle', line: 'Small rings and steady paws. In at the handle, over the spout, between the cakes.', hoop: 'donut', at: [4.5, 53, 2.5], go: [0, 15, 45],
    way: [[-3, 14.5, 28, { r: 2 }], [-11, 15.5, 11, { r: 2 }], [-11.8, 16.2, -6, { r: 1.7 }], [-7, 18, -21, { r: 2 }], [6, 20, -25, { r: 2 }], [15, 21.5, -16, { via: 1 }], [11, 22.6, -5, { r: 1.8 }], [12, 18, 10, { r: 2 }], [26, 15.8, 12, { r: 2 }], [36, 16.3, -8, { r: 1.7 }], [43, 15.5, -27, { r: 2 }], [28, 15, -44, { r: 2 }], [6, 15.5, -52, { r: 2 }], [-16, 17, -60, { r: 2 }], [-37, 16, -55, { r: 2 }], [-46, 13.5, -34, { r: 2 }], [-50, 11.8, -12, { r: 2 }], [-45, 14, 10, { r: 2 }], [-43, 18.5, 32, { r: 2 }], [-22, 14, 40, { r: 2 }], [0, 13.2, 50, { r: 2 }]],
    tune: [1, 3, 5, 6, 8, 9, 8, 6, 5, 8, 6, 5, 3, 5, 6, 8, 9, 10, 9, 8], gold: 30, silver: 36, bronze: 52 },
  hollow: { name: 'Follow the Fireflies', line: 'Only the next ring is lit. Trust the fireflies, and leave a trail of light behind you.', hoop: 'leaf', dark: true, at: [5.7, 47.6, -0.9], go: [0, 9.5, 45],
    way: [[7, 10, 30], [18, 11, 14], [27, 12, -2], [36, 14, -18], [51, 16.5, -29], [58, 18, -44, { via: 1 }], [40, 18, -56], [20, 17, -58], [0, 16.5, -48], [-16, 15, -32], [-32, 13.5, -14], [-48, 17, -4], [-52, 25, -20], [-41, 32, -34], [-22, 28, -40], [-4, 22, -34], [16, 17, -14], [30, 15, 8], [34, 14.5, 32], [12, 10, 48]],
    lifts: [[-48, -8, 11, 4, 36, 9]], tune: [1, 3, 4, 5, 8, 7, 5, 4, 5, 3, 1, 5, 8, 11, 10, 8, 7, 5, 4, 8], gold: 32, silver: 39, bronze: 55 },
  hush: { name: 'The Long Lullaby', line: 'Up on the wind as high as it goes, and then down, down, down. Every ring hums the next note.', hoop: 'moon', at: [5.8, 55.6, -1.3], go: [0, 9, 50],
    way: [[9, 11, 36], [9, 14, 20], [2, 18, 4], [-2, 25, -10], [-16, 32, -14], [-32, 38, -22], [-34, 47, -42], [-16, 54, -60], [10, 57, -62], [34, 54, -48, { gust: 1 }], [54, 47, -20, { gust: 1 }], [60, 40, 12, { gust: 1 }], [46, 33, 42, { gust: 1 }], [16, 27, 60, { gust: 1 }], [-20, 22, 60, { gust: 1 }], [-48, 17.5, 38, { gust: 1 }], [-46, 13.5, 8, { gust: 1 }], [-26, 11, 0, { via: 1 }], [-13, 10.5, 20], [0, 9.5, 48]],
    lifts: [[0, -6, 9, 5, 30, 9], [-16, -14, 11, 8, 42, 9], [-34, -32, 13, 12, 56, 9]], tune: [5, 8, 7, 5, 6, 8, 10, 9, 8, 10, 9, 8, 7, 5, 6, 5, 3, 2, 1], gold: 33, silver: 40, bronze: 55 },
};
export const RACES = Object.keys(COURSES), MEDALS = ['gold', 'silver', 'bronze'];
export const medalOf = (id, t) => (!(t > 0) ? null : MEDALS.find((m) => t <= COURSES[id][m]) || 'done'), raceKey = (id, cat) => `race.${id}.${cat}`;
// The race of the day flies one of the six with a small twist, so that a day is not the same as the last time that island came round.
export const TWISTS = { plain: { name: '', line: '' }, small: { name: 'Small rings', line: 'The rings are smaller today.', r: 0.72 }, gusty: { name: 'Gusty', line: 'Every ring gives a big push today.', gust: 1 } };
export function twisted(C, k) { const T = TWISTS[k]; if (!T || k === 'plain') return C; return { ...C, way: C.way.map(([x, y, z, o = {}]) => (o.via ? [x, y, z, o] : [x, y, z, { ...o, r: (o.r || 2.4) * (T.r || 1), gust: o.gust || T.gust }])) }; }
