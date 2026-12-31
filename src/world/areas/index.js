import { HUB } from './hub.js'; import { WASH } from './wash.js';
export const AREAS = { hub: HUB, wash: WASH };
export const TOTAL = Object.values(AREAS).reduce((n, a) => n + a.chimes.length, 0);
