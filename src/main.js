import '@fontsource/cherry-bomb-one/400.css'; import '@fontsource-variable/figtree'; import './ui/style.css';
import { Game } from './game/game.js'; import { refresh } from './core/fresh.js';
const g = new Game(); window.__wt = g; g.boot().catch(async (e) => { console.error(e); if (await refresh()) return; g.ui.fail('Something went wrong while setting up. Reload the page to try again.'); });
