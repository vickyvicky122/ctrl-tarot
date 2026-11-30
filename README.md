# ctrl-tarot

Tarot spread simulator. Card art is drawn by the F13 **Espresso** model (SVG); readings are written by **Gemini**.

```sh
npm start            # http://localhost:3000 — draws a brand-new deck into decks/<timestamp>/
npm run generate     # draw any cards still missing from the newest deck
node generate.mjs the-fool strength   # re-draw specific cards in the newest deck
```

`DECK=latest npm start` reuses the newest deck instead of drawing a new one.

Clicking a face-up card animates it: Gemini reads the part labels Espresso puts in each SVG and chooses which parts move and how (`/api/animation/<id>`, cached as `decks/<deck>/<id>.anim.json`); the page turns that into CSS animations. The reading is requested when the cards are dealt and revealed once all are face up.

Every draw gets a new card back from Espresso in a random colour and motif (`/api/back`; the next one is always prepared ahead, and each is kept in `decks/<deck>/backs/`).

`node background.mjs` re-draws the backdrop motifs (Espresso, `public/bg/`); `node logo.mjs` rebuilds `public/logo.svg`.

Keys live in `.env` (gitignored): `ESPRESSO_API_KEY`, `GEMINI_API_KEY`, optional `GEMINI_MODEL` (default `gemini-flash-latest`) and `PORT`.

- `cards.mjs` — the 78 cards and their scene descriptions (the Espresso prompts)
- `lib.mjs` — Espresso client with rate limiting; one folder per deck under `decks/`
- `server.mjs` — static site, `/cards/<id>.svg` (drawn immediately if the background run hasn't reached it), `/api/interpret` (Gemini)
- `public/index.html` — the whole experience is one SVG stage: a small 3D engine (position + three rotation angles per card, perspective, back-to-front ordering) rewrites each card's SVG `transform` every frame for the floating deck, the shuffle vortex, the deal, the flip and the close-up. Spreads: single card, three cards, Celtic Cross
