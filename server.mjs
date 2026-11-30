import http from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { CARDS } from './cards.mjs';
import { ROOT, ensureCard, cardPath, animPath, newDeck, latestDeck, deckDir, drawPrompt } from './lib.mjs';

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const PUBLIC = path.join(ROOT, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

// Every server start gets a brand-new deck. All 78 cards are drawn in the background;
// a card someone turns over before its turn is drawn immediately (see /cards/ below).
// (DECK=latest reuses the newest existing deck instead, filling in anything missing.)
const deck = process.env.DECK === 'latest' ? latestDeck() : newDeck();
const progress = { done: 0, failed: 0, total: CARDS.length };
function drawDeckInBackground() {
  const todo = CARDS.map((c) => c.id);
  for (let w = 0; w < 4; w++) {
    (async () => {
      for (let id; (id = todo.shift()); ) {
        try { await ensureCard(id); progress.done++; }
        catch (e) { progress.failed++; console.error(`card ${id} failed: ${e.message}`); }
      }
      if (!todo.length && progress.done + progress.failed === progress.total) console.log(`Deck ${deck} finished: ${progress.done}/${progress.total} drawn`);
    })();
  }
}

// --- Card backs ------------------------------------------------------------
// Every draw gets a new back, drawn by Espresso in the same style as the faces, in a random colour
// and motif. A drawing takes ~20-30s, so the next one is always prepared ahead: /api/back hands out
// the one that is ready (or waits for it) and immediately starts on the one after.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const BACK_COLOURS = ['deep crimson and gold', 'emerald green and gold', 'royal purple and silver', 'midnight blue and gold', 'teal and copper', 'burnt orange and cream',
  'black and gold', 'rose pink and burgundy', 'turquoise and coral', 'forest green and cream', 'indigo and pale yellow', 'wine red and ivory'];
const BACK_MOTIFS = ['suns and crescent moons', 'stars and constellations', 'roses and thorny vines', 'an all-seeing eye with rays', 'interlaced Celtic knots', 'a lotus mandala',
  'peacock feathers', 'a serpent biting its tail', 'crossed keys and stars', 'lilies and pomegranates', 'moths and moon phases', 'a compass rose'];
