import { HUB } from './hub.js'; import { WASH } from './wash.js'; import { DOG } from './dog.js'; import { TEA } from './tea.js'; import { HOLLOW } from './hollow.js'; import { HUSH } from './hush.js';
export const AREAS = { hub: HUB, wash: WASH, dog: DOG, tea: TEA, hollow: HOLLOW, hush: HUSH };
export const TOTAL = Object.values(AREAS).reduce((n, a) => n + a.chimes.length, 0);
