// Build public/logo.svg: the "f2tarot" wordmark as real SVG text, flanked by the compass star that
// Espresso drew for the backdrop (public/bg/star.svg). Espresso itself cannot letter a custom word —
// asked for an "f2tarot" logo it returned a swoosh, or another brand's logo — so the text is set here.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const star = readFileSync(path.join(ROOT, 'public', 'bg', 'star.svg'), 'utf8');
const viewBox = star.match(/viewBox="([^"]*)"/)[1];
const inner = star.replace(/<svg[^>]*>|<\/svg>/g, '').replace(/fill-opacity="\.1"/g, 'fill-opacity=".55"');
const emblem = (x) => `<svg x="${x}" y="8" width="48" height="48" viewBox="${viewBox}">${inner}</svg>`;

writeFileSync(path.join(ROOT, 'public', 'logo.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 64" role="img" aria-label="f2tarot">
${emblem(4)}${emblem(368)}
<text x="210" y="45" text-anchor="middle" font-family="Helvetica, 'Helvetica Neue', Arial, sans-serif" font-size="46" font-weight="bold" letter-spacing="5"><tspan fill="#f3e7c8" font-style="italic">f2</tspan><tspan fill="#d9b25f">tarot</tspan></text>
<path d="M92 56H328" stroke="#d9b25f" stroke-width=".8" stroke-dasharray="1 5" stroke-linecap="round"/>
</svg>
`);
console.log('wrote public/logo.svg');
