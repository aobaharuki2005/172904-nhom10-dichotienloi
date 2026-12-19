import { createPixelCanvas } from './pixelCanvas';
import type { CookingScene } from './scene';

export type Leaf = 'mustard-greens' | 'water-spinach';

const width = 192;
const height = 112;
const edge = '#253833';
const deep = '#1A5138';
const leaf = '#39774A';
const light = '#79AD58';
const stem = '#B7D278';
const skin = '#E7AB79';
const shade = '#AE6553';
const highlight = '#F7C59A';

const knifeY = [44, 38, 45, 62, 68, 52, 62, 68, 48, 39, 39, 39];
const knifeX = [93, 93, 93, 93, 93, 97, 97, 97, 87, 81, 81, 81];

export const LEAF_CUT_FRAME_COUNT = knifeY.length;

export function buildLeafyCutLayers(frame: number, kind: Leaf, thin: boolean, chunks = false) {
  const { runs, rect, shape } = createPixelCanvas();

  rect(0, 0, width, height, '#FBF1DC');
  rect(0, 0, width, 33, '#E6EDDB');
  rect(0, 33, width, 3, '#F8F5E5');
  rect(0, 52, width, 60, '#B98762');
  rect(0, 53, width, 11, '#C99A70');
  rect(0, 106, width, 6, '#916647');
  rect(0, 107, width, 1, '#D6A776');
  for (const [x, y, length] of [[1, 69, 30], [4, 95, 27], [152, 58, 35], [173, 100, 18], [8, 102, 38]]) {
    rect(x, y, length, 1, '#A37354');
  }

  const chefStart = runs.length;
  // Keep the torso in the corner so the board and hands dominate the shot.
  shape([[0, 0], [53, 0], [60, 10], [66, 24], [62, 38], [47, 54], [0, 58]], edge);
  shape([[0, 0], [51, 0], [57, 11], [63, 25], [59, 37], [46, 50], [0, 55]], '#456A59');
  shape([[0, 15], [12, 13], [30, 27], [34, 39], [27, 53], [0, 54]], '#F0DDB2');
  shape([[0, 23], [11, 18], [23, 28], [29, 40], [23, 52], [0, 54]], '#D7BB90');
  shape([[38, 8], [51, 10], [61, 28], [56, 39], [46, 41], [41, 35], [46, 26]], '#628572');
  rect(33, 7, 3, 13, '#8BA08A');
  rect(27, 24, 5, 1, '#CFBD99');

  shape([[42, 63], [149, 60], [178, 68], [185, 92], [180, 103], [40, 104],
    [31, 96], [34, 79]], '#654A37');
  shape([[42, 62], [148, 59], [176, 67], [182, 91], [177, 99], [42, 100],
    [33, 95], [36, 79]], '#E5B982');
  shape([[46, 65], [149, 63], [173, 70], [178, 91], [173, 96], [44, 97],
    [38, 94], [40, 80]], '#F2C996');
  for (const [x, y, length] of [[48, 68, 36], [64, 93, 57], [120, 68, 38], [129, 95, 34], [45, 89, 15]]) {
    rect(x, y, length, 1, '#D5A777');
  }

  const ingredientStart = runs.length;
  const cutCount = frame >= 7 ? 2 : frame >= 4 ? 1 : 0;
  const root = 104 + cutCount * 4;
  if (kind === 'water-spinach') {
    for (let i = 0; i < 4; i++) {
      const y = 76 + i * 3;
      shape([[root, y], [141, y - 1], [167, y - 9], [172, y - 8], [152, y - 2],
        [137, y + 3], [root, y + 3]], deep);
      shape([[root + 1, y], [141, y], [168, y - 8], [152, y - 3], [137, y + 2],
        [root + 1, y + 2]], light);
      rect(root, y + 1, 2, 1, '#D2E09D');
    }
    for (const [x, y] of [[139, 79], [150, 75], [157, 81], [163, 75]]) {
      shape([[x, y], [x + 1, y - 8], [x + 8, y - 12], [x + 21, y - 17],
        [x + 16, y - 8], [x + 11, y - 3]], deep);
      shape([[x + 2, y - 2], [x + 5, y - 8], [x + 18, y - 15], [x + 12, y - 7],
        [x + 9, y - 5]], leaf);
      shape([[x + 2, y - 2], [x + 15, y - 12], [x + 10, y - 7]], light);
    }
  } else {
    shape([[root, 83], [119, 76], [134, 71], [138, 64], [147, 62], [154, 57],
      [169, 58], [178, 63], [181, 72], [172, 79], [173, 83], [156, 88],
      [144, 87], [128, 91], [root, 91]], deep);
    shape([[root + 2, 84], [127, 76], [140, 69], [145, 64], [157, 61], [169, 60],
      [176, 65], [177, 71], [167, 76], [171, 81], [156, 85], [146, 83], [127, 89],
      [root + 2, 89]], leaf);
    shape([[root + 3, 85], [129, 80], [151, 74], [174, 66], [154, 77], [130, 85],
      [root + 3, 89]], stem);
    shape([[136, 79], [141, 68], [145, 66], [142, 74]], light);
    shape([[150, 76], [158, 64], [163, 62], [157, 72]], light);
    shape([[145, 80], [158, 82], [166, 80], [158, 85]], light);
  }

  const piecesStart = runs.length;
  const length = chunks ? 12 : thin ? 4 : 8;
  for (let batch = 0; batch < cutCount; batch++) {
    for (let i = 0; i < 3; i++) {
      const x = 101 - (batch + 1) * (length + 4) + i * 2;
      const y = 79 + i * 4 + batch * 2;
      if (kind === 'water-spinach') {
        shape([[x, y + 1], [x + length, y - 2], [x + length + 2, y],
          [x + length + 1, y + 2], [x, y + 4]], deep);
        rect(x + 2, y + 1, length - 1, 1, light);
        rect(x, y + 1, 3, 3, stem);
        rect(x + 1, y + 2, 1, 1, deep);
      } else {
        shape([[x, y], [x + length, y - 2], [x + length + 2, y + 2], [x + 1, y + 4]], deep);
        rect(x + 1, y, length, 2, light);
        rect(x + 2, y + 2, length - 1, 1, stem);
      }
    }
  }

  const holdingHandStart = runs.length;
  shape([[15, 14], [33, 10], [49, 16], [60, 28], [73, 35], [100, 43],
    [120, 46], [134, 53], [140, 62], [137, 70], [132, 73], [128, 70], [126, 75],
    [121, 75], [118, 71], [114, 73], [109, 70], [107, 64], [94, 62], [65, 53],
    [48, 43], [31, 37]], edge);
  shape([[35, 18], [49, 20], [60, 31], [76, 39], [102, 47], [120, 50],
    [134, 56], [137, 63], [134, 69], [131, 70], [128, 65], [125, 72], [121, 72],
    [119, 67], [114, 70], [111, 67], [110, 62], [93, 59], [65, 50], [48, 40], [35, 34]], shade);
  shape([[42, 21], [51, 24], [64, 34], [78, 42], [102, 49], [119, 51],
    [132, 57], [135, 63], [133, 66], [129, 62], [125, 68], [122, 68],
    [120, 64], [114, 67], [112, 63], [112, 59], [95, 56], [69, 47], [50, 37], [42, 32]], skin);
  shape([[48, 24], [66, 36], [97, 47], [117, 51], [124, 54], [111, 54],
    [96, 51], [69, 42], [52, 32]], highlight);
  rect(121, 58, 3, 1, highlight);
  rect(129, 60, 3, 1, highlight);
  shape([[16, 16], [33, 12], [49, 17], [53, 22], [48, 34], [42, 38], [31, 35]], '#527965');
  shape([[17, 17], [34, 14], [47, 18], [49, 21], [36, 21], [23, 23]], '#719383');

  const cuttingHandStart = runs.length;
  const x = knifeX[frame] ?? knifeX[0];
  const y = knifeY[frame] ?? knifeY[0];
  shape([[12, 36], [21, 29], [36, 36], [47, 44], [x - 27, y + 5], [x - 21, y],
    [x - 12, y - 3], [x - 5, y], [x, y + 6], [x - 3, y + 15], [x - 12, y + 16],
    [x - 22, y + 13], [48, 62], [29, 59], [17, 51]], edge);
  shape([[23, 34], [36, 39], [48, 47], [x - 26, y + 7], [x - 20, y + 2],
    [x - 12, y - 1], [x - 6, y + 2], [x - 2, y + 7], [x - 5, y + 13], [x - 12, y + 14],
    [x - 22, y + 11], [48, 59], [29, 56], [19, 49]], shade);
  shape([[29, 37], [48, 49], [x - 26, y + 8], [x - 18, y + 3], [x - 12, y + 1],
    [x - 7, y + 3], [x - 4, y + 7], [x - 7, y + 11], [x - 13, y + 11],
    [x - 21, y + 9], [48, 56], [32, 53], [25, 47]], skin);
  shape([[12, 37], [21, 32], [34, 38], [39, 43], [31, 53], [23, 54], [16, 48]], '#547965');
  rect(x - 14, y + 2, 5, 1, highlight);

  const knifeStart = runs.length;
  shape([[x - 17, y + 7], [x + 4, y + 3], [x + 6, y + 9], [x - 15, y + 13]], '#302C26');
  shape([[x - 14, y + 7], [x + 2, y + 4], [x + 3, y + 7], [x - 13, y + 10]], '#7B5745');
  rect(x - 10, y + 7, 2, 2, '#D2A88A');
  shape([[x + 3, y + 2], [x + 25, y + 4], [x + 40, y + 8], [x + 30, y + 15],
    [x + 4, y + 16], [x + 2, y + 12]], '#3C5551');
  shape([[x + 5, y + 4], [x + 25, y + 6], [x + 37, y + 8], [x + 28, y + 13],
    [x + 5, y + 14]], '#C0D6CD');
  shape([[x + 6, y + 11], [x + 28, y + 10], [x + 37, y + 8], [x + 30, y + 13],
    [x + 6, y + 15]], '#F7F8DF');
  rect(x + 9, y + 6, 13, 1, '#E9F4E3');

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
    anchors: { ingredient: [root, 83], knife: [x + 4, y + 9] },
  };
}

export function buildLeafyCutScene(frame: number, kind: Leaf, thin: boolean, chunks = false): CookingScene {
  const { width, height, layers } = buildLeafyCutLayers(frame, kind, thin, chunks);
  return { width, height, runs: Object.values(layers).flat() };
}
