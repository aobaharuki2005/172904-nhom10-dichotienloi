import { createPixelCanvas } from './pixelCanvas';
import type { CookingScene } from './scene';

export type Leaf = 'mustard-greens' | 'water-spinach';

const width = 192;
const height = 112;
const outWidth = 128;
const outHeight = 128;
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
  const raw = createPixelCanvas();
  const runs = raw.runs;
  // Hoạ cảnh gốc vẽ ở lưới 192×112; tái khung vào khung vuông 128×128.
  const SX = outWidth / width;
  const SY = outHeight / height;
  const clampRuns = (start: number) => {
    for (let i = start; i < runs.length; i++) {
      const run = runs[i];
      const x0 = Math.max(0, run.x);
      const y0 = Math.max(0, run.y);
      const x1 = Math.min(outWidth, run.x + run.w);
      const y1 = Math.min(outHeight, run.y + run.h);
      if (x1 <= x0 || y1 <= y0) {
        runs.splice(i, 1);
        i--;
      } else {
        run.x = x0;
        run.y = y0;
        run.w = x1 - x0;
        run.h = y1 - y0;
      }
    }
  };
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    const x0 = Math.round(x * SX);
    const y0 = Math.round(y * SY);
    const x1 = Math.round((x + w) * SX);
    const y1 = Math.round((y + h) * SY);
    if (x1 > x0 && y1 > y0) raw.rect(x0, y0, x1 - x0, y1 - y0, color);
  };
  const shape = (points: readonly (readonly [number, number])[], color: string) => {
    const start = runs.length;
    raw.shape(points.map(([x, y]) => [Math.round(x * SX), Math.round(y * SY)] as const), color);
    clampRuns(start);
  };

  /** Hình chữ nhật nét 1px vẽ trực tiếp trên khung 128×128 (không qua phóng/thu). */
  const decor = (x: number, y: number, w: number, h: number, color: string) => {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(outWidth, Math.round(x + w));
    const y1 = Math.min(outHeight, Math.round(y + h));
    if (x1 > x0 && y1 > y0) raw.rect(x0, y0, x1 - x0, y1 - y0, color);
  };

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
  // --- Trang trí tường phía sau (nét 1px): gạch ốp, ô cửa sổ, thanh treo dụng cụ. ---
  // Gạch ốp lát ngang phía trên mặt bàn (dải y 41..59 của nền cũ).
  decor(0, 41, outWidth, 1, '#D8C29B');
  decor(0, 42, outWidth, 16, '#F3E6CC');
  for (let row = 0; row < 2; row++) {
    const y = 42 + row * 8;
    decor(0, y + 7, outWidth, 1, '#E2D0AE');
    for (let x = row === 0 ? 4 : 0; x < outWidth; x += 8) decor(x, y, 1, 7, '#E8D8BA');
  }
  // Vài viên gạch nhấn màu xanh nhạt / terracotta.
  for (const [x, y, color] of [
    [12, 42, '#DCEADB'], [44, 42, '#DCEADB'], [68, 50, '#F0D7C6'], [100, 42, '#DCEADB'], [116, 50, '#E9E3C9'],
  ] as const) decor(x, y, 8, 7, color);
  // Viền tiếp giáp mặt bàn.
  decor(0, 57, outWidth, 1, '#D9C7A6');
  decor(0, 58, outWidth, 1, '#B99E77');

  // Ô cửa sổ bên phải: khung gỗ, bầu trời, mây, nắng, cây nhỏ ngoài vườn.
  decor(75, 3, 51, 31, '#8A5A32');
  decor(76, 2, 49, 31, '#9D6739');
  decor(77, 3, 47, 29, '#D9A66A');
  decor(78, 4, 45, 27, '#F7E6C4');
  decor(79, 5, 43, 25, '#A9D8EC');
  decor(79, 5, 43, 7, '#C6E8F5');
  decor(79, 16, 43, 2, '#9ACFE7');
  // Mây trắng.
  decor(84, 9, 6, 2, '#FFFFFF');
  decor(85, 8, 4, 1, '#FFFFFF');
  decor(88, 10, 3, 1, '#FFFFFF');
  decor(111, 12, 5, 2, '#FFFFFF');
  decor(112, 11, 3, 1, '#FFFFFF');
  // Mặt trời góc phải trên.
  decor(113, 6, 4, 4, '#FFE27C');
  decor(114, 5, 2, 6, '#FFE27C');
  decor(112, 7, 6, 2, '#FFE27C');
  decor(114, 7, 2, 2, '#FFF3B8');
  // Bụi cây xanh ngoài vườn.
  decor(80, 25, 9, 5, '#77B57C');
  decor(82, 23, 5, 3, '#8FCB90');
  decor(91, 26, 8, 4, '#6FAA76');
  decor(93, 24, 4, 3, '#8FCB90');
  decor(120, 24, 2, 6, '#7A5A3A');
  decor(116, 21, 8, 4, '#5E9E6B');
  decor(118, 19, 4, 3, '#7FBE82');
  // Song cửa gỗ: dọc giữa và ngang.
  decor(100, 5, 2, 25, '#B8824D');
  decor(79, 17, 43, 2, '#B8824D');
  decor(101, 5, 1, 25, '#E0B47C');
  decor(79, 17, 43, 1, '#E0B47C');
  // Bệ cửa và chậu thảo mộc nhỏ.
  decor(73, 34, 55, 2, '#C98F55');
  decor(73, 34, 55, 1, '#E9BC82');
  decor(73, 36, 55, 1, '#8E5F36');
  decor(117, 28, 7, 6, '#B8583F');
  decor(118, 28, 5, 1, '#D97757');
  decor(118, 31, 5, 1, '#8F3F2C');
  decor(117, 28, 1, 6, '#D97757');
  decor(120, 24, 1, 4, '#3F7A4C');
  decor(119, 25, 1, 2, '#5DA364');
  decor(121, 25, 2, 1, '#5DA364');
  decor(117, 25, 2, 1, '#5DA364');
  decor(122, 24, 1, 2, '#79B87B');

  // Thanh treo dụng cụ bên trái cửa sổ.
  decor(45, 5, 27, 2, '#C98F55');
  decor(45, 5, 27, 1, '#E9BC82');
  decor(45, 7, 27, 1, '#8E5F36');
  decor(46, 4, 2, 2, '#7C8B94');
  decor(69, 4, 2, 2, '#7C8B94');
  // Môi gỗ treo.
  decor(49, 8, 2, 11, '#B8824D');
  decor(49, 8, 1, 11, '#E0B47C');
  decor(47, 19, 6, 4, '#8E5F36');
  decor(48, 20, 4, 2, '#D9A66A');
  decor(47, 19, 6, 1, '#5F6C76');
  // Cây đánh trứng treo.
  decor(56, 8, 2, 6, '#B8824D');
  decor(56, 8, 1, 6, '#E0B47C');
  decor(54, 14, 6, 1, '#7C8B94');
  decor(55, 15, 1, 6, '#7C8B94');
  decor(59, 15, 1, 6, '#7C8B94');
  decor(54, 21, 6, 1, '#7C8B94');
  decor(57, 15, 1, 6, '#C8D2DA');
  // Chùm tỏi khô treo.
  decor(66, 8, 1, 3, '#B8824D');
  decor(64, 11, 5, 4, '#F4E7C5');
  decor(65, 10, 3, 2, '#FFF9EA');
  decor(64, 15, 5, 3, '#E6D3A6');
  decor(66, 15, 1, 3, '#CBAE7C');
  decor(63, 16, 1, 2, '#FFF9EA');
  // Bóng đổ nhẹ dưới bệ cửa và gạch.
  decor(75, 37, 51, 1, '#D3DCC6');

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
  // --- Chi tiết mặt thớt (nét 1px) và vài gia vị trang trí bên trái. ---
  for (const [x, y, w, color] of [
    [34, 74, 16, '#FBE0B2'], [54, 81, 20, '#D9AD7D'], [92, 75, 18, '#FBE0B2'], [36, 86, 9, '#D9AD7D'],
    [82, 88, 16, '#FBE0B2'], [98, 99, 14, '#D9AD7D'], [34, 100, 12, '#FBE0B2'], [50, 112, 22, '#D9AD7D'],
    [88, 114, 30, '#FBE0B2'], [116, 86, 7, '#D9AD7D'],
  ] as const) decor(x, y, w, 1, color);
  // Vết xước / chấm thớt.
  decor(60, 77, 3, 1, '#D9AD7D'); decor(104, 84, 2, 1, '#D9AD7D'); decor(76, 108, 3, 1, '#FBE0B2');
  // Lỗ treo thớt góc phải.
  decor(113, 76, 5, 5, '#8E5F36');
  decor(114, 77, 3, 3, '#654A37');
  decor(114, 77, 2, 1, '#F2C996');
  // Cọng rau mùi / ngò rí trang trí góc trái dưới thớt.
  decor(36, 110, 1, 5, '#4F8B57'); decor(38, 109, 1, 5, '#4F8B57'); decor(40, 110, 1, 4, '#4F8B57');
  decor(36, 109, 2, 1, '#79B87B'); decor(39, 108, 2, 1, '#79B87B'); decor(40, 109, 2, 1, '#79B87B');
  decor(37, 112, 1, 1, '#A9D8A0'); decor(39, 111, 1, 1, '#A9D8A0');
  // Quả ớt đỏ nhỏ + cuống xanh.
  decor(44, 108, 7, 4, '#B6382E');
  decor(45, 109, 6, 2, '#E55745');
  decor(45, 109, 2, 1, '#FF9E8C');
  decor(45, 111, 5, 1, '#8F2A22');
  decor(43, 108, 2, 2, '#4F8B57');
  decor(51, 108, 3, 1, '#3F7A4C');
  decor(53, 107, 1, 2, '#4F8B57');
  // Hạt tiêu đen rải rác.
  for (const [x, y] of [[37, 104], [40, 103], [42, 105], [35, 106], [46, 104], [49, 105], [43, 102]] as const) {
    decor(x, y, 1, 1, '#3A2B24');
  }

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

  // Lấp lánh nét 1px trên lưỡi dao ở các khung đang cắt.
  if ([1, 3, 4, 6, 7, 8].includes(frame)) {
    const gx = Math.round(x * SX);
    const gy = Math.round(y * SY);
    const strong = [3, 4, 6, 7].includes(frame);
    decor(gx + 21, gy + 4, 3, 1, '#FFFFFF');
    decor(gx + 22, gy + 3, 1, 3, '#FFFFFF');
    if (strong) {
      decor(gx + 17, gy + 6, 2, 1, '#FFFFFF');
      decor(gx + 18, gy + 5, 1, 3, '#FFFFFF');
      // Tia sáng nhỏ đầu mũi dao.
      decor(gx + 27, gy + 5, 1, 1, '#FFFFFF');
      decor(gx + 24, gy + 2, 1, 1, '#FFF7D6');
    }
  }

  return {
    width: outWidth, height: outHeight,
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
