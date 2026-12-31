// What fits in the backpack, and what a cat can wear.
export const ITEMS = {
  snack: { name: 'Salmon Snack', icon: '🐟', tip: 'Fills 2 hearts', cost: 12, use: 'heal', n: 2 },
  milk: { name: 'Warm Milk', icon: '🥛', tip: 'Fills every heart', cost: 28, use: 'heal', n: 99 },
  catnip: { name: 'Catnip Tea', icon: '🌿', tip: 'Run faster and jump higher for 15 seconds', cost: 20, use: 'buff', buff: 'zoom', t: 15 },
  puff: { name: 'Dandelion Puff', icon: '🌼', tip: 'Glide as long as you like for 25 seconds', cost: 24, use: 'buff', buff: 'feather', t: 25 },
  jar: { name: 'Firefly Jar', icon: '✨', tip: 'Lights the dark and shows secrets for 60 seconds', cost: 18, use: 'buff', buff: 'glow', t: 60 },
  yarn: { name: 'Bouncy Yarn', icon: '🧶', tip: 'Throw it. Creatures nearby forget about you and get bonked', cost: 10, use: 'throw' },
  charm: { name: 'Bubble Charm', icon: '🫧', tip: 'Works by itself: catches you once when you fall', cost: 22, use: 'auto' },
  bell: { name: 'Homing Bell', icon: '🔔', tip: 'Rings you back to the start of the area', cost: 8, use: 'home' },
};
export const SLOTS = ['head', 'neck', 'back', 'paws'], SLOTN = { head: 'Head', neck: 'Neck', back: 'Back', paws: 'Paws' };
export const GEAR = {
  straw: { slot: 'head', name: 'Straw Hat', tip: 'Biscuits come to you from further away', fx: { magnet: 2.2 }, cost: 40 },
  acorn: { slot: 'head', name: 'Acorn Cap', tip: 'One more heart', fx: { hearts: 1 }, cost: 60 },
  miner: { slot: 'head', name: 'Lantern Helmet', tip: 'Lights up dark places', fx: { light: 8 } },
  flower: { slot: 'head', name: 'Flower Crown', tip: 'Hearts grow back slowly', fx: { regen: 1 } },
  paper: { slot: 'head', name: 'Paper Crown', tip: 'Learn a quarter faster', fx: { xp: 0.25 }, cost: 120 },
  scarf: { slot: 'neck', name: 'Red Scarf', tip: 'Glide a little longer', fx: { glide: 0.8 } },
  bow: { slot: 'neck', name: 'Lucky Bow', tip: 'Twice the biscuits from creatures', fx: { luck: 1 }, cost: 80 },
  sense: { slot: 'neck', name: 'Whisper Bell', tip: 'Rings when something hidden is near', fx: { sense: 1 } },
  moon: { slot: 'neck', name: 'Moon Pendant', tip: 'A heart, and a longer glide', fx: { hearts: 1, glide: 0.8 } },
  pack: { slot: 'back', name: 'Little Backpack', tip: 'Carries your things. Looks very good', fx: {} },
  leaf: { slot: 'back', name: 'Leaf Cape', tip: 'Glide far and slow', fx: { glide: 2, glideV: -2.2 } },
  wings: { slot: 'back', name: 'Paper Wings', tip: 'Jump higher and glide longer', fx: { jump: 0.07, glide: 1.2, glideV: -1.4 } },
  jelly: { slot: 'back', name: 'Jelly Float', tip: 'Swim nearly twice as fast', fx: { swim: 3.6 }, cost: 70 },
  boots: { slot: 'paws', name: 'Rain Boots', tip: 'Never slip, and hot tea is only warm', fx: { grip: 1.5, soft: 1 } },
  springs: { slot: 'paws', name: 'Spring Socks', tip: 'Every jump goes higher', fx: { jump: 0.1 }, cost: 150 },
  mitts: { slot: 'paws', name: 'Knit Mittens', tip: 'Climb faster and hit harder', fx: { power: 0.5, grip: 1.2 } },
  runners: { slot: 'paws', name: 'Red Runners', tip: 'Run faster', fx: { run: 1.1 }, cost: 100 },
};
export const SHOP = { items: ['snack', 'milk', 'yarn', 'charm', 'catnip', 'puff', 'jar', 'bell'], gear: ['straw', 'acorn', 'jelly', 'bow', 'runners', 'paper', 'springs'] };
export const STACK = 5;
