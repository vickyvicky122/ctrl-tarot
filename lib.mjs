import { readFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { CARDS, promptFor } from './cards.mjs';

export const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const DECKS_DIR = path.join(ROOT, 'decks');

// Each deck is its own folder of 78 SVGs: decks/<timestamp>/<card-id>.svg
let CARD_DIR = null;
export const deckName = () => path.basename(CARD_DIR);
export const deckDir = () => CARD_DIR;
export function newDeck() {
  CARD_DIR = path.join(DECKS_DIR, new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(CARD_DIR, { recursive: true });
  return deckName();
}
export function latestDeck() {
  const all = existsSync(DECKS_DIR) ? readdirSync(DECKS_DIR).filter((d) => !d.startsWith('.')).sort() : [];
  if (!all.length) return newDeck();
  CARD_DIR = path.join(DECKS_DIR, all.at(-1));
  return deckName();
}

// Minimal .env loader (real environment variables win).
const envFile = path.join(ROOT, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const BASE = process.env.ESPRESSO_BASE_URL || 'https://ls-espresso-openai-yezmxbhcwq-ew.a.run.app/v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The API allows 2 requests/second per key: space request starts 1.1s apart.
let nextSlot = 0;
async function throttle() {
  const now = Date.now();
  const at = Math.max(now, nextSlot);
  nextSlot = at + 1100;
  if (at > now) await sleep(at - now);
}

export const cardPath = (id) => path.join(CARD_DIR, `${id}.svg`);
export const animPath = (id) => path.join(CARD_DIR, `${id}.anim.json`);

/** Ask Espresso for one card's SVG, retrying on 429/502/504. */
export const drawCard = (card, tries) => drawPrompt(promptFor(card), tries, card.name);

/** Ask Espresso to draw one picture from words. */
export async function drawPrompt(prompt, tries = 8, what = 'drawing') {
  if (!process.env.ESPRESSO_API_KEY) throw new Error('ESPRESSO_API_KEY is not set (see .env)');
  for (let attempt = 1; ; attempt++) {
    await throttle();
    let status = 0, msg = '';
    try {
      const res = await fetch(`${BASE}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.ESPRESSO_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'espresso', messages: [{ role: 'user', content: prompt }] }),
        signal: AbortSignal.timeout(300_000),
      });
      status = res.status;
      const body = await res.json().catch(() => ({}));
      const svg = body.choices?.[0]?.message?.content;
      if (res.ok && svg?.includes('<svg')) return svg;
      msg = body.error?.message || `HTTP ${status}`;
      if (status === 429) await sleep((Number(res.headers.get('retry-after')) || 2) * 1000);
      else if (![502, 504].includes(status)) throw Object.assign(new Error(msg), { fatal: true });
    } catch (e) {
      if (e.fatal) throw e;
      msg = msg || e.message;
    }
    if (attempt >= tries) throw new Error(`${what}: ${msg}`);
  }
}

// Generate-and-cache, sharing one in-flight request per card.
const inflight = new Map();
export function ensureCard(id) {
  const card = CARDS.find((c) => c.id === id);
  if (!card) return Promise.reject(new Error('unknown card'));
  if (existsSync(cardPath(id))) return Promise.resolve(cardPath(id));
  if (!inflight.has(id)) {
    inflight.set(
      id,
      (async () => {
        const svg = await drawCard(card);
        await mkdir(CARD_DIR, { recursive: true });
        await writeFile(cardPath(id), svg);
        return cardPath(id);
      })().finally(() => inflight.delete(id))
    );
  }
  return inflight.get(id);
}
