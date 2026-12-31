// The three cats: how each one moves, what each one learns, and how levels are earned.
export const ORDER = ['bowser', 'reggie', 'freya'];
export const CATS = {
  bowser: { name: 'Bowser', color: 0xf2a04c, tag: 'The strong one', line: 'Runs head first at everything. Crates, rocks and grumps fly.', run: 8.3, jump: 1, hearts: 4, voice: 1, special: 'Big Bunt', how: 'A head-first charge that smashes what is in the way',
    learn: { 2: ['Rock Breaker', 'Big Bunt smashes cracked rocks', 'rock'], 4: ['Quake Paw', 'The slam shakes the ground all around and sets heavy drums ringing', 'quake'], 6: ['Moon Bounce', 'Jump right after a slam to fly sky high', 'moon'], 8: ['Long Charge', 'Keep holding to charge on and on, even over water', 'charge'] } },
  reggie: { name: 'Reggie', color: 0xd9c8b4, tag: 'The fluffy one', line: 'Puffs up and floats like a dandelion. Hard to hurt, easy to hug.', run: 7.8, jump: 1.02, hearts: 5, voice: 0.84, special: 'Fluff Up', how: 'Puff up and float. Hold it in the air to drift',
    learn: { 2: ['Big Float', 'Floats twice as long', 'float'], 4: ['Warm Purr', 'Fluff up on the ground to purr: heals, and wakes sleeping buds', 'purr'], 6: ['Cloud Step', 'Jump once more out of a float', 'step'], 8: ['Fluff Shield', 'While puffed up, everything bounces off', 'shield'] } },
  freya: { name: 'Freya', color: 0xb9c3cf, tag: 'The quick one', line: 'Here, there, up on the roof already. Darts faster than you can blink.', run: 9.3, jump: 1, hearts: 3, voice: 1.28, special: 'Dart', how: 'A lightning dash that slips through trouble',
    learn: { 2: ['Air Dart', 'Dart once in the air', 'air'], 4: ['Double Jump', 'Jump again in mid-air', 'double'], 6: ['Wall Runner', 'Scramble up any wall for a moment', 'wall'], 8: ['Triple Dart', 'Three darts before touching the ground', 'three'] } },
};
export const XP = [0, 0, 45, 120, 230, 370, 540, 750, 1000, 1300, 1650]; // total needed for each level
export const MAXL = 10;
export const levelOf = (xp) => { let l = 1; while (l < MAXL && xp >= XP[l + 1]) l++; return l; };
export function abilities(id, level) { const o = {}; for (const l in CATS[id].learn) if (level >= +l) o[CATS[id].learn[l][2]] = true; return o; }
// everything that decides how a cat moves right now, from its level, what it wears and what it has eaten
export function stats(id, level, wear = [], buffs = {}) {
  const c = CATS[id], s = { run: c.run, jump: c.jump, hearts: c.hearts + (level >= 3 ? 1 : 0) + (level >= 7 ? 1 : 0), glide: 0.9, glideV: 4.6, float: id === 'reggie' ? (level >= 2 ? 4.4 : 2.2) : 0, magnet: 1.3, xp: 1, luck: 1, power: 1 + (level >= 5 ? 0.5 : 0) + (level >= 9 ? 0.5 : 0), swim: 4.4, light: 0, sense: 0, grip: 1, soft: 0, thorns: 0, regen: 0, ab: abilities(id, level) };
  s.run += level * 0.05; for (const g of wear) if (g?.fx) for (const k in g.fx) { if (typeof s[k] === 'number') s[k] += g.fx[k]; else s[k] = g.fx[k]; } if (buffs.zoom > 0) { s.run *= 1.28; s.jump *= 1.09; } if (buffs.feather > 0) { s.glide = 99; s.glideV = 1.4; } if (buffs.glow > 0) s.light = Math.max(s.light, 9); return s;
}
