import { INGREDIENT_PALETTE } from './ingredients';
import { buildCloseupKitchen, CLOSEUP_COLORS } from './closeup';
import type { CookingScene } from './scene';

type Leaf = 'mustard-greens' | 'water-spinach';

// One knife sequence for both ingredients. Coordinates are in source pixels.
export const LEAF_CUT_HEIGHTS = [22, 19, 21, 27, 34, 37, 30, 25] as const;
export function buildLeafyCutLayers(frame: number, kind: Leaf, thin: boolean, chunks = false) {
  const { skin, skinShadow } = CLOSEUP_COLORS;
  const width = 96;
  const height = 60;
  const { runs, rect, shape, chefStart } = buildCloseupKitchen();

  shape([[40, 38], [86, 38], [93, 49], [91, 53], [39, 53], [34, 48]], '#845833');
  shape([[40, 38], [86, 38], [92, 48], [90, 50], [38, 50], [35, 47]], '#E2BA7C');
  rect(43, 47, 41, 1, '#C79959');

  const ingredientStart = runs.length;
  const palette = INGREDIENT_PALETTE[kind];
  const press = frame === 4 || frame === 5 ? 1 : 0;
  if (kind === 'mustard-greens') {
    shape([[53, 43], [59, 41], [64, 35], [70, 31], [76, 32], [80, 30], [88, 33],
      [90, 37], [86, 42], [76, 45], [65, 47], [54, 46]], palette.dark);
    shape([[55, 43], [63, 42], [70, 34], [76, 34], [81, 32], [87, 35], [86, 39],
      [77, 43], [65, 45], [55, 45]], palette.main);
    shape([[56, 43], [71, 40], [86, 35], [75, 42], [65, 45], [56, 45]], palette.light);
    shape([[68, 41], [72, 36], [72, 38], [70, 42]], '#9FBB70');
    shape([[73, 41], [79, 37], [77, 43]], '#9FBB70');
    rect(59, 45, 5, 1, '#E8E5AB');
  } else {
    for (let i = 0; i < 3; i++) {
      const y = 38 + i * 3;
      shape([[53, y], [67, y - i], [86, y - 6], [88, y - 4], [67, y + 2], [53, y + 2]], palette.dark);
      shape([[54, y], [67, y], [85, y - 5], [68, y + 1], [54, y + 1]], palette.light);
      const x = 67 + i * 7;
      shape([[x, y - 1], [x + 2, y - 6], [x + 9, y - 9], [x + 7, y - 4], [x + 3, y]], palette.main);
    }
    rect(54, 43, 1, 1, '#EBE6B3');
  }

  const piecesStart = runs.length;
  // The cut end separates on impact, with a cross-section for water spinach.
  const pieceWidth = chunks ? 5 : thin ? 2 : 3;
  const pieceCount = frame < 4 ? 0 : frame === 4 ? 1 : chunks ? 2 : 3;
  for (let i = 0; i < pieceCount; i++) {
    const x = 43 + i * (pieceWidth + 1) - press;
    if (kind === 'water-spinach') {
      rect(x, 44 + i % 2, chunks ? 5 : 3, 2, palette.dark);
      rect(x + 1, 44 + i % 2, 1, 1, '#E6E6AA');
    } else {
      rect(x, 44 + i % 2, pieceWidth, 3, palette.main);
      rect(x, 45 + i % 2, pieceWidth, 1, palette.light);
    }
  }

  const holdingHandStart = runs.length;
  const knifeHeight = LEAF_CUT_HEIGHTS[frame % LEAF_CUT_HEIGHTS.length];
  const knifeX = 46 + (thin ? 1 : 0);
  // Holding hand stays on the uncut part, with curled fingers.
  shape([[34, 33], [40, 35], [56, 34], [64, 36], [66, 39], [64, 42],
    [60, 42], [57, 39], [39, 42], [32, 39]], skinShadow);
  shape([[36, 34], [40, 36], [56, 35], [63, 36], [65, 38], [61, 40],
    [58, 38], [39, 40], [35, 38]], skin);
  rect(60, 38, 2, 1, skinShadow);
  rect(63, 38, 1, 2, skinShadow);

  const cuttingHandStart = runs.length;
  shape([[23, 32], [26, 29], [knifeX - 7, knifeHeight + 2], [knifeX - 2, knifeHeight + 2],
    [knifeX, knifeHeight + 5], [knifeX - 5, knifeHeight + 7], [27, 38]], skinShadow);
  shape([[24, 32], [26, 31], [knifeX - 5, knifeHeight + 3], [knifeX - 1, knifeHeight + 3],
    [knifeX - 3, knifeHeight + 5], [27, 36]], skin);
  const knifeStart = runs.length;
  rect(knifeX - 5, knifeHeight + 3, 7, 3, '#5F4031');
  rect(knifeX - 3, knifeHeight + 4, 1, 1, '#D7A574');
  shape([[knifeX + 2, knifeHeight + 1], [knifeX + 15, knifeHeight + 2], [knifeX + 12, knifeHeight + 8],
    [knifeX + 2, knifeHeight + 8]], '#51635F');
  shape([[knifeX + 3, knifeHeight + 2], [knifeX + 14, knifeHeight + 3], [knifeX + 11, knifeHeight + 7],
    [knifeX + 3, knifeHeight + 7]], '#C2D9CF');
  rect(knifeX + 3, knifeHeight + 7, 9, 1, '#F3F9DD');

  return {
    width, height,
    layers: {
      kitchen: runs.slice(0, chefStart),
      chefAndBoard: runs.slice(chefStart, ingredientStart),
      ingredient: runs.slice(ingredientStart, piecesStart),
      cutPieces: runs.slice(piecesStart, holdingHandStart),
      holdingHand: runs.slice(holdingHandStart, cuttingHandStart),
      cuttingHand: runs.slice(cuttingHandStart, knifeStart),
      knife: runs.slice(knifeStart),
    },
    anchors: { ingredient: [53, 43], knife: [knifeX, knifeHeight + 4] },
  };
}

export function buildLeafyCutScene(frame: number, kind: Leaf, thin: boolean, chunks = false): CookingScene {
  const { width, height, layers } = buildLeafyCutLayers(frame, kind, thin, chunks);
  return { width, height, runs: Object.values(layers).flat() };
}
