# Windchime Tails

A hand-painted 3D adventure for the browser. Three cats (Bowser, Reggie and Freya) and five dogs (Monty, Toka, MooMoo, Toby and Totcho) find 36 wind chimes and bring the wind back to their island.

- `src/world/areas`: the village and the five places, one file each
- `src/game`: moves, camera, controls, sound, items, levels
- `src/net` and `server`: playing with friends. Each phone runs its own game, and a small room passes notes between up to four players. `VITE_ROOMS` holds the address of the rooms. Without it, the game is solo only.
- `npm run dev` to play here, `npm run build` to make the page. Every build stamps its files so that old and new never mix.
- The dogs are sculpted and painted by `tools/dogs.mjs` and `tools/dogcoats.mjs`. The sizes and colors at the top are the place to change how one looks.
- Saves: always on the device, and under a player name in the room server's storage (`src/game/keep.js` is the shape of a save). There are no passwords, on purpose.
- The server is its own Cloudflare worker, `windchime-rooms`. `node tools/pack-server.mjs` puts it into one file to upload, with the bindings in `server/wrangler.toml`.
