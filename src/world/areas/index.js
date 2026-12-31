import { HUB } from './hub.js'; import { WASH } from './wash.js'; import { DOG } from './dog.js';
export const AREAS = { hub: HUB, wash: WASH, dog: DOG };
export const TOTAL = Object.values(AREAS).reduce((n, a) => n + a.chimes.length, 0);