let backCount = 0;
async function makeBack() {
  const colour = pick(BACK_COLOURS), motif = pick(BACK_MOTIFS);
  const svg = await drawPrompt(`Tarot card back design: an ornate symmetrical pattern of ${motif} in ${colour}, with a decorative border, filling the whole tall portrait card from edge to edge. Classic Rider–Waite style, rich flat colours, no text or lettering.`, 6, 'card back');
  const dir = path.join(deckDir(), 'backs');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${String(++backCount).padStart(3, '0')}.svg`), svg);
  return { svg, colour, motif };
}
const prepare = () => { const p = makeBack(); p.catch((e) => console.error(`card back failed: ${e.message}`)); return p; };
let nextBack = prepare();
function takeBack() {
  const ready = nextBack;
  nextBack = prepare();
  return ready;
}

const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
};

async function gemini(prompt, asJson = false) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set (add it to .env)');
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      ...(asJson ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
    }),
    signal: AbortSignal.timeout(120_000),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error?.message || `Gemini HTTP ${r.status}`);
  const text = (body.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  if (!text) throw new Error('Gemini returned no text');
  return text;
}

// --- Card animations -------------------------------------------------------
// Espresso labels every shape in a drawing (<!--flame-->, <!--wheel rim-->…). Gemini picks which
// labelled parts should move, and how, so the motion expresses the card's meaning. The page turns
// the result into CSS animations. One choreography per card per deck, cached next to the SVG.
const EFFECTS = {
  spin: 'one slow full rotation about its centre (wheels, things that turn)',
  sway: 'rocks gently side to side, pivoting at its base (trees, standing figures, wands, flowers)',
  swing: 'swings like a pendulum from its top (hanging things, lanterns, scales)',
  pulse: 'slowly swells and settles (suns, moons, halos, sources of power)',
  beat: 'a heartbeat double-thump (hearts, strong emotion)',
  float: 'drifts up and down as if weightless (angels, clouds, visions, spirits)',
  bounce: 'quick little hops (animals, children, dancing, joy)',
  shake: 'trembles rapidly (fear, shock, collapse, struggle)',
  drift: 'glides slowly sideways and back (ships, clouds, boats, travellers)',
  fall: 'tumbles downward and fades, then returns (falling figures, things lost or cast down)',
  rise: 'lifts upward and settles back (rising figures, ascent, awakening)',
  flicker: 'flickers like fire (flames, candles, lightning-lit things)',
  flash: 'blinks sharply bright and dark (lightning, sudden revelation)',
  twinkle: 'fades in and out softly (stars, jewels, coins, sparkles)',
  wave: 'ripples from side to side (water, banners, robes in wind)',
  glow: 'brightens and dims (lantern light, gold, holiness)',
};
const animInflight = new Map();
function animationFor(id) {
  if (!animInflight.has(id)) animInflight.set(id, buildAnimation(id).finally(() => animInflight.delete(id)));
  return animInflight.get(id);
}
async function buildAnimation(id) {
  const svgFile = await ensureCard(id);
  if (existsSync(animPath(id))) return JSON.parse(await readFile(animPath(id), 'utf8'));
  const card = CARDS.find((c) => c.id === id);
  const counts = {};
  for (const [, l] of (await readFile(svgFile, 'utf8')).matchAll(/<!--(.*?)-->/g)) counts[l] = (counts[l] || 0) + 1;
  let spec = { caption: '', targets: [] };
  if (Object.keys(counts).length) {
    const prompt = `You are choreographing a short animation for a tarot card illustration so that what moves, and how, expresses the card's meaning.

Card: ${card.name}
Traditional scene: ${card.scene}

The illustration is made of shapes with these labels (number of shapes in brackets):
${Object.entries(counts).map(([l, n]) => `- "${l}" (${n})`).join('\n')}

Available effects:
${Object.entries(EFFECTS).map(([k, v]) => `- ${k}: ${v}`).join('\n')}

Choose 2 to 5 targets. Each target is a set of labels that move together with one effect. Rules:
- Use label strings exactly as listed. Never animate "card border", and leave plain backgrounds (sky, ground, background) still unless the meaning calls for it.
- When a thing is made of several labels (a figure = head + robe + arm…, a wheel = rim + spokes + hub), list all of them in one target so it moves as one piece.
- "mode": "group" moves all the target's shapes as a single object; "each" animates every shape separately with a slight stagger (good for stars, coins, rays, flames, rain).
- "intensity": 1 subtle, 2 clear, 3 dramatic. Match the card: The Tower is violent, The Hermit is quiet.
- "caption": one evocative sentence (max 14 words) saying what the motion means for this card.

Return JSON only: {"caption": string, "targets": [{"labels": [string], "effect": string, "mode": "group"|"each", "intensity": 1|2|3}]}`;
    try {
      const out = JSON.parse(await gemini(prompt, true));
      spec = {
        caption: String(out.caption || '').slice(0, 200),
        targets: (Array.isArray(out.targets) ? out.targets : [])
          .map((t) => ({
            labels: (Array.isArray(t.labels) ? t.labels : []).filter((l) => l in counts && l !== 'card border'),
            effect: t.effect,
            mode: t.mode === 'each' ? 'each' : 'group',
            intensity: [1, 2, 3].includes(t.intensity) ? t.intensity : 2,
          }))
          .filter((t) => t.labels.length && t.effect in EFFECTS)
          .slice(0, 6),
      };
    } catch (e) {
      console.error(`animation for ${id}: ${e.message}`);
      return spec; // not cached, so the next click tries again
    }
  }
  await writeFile(animPath(id), JSON.stringify(spec, null, 1));
  return spec;
}

async function interpret({ question, spread, cards }) {
  const byId = new Map(CARDS.map((c) => [c.id, c]));
  const lines = cards.map((c, i) => {
    const card = byId.get(c.id);
    if (!card) throw new Error(`unknown card ${c.id}`);
    return `${i + 1}. ${String(c.position).slice(0, 80)}: ${card.name}${c.reversed ? ' (reversed)' : ' (upright)'} — the card shows: ${card.scene}`;
  });
  const prompt = `You are a warm, insightful tarot reader using the Rider–Waite–Smith tradition.

Spread: ${String(spread).slice(0, 80)}
Querent's question: ${question ? String(question).slice(0, 500) : '(none given — offer a general reading)'}

Cards drawn:
${lines.join('\n')}

Write the reading in Markdown. For each card, use a "### <position> — <card name>" heading (append "(reversed)" when it is), then 2–3 sentences interpreting it in that position, referring to the card's imagery and honouring reversals. Finish with a "### The reading as a whole" section of one short paragraph that ties the cards together and answers the question. Be specific and grounded; frame it as reflection, not prediction of fixed fate.`;

  return gemini(prompt);
}

http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      if (url.pathname === '/api/cards') {
        return json(res, 200, { deck, progress, cards: CARDS.map(({ id, name, numeral, suit, arcana }) => ({ id, name, numeral, suit, arcana, ready: existsSync(cardPath(id)) })) });
      }
      if (url.pathname === '/api/back') return json(res, 200, await takeBack());
      if (url.pathname === '/api/interpret' && req.method === 'POST') {
        let raw = '';
        for await (const chunk of req) if ((raw += chunk).length > 20_000) throw new Error('request too large');
        return json(res, 200, { text: await interpret(JSON.parse(raw)) });
      }
      const a = url.pathname.match(/^\/api\/animation\/([a-z0-9-]+)$/);
      if (a) return json(res, 200, await animationFor(a[1]));
      // Card art: served from cache, drawn by Espresso on first request if missing.
      const m = url.pathname.match(/^\/cards\/([a-z0-9-]+)\.svg$/);
      if (m) {
        const file = await ensureCard(m[1]);
        res.writeHead(200, { 'Content-Type': TYPES['.svg'], 'Cache-Control': 'no-store' });
        return res.end(await readFile(file));
      }
      const file = path.join(PUBLIC, path.normalize(url.pathname === '/' ? '/index.html' : url.pathname));
      if (!file.startsWith(PUBLIC + path.sep) || !existsSync(file)) return json(res, 404, { error: 'not found' });
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(await readFile(file));
    } catch (e) {
      console.error(e.message);
      if (!res.headersSent) json(res, 500, { error: e.message });
      else res.end();
    }
  })
  .listen(PORT, () => {
    console.log(`Tarot running at http://localhost:${PORT} — deck ${deck}`);
    drawDeckInBackground();
  });
