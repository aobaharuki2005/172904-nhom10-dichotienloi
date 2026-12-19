import { writeFileSync } from 'node:fs';
import { ART_SIZE } from '../src/features/food-icons/artCanvas';
import { FOOD_ART_DEFS, buildFoodArt } from '../src/features/food-icons/foodArt';

const CELL = 128;
const COLS = 10;
const rows = Math.ceil(FOOD_ART_DEFS.length / COLS);
const width = COLS * CELL;
const height = rows * (CELL + 24);

const parts: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`];
parts.push(`<rect width="${width}" height="${height}" fill="#F6F1E6"/>`);

FOOD_ART_DEFS.forEach((def, index) => {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const x = col * CELL;
  const y = row * (CELL + 24);
  const art = buildFoodArt(def);
  parts.push(`<g transform="translate(${x + 8} ${y + 8}) scale(${(CELL - 16) / ART_SIZE})">`);
  for (const layer of art.layers) parts.push(`<path d="${layer.d}" fill="${layer.color}"/>`);
  parts.push('</g>');
  parts.push(`<text x="${x + CELL / 2}" y="${y + CELL + 12}" font-family="Helvetica" font-size="11" text-anchor="middle" fill="#3B2A20">${index + 1}. ${def.name}</text>`);
  parts.push(`<rect x="${x + 4}" y="${y + 4}" width="${CELL - 8}" height="${CELL}" fill="none" stroke="#D8CDB6"/>`);
});

parts.push('</svg>');
writeFileSync('/tmp/food-icon-sheet.svg', parts.join('\n'));
console.log(`wrote /tmp/food-icon-sheet.svg (${FOOD_ART_DEFS.length} icons)`);
