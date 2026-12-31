# Windchime Tails

A hand-painted 3D adventure for the browser. Three cats (Bowser, Reggie and Freya) and five dogs (Monty, Toka, MooMoo, Toby and Totcho) find 36 wind chimes and bring the wind back to their island.

- `src/world/areas`: the village and the five places, one file each
- `src/game`: moves, camera, controls, sound, items, levels
- `src/net` and `server`: playing with friends. Each phone runs its own game, and a small room passes notes between up to four players. `VITE_ROOMS` holds the address of the rooms. Without it, the game is solo only.
- Gliding races: `src/world/courses.js` holds the six courses (rings, tune, medal times), `src/game/soar.js` how the wings fly, `src/game/race.js` a run from start to finish, `src/world/hoops.js` and `src/ui/race.js` what is seen. A run is counted in steps of 1/120 s from one fixed starting point, with the same wings for everyone, so a run is fully told by where the pet was at each step: `Race.step` writes it down for a ghost. Best times live in the save under `flags` as `race.<place>.<pet>`, in seconds.
- The race of the day and friends' ghosts: `src/game/pals.js` picks the day's island, pet and twist (it changes at midnight in California), keeps your best flight of each course and knows the crew; `src/game/ghost.js` records and replays a flight, `src/cat/ghost.js` draws it, `src/ui/pals.js` is what is seen. `src/net/friends.js` is the same file as in Mackerel Run, and the other end, `pet-ghosts`, lives there under `server/ghosts`. A crew is whoever has its link; only a nickname and the best flights are kept. If a course moves, change `GAME` in `pals.js`. `?look=sizes&of=day` shows a screen at four phone sizes, `?look=online` tries the server.
- `npm run dev` to play here, `npm run build` to make the page. Every build stamps its files so that old and new never mix.
- The dogs are sculpted and painted by `tools/dogs.mjs` and `tools/dogcoats.mjs`. The sizes and colors at the top are the place to change how one looks.
- Saves: always on the device, and under a player name in the room server's storage (`src/game/keep.js` is the shape of a save). There are no passwords, on purpose.
- The server is its own Cloudflare worker, `windchime-rooms`. `node tools/pack-server.mjs` puts it into one file to upload, with the bindings in `server/wrangler.toml`.
