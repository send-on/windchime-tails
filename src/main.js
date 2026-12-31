import './fake.js';
import './net/backup.js'; // first: it also stands in for blocked storage
import '@fontsource/cherry-bomb-one/400.css'; import '@fontsource-variable/figtree'; import './ui/style.css';
import { Game } from './game/game.js'; import { refresh } from './core/fresh.js';
const g = new Game(); window.__wt = g; if (g.params.has('look')) import('./ui/look.js').then((m) => m.look(g)); else g.boot().catch(async (e) => { console.error(e); if (await refresh()) return; g.ui.fail('Something went wrong while setting up. Reload the page to try again.'); });
