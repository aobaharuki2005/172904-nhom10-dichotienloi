import { INGREDIENT_PALETTE } from './ingredients';
import type { CookingScene, SceneRun } from './scene';

type Leaf = 'mustard-greens' | 'water-spinach';
type Point = readonly [number, number];

// One knife sequence for both ingredients. Coordinates are in source pixels.
export const LEAF_CUT_HEIGHTS = [22, 19, 21, 27, 34, 37, 30, 25] as const;
const outline = '#25342D';
const skin = '#F1C39B';
const skinShadow = '#BA785F';
const apron = '#E8D9AA';
const jacket = '#4C7960';

export function buildLeafyCutLayers(frame: number, kind: Leaf, thin: boolean, chunks = false) {
  const width = 96;
  const height = 60;
  const runs: SceneRun[] = [];
  const rect = (x: number, y: number, w: number, h: number, color: string) => runs.push({ x, y, w, h, color });
  function shape(points: readonly Point[], color: string) {
    const ys = points.map((point) => point[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const edges = points.flatMap(([x0, y0], i) => {
        const [x1, y1] = points[(i + 1) % points.length];
        return (y0 > y + 0.5) !== (y1 > y + 0.5) ? [x0 + (y + 0.5 - y0) * (x1 - x0) / (y1 - y0)] : [];
      }).sort((a, b) => a - b);
      for (let i = 0; i + 1 < edges.length; i += 2) {
        const left = Math.ceil(edges[i]);
        const right = Math.ceil(edges[i + 1]);
        if (right > left) rect(left, y, right - left, 1, color);
      }
    }
  }

  rect(0, 0, 96, 60, '#F6E9CF');
  rect(0, 1, 96, 14, '#F1E1C0');
  rect(73, 5, 17, 16, '#AF8050');
  rect(75, 7, 13, 12, '#ADCBBF');
  rect(81, 7, 1, 12, '#F4E6BD');
  rect(75, 12, 13, 1, '#F4E6BD');
  rect(0, 38, 96, 22, '#BF8C59');
  rect(0, 41, 96, 2, '#D9AD76');
  rect(7, 56, 21, 1, '#AC724B');
  rect(69, 53, 21, 1, '#AC724B');

  const chefStart = runs.length;
  // Silhouette, sleeve and apron.
  shape([[7, 13], [14, 7], [33, 7], [40, 13], [40, 25], [33, 30], [34, 34],
    [45, 38], [46, 56], [4, 56], [5, 38], [13, 32], [13, 27], [7, 23]], outline);
  shape([[12, 13], [19, 10], [34, 12], [38, 17], [37, 23], [31, 28], [20, 29],
    [15, 25], [12, 23]], skin);
  rect(29, 17, 2, 3, outline);
  rect(34, 17, 2, 3, outline);
  rect(31, 24, 5, 1, skinShadow);
  rect(11, 13, 6, 7, '#47332B');
  rect(15, 14, 21, 2, '#5C4630');
  shape([[9, 9], [14, 5], [30, 4], [36, 8], [40, 12], [37, 15], [9, 14]], jacket);
  rect(10, 12, 28, 2, '#83A672');
  shape([[14, 31], [34, 31], [41, 37], [43, 55], [6, 55], [7, 38]], jacket);
  shape([[17, 33], [20, 33], [23, 39], [34, 39], [35, 34], [38, 35], [38, 55],
    [15, 55], [15, 39]], apron);
  rect(20, 48, 13, 1, '#BDAD7E');
  rect(20, 49, 1, 5, '#BDAD7E');
  rect(32, 49, 1, 5, '#BDAD7E');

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
