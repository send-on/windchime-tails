// Puts the room server into one file, server/dist/worker.js, ready to upload to Cloudflare.
import { rolldown } from 'rolldown'; const b = await rolldown({ input: 'server/index.js', external: ['cloudflare:workers'] }); await b.write({ file: 'server/dist/worker.js', format: 'esm', minify: true });
