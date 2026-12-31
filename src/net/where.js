// Where the rooms live. Empty means that playing with friends is switched off, and its button says so.
const env = import.meta.env || {}; export const ROOMS = env.VITE_ROOMS || ''; export const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
