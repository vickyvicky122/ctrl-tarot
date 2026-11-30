// Works on the newest deck in decks/ (the one the running server is using):
// `node generate.mjs` draws its missing cards, `node generate.mjs the-fool death` re-draws specific ones.
import { existsSync, rmSync } from 'node:fs';
import { CARDS } from './cards.mjs';
import { ensureCard, cardPath, animPath, latestDeck } from './lib.mjs';

console.log(`Deck: ${latestDeck()}`);

const only = process.argv.slice(2);
for (const id of only) for (const f of [cardPath(id), animPath(id)]) if (existsSync(f)) rmSync(f); // new art needs new choreography

const todo = CARDS.filter((c) => (only.length ? only.includes(c.id) : !existsSync(cardPath(c.id))));
console.log(`${todo.length} card(s) to draw`);

const CONCURRENCY = Number(process.env.CONCURRENCY) || 4;
let done = 0;
const failed = [];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let c; (c = todo.shift()); ) {
      const t = Date.now();
      try {
        await ensureCard(c.id);
        console.log(`[${++done}] ${c.name} (${Math.round((Date.now() - t) / 1000)}s)`);
      } catch (e) {
        failed.push(c.id);
        console.error(`FAILED ${c.id}: ${e.message}`);
      }
    }
  })
);
if (failed.length) {
  console.error(`\n${failed.length} failed — rerun to retry: ${failed.join(' ')}`);
  process.exit(1);
}
console.log('Deck complete.');
