import { buildCloseupKitchen, CLOSEUP_COLORS } from './closeup';
import type { PaletteColor } from './ingredients';
import type { CookingScene } from './scene';

const { skin, skinShadow, outline } = CLOSEUP_COLORS;
const steel = '#4B5755';
const shine = '#C6DBD1';
const width = 96;
const height = 60;

export function buildSprinkleScene(frame: number, palette: PaletteColor): CookingScene {
  const { rect, shape, runs } = buildCloseupKitchen();
  shape([[39, 45], [48, 41], [79, 41], [89, 45], [86, 52], [79, 55],
    [49, 55], [42, 52]], '#6F796A');
  shape([[41, 45], [49, 42], [79, 42], [87, 45], [82, 50], [48, 50]], '#E5E7CE');
  shape([[47, 46], [52, 44], [76, 44], [82, 46], [78, 50], [53, 50]], '#537753');
  for (let i = 0; i < 6; i++) {
    rect(51 + i * 5, 45 + i % 2, 3, 1, '#95AB60');
  }

  const reach = [0, 4, 8, 11, 14, 14, 11, 6][frame % 8];
  const x = 47 + reach;
  const tipping = frame >= 2 && frame <= 5;
  const y = tipping ? 24 : 21;
  shape([[26, 33], [30, 29], [x - 9, y + 3], [x - 4, y], [x + 1, y + 3],
    [x - 2, y + 7], [x - 8, y + 7], [32, 39]], skinShadow);
  shape([[28, 33], [31, 31], [x - 8, y + 4], [x - 4, y + 2], [x - 1, y + 4],
    [x - 4, y + 5], [x - 8, y + 5], [32, 36]], skin);
  rect(x - 3, y + 3, 9, 2, steel);
  const spoonY = y + (tipping ? 5 : 2);
  shape([[x + 5, y + 3], [x + 12, spoonY], [x + 15, spoonY + 2],
    [x + 12, spoonY + 4], [x + 6, spoonY + 3]], steel);
  rect(x + 8, spoonY + 1, 5, 1, shine);
  if (frame < 4) rect(x + 8, spoonY, 4, 1, palette.light);

  const falling = [[], [], [32], [34, 39], [35, 40, 43], [43], [], []][frame % 8];
  for (const [index, dropY] of falling.entries()) {
    rect(x + 10 + index * 2, dropY, 1, 1, palette.light);
  }
  for (let i = 0; i < Math.max(0, frame - 2); i++) {
    rect(63 + i * 3, 46 + i % 3, 1, 1, i % 2 ? palette.main : palette.light);
  }
  return { width, height, runs };
}

export function buildStoveScene(frame: number, level: 0 | 1 | 2 | 3): CookingScene {
  const { rect, shape, runs } = buildCloseupKitchen();
  shape([[50, 42], [79, 42], [90, 47], [90, 55], [46, 55], [45, 47]], outline);
  shape([[51, 43], [80, 43], [88, 47], [47, 47]], steel);
  rect(47, 49, 41, 4, '#65726B');
  rect(73, 51, 12, 1, '#859589');
  rect(55, 44, 23, 1, '#172727');

  const flame = frame < 3 ? (level === 0 ? 2 : 0) : level;
  for (let i = 0; i < 4 && flame > 0; i++) {
    const x = 57 + i * 5;
    const peak = 44 - (flame * 2 + 1) - (frame + i) % 2;
    shape([[x - 2, 44], [x - 1, peak + 3], [x + 1, peak], [x + 3, peak + 4],
      [x + 3, 44]], '#3C69D5');
    rect(x, peak + 2, 2, 44 - (peak + 2), '#75D7E8');
  }

  const reach = [42, 47, 52, 53, 53, 54, 50, 44][frame % 8];
  shape([[27, 32], [31, 29], [reach - 5, 45], [reach + 2, 45], [reach + 5, 49],
    [reach, 52], [reach - 6, 48], [29, 39]], skinShadow);
  shape([[29, 32], [32, 33], [reach - 4, 46], [reach + 2, 46], [reach + 3, 48],
    [reach, 49], [reach - 4, 47], [30, 37]], skin);

  rect(53, 48, 8, 5, outline);
  rect(54, 49, 6, 3, steel);
  const mark = frame < 3 ? (level === 0 ? 2 : 0) : level;
  const [dx, dy] = [[1, 0], [3, -1], [4, 0], [4, 1]][mark];
  rect(54 + dx, 50 + dy, 2, 1, shine);
  return { width, height, runs };
}
