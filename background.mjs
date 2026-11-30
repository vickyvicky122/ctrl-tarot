// Draw the celestial backdrop motifs with Espresso: `node background.mjs` writes public/bg/<name>.svg.
// Espresso takes no image input and draws one subject per request, so each motif is described in
// words and the page scatters them over a navy sky. `node background.mjs sun moon` re-draws some.
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, drawPrompt } from './lib.mjs';

const STYLE = ' Vintage astrology engraving style, drawn only in pale gold line art with fine hatching, no background, no text.';
export const MOTIFS = {
  sun: 'A radiant sun with long wavy flame-like rays and a single open eye at its centre.',
  moon: 'A large thin crescent moon resting on swirling curly clouds, with a four-pointed star shining between its horns.',
  eclipse: 'A crescent moon cradling a small sun with short rays, with a row of moon phases along the crescent.',
  saturn: 'A ringed planet like Saturn with stripes.',
  hourglass: 'An ornate antique hourglass with sand running.',
  constellation: 'A star constellation: seven stars of different sizes joined by thin straight lines.',
  star: 'A single eight-pointed compass star with long thin points.',
};

// Espresso leaves the drawing somewhere inside a big canvas; its paths use absolute coordinates,
// so the numbers in every d="…" give a bounding box to crop the viewBox to.
export function crop(svg) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [, d] of svg.matchAll(/ d="([^"]*)"/g)) {
    const n = d.match(/-?\d+(\.\d+)?/g) || [];
    for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
  }
  // …and turn the flat-colour shapes into gold outlines, like an engraving on a night sky.
  svg = svg.replace(/(<path[^>]*?) fill="#[0-9a-fA-F]+"/g, '$1 fill="#ecd9a0" fill-opacity=".1" stroke="#ecd9a0" stroke-width="1.1" vector-effect="non-scaling-stroke"');
  if (!(x1 > x0 && y1 > y0)) return svg;
  return svg.replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0 - 2} ${y0 - 2} ${x1 - x0 + 4} ${y1 - y0 + 4}">`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = path.join(ROOT, 'public', 'bg');
  await mkdir(dir, { recursive: true });
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MOTIFS);
  await Promise.all(names.map(async (n) => {
    try {
      const svg = await drawPrompt(MOTIFS[n] + STYLE, 8, n);
      await writeFile(path.join(dir, `${n}.svg`), crop(svg));
      console.log(`${n}: ${Math.round(svg.length / 1024)} KB`);
    } catch (e) { console.error(`FAILED ${e.message}`); }
  }));
}
