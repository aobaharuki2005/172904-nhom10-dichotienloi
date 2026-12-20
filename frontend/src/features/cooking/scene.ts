import { COOKING_ACTIONS, type CookingActionId, type SceneKind } from './actions';
import { buildSprinkleScene, buildStoveScene } from './stoveScene';
import { buildLeafyCutScene, LEAF_CUT_FRAME_COUNT, type Leaf } from './cutScene';
import { INGREDIENT_PALETTE, normalizeVi, type IngredientKind, type PaletteColor } from './ingredients';

/**
 * Hoạt cảnh pixel 128×128 cho người mẫu nấu ăn.
 *
 * - Khung hình vuông 128×128: phần bếp chính vẽ theo lưới logic 64×44 rồi
 *   phóng 2× cho nét sắc, cộng thêm dải tường/kệ gia vị phía trên và sàn/thảm
 *   phía dưới vẽ trực tiếp ở lưới 128 để có chi tiết 1px.
 * - Nền bếp, nhân vật, dụng cụ, nguyên liệu đều được vẽ bằng điểm ảnh có viền
 *   và bóng đổ để nhìn rõ ở kích thước nhỏ.
 * - Mỗi thao tác có một `SceneKind` riêng; các thao tác cùng nhóm dùng chung
 *   trạm nhưng khác chuyển động, dụng cụ, hiệu ứng.
 * - Nguyên liệu truyền vào qua `palette` + `kind`, nên cùng một hoạt cảnh thay
 *   được bằng bất kỳ nguyên liệu nào mà không phải vẽ lại.
 */

export const SCENE_WIDTH = 128;
export const SCENE_HEIGHT = 128;

/** Lưới logic cũ (64×44) được phóng 2× và đặt lệch xuống 20px trong khung 128×128. */
const SCENE_SCALE = 2;
const SCENE_OFFSET_X = 0;
const SCENE_OFFSET_Y = 20;
const LOGICAL_WIDTH = 64;

function logicalX(x: number): number {
  return Math.round(x) * SCENE_SCALE + SCENE_OFFSET_X;
}

function logicalY(y: number): number {
  return Math.round(y) * SCENE_SCALE + SCENE_OFFSET_Y;
}

export interface SceneRun {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export interface CookingScene {
  width: number;
  height: number;
  runs: SceneRun[];
}

const C = {
  ink: '#3E2B22',
  inkSoft: '#6B4A35',
  wall: '#FFF4DD',
  wallDot: '#F1E0C2',
  wallLine: '#EAD7B6',
  tile: '#F8ECD4',
  tileLight: '#FEF8EA',
  grout: '#E3CDA6',
  woodTop: '#E9BA7D',
  woodMid: '#C98F55',
  woodEdge: '#9D6739',
  woodDark: '#7A4D2B',
  cabinet: '#EED8B0',
  cabinetDark: '#D4B589',
  cabinetLine: '#C1A070',
  cabinetIn: '#C7A675',
  floor: '#A77A4C',
  floorDark: '#8A6239',
  skin: '#F6C9A0',
  skinDark: '#DA9F76',
  skinLight: '#FFE4C8',
  hair: '#3F2B21',
  hairLight: '#5E3F2C',
  blush: '#F19D92',
  mouth: '#B85656',
  shirt: '#3E9A60',
  shirtLight: '#66C185',
  shirtDark: '#2A6F45',
  shirtEdge: '#1D5433',
  bandana: '#2F7D4F',
  bandanaLight: '#52A970',
  bandanaDark: '#1F5A38',
  apron: '#FFF9EC',
  apronShade: '#EBDFC8',
  apronEdge: '#D2C1A2',
  metal: '#97A5AF',
  metalDark: '#5F6C76',
  metalLight: '#D8E1E7',
  metalEdge: '#3F4952',
  board: '#DDA765',
  boardLight: '#F1C486',
  boardDark: '#A9743F',
  boardEdge: '#7D5129',
  pan: '#353B42',
  panLight: '#58606A',
  panInner: '#23272C',
  stove: '#4A5058',
  stoveDark: '#2E3339',
  white: '#FFFFFF',
  plateShade: '#DCE4EA',
  plateLine: '#B9C8D4',
  water: '#9DD8F1',
  waterDark: '#5BADD2',
  waterLight: '#DDF3FC',
  steamA: '#D3E2EA',
  steamB: '#F5FAFC',
  flameOuter: '#F5A524',
  flameMid: '#FFD166',
  flameCore: '#E5484D',
  green: '#4E9A5B',
  greenLight: '#8FD3A0',
  greenDark: '#2F6B40',
  stone: '#A8A29A',
  stoneDark: '#7C766E',
  stoneLight: '#CBC5BB',
  glass: '#DDF0F5',
  glassDark: '#A9CDD8',
  glassLight: '#F2FBFD',
  fridge: '#E6EEF2',
  fridgeShade: '#C4D4DC',
  steel: '#B8C4CC',
  steelDark: '#7C8B94',
  shadow: '#D9C09A',
  shadowDark: '#C4A77E',
  oil: '#F0C24B',
  oilDark: '#C9952A',
  dough: '#F2E3C2',
  doughShade: '#D8C49D',
  doughLight: '#FFF3D9',
  wood: '#96633A',
  fire: '#8C3B22',
  blue: '#6EC1E4',
  blueDark: '#3D8FB5',
  purple: '#8E6FB5',
} as const;

class PixelCanvas {
  private data: (string | null)[] = new Array(SCENE_WIDTH * SCENE_HEIGHT).fill(null);

  /** Vẽ 1 điểm logic (2×2 điểm ảnh) theo toạ độ 0..64 × 0..44 của hoạ cảnh cũ. */
  set(x: number, y: number, color: string | null | undefined): void {
    if (!color) return;
    const ix = logicalX(x);
    const iy = logicalY(y);
    if (ix < 0 || iy < 0 || ix + SCENE_SCALE > SCENE_WIDTH || iy + SCENE_SCALE > SCENE_HEIGHT) return;
    for (let dy = 0; dy < SCENE_SCALE; dy++) {
      for (let dx = 0; dx < SCENE_SCALE; dx++) {
        this.data[(iy + dy) * SCENE_WIDTH + ix + dx] = color;
      }
    }
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) this.set(x + xx, y + yy, color);
    }
  }

  /** Khung viền 1 logic px quanh hình chữ nhật. */
  frame(x: number, y: number, w: number, h: number, color: string): void {
    this.rect(x, y, w, 1, color);
    this.rect(x, y + h - 1, w, 1, color);
    this.rect(x, y, 1, h, color);
    this.rect(x + w - 1, y, 1, h, color);
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1): void {
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const tx = Math.round(x1);
    const ty = Math.round(y1);
    const dx = Math.abs(tx - cx);
    const dy = Math.abs(ty - cy);
    const sx = cx < tx ? 1 : -1;
    const sy = cy < ty ? 1 : -1;
    let err = dx - dy;
    const off = thickness > 1 ? -Math.floor((thickness - 1) / 2) : 0;
    for (let guard = 0; guard < 200; guard++) {
      this.rect(cx + off, cy + off, thickness, thickness, color);
      if (cx === tx && cy === ty) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }

  sprite(x: number, y: number, rows: string[], map: Record<string, string>, scale = 1): void {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const color = map[row[dx]];
        if (!color) continue;
        this.rect(x + dx * scale, y + dy * scale, scale, scale, color);
      }
    });
  }

  /** Vẽ trực tiếp 1 điểm ảnh trên lưới 128×128 (dùng cho họa tiết trang trí/nền). */
  rawSet(x: number, y: number, color: string | null | undefined): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!color || ix < 0 || iy < 0 || ix >= SCENE_WIDTH || iy >= SCENE_HEIGHT) return;
    this.data[iy * SCENE_WIDTH + ix] = color;
  }

  rawRect(x: number, y: number, w: number, h: number, color: string): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) this.rawSet(x0 + xx, y0 + yy, color);
    }
  }

  /** Nén điểm ảnh thành các hình chữ nhật ngang, gộp tiếp các dòng liền nhau. */
  toRuns(): SceneRun[] {
    const runs: SceneRun[] = [];
    const open = new Map<string, SceneRun>();
    for (let y = 0; y < SCENE_HEIGHT; y++) {
      const next = new Map<string, SceneRun>();
      let x = 0;
      while (x < SCENE_WIDTH) {
        const color = this.data[y * SCENE_WIDTH + x];
        if (!color) {
          x++;
          continue;
        }
        let w = 1;
        while (x + w < SCENE_WIDTH && this.data[y * SCENE_WIDTH + x + w] === color) w++;
        const key = `${x}:${w}:${color}`;
        const prev = open.get(key);
        if (prev) {
          prev.h++;
          next.set(key, prev);
        } else {
          const run: SceneRun = { x, y, w, h: 1, color };
          runs.push(run);
          next.set(key, run);
        }
        x += w;
      }
      open.clear();
      next.forEach((run, key) => open.set(key, run));
    }
    return runs;
  }
}

/* ------------------------------------------------------------------ */
/* Nền bếp                                                             */
/* ------------------------------------------------------------------ */

/**
 * Dải trang trí phía trên (20px) và phía dưới (20px) của khung 128×128.
 * Phần lõi 64×44 cũ được phóng 2× nằm giữa; hai dải này vẽ trực tiếp 1px để
 * khung hình vuông có thêm kệ gia vị, tranh treo, dụng cụ và sàn/thảm chi tiết.
 */
function drawExtendedKitchen(c: PixelCanvas): void {
  // --- Dải trên: tường, phào chỉ, tranh, thanh treo dụng cụ, kệ gia vị. ---
  c.rawRect(0, 0, SCENE_WIDTH, 20, C.wall);
  for (let x = 4; x < SCENE_WIDTH; x += 14) c.rawRect(x, 5, 1, 13, '#F9EACF');
  for (let y = 8; y < 19; y += 6) {
    for (let x = 8 + (((y - 8) / 6) % 2) * 6; x < SCENE_WIDTH; x += 22) c.rawRect(x, y, 2, 1, '#EFDDBD');
  }
  // Phào chỉ gỗ chạy ngang trần.
  c.rawRect(0, 0, SCENE_WIDTH, 1, '#C99A66');
  c.rawRect(0, 1, SCENE_WIDTH, 1, '#E9C994');
  c.rawRect(0, 2, SCENE_WIDTH, 1, '#F8E6C1');
  c.rawRect(0, 3, SCENE_WIDTH, 1, '#D9B784');
  c.rawRect(0, 4, SCENE_WIDTH, 1, '#F1DCB8');

  // Tranh treo tường nhỏ bên trái (họa tiết cà chua & lá).
  c.rawRect(6, 6, 22, 12, '#E6CFA9');
  c.rawRect(6, 5, 22, 12, '#9D6739');
  c.rawRect(7, 6, 20, 10, '#C98F55');
  c.rawRect(8, 7, 18, 8, '#FBF1DC');
  c.rawRect(6, 5, 22, 1, '#D9A66A');
  c.rawRect(6, 5, 1, 12, '#D9A66A');
  // Lá và quả trong tranh.
  c.rawRect(10, 12, 7, 1, '#5D8A4D');
  c.rawRect(11, 10, 2, 2, '#7FB069');
  c.rawRect(13, 9, 2, 2, '#5D8A4D');
  c.rawRect(14, 12, 2, 2, '#8FC47A');
  c.rawSet(11, 11, '#A9D38E');
  c.rawRect(20, 9, 4, 4, '#C94B3E');
  c.rawRect(21, 10, 2, 2, '#EF705D');
  c.rawSet(20, 9, '#FFC2B5');
  c.rawRect(21, 8, 2, 1, '#5D8A4D');

  // Thanh treo dụng cụ bằng gỗ, hai đầu bịt kim loại.
  c.rawRect(37, 4, 2, 4, '#7C8B94');
  c.rawRect(37, 4, 1, 2, '#D8E1E7');
  c.rawRect(79, 4, 2, 4, '#7C8B94');
  c.rawRect(79, 4, 1, 2, '#D8E1E7');
  c.rawRect(38, 5, 42, 1, '#D9A66A');
  c.rawRect(38, 6, 42, 1, '#9D6739');
  for (const x of [46, 56, 66, 74]) {
    c.rawRect(x, 7, 1, 2, '#5F6C76');
    c.rawSet(x - 1, 7, '#C8D2DA');
  }
  // Muôi gỗ.
  c.rawRect(45, 9, 2, 6, '#C98F55');
  c.rawRect(45, 9, 1, 6, '#E7B679');
  c.rawRect(43, 15, 6, 3, '#5F6C76');
  c.rawRect(44, 16, 4, 2, '#C8D2DA');
  c.rawSet(44, 16, '#F2F7FA');
  c.rawSet(47, 17, '#7C8B94');
  // Xẻng lật.
  c.rawRect(55, 9, 2, 5, '#C98F55');
  c.rawRect(55, 9, 1, 5, '#E7B679');
  c.rawRect(53, 14, 6, 5, '#5F6C76');
  c.rawRect(54, 15, 4, 3, '#C8D2DA');
  c.rawSet(55, 16, '#7C8B94');
  c.rawSet(57, 16, '#7C8B94');
  c.rawSet(54, 15, '#F2F7FA');
  // Đánh trứng.
  c.rawRect(65, 9, 2, 4, '#C98F55');
  c.rawRect(65, 9, 1, 4, '#E7B679');
  c.rawRect(63, 13, 6, 1, '#7C8B94');
  c.rawRect(62, 14, 1, 4, '#7C8B94');
  c.rawRect(69, 14, 1, 4, '#7C8B94');
  c.rawRect(63, 18, 6, 1, '#7C8B94');
  c.rawRect(65, 14, 2, 4, '#C8D2DA');
  c.rawSet(64, 15, '#F2F7FA');
  // Vợt lỗ.
  c.rawRect(73, 9, 2, 5, '#5F6C76');
  c.rawRect(73, 9, 1, 5, '#C8D2DA');
  c.rawRect(71, 14, 7, 5, '#5F6C76');
  c.rawRect(72, 15, 5, 3, '#C8D2DA');
  for (const [x, y] of [[73, 15], [75, 15], [73, 17], [75, 17]]) c.rawSet(x, y, '#7C8B94');

  // Kệ gỗ bên phải.
  c.rawRect(89, 15, 34, 2, '#E8D2AE');
  c.rawRect(88, 15, 2, 3, '#9D6739');
  c.rawRect(121, 15, 2, 3, '#9D6739');
  c.rawRect(86, 12, 40, 1, '#E7B679');
  c.rawRect(86, 13, 40, 1, '#D9A66A');
  c.rawRect(86, 14, 40, 1, '#9D6739');
  // Hũ sốt cà chua.
  c.rawRect(93, 5, 9, 7, '#B34737');
  c.rawRect(94, 6, 7, 5, '#E66A55');
  c.rawRect(95, 6, 1, 4, '#FFB3A3');
  c.rawRect(96, 8, 4, 2, '#FBF1DC');
  c.rawRect(97, 9, 2, 1, '#C98F55');
  c.rawRect(95, 3, 5, 2, '#5F6C76');
  c.rawRect(95, 3, 1, 2, '#C8D2DA');
  c.rawRect(96, 2, 3, 1, '#C8D2DA');
  c.rawSet(93, 5, '#FFF4DD'); c.rawSet(101, 5, '#FFF4DD');
  c.rawSet(93, 11, '#FFF4DD'); c.rawSet(101, 11, '#FFF4DD');
  // Hũ mật ong.
  c.rawRect(106, 5, 9, 7, '#B9872A');
  c.rawRect(107, 6, 7, 5, '#F2C14E');
  c.rawRect(108, 6, 1, 4, '#FFE7A3');
  c.rawRect(108, 8, 5, 2, '#FFF8EA');
  c.rawRect(109, 9, 3, 1, '#A9743F');
  c.rawRect(108, 3, 5, 2, '#9D6739');
  c.rawRect(108, 3, 1, 2, '#D9A66A');
  c.rawRect(109, 2, 3, 1, '#D9A66A');
  c.rawSet(106, 5, '#FFF4DD'); c.rawSet(114, 5, '#FFF4DD');
  c.rawSet(106, 11, '#FFF4DD'); c.rawSet(114, 11, '#FFF4DD');
  // Hũ thảo mộc.
  c.rawRect(118, 5, 9, 7, '#4E7D45');
  c.rawRect(119, 6, 7, 5, '#7FB069');
  c.rawRect(120, 6, 1, 4, '#BFE0A8');
  c.rawRect(120, 8, 5, 2, '#F1E7D6');
  c.rawRect(122, 8, 1, 2, '#C96A52');
  c.rawRect(120, 3, 5, 2, '#5F6C76');
  c.rawRect(120, 3, 1, 2, '#C8D2DA');
  c.rawRect(121, 2, 3, 1, '#C8D2DA');
  c.rawSet(118, 5, '#FFF4DD'); c.rawSet(126, 5, '#FFF4DD');
  c.rawSet(118, 11, '#FFF4DD'); c.rawSet(126, 11, '#FFF4DD');
  // Cối tiêu gỗ nhỏ bên trái kệ.
  c.rawRect(89, 8, 4, 5, '#8A5A32');
  c.rawRect(89, 8, 1, 5, '#C98F55');
  c.rawRect(89, 10, 4, 1, '#5F3B1F');
  c.rawRect(90, 6, 2, 2, '#D9A66A');
  c.rawRect(90, 5, 2, 1, '#5F6C76');

  // --- Dải dưới: sàn gỗ, chân tủ và thảm trải bếp. ---
  c.rawRect(0, 108, SCENE_WIDTH, 20, '#A77A4C');
  // Bóng chân tủ đổ xuống sàn.
  c.rawRect(0, 108, SCENE_WIDTH, 1, '#745434');
  c.rawRect(0, 109, SCENE_WIDTH, 1, '#8F6742');
  // Ván sàn ngang, mối nối so le.
  for (let y = 113; y < SCENE_HEIGHT; y += 5) {
    c.rawRect(0, y, SCENE_WIDTH, 1, '#8A6239');
    c.rawRect(0, y + 1, SCENE_WIDTH, 1, '#B98C5D');
  }
  for (const [y, x] of [[110, 18], [110, 76], [115, 42], [115, 108], [120, 12], [120, 82], [125, 48], [125, 112]]) {
    c.rawRect(x, y, 1, 3, '#8A6239');
  }
  c.rawRect(0, 110, 46, 1, '#B88B5C');
  c.rawRect(70, 115, 30, 1, '#B88B5C');
  c.rawRect(0, 120, 10, 1, '#B88B5C');

  // Thảm dệt trước quầy bếp.
  c.rawRect(18, 113, 92, 1, '#7C5A38');
  c.rawRect(16, 114, 96, 13, '#7A4630');
  c.rawRect(17, 115, 94, 11, '#D9A66A');
  c.rawRect(19, 116, 90, 9, '#BF5E48');
  c.rawRect(19, 117, 90, 1, '#F1D7A4');
  c.rawRect(19, 123, 90, 1, '#F1D7A4');
  // Họa tiết hình thoi và sọc dọc.
  for (let x = 23; x < 105; x += 9) {
    c.rawRect(x, 120, 3, 1, '#F1D7A4');
    c.rawSet(x + 1, 119, '#E8C07C');
    c.rawSet(x + 1, 121, '#7FA36A');
    c.rawSet(x + 1, 120, '#BF5E48');
  }
  for (let x = 26; x < 104; x += 9) {
    c.rawSet(x, 118, '#D98C6A');
    c.rawSet(x, 122, '#D98C6A');
  }
  // Tua rua hai đầu thảm.
  for (let y = 116; y < 125; y += 2) {
    c.rawRect(14, y, 2, 1, '#F1D7A4');
    c.rawRect(112, y, 2, 1, '#F1D7A4');
  }
}

/** Nét 1px trên mặt bàn, cánh tủ và bụi nắng cửa sổ (vẽ trước nhân vật/đồ vật). */
function drawNativeKitchenDetails(c: PixelCanvas, f: number): void {
  // Vân gỗ 1px chạy dọc mặt bàn (dải physical y 74..79).
  for (const [x, y, w, color] of [
    [6, 74, 14, '#F8D8A6'], [28, 74, 9, '#F8D8A6'], [54, 74, 16, '#F8D8A6'], [92, 74, 12, '#F8D8A6'], [114, 74, 9, '#F8D8A6'],
    [4, 75, 9, '#EEC48E'], [38, 75, 13, '#EEC48E'], [76, 75, 11, '#EEC48E'], [104, 75, 14, '#EEC48E'],
    [10, 76, 12, '#D6A169'], [44, 76, 8, '#D6A169'], [70, 76, 14, '#D6A169'], [100, 76, 7, '#D6A169'],
    [4, 77, 16, '#B67D48'], [32, 77, 11, '#B67D48'], [64, 77, 9, '#B67D48'], [86, 77, 16, '#B67D48'],
  ] as const) c.rawRect(x, y, w, 1, color);
  // Viền sáng/tối 1px trong từng cánh tủ và tay nắm.
  for (const [xL, xR] of [[4, 14], [20, 44], [50, 78], [84, 108], [116, 124]] as const) {
    c.rawRect(xL + 2, 86, xR - xL - 4, 1, '#F6E3BE');
    c.rawRect(xL + 2, 97, xR - xL - 4, 1, '#D1B282');
    c.rawRect(xL + 2, 90, 3, 1, '#D9BC8E');
    c.rawRect(xL + 2, 93, 5, 1, '#D9BC8E');
    const knobX = Math.round((xL + xR) / 2);
    c.rawRect(knobX - 2, 89, 4, 1, '#D8E1E7');
    c.rawRect(knobX - 2, 91, 4, 1, '#3F4952');
  }
  // Bụi nắng 1px bay chậm trong ô cửa sổ.
  for (let i = 0; i < 7; i++) {
    const x = 10 + ((i * 11 + Math.floor(f / 2) * 3) % 54);
    const y = 30 + ((i * 13 + f * 2) % 36);
    c.rawSet(x, y, i % 3 === 0 ? '#FFFFFF' : '#F8EBCF');
    if (i % 3 === 0 && f % 5 === i % 5) c.rawSet(x + 1, y, '#FFF7DE');
  }
}

const HOT_SCENES = new Set<SceneKind>([
  'preheat', 'toast', 'melt', 'caramelize', 'flip', 'toss_pan', 'drain_oil', 'dry', 'sear', 'saute',
  'stir', 'fry', 'brush', 'scramble', 'turn_off', 'heat', 'boil', 'simmer', 'braise', 'stew', 'soup',
  'steam', 'blanch', 'poach', 'reduce', 'thicken', 'bloom', 'skim', 'reheat', 'cover', 'uncover', 'cool',
  'keep_warm', 'measure', 'deep_fry', 'ladle', 'cook_rice', 'deodorize', 'porridge', 'double_boil',
  'pressure_cook', 'preheat_oven', 'roast', 'bake', 'grill', 'air_fry',
]);

/** Chi tiết 1px theo khung hình: hơi nước/than hồng quanh bếp khi nấu nóng. */
function drawNativeFrameAccents(c: PixelCanvas, scene: SceneKind, f: number): void {
  if (!HOT_SCENES.has(scene)) return;
  // Hơi nước mảnh bay lên phía trên nồi/chảo.
  for (let i = 0; i < 6; i++) {
    const phase = (f + i * 2) % 9;
    const x = 76 + i * 6 + ((f + i * 2) % 3);
    const y = 58 - phase * 3;
    if (y < 30 || y > 76) continue;
    c.rawSet(x, y, i % 2 === 0 ? '#FFFFFF' : '#E7F3F7');
    if (i % 3 === 0) c.rawSet(x + (phase % 2 === 0 ? 1 : -1), y + 1, '#F3FAFC');
  }
  // Tàn lửa/đốm gia vị 1px nhảy quanh bếp.
  for (let i = 0; i < 5; i++) {
    if ((f + i) % 3 === 0) continue;
    const x = 70 + ((i * 11 + f * 3) % 44);
    const y = 84 - ((f + i * 2) % 4);
    c.rawSet(x, y, i % 2 === 0 ? '#FFD166' : '#F5A524');
  }
}

function drawKitchen(c: PixelCanvas): void {
  // Tường và chấm trang trí.
  c.rect(0, 0, LOGICAL_WIDTH, 21, C.wall);
  for (let y = 2; y < 20; y += 4) {
    for (let x = 20 + ((y / 4) % 2) * 3; x < 44; x += 8) c.set(x, y, C.wallDot);
  }
  c.rect(0, 20, LOGICAL_WIDTH, 1, C.wallLine);

  // Cửa sổ bên trái, có rèm, mây và chậu cây nhỏ trên bệ.
  c.rect(2, 2, 16, 16, C.woodDark);
  c.rect(3, 3, 14, 14, C.blue);
  c.rect(3, 3, 14, 4, '#A7E0F4');
  c.rect(4, 11, 12, 2, '#84CBE6');
  // Mây.
  c.rect(5, 6, 3, 1, C.white);
  c.rect(6, 5, 3, 1, C.white);
  c.rect(9, 5, 2, 2, C.white);
  c.rect(10, 6, 3, 1, C.white);
  // Nắng.
  c.rect(13, 4, 2, 2, '#FFE27C');
  c.set(14, 3, '#FFE27C');
  c.set(15, 5, '#FFE27C');
  // Song cửa.
  c.rect(9, 3, 2, 14, C.woodDark);
  c.rect(3, 9, 14, 1, C.woodDark);
  // Bệ cửa và chậu cây.
  c.rect(1, 17, 18, 2, C.woodTop);
  c.rect(1, 18, 18, 1, C.woodEdge);
  c.rect(4, 14, 4, 3, '#C96F4A');
  c.rect(4, 14, 4, 1, '#E08B63');
  c.rect(5, 12, 1, 2, C.greenDark);
  c.rect(4, 12, 1, 1, C.green);
  c.rect(7, 11, 1, 3, C.greenDark);
  c.rect(8, 12, 1, 1, C.green);
  c.rect(6, 11, 1, 2, C.green);
  // Rèm hai bên.
  c.rect(2, 2, 2, 6, '#F4B6A0');
  c.rect(3, 2, 1, 2, '#F8C9B6');
  c.rect(15, 2, 2, 6, '#F4B6A0');
  c.rect(15, 2, 1, 2, '#F8C9B6');

  // Đồng hồ treo tường phía trên khu bếp (giữ nền sạch để trạm nấu nổi rõ).
  c.rect(39, 1, 6, 1, C.metalDark);
  c.rect(39, 4, 6, 1, C.metalDark);
  c.rect(39, 2, 1, 2, C.metalDark);
  c.rect(44, 2, 1, 2, C.metalDark);
  c.rect(40, 2, 4, 2, C.white);
  c.set(41, 2, C.ink); c.set(42, 3, C.ink); c.set(43, 3, C.flameCore);
  c.rect(41, 0, 2, 1, C.metalEdge);
  // Ốp tường phía sau bếp.
  c.rect(0, 20, LOGICAL_WIDTH, 7, C.tile);
  for (let x = 0; x < LOGICAL_WIDTH; x += 8) c.rect(x, 20, 1, 7, C.grout);
  c.rect(0, 23, LOGICAL_WIDTH, 1, C.grout);
  c.rect(0, 20, LOGICAL_WIDTH, 1, C.tileLight);
  for (const [x, y] of [[4, 21], [19, 25], [33, 21], [47, 25]] as const) c.rect(x, y, 3, 1, C.tileLight);

  // Mặt bàn, tủ dưới.
  c.rect(0, 27, LOGICAL_WIDTH, 3, C.woodTop);
  c.rect(0, 27, LOGICAL_WIDTH, 1, '#F3C98E');
  c.rect(0, 28, LOGICAL_WIDTH, 1, C.woodMid);
  c.rect(0, 29, LOGICAL_WIDTH, 1, C.woodEdge);
  c.rect(0, 30, LOGICAL_WIDTH, 13, C.cabinet);
  c.rect(0, 30, LOGICAL_WIDTH, 1, C.cabinetDark);
  for (const x of [8, 23, 40, 56]) c.rect(x, 30, 1, 12, C.cabinetLine);
  // Các cánh tủ có ô lõm và tay nắm.
  for (const [x, w] of [[2, 5], [10, 12], [25, 14], [42, 12], [58, 4]] as const) {
    c.frame(x, 32, w, 8, C.cabinetDark);
    c.rect(x + 1, 33, w - 2, 6, C.cabinet);
    c.rect(x + Math.floor(w / 2) - 1, 35, 2, 1, C.metalDark);
  }
  // Khăn lau treo trên tay nắm tủ.
  c.rect(28, 35, 4, 4, '#F4C4B0');
  c.rect(28, 35, 4, 1, '#FBE0D4');
  c.rect(31, 37, 1, 2, '#D99C86');
  c.rect(0, 42, LOGICAL_WIDTH, 1, C.cabinetLine);
  c.rect(0, 43, LOGICAL_WIDTH, 1, C.floor);
  for (let x = 3; x < LOGICAL_WIDTH; x += 11) c.rect(x, 43, 5, 1, C.floorDark);
}

/* ------------------------------------------------------------------ */
/* Nhân vật pixel                                                      */
/* ------------------------------------------------------------------ */

function drawCharacter(c: PixelCanvas, frame: number): void {
  const f = frame;
  const blink = f % 10 === 5 || f % 10 === 6;
  const bob = f % 4 === 2 ? 1 : 0;
  const tail = [0, 1, 0, -1][f % 4];
  const mouthOpen = f % 8 === 3 || f % 8 === 7;

  // Bóng đổ nhẹ phía sau nhân vật để tách khỏi tường.
  c.rect(24, 16, 14, 11, C.wallLine);

  // Tay trái khoanh trước bụng, bàn tay đặt trên mép bàn.
  c.rect(20, 17, 4, 4, C.shirt);
  c.rect(20, 17, 1, 4, C.shirtDark);
  c.rect(21, 17, 2, 1, C.shirtLight);
  c.rect(21, 21, 2, 1, C.shirtEdge);
  c.rect(20, 22, 3, 4, C.skin);
  c.rect(20, 22, 1, 4, C.skinDark);
  c.rect(21, 23, 1, 2, C.skinLight);
  c.rect(19, 25, 4, 3, C.skin);
  c.rect(18, 26, 5, 2, C.skin);
  c.frame(18, 25, 6, 4, C.skinDark);
  c.rect(20, 25, 3, 2, C.skin);
  c.rect(20, 26, 2, 1, C.skinLight);

  // Thân áo xanh, viền và nếp gấp.
  c.rect(24, 16, 13, 11, C.shirt);
  c.rect(24, 16, 1, 11, C.shirtLight);
  c.rect(35, 16, 2, 11, C.shirtDark);
  c.rect(24, 16, 13, 1, C.shirtDark);
  c.rect(24, 26, 13, 1, C.shirtEdge);
  c.rect(29, 16, 4, 1, C.skinDark);
  c.rect(27, 16, 2, 1, C.skin);
  c.rect(33, 16, 2, 1, C.skin);

  // Tạp dề trắng, dây đeo và túi đựng thìa.
  c.rect(27, 17, 2, 1, C.apron);
  c.rect(33, 17, 2, 1, C.apron);
  c.rect(28, 18, 8, 9, C.apron);
  c.rect(28, 18, 1, 9, C.apronEdge);
  c.rect(35, 18, 1, 9, C.apronShade);
  c.rect(28, 26, 8, 1, C.apronEdge);
  c.rect(29, 19, 5, 1, C.white);
  // Túi tạp dề.
  c.rect(29, 22, 5, 4, C.apronShade);
  c.frame(29, 22, 5, 4, C.apronEdge);
  c.rect(30, 22, 1, 1, C.metalLight);
  c.rect(31, 21, 1, 2, C.woodDark);
  c.rect(32, 23, 2, 1, C.apronEdge);

  // Cổ và đầu (gật nhẹ theo nhịp).
  c.rect(29, 14 + bob, 4, 3, C.skinDark);
  c.rect(30, 14 + bob, 2, 2, C.skin);
  c.rect(29, 15 + bob, 1, 1, C.skin);

  // Tóc sau và đỉnh.
  c.rect(26, 5 + bob, 9, 2, C.hair);
  c.rect(25, 6 + bob, 10, 4, C.hair);
  c.rect(24, 8 + bob, 2, 3, C.hair);
  c.rect(34, 7 + bob, 2, 3, C.hair);
  c.rect(27, 4 + bob, 7, 1, C.hair);
  c.rect(28, 4 + bob, 3, 1, C.hairLight);
  c.rect(35, 8 + bob, 1, 2, C.hairLight);
  // Viền tóc sẫm.
  c.rect(26, 4 + bob, 9, 1, C.ink);
  c.rect(25, 5 + bob, 1, 3, C.ink);
  c.rect(35, 6 + bob, 1, 3, C.ink);

  // Mặt.
  c.rect(26, 8 + bob, 9, 6, C.skin);
  c.rect(27, 14 + bob, 7, 1, C.skinDark);
  c.rect(26, 13 + bob, 1, 1, C.skin);
  c.rect(35, 13 + bob, 1, 1, C.skin);
  c.rect(25, 10 + bob, 1, 3, C.skin);
  c.rect(36, 11 + bob, 1, 2, C.skin);
  c.set(25, 11 + bob, C.skinDark);
  c.set(36, 12 + bob, C.skinDark);
  c.rect(27, 12 + bob, 1, 2, C.skinLight);
  c.rect(32, 12 + bob, 2, 1, C.skinLight);

  // Khăn rằn xanh, nút thắt và đuôi khăn bay nhẹ.
  c.rect(25, 6 + bob, 11, 2, C.bandana);
  c.rect(26, 6 + bob, 8, 1, C.bandanaLight);
  c.rect(25, 7 + bob, 11, 1, C.bandanaDark);
  c.rect(23, 7 + bob, 2, 2, C.bandana);
  c.rect(22, 8 + bob, 2, 2, C.bandanaDark);
  c.rect(21 + tail, 9 + bob, 2, 1, C.bandana);
  c.rect(20 + tail, 10 + bob, 2, 2, C.bandanaDark);
  c.rect(21 + tail, 11 + bob, 1, 1, C.bandanaLight);
  c.set(24, 6 + bob, C.bandanaLight);

  // Tóc mái lởm chởm dưới khăn.
  c.rect(26, 8 + bob, 2, 1, C.hair);
  c.rect(30, 8 + bob, 2, 1, C.hair);
  c.rect(34, 8 + bob, 1, 1, C.hair);

  // Lông mày, mắt, má hồng, mũi, miệng.
  c.rect(27, 9 + bob, 2, 1, C.hairLight);
  c.rect(32, 9 + bob, 2, 1, C.hairLight);
  if (blink) {
    c.rect(27, 11 + bob, 2, 1, C.ink);
    c.rect(32, 11 + bob, 2, 1, C.ink);
  } else {
    c.rect(27, 10 + bob, 2, 3, C.ink);
    c.rect(32, 10 + bob, 2, 3, C.ink);
    c.set(27, 10 + bob, C.white);
    c.set(32, 10 + bob, C.white);
    c.set(28, 12 + bob, C.hairLight);
    c.set(33, 12 + bob, C.hairLight);
  }
  c.rect(26, 12 + bob, 1, 1, C.blush);
  c.rect(34, 12 + bob, 1, 1, C.blush);
  c.rect(30, 12 + bob, 1, 1, C.skinDark);
  if (mouthOpen) {
    c.rect(29, 13 + bob, 3, 2, C.mouth);
    c.set(30, 13 + bob, C.white);
  } else {
    c.rect(29, 13 + bob, 3, 1, C.mouth);
    c.set(32, 12 + bob, C.mouth);
  }
}

interface Pose {
  hx: number;
  hy: number;
  tool?:
    | 'knife'
    | 'peeler'
    | 'scraper'
    | 'spoon'
    | 'spatula'
    | 'whisk'
    | 'shaker'
    | 'ladle'
    | 'masher'
    | 'pestle'
    | 'brush'
    | 'tongs'
    | 'fork'
    | 'none';
  tx?: number;
  ty?: number;
  raised?: boolean;
  /** Cánh tay vung thấp/cao khác thường (ví dụ xóc chảo). */
  lift?: number;
}

function drawArm(c: PixelCanvas, hx: number, hy: number): void {
  const sx = 35;
  const sy = 17;
  const dx = hx - sx;
  const dy = hy - sy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const sleeve = Math.min(len * 0.48, 7);
  const ex = Math.round(sx + ux * sleeve);
  const ey = Math.round(sy + uy * sleeve);
  // Viền cánh tay sẫm phía dưới để nổi trên nền.
  c.line(sx, sy + 2, ex, ey + 2, C.shirtEdge, 1);
  c.line(ex, ey, hx, hy, C.skinDark, 3);
  c.line(sx, sy, ex, ey, C.shirt, 3);
  c.line(sx, sy, ex, ey, C.shirtLight, 1);
  c.line(sx, sy + 2, ex, ey + 1, C.shirtDark, 1);
  // Tay áo xắn và cổ tay.
  c.rect(ex - 1, ey - 1, 3, 3, C.shirtLight);
  c.rect(ex - 1, ey + 1, 3, 1, C.shirtEdge);
  c.line(ex, ey, hx, hy, C.skin, 2);
  // Bàn tay.
  c.rect(hx - 1, hy - 1, 4, 4, C.skinDark);
  c.rect(hx - 1, hy - 1, 3, 3, C.skin);
  c.rect(hx - 1, hy - 1, 2, 1, C.skinLight);
  c.set(hx + 1, hy + 1, C.skinDark);
}

/* ------------------------------------------------------------------ */
/* Họa tiết dùng chung                                                 */
/* ------------------------------------------------------------------ */

function ingredientMap(palette: PaletteColor, kind: IngredientKind): Record<string, string> {
  return {
    a: palette.main,
    b: palette.dark,
    c: palette.light,
    o: C.ink,
    g: C.green,
    G: C.greenDark,
    w: C.white,
    y: '#F7C948',
    Y: '#D99A1E',
    k: C.ink,
    r: '#E5484D',
    R: '#B42318',
    s: kind === 'neutral' ? C.inkSoft : palette.dark,
    p: '#F4B3C2',
  };
}

const GLYPHS: Record<IngredientKind, string[]> = {
  tomato: ['.G.g.G.', '..GgG..', '.ooooo.', 'oacccao', 'oaaaabo', '.ooooo.'],
  egg: ['.ooooo.', 'owwwwwo', 'owyyywo', 'owyyYwo', 'owwwwwo', '.ooooo.'],
  fish: ['..ooooo..', '.oacaaao.', 'oacaaaaao', 'oaaaakkao', 'oaaaaaoo.', '.ooooo...'],
  meat: ['..ooooo..', '.oacccaao', 'oacaacaao', 'oaaacaabo', 'oacaaaabo', '.ooooooo.'],
  greens: ['.g..g....', 'gGggGg...', 'oGGGGGGo.', '.oGGGGGo.', '..oGGo...', '..oGGGo..'],
  carrot: ['gg.......', 'gGggggo..', 'o.oaaaao.', '..oaabao.', '..ooaao..', '...ooo...'],
  tofu: ['.ooooo.', 'oacccao', 'oaaaaao', 'oaaaabo', '.ooooo.'],
  bread: ['.oooooo.', 'ocaaaaao', 'oacacaao', 'oaaaaabo', '.oooooo.'],
  spice: ['..oo..', '.oaaao', '.oaaao', 'oaaabo', 'oaabbo', '.oooo.'],
  liquid: ['..o..', '.oao.', '.oao.', 'oaaco', 'oaaao', '.ooo.'],
  neutral: ['.ooooo.', 'oacccao', 'oaaaaao', 'oaaaabo', '.ooooo.'],
};

function drawIngredient(
  c: PixelCanvas,
  kind: IngredientKind,
  x: number,
  y: number,
  palette: PaletteColor,
  scale = 1,
): void {
  c.sprite(x, y, GLYPHS[kind], ingredientMap(palette, kind), scale);
}

export function buildIngredientSprite(kind: IngredientKind, palette: PaletteColor): CookingScene {
  const canvas = new PixelCanvas();
  drawIngredient(canvas, kind, 0, 0, palette);
  return { width: Math.max(...GLYPHS[kind].map(row => row.length)), height: GLYPHS[kind].length, runs: canvas.toRuns() };
}

function drawBits(c: PixelCanvas, x: number, y: number, count: number, palette: PaletteColor, phase = 0, spread = 9): void {
  for (let i = 0; i < count; i++) {
    const bx = x + ((i * 3 + phase) % spread);
    const by = y + ((i * 2 + Math.floor(i / 3)) % 3);
    c.rect(bx, by, 2, 2, i % 3 === 0 ? palette.light : palette.main);
    c.set(bx, by, C.ink);
    c.set(bx + 1, by + 1, i % 2 === 0 ? palette.dark : palette.main);
  }
}

function drawSteam(c: PixelCanvas, x: number, topY: number, f: number, puffs = 3, strong = false): void {
  for (let i = 0; i < puffs; i++) {
    const rise = (f + i * 2) % 5;
    const sway = [0, 1, 0, -1][(f + i) % 4];
    const cx = x + i * 4 + sway;
    const cy = topY - rise;
    c.rect(cx, cy, 2, 1, strong ? C.steamB : C.steamA);
    c.set(cx + 1, cy - 1, strong ? C.steamB : C.steamA);
    c.rect(cx + (i % 2 ? 1 : -1), cy - 2, 1, 2, C.steamA);
    if (strong) c.set(cx + 2, cy, C.white);
  }
}

function drawSmoke(c: PixelCanvas, x: number, topY: number, f: number, puffs = 3): void {
  for (let i = 0; i < puffs; i++) {
    const rise = (f + i) % 6;
    const cx = x + i * 4 + [0, 1, 1, 0, -1][(f + i) % 5];
    const cy = topY - rise;
    c.rect(cx, cy, 2, 1, '#B7B1AA');
    c.rect(cx + 1, cy - 1, 2, 1, '#D6D0C8');
    c.rect(cx, cy - 2, 1, 2, '#CBC5BD');
  }
}

function drawFlame(c: PixelCanvas, x: number, baseY: number, f: number, level: number): void {
  if (level <= 0) return;
  const maxH = Math.max(1, Math.round(level * 5));
  for (let i = 0; i < 3; i++) {
    const flick = (f + i) % 2;
    const h = Math.max(1, maxH - flick + (i === 1 ? 1 : 0));
    for (let k = 0; k < h; k++) {
      const y = baseY - k;
      c.set(x + i, y, k === h - 1 ? C.flameOuter : k === 0 ? C.flameCore : C.flameMid);
      if (i === 1 && k === h - 2) c.set(x + i, y, '#FFF0B0');
    }
  }
}

function drawSparkles(c: PixelCanvas, x: number, y: number, f: number, colors: [string, string] = ['#F5A524', C.white]): void {
  const pts = [
    [x, y],
    [x + 6, y + 2],
    [x + 2, y + 6],
    [x + 8, y + 7],
  ];
  const active = f % pts.length;
  pts.forEach(([px, py], i) => {
    if (i !== active && i !== (active + 1) % pts.length) return;
    const col = colors[i % 2];
    c.set(px, py, col);
    c.set(px - 1, py, colors[(i + 1) % 2]);
    c.set(px + 1, py, colors[(i + 1) % 2]);
    c.set(px, py - 1, colors[(i + 1) % 2]);
    c.set(px, py + 1, colors[(i + 1) % 2]);
  });
}

function drawBubble(c: PixelCanvas, x: number, y: number, color: string = C.white, size = 1): void {
  if (size <= 1) {
    c.set(x, y, color);
    c.set(x + 1, y, color);
    c.set(x, y + 1, C.waterLight);
  } else {
    c.rect(x, y, 3, 2, C.waterLight);
    c.frame(x - 1, y - 1, 4, 4, color);
    c.set(x, y, C.white);
  }
}

function drawDrops(c: PixelCanvas, x: number, y: number, f: number, color: string = C.water, count = 4): void {
  for (let i = 0; i < count; i++) {
    const dx = x + ((i * 3 + f) % 9);
    const dy = y + ((f + i) % 4);
    c.set(dx, dy, color);
    c.set(dx, dy + 1, C.waterDark);
    if ((i + f) % 3 === 0) c.set(dx + 1, dy, C.waterLight);
  }
}

/** Vệt chuyển động dạng cung nhỏ khi tay vung dụng cụ. */
function drawArc(c: PixelCanvas, cx: number, cy: number, r: number, f: number, color: string = C.steamA): void {
  const a = ((f % 8) / 8) * Math.PI * 2;
  for (let i = 0; i < 3; i++) {
    const ang = a + i * 0.35;
    c.set(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * (r * 0.45)), color);
  }
}

function shadow(c: PixelCanvas, x: number, y: number, w: number): void {
  c.rect(x, y, w, 1, C.shadowDark);
}

/* ------------------------------------------------------------------ */
/* Dụng cụ                                                             */
/* ------------------------------------------------------------------ */

function drawKnife(c: PixelCanvas, hx: number, hy: number): void {
  // Cán dao nằm trong lòng bàn tay, lưỡi dao hướng thẳng xuống thớt.
  c.rect(hx - 1, hy - 2, 2, 4, C.woodDark);
  c.rect(hx - 1, hy - 2, 1, 4, C.woodMid);
  c.rect(hx - 1, hy + 2, 2, 1, C.metalDark);
  c.rect(hx - 2, hy + 3, 4, 9, C.metalLight);
  c.rect(hx + 1, hy + 3, 1, 9, C.metal);
  c.rect(hx - 2, hy + 3, 4, 1, C.metalDark);
  c.set(hx - 2, hy + 4, C.metal);
  c.rect(hx - 2, hy + 11, 3, 1, C.white);
  c.set(hx - 2, hy + 12, C.white);
  c.set(hx - 3, hy + 11, C.metal);
}

function drawPeeler(c: PixelCanvas, hx: number, hy: number): void {
  c.rect(hx - 1, hy, 2, 4, C.woodDark);
  c.rect(hx - 1, hy, 1, 4, C.woodMid);
  c.rect(hx - 2, hy + 4, 4, 1, C.metalLight);
  c.rect(hx - 2, hy + 4, 4, 1, C.metalEdge);
  c.rect(hx - 1, hy + 5, 2, 3, C.metalLight);
  c.rect(hx, hy + 5, 1, 2, C.stove);
  c.set(hx - 2, hy + 4, C.ink);
  c.set(hx + 1, hy + 4, C.ink);
}

function drawScraper(c: PixelCanvas, hx: number, hy: number): void {
  c.rect(hx - 1, hy - 1, 5, 2, C.woodDark);
  c.rect(hx, hy - 1, 3, 1, C.woodMid);
  c.rect(hx + 4, hy - 2, 2, 4, C.metalLight);
  c.rect(hx + 5, hy - 2, 1, 4, C.metal);
  c.set(hx + 4, hy - 2, C.metalEdge);
  c.set(hx + 4, hy + 1, C.metalEdge);
}

function drawSpoon(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.metalEdge, 3);
  c.line(hx, hy, tx, ty, C.woodMid, 2);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  c.rect(bx - 2, by - 1, 4, 4, C.metalEdge);
  c.rect(bx - 1, by - 1, 3, 3, C.metalLight);
  c.rect(bx - 1, by, 2, 1, C.white);
}

function drawSpatula(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.ink, 3);
  c.line(hx, hy, tx, ty, C.wood, 2);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  c.rect(bx - 2, by - 1, 5, 3, C.metalEdge);
  c.rect(bx - 2, by - 1, 5, 2, C.metalLight);
  c.set(bx - 1, by - 1, C.stove);
  c.set(bx + 1, by - 1, C.stove);
  c.rect(bx - 1, by + 1, 3, 1, C.metal);
}

function drawWhisk(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.ink, 3);
  c.line(hx, hy, tx, ty, C.woodMid, 2);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  // Bồng phới lồng dạng vòng.
  c.frame(bx - 3, by - 1, 7, 6, C.metalEdge);
  c.rect(bx - 2, by, 5, 4, C.metalLight);
  c.rect(bx - 1, by + 1, 2, 2, C.white);
  for (const x of [bx - 2, bx, bx + 2]) c.rect(x, by + 2, 1, 3, C.metal);
  c.set(bx - 3, by + 4, C.metalEdge);
  c.set(bx + 3, by + 4, C.metalEdge);
}

function drawLadle(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.ink, 3);
  c.line(hx, hy, tx, ty, C.metal, 2);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  c.rect(bx - 2, by - 1, 5, 4, C.metalEdge);
  c.rect(bx - 2, by - 1, 5, 3, C.metalLight);
  c.rect(bx - 1, by, 3, 1, C.steamA);
  c.rect(bx - 1, by + 2, 3, 1, C.metalDark);
}

function drawPestle(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.stoneDark, 4);
  c.line(hx, hy, tx, ty, C.stoneLight, 2);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  c.rect(bx - 2, by - 1, 5, 4, C.stoneDark);
  c.rect(bx - 1, by - 1, 3, 3, C.stoneLight);
}

function drawMasher(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.woodDark, 3);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  c.rect(bx - 2, by - 1, 5, 3, C.metalEdge);
  c.rect(bx - 2, by - 1, 5, 2, C.metalLight);
  for (const x of [bx - 1, bx + 1]) c.set(x, by, C.stove);
}

function drawBrush(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.ink, 3);
  c.line(hx, hy, tx, ty, C.woodMid, 2);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  c.rect(bx - 1, by - 1, 3, 2, C.metalDark);
  c.rect(bx - 2, by + 1, 5, 2, '#F4E3B8');
  c.rect(bx - 2, by + 1, 5, 1, '#FBEED0');
  c.set(bx - 2, by + 3, C.oil);
  c.set(bx + 1, by + 3, C.oil);
}

function drawShaker(c: PixelCanvas, hx: number, hy: number, f: number, palette: PaletteColor): void {
  c.rect(hx - 1, hy - 1, 3, 5, C.metalEdge);
  c.rect(hx - 1, hy - 1, 2, 5, C.metalLight);
  c.rect(hx - 1, hy - 2, 3, 1, C.metalDark);
  c.rect(hx, hy - 3, 1, 1, C.metalDark);
  // Gia vị rơi xuống thành bụi.
  for (let i = 0; i < 6; i++) {
    if ((f + i) % 3 === 0) continue;
    const gx = hx + 2 + ((i * 2 + f) % 5);
    const gy = hy + 2 + i;
    c.set(gx, gy, i % 2 ? palette.light : palette.main);
  }
}

function drawTongs(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.ink, 2);
  c.line(hx + 2, hy, tx + 2, ty, C.metalEdge, 2);
  c.line(hx, hy, tx, ty, C.metalLight, 1);
  c.line(hx + 2, hy, tx + 2, ty, C.metal, 1);
  c.set(Math.round(tx), Math.round(ty), C.ink);
  c.set(Math.round(tx) + 2, Math.round(ty), C.ink);
}

function drawFork(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, C.ink, 3);
  c.line(hx, hy, tx, ty, C.metal, 2);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  c.rect(bx - 1, by - 1, 5, 1, C.metalLight);
  c.rect(bx - 1, by, 1, 2, C.metalEdge);
  c.rect(bx + 1, by, 1, 2, C.metalEdge);
  c.rect(bx + 3, by, 1, 2, C.metalEdge);
}

/* ------------------------------------------------------------------ */
/* Trạm cố định                                                        */
/* ------------------------------------------------------------------ */

function drawBoard(c: PixelCanvas): void {
  c.rect(41, 29, 22, 1, C.shadowDark);
  c.rect(40, 28, 23, 1, C.boardEdge);
  c.rect(40, 25, 23, 3, C.board);
  c.rect(40, 25, 23, 1, C.boardLight);
  c.rect(40, 27, 23, 1, C.boardDark);
  c.rect(60, 26, 2, 1, C.boardDark);
  // Vân gỗ và lỗ treo.
  c.rect(45, 26, 5, 1, C.boardLight);
  c.rect(53, 27, 4, 1, C.boardEdge);
  c.rect(42, 26, 1, 1, C.boardEdge);
  c.set(41, 26, C.ink);
  c.rect(39, 26, 2, 1, C.woodEdge);
}

function drawSink(c: PixelCanvas, flowing: boolean, f: number): void {
  // Bồn rửa.
  c.rect(43, 23, 19, 6, C.metalLight);
  c.frame(42, 22, 21, 8, C.metalDark);
  c.rect(44, 24, 17, 4, '#7FA8BA');
  c.rect(45, 25, 15, 2, '#5F8FA4');
  c.rect(46, 25, 13, 1, '#4E7F95');
  c.rect(45, 23, 15, 1, C.waterLight);
  c.set(52, 27, C.metalEdge);
  c.set(53, 27, C.metalEdge);
  c.rect(42, 29, 21, 1, C.shadowDark);
  // Vòi nước uốn cong.
  c.rect(56, 10, 3, 13, C.metal);
  c.rect(56, 10, 1, 13, C.metalLight);
  c.rect(58, 10, 1, 13, C.metalDark);
  c.rect(53, 9, 4, 1, C.metalDark);
  c.rect(50, 8, 5, 2, C.metal);
  c.rect(50, 8, 4, 1, C.metalLight);
  c.rect(49, 9, 3, 6, C.metal);
  c.rect(49, 9, 1, 6, C.metalLight);
  c.rect(51, 9, 1, 6, C.metalDark);
  c.rect(48, 15, 5, 2, C.metalDark);
  c.rect(49, 15, 3, 1, C.metalLight);
  // Núm vặn.
  c.rect(53, 11, 2, 2, C.metalDark);
  c.rect(60, 11, 2, 2, C.metalDark);
  c.rect(56, 22, 3, 3, C.metalLight);
  c.frame(55, 21, 5, 5, C.metalDark);
  c.set(57, 22, C.flameCore);
  if (flowing) {
    // Dòng nước chảy uốn lượn tới miệng bồn.
    for (let i = 0; i < 8; i++) {
      const wy = 17 + i;
      const wx = 50 + (i + f) % 2;
      c.set(wx, wy, C.waterLight);
      c.set(wx + 1, wy, C.water);
      if ((i + f) % 3 === 0) c.set(wx + 2, wy, C.water);
    }
    c.rect(48, 24, 3, 1, C.waterLight);
    c.set(45 + (f % 4), 25, C.white);
    c.set(54 - (f % 5), 25, C.white);
  }
}

function drawBowl(c: PixelCanvas, tone: 'white' | 'green' | 'glass' = 'white'): void {
  const body = tone === 'green' ? '#CDE8D2' : tone === 'glass' ? C.glass : '#F8F1E4';
  const shade = tone === 'green' ? '#A9D3B2' : tone === 'glass' ? C.glassDark : '#DFD2BC';
  const rim = tone === 'glass' ? C.glassLight : C.white;
  c.rect(45, 29, 14, 1, C.shadowDark);
  c.rect(42, 19, 20, 2, rim);
  c.rect(42, 20, 20, 1, shade);
  c.rect(42, 19, 20, 1, C.white);
  c.frame(42, 19, 20, 2, C.plateLine);
  c.rect(43, 21, 18, 4, body);
  c.rect(44, 25, 16, 1, shade);
  c.rect(46, 26, 12, 1, body);
  c.rect(47, 27, 10, 1, shade);
  c.rect(48, 28, 8, 1, C.plateLine);
  c.rect(43, 21, 1, 4, shade);
  c.rect(59, 21, 2, 4, shade);
  // Viền miệng bát có chấm nhấn.
  c.set(44, 19, shade);
  c.set(59, 19, shade);
  c.rect(45, 22, 2, 2, C.white);
}

function drawPotBase(c: PixelCanvas, withLid = false, lidLift = 0): void {
  c.rect(42, 29, 20, 1, C.shadowDark);
  // Quai nồi.
  c.rect(39, 17, 4, 2, C.metalDark);
  c.rect(39, 17, 3, 1, C.metal);
  c.rect(61, 17, 4, 2, C.metalDark);
  c.rect(62, 17, 3, 1, C.metal);
  // Thân nồi.
  c.rect(43, 15, 18, 11, C.metal);
  c.rect(44, 15, 2, 11, C.metalLight);
  c.rect(56, 15, 4, 11, C.metalDark);
  c.rect(43, 25, 18, 1, C.metalEdge);
  c.frame(42, 15, 20, 11, C.metalEdge);
  // Miệng nồi.
  c.rect(41, 14, 22, 2, C.metalLight);
  c.rect(41, 15, 22, 1, C.metalDark);
  c.rect(41, 14, 22, 1, C.white);
  c.set(41, 14, C.metalDark);
  c.set(62, 14, C.metalDark);
  if (withLid) {
    const top = 11 + lidLift;
    c.rect(42, top, 20, 3, C.metalLight);
    c.rect(42, top + 2, 20, 1, C.metalDark);
    c.rect(42, top, 20, 1, C.white);
    c.rect(44, top + 1, 4, 1, C.white);
    c.rect(50, top - 2, 4, 2, C.metalDark);
    c.rect(51, top - 2, 2, 1, C.metal);
    c.set(42, top, C.metalDark);
    c.set(61, top, C.metalDark);
  }
}

function drawPanBase(c: PixelCanvas, flame = 0.7, f = 0): void {
  c.rect(42, 28, 21, 2, C.stove);
  c.rect(42, 28, 21, 1, C.stoveDark);
  c.rect(43, 29, 19, 1, C.metalEdge);
  c.rect(58, 29, 2, 1, C.metalLight);
  c.rect(44, 26, 16, 1, C.shadowDark);
  for (let i = 0; i < 5; i++) {
    const lvl = flame * (i === 2 ? 1 : 0.85);
    drawFlame(c, 44 + i * 3, 27, f + i, lvl);
  }
  // Chảo.
  c.rect(60, 20, 4, 2, C.woodDark);
  c.rect(61, 20, 3, 1, C.woodMid);
  c.set(63, 21, C.ink);
  c.rect(46, 20, 13, 1, C.panLight);
  c.rect(44, 21, 17, 1, C.pan);
  c.rect(43, 22, 19, 2, C.panInner);
  c.rect(44, 24, 17, 1, C.pan);
  c.rect(46, 25, 13, 1, C.panLight);
  c.rect(43, 22, 1, 2, C.panLight);
  c.rect(59, 20, 2, 2, C.pan);
  c.rect(45, 21, 3, 1, C.panLight);
}

function drawPlateBase(c: PixelCanvas): void {
  c.rect(45, 30, 14, 1, C.shadowDark);
  c.rect(47, 24, 10, 1, C.white);
  c.rect(45, 25, 14, 1, C.white);
  c.rect(43, 26, 18, 1, C.white);
  c.rect(42, 27, 20, 2, C.white);
  c.rect(43, 29, 18, 1, C.plateShade);
  c.rect(45, 30, 14, 1, C.plateLine);
  c.rect(45, 27, 14, 1, '#EEF3F6');
  c.rect(44, 28, 16, 1, C.plateShade);
  c.set(42, 27, C.plateLine);
  c.set(61, 27, C.plateLine);
  c.rect(46, 25, 4, 1, C.white);
}

function drawMortarBase(c: PixelCanvas): void {
  // Cối đá.
  c.rect(45, 29, 13, 1, C.shadowDark);
  c.rect(44, 26, 15, 3, C.stoneDark);
  c.rect(45, 26, 13, 1, C.stone);
  c.rect(44, 21, 15, 5, C.stone);
  c.rect(44, 21, 15, 1, C.stoneLight);
  c.rect(45, 22, 2, 4, C.stoneLight);
  c.rect(57, 22, 2, 4, C.stoneDark);
  c.rect(46, 21, 11, 2, C.stoneDark);
  c.rect(47, 22, 9, 1, '#6B655E');
  c.rect(44, 25, 15, 1, C.metalEdge);
  c.set(45, 25, C.stoneDark);
  c.set(57, 25, C.stoneDark);
}

function drawBlenderBase(c: PixelCanvas): void {
  c.rect(45, 29, 14, 1, C.shadowDark);
  c.rect(46, 25, 13, 4, C.stoveDark);
  c.rect(47, 25, 11, 1, C.stove);
  c.rect(53, 27, 3, 1, C.flameCore);
  c.rect(55, 27, 2, 1, C.metalLight);
  // Cối thủy tinh.
  c.rect(47, 13, 11, 12, C.glass);
  c.rect(47, 13, 1, 12, C.glassDark);
  c.rect(57, 13, 1, 12, C.glassDark);
  c.rect(48, 14, 2, 9, C.glassLight);
  c.frame(46, 12, 13, 13, C.metalDark);
  c.rect(48, 11, 8, 1, C.metalDark);
  c.rect(50, 10, 4, 1, C.metalLight);
  c.rect(49, 16, 7, 5, '#B7DCE8');
  c.rect(49, 16, 7, 1, C.glassLight);
  c.rect(50, 24, 5, 2, C.metalDark);
  c.rect(50, 24, 5, 1, C.metalLight);
}

function drawJarBase(c: PixelCanvas): void {
  c.rect(45, 29, 14, 1, C.shadowDark);
  c.rect(45, 12, 14, 17, C.glass);
  c.rect(45, 12, 2, 17, C.glassLight);
  c.rect(57, 12, 2, 17, C.glassDark);
  c.frame(44, 11, 16, 19, C.metalDark);
  c.rect(45, 10, 14, 2, C.metalDark);
  c.rect(46, 9, 12, 1, C.metalLight);
  c.rect(48, 8, 8, 1, C.metalDark);
  c.rect(46, 20, 12, 1, C.white);
  c.rect(45, 28, 14, 1, C.metalDark);
}

function drawScaleBase(c: PixelCanvas): void {
  c.rect(44, 29, 16, 1, C.shadowDark);
  // Đế cân điện tử.
  c.rect(46, 25, 14, 4, C.metalLight);
  c.rect(46, 25, 14, 1, C.white);
  c.rect(58, 26, 2, 3, C.metalDark);
  c.frame(45, 24, 16, 5, C.metalEdge);
  c.rect(48, 26, 7, 2, '#263238');
  c.rect(49, 26, 5, 1, '#7CE0A3');
  c.set(56, 26, C.flameCore);
  c.rect(56, 27, 1, 1, C.metalDark);
  // Mặt cân.
  c.rect(44, 22, 18, 2, C.metal);
  c.rect(44, 22, 18, 1, C.metalLight);
  c.frame(43, 21, 20, 4, C.metalEdge);
}

function drawColanderBase(c: PixelCanvas): void {
  // Bát hứng bên dưới.
  c.rect(45, 29, 14, 1, C.shadowDark);
  c.rect(43, 24, 18, 4, '#F8F1E4');
  c.rect(44, 28, 16, 1, C.plateShade);
  c.frame(42, 23, 20, 6, C.plateLine);
  c.rect(44, 24, 16, 1, C.white);
  // Rây/colander.
  c.rect(42, 15, 20, 2, C.metalLight);
  c.rect(41, 17, 22, 2, C.metal);
  c.rect(43, 19, 18, 4, C.metal);
  c.rect(46, 23, 12, 1, C.metalDark);
  c.rect(42, 15, 20, 1, C.white);
  c.rect(41, 17, 22, 1, C.metalDark);
  c.frame(42, 14, 20, 10, C.metalEdge);
  c.rect(40, 16, 2, 2, C.metalDark);
  c.rect(62, 16, 2, 2, C.metalDark);
  // Lỗ thoát nước.
  for (let y = 18; y <= 22; y += 2) {
    for (let x = 45 + (y % 4 === 0 ? 0 : 1); x <= 58; x += 3) c.set(x, y, C.metalEdge);
  }
}

function drawSifterBase(c: PixelCanvas): void {
  // Rây cầm tay phía trên bát.
  c.rect(45, 29, 14, 1, C.shadowDark);
  c.rect(42, 19, 20, 2, C.white);
  c.rect(42, 20, 20, 1, C.plateShade);
  c.frame(42, 19, 20, 2, C.plateLine);
  c.rect(43, 21, 18, 4, '#F8F1E4');
  c.rect(44, 25, 16, 1, C.plateShade);
  c.rect(47, 26, 10, 1, '#DFD2BC');
  c.rect(48, 27, 8, 1, C.plateLine);
  // Rây lưới.
  c.rect(48, 11, 12, 2, C.metalLight);
  c.rect(46, 13, 16, 4, C.metal);
  c.rect(46, 13, 16, 1, C.metalDark);
  c.rect(60, 13, 4, 2, C.woodDark);
  c.rect(61, 13, 3, 1, C.woodMid);
  c.frame(45, 12, 18, 6, C.metalEdge);
  for (let x = 48; x <= 58; x += 2) c.set(x, 15, C.metalEdge);
  for (let y = 14; y <= 16; y++) for (let x = 47; x <= 59; x++) if ((x + y) % 2 === 0) c.set(x, y, C.metalLight);
}

function drawFridgeBase(c: PixelCanvas, frozen: boolean, f: number): void {
  c.rect(43, 31, 19, 1, C.shadowDark);
  // Tủ mát/mini tủ đứng.
  c.rect(44, 6, 17, 25, C.fridge);
  c.frame(43, 5, 19, 26, C.steelDark);
  c.rect(44, 6, 17, 1, C.white);
  c.rect(59, 7, 2, 23, C.fridgeShade);
  // Cửa kính xanh xem bên trong.
  c.rect(46, 8, 11, 17, frozen ? '#BFE7F7' : '#D7F0FA');
  c.rect(46, 8, 11, 2, C.glassLight);
  c.frame(45, 7, 13, 19, C.steelDark);
  // Các tầng kệ và thực phẩm.
  for (const y of [13, 18, 23]) {
    c.rect(47, y, 9, 1, C.steel);
  }
  c.rect(48, 10, 2, 3, '#F2A65A');
  c.rect(51, 10, 2, 3, C.shirt);
  c.rect(54, 10, 2, 3, '#E5484D');
  c.rect(48, 15, 3, 3, C.dough);
  c.rect(52, 15, 2, 3, '#7DB6D9');
  c.rect(55, 15, 2, 3, paletteSafeGreen());
  c.rect(48, 20, 2, 3, '#E58E8E');
  c.rect(51, 20, 3, 3, '#F7D46B');
  c.rect(55, 20, 1, 3, '#8ED0A0');
  // Tay nắm cửa.
  c.rect(60, 13, 1, 6, C.steelDark);
  c.rect(60, 13, 1, 2, C.white);
  // Hạt tuyết/lạnh.
  if (frozen) {
    for (const [x, y] of [[48, 9], [54, 11], [50, 16], [56, 22]] as const) {
      const tw = (f + x + y) % 3 === 0;
      c.set(x, y, tw ? C.white : C.blue);
      c.set(x + 1, y, C.white);
      c.set(x, y + 1, tw ? C.blueDark : C.white);
    }
    c.rect(46, 27, 11, 2, '#D9EFF8');
    c.set(47 + (f % 8), 28, C.white);
  } else {
    for (let i = 0; i < 3; i++) {
      const cx = 46 + ((i * 4 + f) % 9);
      const cy = 27 - ((f + i) % 2);
      c.set(cx, cy, C.waterLight);
      c.set(cx + 1, cy, C.blue);
    }
  }
  // Ngăn đá phía trên có tem.
  c.rect(46, 6, 11, 1, C.steel);
  c.rect(48, 6, 5, 1, frozen ? C.white : C.blue);
}

function paletteSafeGreen(): string {
  return '#7CCB8C';
}

function drawMicrowaveBase(c: PixelCanvas, f: number): void {
  c.rect(43, 31, 19, 1, C.shadowDark);
  c.rect(43, 12, 19, 17, C.steel);
  c.rect(43, 12, 19, 1, C.white);
  c.rect(60, 13, 2, 16, C.steelDark);
  c.frame(42, 11, 21, 19, C.metalEdge);
  // Cửa kính.
  c.rect(45, 14, 12, 12, '#2E3B45');
  c.frame(44, 13, 14, 14, C.metalEdge);
  c.rect(46, 15, 10, 10, '#465863');
  // Đĩa xoay và ánh sáng vàng bên trong.
  c.rect(47, 23, 8, 1, C.metalLight);
  c.rect(48, 22, 6, 1, '#E8DCC8');
  const glow = (f % 4 < 2) ? '#F7D46B' : '#FFE9A8';
  c.rect(49, 18, 4, 4, glow);
  c.set(50, 19, '#F5A524');
  c.set(52, 20, '#F5A524');
  c.rect(50, 17, 1, 1, C.white);
  // Sóng vi ba.
  for (let i = 0; i < 3; i++) {
    const x = 46 + i * 3 + (f % 2);
    c.set(x, 16 + ((f + i) % 3), C.waterLight);
  }
  // Bảng điều khiển.
  c.rect(57, 14, 3, 3, '#263238');
  c.rect(58, 15, 1, 1, '#7CE0A3');
  c.rect(57, 19, 1, 1, C.metalLight);
  c.rect(59, 19, 1, 1, C.metalLight);
  c.rect(57, 21, 1, 1, C.metalLight);
  c.rect(59, 21, 1, 1, C.metalLight);
  c.rect(57, 23, 3, 2, C.flameCore);
  c.rect(58, 23, 1, 1, '#FF9A9E');
  // Khe thoát hơi.
  c.rect(46, 12, 8, 1, C.steelDark);
}

function drawAirFryerBase(c: PixelCanvas, f: number): void {
  c.rect(44, 31, 18, 1, C.shadowDark);
  // Thân nồi chiên không dầu.
  c.rect(45, 10, 16, 20, C.stove);
  c.rect(45, 10, 16, 2, C.stoveDark);
  c.rect(46, 12, 2, 15, '#646C76');
  c.rect(59, 12, 2, 17, C.stoveDark);
  c.frame(44, 9, 18, 21, C.metalEdge);
  c.rect(48, 9, 10, 1, C.metalLight);
  // Màn hình cảm ứng.
  c.rect(49, 12, 8, 3, '#263238');
  c.rect(50, 13, 6, 1, '#7CE0A3');
  c.set(50 + (f % 6), 13, C.white);
  // Giỏ chiên nhìn qua cửa kính.
  c.rect(47, 17, 12, 8, '#394149');
  c.frame(46, 16, 14, 10, C.metalEdge);
  c.rect(48, 18, 10, 5, '#5A4A3A');
  const glow = f % 4 < 2 ? '#F5A524' : '#FFD166';
  c.rect(49, 19, 3, 2, '#E8A24D');
  c.rect(53, 19, 4, 3, glow);
  c.set(53, 21, '#C97B2E');
  c.set(55, 20, '#C97B2E');
  c.set(50, 20, '#C97B2E');
  // Luồng khí nóng xoáy.
  for (let i = 0; i < 4; i++) {
    c.set(48 + ((i * 2 + f) % 9), 18 - (i % 2), '#FFE08A');
    c.set(52 + ((i * 3 + f) % 6), 21, C.oil);
  }
  // Khay/tay kéo.
  c.rect(48, 25, 10, 2, C.metalDark);
  c.rect(51, 26, 4, 2, C.metalLight);
  c.rect(52, 27, 2, 1, C.ink);
  c.rect(47, 29, 2, 2, C.metalEdge);
  c.rect(57, 29, 2, 2, C.metalEdge);
}

function drawJuicerBase(c: PixelCanvas): void {
  c.rect(45, 29, 14, 1, C.shadowDark);
  // Bát hứng nước cốt.
  c.rect(42, 23, 20, 2, C.white);
  c.frame(42, 23, 20, 2, C.plateLine);
  c.rect(43, 25, 18, 4, '#F8F1E4');
  c.rect(44, 28, 16, 1, C.plateShade);
  c.rect(45, 24, 14, 1, '#F7D46B');
  c.rect(46, 25, 12, 1, '#F2B93B');
  c.set(47 + 3, 25, C.white);
  // Trụ máy vắt và nón vắt.
  c.rect(50, 19, 8, 4, C.metalLight);
  c.rect(50, 19, 8, 1, C.white);
  c.frame(49, 18, 10, 6, C.metalEdge);
  c.rect(52, 16, 4, 3, C.metal);
  c.rect(53, 14, 2, 2, C.metalLight);
  c.rect(53, 13, 2, 1, C.metal);
  c.rect(47, 21, 2, 2, C.metalDark);
  c.rect(59, 21, 2, 2, C.metalDark);
  // Giọt nước cốt nhỏ xuống bát.
  c.set(47, 22, '#F7D46B');
  c.set(57, 22, '#F7D46B');
}

/* ------------------------------------------------------------------ */
/* Bồn rửa: rửa, xả, ngâm, rã đông, để ráo, vắt, cạo vảy, mổ cá...    */
/* ------------------------------------------------------------------ */

function drawSinkScene(c: PixelCanvas, scene: SceneKind, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): Pose {
  switch (scene) {
    case 'wash': {
      drawSink(c, true, f);
      // Nguyên liệu lớn nằm trong bồn, tay xoa nhẹ bề mặt.
      drawIngredient(c, kind, 47, 16, palette, 2);
      for (let i = 0; i < 4; i++) {
        c.set(46 + ((i * 3 + f) % 14), 18 + ((i + f) % 6), C.waterLight);
        if (i % 2 === 0) c.set(48 + ((i * 4 + f) % 11), 23 - ((f + i) % 2), C.white);
      }
      const hx = 46 + (f % 2);
      const hy = 19 - (f % 2);
      return { hx, hy, tool: 'none' };
    }
    case 'rinse': {
      drawSink(c, true, f);
      // Rổ inox đặt trong bồn, xả nước chảy qua.
      c.rect(47, 19, 12, 2, C.metalLight);
      c.rect(46, 21, 14, 4, C.metal);
      c.rect(47, 25, 12, 1, C.metalDark);
      c.frame(46, 19, 14, 6, C.metalEdge);
      for (let y = 21; y <= 24; y += 2) for (let x = 48; x <= 58; x += 3) c.set(x, y, C.metalEdge);
      drawBits(c, 48, 19, Math.min(4 + Math.floor(f / 2), 7), palette, f, 9);
      drawDrops(c, 48, 24, f, C.water, 4);
      return { hx: 46 + (f % 2), hy: 17 - (f % 2), tool: 'none' };
    }
    case 'scrub': {
      drawSink(c, true, f);
      drawIngredient(c, kind, 48, 16, palette, 2);
      // Bọt nước và bàn chải cọ.
      for (let i = 0; i < 5; i++) c.set(49 + ((i * 3 + f) % 10), 18 + ((i + f) % 5), C.white);
      for (let i = 0; i < 3; i++) c.set(52 + ((i * 2 + f) % 5), 22 + (i % 2), C.white);
      return { hx: 46 + (f % 2), hy: 16 + (f % 2), tool: 'brush', tx: 52, ty: 20 + (f % 2) };
    }
    case 'soak': {
      drawSink(c, false, f);
      // Ngâm ngập trong bồn nước.
      c.rect(44, 24, 17, 4, C.water);
      c.rect(45, 25, 15, 3, C.waterLight);
      c.rect(44, 24, 17, 1, C.waterLight);
      drawIngredient(c, kind, 48, 18, palette, 2);
      for (let i = 0; i < 5; i++) drawBubble(c, 46 + ((i * 3 + f) % 14), 22 - ((f + i) % 4), C.white);
      return { hx: 45, hy: 18 + (f % 2), tool: 'none' };
    }
    case 'thaw': {
      drawSink(c, false, f);
      c.rect(44, 24, 17, 4, C.water);
      c.rect(45, 25, 15, 2, C.waterLight);
      // Túi kín thả trong nước mát.
      c.rect(46, 17, 15, 9, C.glass);
      c.rect(47, 18, 13, 7, C.glassLight);
      c.frame(45, 16, 17, 11, C.glassDark);
      drawIngredient(c, kind, 49, 18, palette, 1);
      for (let i = 0; i < 4; i++) c.set(48 + ((i * 3 + f) % 10), 24 - ((f + i) % 3), C.glassDark);
      // Bông tuyết tan dần.
      const melt = Math.min(2, Math.floor(f / 4));
      c.rect(45, 14 + melt, 2, 1, C.blue);
      c.set(46, 13 + melt, C.blue);
      c.set(46, 15 + melt, C.blue);
      return { hx: 55, hy: 16 + (f % 2), tool: 'none' };
    }
    case 'drain': {
      drawColanderBase(c);
      drawBits(c, 47, 14, Math.min(4 + Math.floor(f / 2), 8), palette, f, 11);
      drawDrops(c, 47, 24, f, C.water, 5);
      return { hx: 44 + (f % 2), hy: 13 + (f % 2), tool: 'none' };
    }
    case 'squeeze': {
      drawBowl(c, 'white');
      drawIngredient(c, kind, 48, 14, palette, 2);
      // Bàn tay trái giữ nguyên liệu, tay phải vắt.
      c.rect(45, 18, 3, 3, C.skin);
      c.rect(45, 20, 3, 1, C.skinDark);
      c.rect(45, 18, 3, 1, C.skinLight);
      for (let i = 0; i < 5; i++) {
        const dx = 50 + ((i * 2 + f) % 6);
        const dy = 24 + ((f + i) % 4);
        c.set(dx, dy, i % 2 ? C.water : C.waterDark);
        if ((i + f) % 3 === 0) c.set(dx + 1, dy, C.waterLight);
      }
      c.rect(47, 21, 8, 1, C.water);
      return { hx: 55 - (f % 2), hy: 18, tool: 'none' };
    }
    case 'scale': {
      drawSink(c, true, f);
      drawIngredient(c, kind, 48, 16, palette, 2);
      // Vảy cá bắn ra.
      for (let i = 0; i < 6; i++) {
        const sx = 44 + ((i * 3 + f) % 15);
        const sy = 15 + ((i * 2 + f) % 7);
        c.set(sx, sy, i % 2 ? C.white : palette.light);
      }
      return { hx: 47, hy: 17 + (f % 2), tool: 'scraper' };
    }
    case 'gut': {
      drawSink(c, true, f);
      drawIngredient(c, kind, 48, 16, palette, 2);
      c.rect(49, 22, 7, 1, palette.dark);
      c.set(54, 21, C.steamB);
      c.set(55 + (f % 2), 20, '#C9C2B8');
      return { hx: 52, hy: 12 + (f % 2), tool: 'knife' };
    }
    case 'remove_shell': {
      drawSink(c, true, f);
      drawIngredient(c, kind, 48, 17, palette, 2);
      // Vỏ bóc bay sang bên.
      for (let i = 0; i < 4; i++) {
        const side = 43 + ((i * 2 + f) % 5);
        const sx = i % 2 ? side : 59 - ((f + i) % 4);
        const sy = 17 + ((f + i) % 6);
        c.rect(sx, sy, 2, 1, palette.light);
        c.set(sx + 1, sy + 1, palette.dark);
      }
      return { hx: 46 + (f % 2), hy: 18, tool: 'none' };
    }
    case 'refresh_herbs': {
      drawBowl(c, 'green');
      c.rect(45, 19, 14, 3, C.waterLight);
      c.rect(45, 20, 14, 2, C.water);
      drawIngredient(c, kind, 48, 14, palette, 2);
      for (let i = 0; i < 5; i++) drawBubble(c, 47 + ((i * 3 + f) % 11), 19 - ((f + i) % 3), C.white);
      return { hx: 45 + (f % 2), hy: 15 + (f % 2), tool: 'none' };
    }
    case 'strain': {
      drawColanderBase(c);
      // Tô nước dùng nghiêng rót qua rây.
      c.rect(43, 9, 10, 4, C.metalLight);
      c.rect(43, 9, 10, 1, C.white);
      c.frame(42, 8, 12, 6, C.metalEdge);
      c.rect(50, 11, 3, 2, C.metal);
      for (let i = 0; i < 4; i++) {
        const sx = 53 + i;
        c.set(sx, 12, C.oil);
        c.set(sx, 13 + ((f + i) % 2), C.oilDark);
        c.set(sx, 15, '#E0A83C');
      }
      for (let i = 0; i < 4; i++) c.set(47 + ((i * 3 + f) % 11), 19 + ((f + i) % 4), '#E8B85A');
      c.rect(44, 27, 16, 2, '#F2C14E');
      c.rect(45, 27, 14, 1, '#F7D46B');
      return { hx: 46, hy: 10 + (f % 2), tool: 'none' };
    }
    default: {
      drawSink(c, true, f);
      drawIngredient(c, kind, 48, 17, palette, 2);
      return { hx: 46, hy: 18, tool: 'none' };
    }
  }
}

function drawWashRice(c: PixelCanvas, f: number, palette: PaletteColor): Pose {
  drawBowl(c, 'white');
  // Nước gạo đục và hạt gạo trắng.
  c.rect(45, 19, 14, 4, '#EAF3F2');
  c.rect(46, 20, 12, 2, C.water);
  c.rect(44, 19, 16, 1, C.waterLight);
  for (let i = 0; i < 9; i++) {
    c.set(46 + ((i * 3 + f) % 13), 19 + ((i + f) % 4), C.white);
  }
  c.rect(49 + (f % 2), 18, 4, 2, C.skin);
  c.rect(49 + (f % 2), 18, 4, 1, C.skinLight);
  c.rect(50 + (f % 2), 20, 2, 1, C.skinDark);
  c.rect(43 + (f % 3), 17, 2, 1, C.waterDark);
  drawDrops(c, 46, 19, f, C.water, 3);
  void palette;
  return { hx: 51 + (f % 2), hy: 14 + (f % 2), tool: 'none' };
}

/* ------------------------------------------------------------------ */
/* Thớt: gọt, cạo, bỏ hạt, tỉa, khứa, bào vỏ thơm                      */
/* ------------------------------------------------------------------ */

function drawBoardPrep(c: PixelCanvas, scene: SceneKind, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawBoard(c);
  switch (scene) {
    case 'peel': {
      drawIngredient(c, kind, 47, 14, palette, 2);
      const py = 19 + (f % 4);
      c.rect(57, py, 2, 4, palette.light);
      c.rect(58, py + 1, 1, 3, palette.dark);
      c.rect(58, 26, 3, 1, palette.light);
      c.set(60, 25, palette.main);
      c.set(55, 20 + (f % 2), palette.light);
      return { hx: 54, hy: 16 + (f % 2), tool: 'peeler' };
    }
    case 'scrape': {
      drawIngredient(c, kind, 47, 15, palette, 2);
      for (let i = 0; i < 4; i++) c.set(55 + (i % 3), 18 + ((f + i) % 5), palette.light);
      c.rect(55, 26, 4, 1, palette.dark);
      return { hx: 43 + (f % 2), hy: 18 + (f % 2), tool: 'scraper' };
    }
    case 'deseed': {
      // Hai nửa quả bổ đôi, gạt hạt ra giữa.
      drawIngredient(c, kind, 45, 16, palette, 2);
      drawIngredient(c, kind, 54, 16, palette, 2);
      for (let i = 0; i < 4; i++) {
        const sx = 51 + ((f + i) % 3);
        const sy = 18 + ((i * 2 + f) % 5);
        c.set(sx, sy, C.ink);
        c.set(sx + 1, sy, palette.dark);
      }
      return { hx: 45, hy: 14 + (f % 2), tool: 'spoon', tx: 52, ty: 21 };
    }
    case 'trim': {
      drawIngredient(c, kind, 47, 15, palette, 2);
      c.rect(44, 24 + (f % 2), 2, 2, palette.dark);
      c.rect(58, 25, 2, 1, palette.dark);
      return { hx: 54, hy: 9 + (f % 2 ? 1 : 0), tool: 'knife' };
    }
    case 'devein': {
      drawIngredient(c, kind, 47, 16, palette, 2);
      c.rect(49, 21, 8, 1, palette.dark);
      // Chỉ đen được rút lên bằng kẹp.
      const pull = f % 4;
      c.rect(52, 18 - pull, 1, 4, C.ink);
      c.set(52, 17 - pull, C.ink);
      return { hx: 46 + (f % 2), hy: 16, tool: 'tongs', tx: 53, ty: 17 - pull };
    }
    case 'debone': {
      drawIngredient(c, kind, 47, 15, palette, 2);
      // Đường xương trắng lộ ra và trượt sang bên.
      const slide = Math.min(4, Math.floor(f / 2));
      c.rect(54 + slide, 21, 4, 1, C.white);
      c.rect(54 + slide, 22, 3, 1, C.plateShade);
      c.set(53 + slide, 21, C.ink);
      return { hx: 54, hy: 9 + (f % 2 ? 1 : 0), tool: 'knife' };
    }
    case 'score': {
      drawIngredient(c, kind, 47, 15, palette, 2);
      const marks = Math.min(4, 1 + Math.floor(f / 2));
      for (let i = 0; i < marks; i++) {
        c.set(50 + i * 2, 18 + i, palette.dark);
        c.set(51 + i * 2, 19 + i, palette.dark);
      }
      c.rect(50, 21, 8, 1, palette.light);
      return { hx: 54, hy: 12 + (f % 2 ? 1 : 0), tool: 'knife' };
    }
    case 'poke': {
      drawIngredient(c, kind, 47, 16, palette, 2);
      const holes = Math.min(5, 1 + Math.floor(f / 1.5));
      for (let i = 0; i < holes; i++) {
        c.set(49 + ((i * 2) % 8), 19 + ((i * 3) % 5), C.ink);
      }
      return { hx: 46, hy: 15, tool: 'fork', tx: 51 + (f % 3), ty: 19 + (f % 2) };
    }
    case 'zest': {
      drawIngredient(c, kind, 45, 15, palette, 2);
      // Bàn bào đặt trên thớt, vỏ thơm rơi xuống.
      c.rect(56, 16, 6, 9, C.metal);
      c.rect(56, 16, 6, 1, C.metalLight);
      c.rect(57, 17, 4, 7, C.metalLight);
      for (let y = 18; y <= 23; y += 2) for (let x = 57; x <= 60; x += 2) c.set(x, y, C.metalEdge);
      c.frame(55, 15, 8, 11, C.metalEdge);
      for (let i = 0; i < 4; i++) {
        const zx = 54 + ((f + i) % 3);
        const zy = 21 + ((f + i * 2) % 5);
        c.set(zx, zy, palette.main);
        c.set(zx + 1, zy, palette.light);
      }
      c.rect(55, 26, 5, 1, palette.light);
      return { hx: 52, hy: 15 + (f % 2), tool: 'none' };
    }
    default:
      return { hx: 46, hy: 18, tool: 'none' };
  }
}

/* ------------------------------------------------------------------ */
/* Thớt: cắt, thái, băm, xé, bào, chẻ múi, khoanh...                   */
/* ------------------------------------------------------------------ */

function drawSlices(c: PixelCanvas, x: number, y: number, count: number, palette: PaletteColor, wide = 3, tall = 2): void {
  for (let i = 0; i < count; i++) {
    const col = i % 2 === 0 ? palette.light : palette.main;
    const sx = x + (i % 2) * 2;
    const sy = y - i * 1.5;
    c.rect(Math.round(sx), Math.round(sy), wide, tall, col);
    c.set(Math.round(sx), Math.round(sy), C.ink);
    c.set(Math.round(sx + wide - 1), Math.round(sy + tall - 1), palette.dark);
  }
}

function drawBoardCut(c: PixelCanvas, scene: SceneKind, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawBoard(c);
  const raised = f % 4 < 2;
  const knifePose: Pose = { hx: 54, hy: raised ? 10 : 15, tool: 'knife', raised };

  switch (scene) {
    case 'cut_chunks': {
      drawIngredient(c, kind, 45, 14, palette, 2);
      const chunks = Math.min(3, 1 + Math.floor(f / 3));
      for (let i = 0; i < chunks; i++) {
        const cx = 57 + (i % 2) * 2;
        const cy = 22 + i * 2;
        c.rect(cx, cy, 3, 3, i % 2 ? palette.main : palette.light);
        c.frame(cx, cy, 3, 3, palette.dark);
      }
      return knifePose;
    }
    case 'chop': {
      drawIngredient(c, kind, 45, 14, palette, 2);
      drawBits(c, 56, 22, Math.min(3 + Math.floor(f / 2), 7), palette, f % 3, 7);
      return knifePose;
    }
    case 'slice': {
      drawIngredient(c, kind, 45, 14, palette, 2);
      const n = Math.min(4, 1 + Math.floor(f / 2));
      for (let i = 0; i < n; i++) {
        const sy = 21 + i * 2;
        c.rect(56, sy, 5, 1, palette.light);
        c.rect(57, sy + 1, 5, 1, palette.main);
        c.set(56, sy, palette.dark);
        c.set(61, sy + 1, palette.dark);
      }
      return knifePose;
    }
    case 'mince': {
      drawIngredient(c, kind, 46, 16, palette, 2);
      drawBits(c, 54, 21, Math.min(4 + Math.floor(f), 10), palette, f, 8);
      return { hx: 54 + (f % 2), hy: f % 2 === 0 ? 11 : 14, tool: 'knife', raised: f % 2 === 0 };
    }
    case 'julienne': {
      drawIngredient(c, kind, 45, 14, palette, 2);
      const n = Math.min(5, 1 + Math.floor(f / 2));
      for (let i = 0; i < n; i++) {
        const sy = 21 + i;
        c.rect(55 + (i % 2), sy, 6, 1, i % 2 ? palette.main : palette.light);
        c.set(55 + (i % 2), sy, palette.dark);
        c.set(60 + (i % 2), sy, palette.dark);
      }
      return knifePose;
    }
    case 'dice': {
      drawIngredient(c, kind, 45, 14, palette, 2);
      const n = Math.min(8, 1 + Math.floor(f / 1.5));
      for (let i = 0; i < n; i++) {
        const cx = 55 + (i % 3) * 2;
        const cy = 21 + Math.floor(i / 3) * 2;
        c.rect(cx, cy, 2, 2, i % 2 ? palette.main : palette.light);
        c.set(cx, cy, C.ink);
        c.set(cx + 1, cy + 1, palette.dark);
      }
      return knifePose;
    }
    case 'shred': {
      drawIngredient(c, kind, 45, 14, palette, 2);
      const n = Math.min(5, 1 + Math.floor(f / 2));
      for (let i = 0; i < n; i++) {
        const sy = 20 + i;
        c.rect(55 + (i % 3), sy, 5, 1, i % 2 ? palette.light : palette.main);
        c.set(60 + (i % 3), sy, palette.dark);
      }
      return { hx: 53 + (f % 2), hy: 19 - (f % 2), tool: 'none' };
    }
    case 'grate': {
      // Nguyên liệu áp vào bàn bào, sợi rơi xuống thớt.
      c.rect(52, 16, 8, 10, C.metal);
      c.rect(53, 17, 6, 8, C.metalLight);
      c.frame(51, 15, 10, 12, C.metalEdge);
      for (let y = 18; y <= 23; y += 2) for (let x = 54; x <= 58; x += 2) c.set(x, y, C.metalEdge);
      const dip = f % 2;
      drawIngredient(c, kind, 44, 14 + dip, palette, 2);
      for (let i = 0; i < 5; i++) {
        const sx = 53 + ((i * 2 + f) % 6);
        const sy = 24 + ((f + i) % 3);
        c.set(sx, sy, i % 2 ? palette.light : palette.main);
        c.set(sx + 1, sy, palette.main);
      }
      c.rect(52, 26, 8, 1, palette.light);
      return { hx: 50, hy: 17 + dip, tool: 'none' };
    }
    case 'halve': {
      if (f < 4) {
        drawIngredient(c, kind, 45, 14, palette, 2);
      } else {
        // Hai nửa đã tách, mặt cắt màu sáng.
        c.rect(46, 18, 6, 8, palette.main);
        c.rect(46, 18, 1, 8, palette.dark);
        c.rect(51, 18, 1, 8, palette.light);
        c.rect(46, 17, 6, 1, palette.light);
        c.rect(54, 18, 6, 8, palette.main);
        c.rect(59, 18, 1, 8, palette.dark);
        c.rect(54, 18, 1, 8, palette.light);
        c.rect(54, 17, 6, 1, palette.light);
        if (kind === 'tomato') {
          c.set(48, 20, palette.dark); c.set(49, 21, palette.dark); c.set(57, 20, palette.dark); c.set(56, 22, palette.dark);
        }
      }
      return f < 4 ? knifePose : { hx: 54, hy: 9, tool: 'knife', raised: true };
    }
    case 'wedge': {
      drawIngredient(c, kind, 45, 15, palette, 2);
      const n = Math.min(4, 1 + Math.floor(f / 2));
      for (let i = 0; i < n; i++) {
        const wx = 56 + (i % 2) * 2;
        const wy = 19 + i * 2;
        c.rect(wx, wy, 3, 2, palette.main);
        c.rect(wx + 1, wy, 2, 1, palette.light);
        c.set(wx, wy + 1, palette.dark);
        c.set(wx + 2, wy + 1, C.ink);
      }
      return knifePose;
    }
    case 'baton': {
      drawIngredient(c, kind, 45, 14, palette, 2);
      const n = Math.min(5, 1 + Math.floor(f / 2));
      for (let i = 0; i < n; i++) {
        const by = 20 + i;
        c.rect(55 + (i % 2), by, 6, 1, i % 2 ? palette.light : palette.main);
        c.set(54 + (i % 2), by, palette.dark);
        c.set(61 + (i % 2), by, palette.dark);
      }
      return knifePose;
    }
    case 'rings': {
      drawIngredient(c, kind, 45, 15, palette, 2);
      const n = Math.min(3, 1 + Math.floor(f / 2));
      for (let i = 0; i < n; i++) {
        const ry = 19 + i * 3;
        c.rect(56, ry, 6, 2, palette.main);
        c.rect(56, ry, 6, 1, palette.light);
        c.set(57, ry + 1, palette.light);
        c.set(59, ry + 1, palette.light);
        c.set(60, ry + 1, palette.dark);
        c.set(56, ry + 1, palette.dark);
      }
      return knifePose;
    }
    case 'diagonal': {
      drawIngredient(c, kind, 45, 14, palette, 2);
      for (let i = 1; i <= 3; i++) {
        c.set(49 + i * 2, 16 + i, palette.dark);
      }
      const n = Math.min(4, 1 + Math.floor(f / 2));
      for (let i = 0; i < n; i++) {
        const sy = 20 + i * 2;
        c.rect(55 + i, sy, 5, 1, palette.light);
        c.rect(56 + i, sy + 1, 4, 1, palette.main);
        c.set(55 + i, sy, palette.dark);
        c.set(60 + i, sy + 1, palette.dark);
      }
      return { hx: 53, hy: raised ? 10 : 15, tool: 'knife', raised };
    }
    default:
      return knifePose;
  }
}

/* ------------------------------------------------------------------ */
/* Cối, máy xay, bột, cuốn, xiên                                      */
/* ------------------------------------------------------------------ */

function drawMortarScene(c: PixelCanvas, scene: SceneKind, f: number, palette: PaletteColor): Pose {
  drawMortarBase(c);
  drawBits(c, 48, 21, 5, palette, f, 8);
  if (scene === 'pound') {
    const lift = f % 4 < 2 ? 0 : 3;
    if (f % 4 === 2) {
      drawSparkles(c, 53, 17, f, ['#FFD166', C.white]);
      for (let i = 0; i < 4; i++) c.set(48 + i * 2, 20 - ((f + i) % 2), palette.light);
    }
    return { hx: 46, hy: 13 - lift, tool: 'pestle', tx: 52, ty: 21 };
  }
  const lift = f % 2;
  return { hx: 46, hy: 14 - lift, tool: 'pestle', tx: 51 + (f % 2), ty: 21 + lift };
}

function drawBlenderScene(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawBlenderBase(c);
  // Sinh tố nhiều màu xoáy trong cối.
  c.rect(49, 17, 7, 5, palette.main);
  c.rect(49, 17, 7, 1, palette.light);
  c.rect(50, 19, 5, 2, palette.dark);
  for (let i = 0; i < 7; i++) {
    const sx = 49 + ((i * 2 + f) % 7);
    const sy = 17 + ((i + f) % 5);
    c.set(sx, sy, i % 3 === 0 ? C.white : i % 2 ? palette.light : palette.main);
  }
  for (let i = 0; i < 3; i++) drawBubble(c, 50 + ((i * 3 + f) % 6), 17 + ((i + f) % 4), C.white);
  // Vòng xoáy quanh cối khi máy chạy.
  for (let i = 0; i < 4; i++) {
    const a = ((f / 8) * Math.PI * 2 + i * 1.5) % (Math.PI * 2);
    c.set(Math.round(52 + Math.cos(a) * 8), Math.round(19 + Math.sin(a) * 4), C.metalLight);
  }
  // Đèn nút nhấn nhấp nháy.
  c.set(54, 27, f % 2 ? C.flameMid : C.flameCore);
  return { hx: 52, hy: 28, tool: 'none' };
}

function drawDoughShape(c: PixelCanvas, x: number, y: number, w: number, h: number): void {
  c.rect(x + 1, y, w - 2, 1, C.doughLight);
  c.rect(x, y + 1, w, h - 2, C.dough);
  c.rect(x + 1, y + h - 1, w - 2, 1, C.doughShade);
  c.frame(x, y, w, h, C.inkSoft);
  c.rect(x + 1, y + 1, w - 2, 1, C.doughLight);
}

function drawDoughScene(c: PixelCanvas, scene: SceneKind, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawBoard(c);
  switch (scene) {
    case 'knead': {
      drawDoughShape(c, 46, 18, 13, 9);
      const press = f % 2;
      // Hai bàn tay nhào, bột áo bay nhẹ.
      c.rect(47, 17 + press, 4, 2, C.skin);
      c.rect(47, 17 + press, 4, 1, C.skinLight);
      c.rect(49, 19 + press, 2, 1, C.skinDark);
      for (let i = 0; i < 4; i++) c.set(45 + ((i * 3 + f) % 14), 14 + ((i + f) % 3), C.white);
      return { hx: 45 + press, hy: 16 + press, tool: 'none' };
    }
    case 'roll': {
      drawDoughShape(c, 45, 22, 15, 4);
      const dx = (f % 4) - 1;
      c.rect(45 + dx, 18, 15, 2, C.woodMid);
      c.rect(45 + dx, 18, 15, 1, C.woodTop);
      c.rect(43 + dx, 18, 2, 2, C.woodDark);
      c.rect(60 + dx, 18, 2, 2, C.woodDark);
      for (let i = 0; i < 3; i++) c.set(46 + ((i * 4 + f) % 13), 16 + (i % 2), C.white);
      return { hx: 50 + dx, hy: 16, tool: 'none' };
    }
    case 'wrap': {
      // Bánh tráng/lá gói với nhân ở giữa, hai mép gấp vào.
      c.rect(45, 20, 14, 6, '#F7F0DE');
      c.rect(46, 21, 12, 4, '#FFFBF0');
      c.frame(44, 19, 16, 8, C.doughShade);
      drawBits(c, 48, 20, 3, palette, 0, 6);
      const fold = f % 4;
      c.rect(45, 20, 2 + fold, 6, '#EFE8D6');
      c.rect(57 - fold, 20, 2 + fold, 6, '#EFE8D6');
      if (f >= 5) {
        c.rect(47, 20, 10, 5, '#F2E3C2');
        c.rect(47, 20, 10, 1, C.doughLight);
        c.frame(46, 19, 12, 7, C.inkSoft);
      }
      return { hx: 46 + fold, hy: 18 - (f % 2), tool: 'none' };
    }
    case 'skewer': {
      c.rect(41, 23, 22, 1, C.woodMid);
      c.rect(41, 23, 2, 1, C.woodDark);
      c.set(62, 22, C.metalLight);
      const n = Math.min(5, 1 + Math.floor(f / 1.5));
      for (let i = 0; i < n; i++) {
        const sx = 45 + i * 3;
        const col = i % 3 === 0 ? C.shirt : i % 3 === 1 ? palette.main : palette.light;
        c.rect(sx, 21, 2, 2, col);
        c.set(sx, 21, C.ink);
        c.set(sx + 1, 22, palette.dark);
      }
      return { hx: 56 + (f % 2), hy: 19 - (f % 2), tool: 'none' };
    }
    case 'press':
    case 'flatten': {
      if (scene === 'flatten') {
        // Cán dẹt miếng bột thành miếng mỏng rộng.
        drawDoughShape(c, 45, 22 + (f % 2), 15, 4 - (f % 2));
        const dx = (f % 4) - 1;
        c.rect(44 + dx, 19, 16, 3, C.woodMid);
        c.rect(44 + dx, 19, 16, 1, C.woodTop);
        c.rect(42 + dx, 19, 2, 3, C.woodDark);
        c.rect(60 + dx, 19, 2, 3, C.woodDark);
        return { hx: 50 + dx, hy: 17, tool: 'none' };
      }
      drawIngredient(c, kind, 47, 17, palette, 2);
      const down = f % 2;
      c.rect(45, 18 + down * 2, 15, 2, C.metalLight);
      c.rect(45, 19 + down * 2, 15, 1, C.metal);
      c.frame(44, 17 + down * 2, 17, 5, C.metalEdge);
      c.rect(51, 16 + down * 2, 3, 1, C.metalDark);
      return { hx: 51, hy: 14 + down, tool: 'none' };
    }
    case 'spread': {
      // Lát bánh mì với lớp phết lan dần theo khung hình.
      drawIngredient(c, 'bread', 46, 18, palette, 2);
      const spreadW = Math.min(9, 1 + Math.floor(f / 1.2));
      c.rect(48, 21, spreadW, 3, palette.main);
      c.rect(48, 21, spreadW, 1, palette.light);
      for (let i = 0; i < spreadW; i += 2) c.set(48 + i, 23, palette.dark);
      return { hx: 45, hy: 17 + (f % 2), tool: 'brush', tx: 48 + spreadW, ty: 21 };
    }
    case 'stuff': {
      drawIngredient(c, kind, 47, 16, palette, 2);
      c.rect(51, 20, 5, 2, palette.dark);
      const fill = Math.min(4, 1 + Math.floor(f / 2));
      for (let i = 0; i < fill; i++) {
        c.rect(50 + (i % 2), 19 + (i % 2), 2, 2, i % 2 ? palette.light : palette.main);
      }
      return { hx: 45, hy: 15 + (f % 2), tool: 'spoon', tx: 52, ty: 19 };
    }
    default:
      return { hx: 46, hy: 18, tool: 'none' };
  }
}

/* ------------------------------------------------------------------ */
/* Bát: trộn, đánh, ướp, nêm, nếm, áo bột, rưới, rắc, nghiền...        */
/* ------------------------------------------------------------------ */

function drawBowlScene(c: PixelCanvas, scene: SceneKind, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): Pose {
  if (scene === 'juice') {
    drawJuicerBase(c);
    // Nửa quả áp lên nón vắt, xoay nhẹ qua lại.
    const turn = f % 2;
    c.rect(51, 11, 5, 3, palette.main);
    c.rect(52, 10, 3, 4, palette.main);
    c.rect(52, 10, 3, 1, palette.light);
    c.rect(51, 12, 5, 1, palette.light);
    c.set(53 + turn, 11, palette.dark);
    for (let i = 0; i < 4; i++) {
      const dx = 48 + ((i * 3 + f) % 8);
      c.set(dx, 21 + (i % 2), '#F7D46B');
    }
    drawSparkles(c, 57, 13, f, ['#FFD166', C.white]);
    return { hx: 51 + turn, hy: 9, tool: 'none' };
  }
  if (scene === 'sift') {
    drawSifterBase(c);
    const shake = f % 2;
    // Bột rơi qua lưới và đọng thành đống trong bát.
    for (let i = 0; i < 8; i++) {
      const fx = 48 + ((i * 2 + shake) % 10);
      const fy = 17 + ((f + i) % 3);
      c.set(fx, fy, i % 2 ? C.white : palette.light);
    }
    const mound = Math.min(6, 2 + Math.floor(f / 1.2));
    c.rect(51 - Math.floor(mound / 2), 24, mound, 1, palette.light);
    c.rect(52 - Math.floor(mound / 3), 23, Math.max(1, mound - 2), 1, C.white);
    void kind;
    return { hx: 59, hy: 12 + shake, tool: 'none' };
  }

  const tone = kind === 'greens' ? 'green' : scene === 'dissolve' || scene === 'taste' ? 'glass' : 'white';
  drawBowl(c, tone);
  const t = (f / frameCount) * Math.PI * 2;

  switch (scene) {
    case 'egg_split': {
      c.rect(46, 16, 5, 3, C.white);
      c.rect(53, 16, 5, 3, C.white);
      c.frame(46, 16, 5, 3, C.plateLine);
      c.frame(53, 16, 5, 3, C.plateLine);
      const drop = f % 4;
      c.rect(48, 17 + Math.min(2, drop), 2, 2, '#F7C948');
      c.rect(51, 18, 2, 1, '#F7C948');
      c.rect(46, 19, 12, 2, '#F7E08A');
      c.set(46 + (f % 3), 18, C.white);
      return { hx: 45, hy: 15 + (f % 2), tool: 'none' };
    }
    case 'beat': {
      c.rect(46, 19, 12, 3, '#F7D46B');
      c.rect(46, 19, 12, 1, '#FFE9A8');
      for (let i = 0; i < 5; i++) c.set(47 + ((i * 3 + f) % 10), 20 + (i % 2), C.white);
      drawArc(c, 52, 20, 5, f, C.steamA);
      return { hx: 44, hy: 13, tool: 'whisk', tx: 51 + Math.round(Math.cos(t * 2) * 3), ty: 20 + Math.round(Math.sin(t * 2)) };
    }
    case 'whisk': {
      c.rect(46, 19, 12, 3, kind === 'liquid' ? C.water : '#F4E3C0');
      c.rect(46, 19, 12, 1, C.waterLight);
      for (let i = 0; i < 6; i++) c.set(47 + ((i * 2 + f) % 10), 19 + ((i + f) % 3), C.white);
      drawArc(c, 52, 20, 5, f, C.steamA);
      return { hx: 44, hy: 13, tool: 'whisk', tx: 51 + Math.round(Math.cos(t * 2) * 3), ty: 20 + Math.round(Math.sin(t * 2)) };
    }
    case 'mix':
    case 'marinate': {
      drawBits(c, 47, 19, 5, palette, f % 3, 9);
      c.rect(46, 21, 12, 2, scene === 'marinate' ? '#C98A3A' : '#F3E3C5');
      c.rect(46, 21, 12, 1, scene === 'marinate' ? '#E3B05E' : C.white);
      drawArc(c, 52, 20, 4, f, C.steamA);
      return {
        hx: 44, hy: 14 + (f % 2), tool: 'spoon',
        tx: 51 + Math.round(Math.cos(t) * 3), ty: 19 + Math.round(Math.sin(t)),
      };
    }
    case 'fold': {
      c.rect(46, 18, 12, 4, '#FFF2D8');
      c.rect(46, 18, 12, 1, C.white);
      c.rect(48, 17, 7, 1, '#FBE8C8');
      c.set(47, 20, C.plateShade);
      c.set(55, 19, C.plateShade);
      const lift = f % 2;
      return { hx: 44, hy: 14, tool: 'spatula', tx: 50 + (f % 2), ty: 19 - lift };
    }
    case 'toss': {
      drawBits(c, 47, 18, 6, palette, 0, 10);
      for (let i = 0; i < 4; i++) {
        const hx = 48 + ((i * 3) % 9);
        const hy = 17 - ((i + f) % 2);
        c.set(hx, hy, C.shirtLight);
        c.set(hx + 1, hy, palette.light);
      }
      return { hx: 54 - (f % 2), hy: 15 + (f % 2), tool: 'none' };
    }
    case 'season': {
      drawBits(c, 48, 20, 3, palette, 0, 8);
      c.rect(46, 19, 12, 2, '#F3E3C5');
      drawSteam(c, 48, 17, f, 2);
      drawSparkles(c, 55, 16, f, ['#FFD166', C.white]);
      return { hx: 47, hy: 12 + (f % 2), tool: 'shaker' };
    }
    case 'adjust': {
      // Nếm nêm lần cuối: khuấy đều rồi thêm chút gia vị.
      drawBits(c, 48, 20, 4, palette, f % 3, 9);
      c.rect(46, 19, 12, 3, '#EFD7A4');
      c.rect(46, 19, 12, 1, '#FBEDCB');
      c.set(48 + ((f + 1) % 8), 18, C.green);
      c.set(50 + ((f + 3) % 6), 18, C.greenDark);
      drawSteam(c, 48, 17, f, 2);
      drawArc(c, 52, 20, 4, f, C.steamA);
      return { hx: 44, hy: 14 + (f % 2), tool: 'spoon', tx: 51 + Math.round(Math.cos(t) * 3), ty: 20 + Math.round(Math.sin(t)) };
    }
    case 'taste': {
      c.rect(46, 19, 12, 2, '#E8B85A');
      drawSteam(c, 48, 17, f, 2);
      // Thìa đưa lên miệng nhân vật.
      return { hx: 37, hy: 11 + (f % 2), tool: 'spoon', tx: 34, ty: 12 };
    }
    case 'coat':
    case 'crumbs': {
      const powder = scene === 'crumbs' ? '#E3B45C' : C.white;
      c.rect(46, 19, 12, 3, powder);
      c.rect(46, 19, 12, 1, C.white);
      drawIngredient(c, kind, 49, 15, palette, 2);
      for (let i = 0; i < 5; i++) {
        const px = 47 + ((i * 2 + f) % 12);
        const py = 18 - ((f + i) % 2);
        c.set(px, py, i % 2 ? powder : '#FFF7E8');
      }
      return { hx: 54 - (f % 2), hy: 15, tool: 'none' };
    }
    case 'drizzle': {
      drawBits(c, 48, 20, 3, palette, 0, 8);
      c.rect(49, 21, 7, 2, palette.light);
      c.rect(50, 20, 5, 1, palette.main);
      const stream = f % 2;
      c.rect(52 + stream, 17, 1, 4, palette.main);
      c.set(52 + stream, 21, palette.dark);
      return { hx: 49, hy: 12 + (f % 2), tool: 'spoon', tx: 52 + stream, ty: 16 };
    }
    case 'sprinkle': {
      drawBits(c, 48, 20, 3, palette, 0, 8);
      for (let i = 0; i < 7; i++) {
        const sx = 47 + ((i * 2 + f) % 11);
        const sy = 15 + ((f + i * 2) % 6);
        c.set(sx, sy, i % 3 === 0 ? C.shirt : i % 3 === 1 ? palette.main : palette.light);
      }
      return { hx: 47 + (f % 3), hy: 12 + (f % 2), tool: 'none' };
    }
    case 'mash': {
      drawIngredient(c, kind, 49, 14, palette, 2);
      c.rect(47, 21, 9, 2, palette.light);
      c.rect(48, 22, 7, 1, palette.main);
      const down = f % 2;
      return { hx: 44, hy: 13, tool: 'masher', tx: 52, ty: 19 + down };
    }
    case 'dissolve': {
      c.rect(46, 19, 12, 3, C.water);
      c.rect(46, 19, 12, 1, C.waterLight);
      const left = Math.max(0, 5 - Math.floor(f / 1.5));
      for (let i = 0; i < left; i++) {
        c.rect(48 + ((i * 2) % 8), 20 + ((i + f) % 2), 1, 1, palette.main);
      }
      drawArc(c, 52, 20, 4, f, C.steamA);
      return { hx: 44, hy: 14, tool: 'spoon', tx: 51 + Math.round(Math.cos(t) * 3), ty: 20 + Math.round(Math.sin(t)) };
    }
    case 'batter': {
      c.rect(46, 19, 12, 3, C.dough);
      c.rect(46, 19, 12, 1, C.doughLight);
      c.rect(47, 20, 10, 2, '#F7E7C4');
      const dip = f % 4 < 2 ? 0 : 1;
      drawIngredient(c, kind, 49, 13 + dip * 2, palette, 2);
      for (let i = 0; i < 4; i++) c.set(49 + ((i * 2 + f) % 8), 22 + ((f + i) % 2), C.doughLight);
      return { hx: 55, hy: 13 + dip, tool: 'tongs', tx: 51, ty: 16 + dip * 2 };
    }
    default: {
      drawBits(c, 48, 19, 4, palette, f, 9);
      return { hx: 44, hy: 14, tool: 'spoon', tx: 51, ty: 20 };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Chảo: làm nóng, chiên, xào, lật, caramel, đảo trứng, quét mặt...    */
/* ------------------------------------------------------------------ */

function drawPanScene(c: PixelCanvas, scene: SceneKind, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): Pose {
  const flame =
    scene === 'turn_off' ? 0
      : scene === 'sear' ? 1
      : scene === 'toast' || scene === 'dry' || scene === 'preheat' || scene === 'brush' ? 0.3
        : scene === 'caramelize' || scene === 'melt' ? 0.45
          : scene === 'fry' ? 0.9
            : scene === 'stir' ? 0.55
              : 0.72;
  drawPanBase(c, flame, f);
  const t = (f / frameCount) * Math.PI * 2;

  switch (scene) {
    case 'preheat': {
      // Vài giọt nước thử chảo lăn tròn + hơi nóng.
      for (let i = 0; i < 3; i++) {
        const drop = (i * 2 + f) % 9;
        c.set(47 + drop, 22 - (i % 2), C.waterLight);
        c.set(48 + drop, 22 - (i % 2), C.water);
      }
      drawSteam(c, 48, 18, f, 3);
      c.rect(47, 20, 6, 1, C.panLight);
      return { hx: 46, hy: 17 + (f % 2), tool: 'none' };
    }
    case 'toast': {
      // Hai lát bánh mì nướng vàng dần, lật giữa chừng.
      c.rect(46, 21, 5, 3, C.board);
      c.rect(52, 21, 5, 3, C.board);
      c.rect(46, 21, 5, 1, C.boardLight);
      c.rect(52, 21, 5, 1, C.boardLight);
      const flip = f % 4 === 2;
      c.rect(52, 20 - (flip ? 1 : 0), 5, 2, '#E8C27E');
      c.rect(47, 22, 3, 1, C.boardDark);
      c.rect(53, 22, 3, 1, C.boardDark);
      drawSteam(c, 48, 18, f, 2);
      return { hx: 45, hy: 16 + (f % 2), tool: 'spatula', tx: 53, ty: 20 };
    }
    case 'melt': {
      // Khối bơ/vàng tan dần loang ra đáy chảo.
      const shrink = Math.min(4, Math.floor(f / 2));
      c.rect(47 + shrink, 21, 7 - shrink, 2, '#F5D76E');
      c.rect(47 + shrink, 21, 7 - shrink, 1, '#FFF0B0');
      c.rect(46, 23, 11, 1, '#E8B84A');
      drawArc(c, 52, 22, 5, f, C.steamA);
      return { hx: 45, hy: 16 + (f % 2), tool: 'spatula', tx: 49 + shrink, ty: 22 };
    }
    case 'caramelize': {
      const stage = Math.min(3, Math.floor(f / 2));
      const sugar = ['#FFF4D6', '#F7D48A', '#D99A3E', '#8C4A1E'][stage];
      c.rect(46, 21, 10, 2, sugar);
      c.rect(47, 22, 8, 1, stage >= 2 ? '#B8651E' : '#F5E6BE');
      c.rect(48 + (stage % 2), 21, 3, 1, '#FFE9A8');
      for (let i = 0; i < 3; i++) drawBubble(c, 47 + ((i * 3 + f) % 8), 21, '#FFF0D0');
      drawSteam(c, 48, 18, f, 2);
      return { hx: 45, hy: 16 + (f % 2), tool: 'spatula', tx: 50 + (f % 2), ty: 22 };
    }
    case 'flip':
    case 'toss_pan': {
      const hop = scene === 'toss_pan' ? [0, 1, 3, 4, 3, 1, 0, 1][f % 8] : [0, 0, 1, 2, 2, 1, 0, 0][f % 8];
      drawIngredient(c, kind, 47, 21 - hop, palette, 1);
      if (hop > 1) {
        drawIngredient(c, kind, 52, 19 - Math.floor(hop / 2), palette, 1);
        c.set(49, 19 - hop, palette.light);
        c.set(54, 18 - hop, palette.main);
      }
      c.rect(46, 22, 10, 1, palette.dark);
      c.rect(48, 21, 3, 1, palette.light);
      return {
        hx: 45, hy: 15 - Math.min(2, hop) + (f % 2),
        tool: scene === 'toss_pan' ? 'none' : 'spatula',
        tx: 51, ty: 20 - hop,
      };
    }
    case 'drain_oil': {
      // Vớt ra đĩa có giấy thấm dầu.
      c.rect(55, 24, 8, 3, C.white);
      c.rect(56, 24, 6, 1, C.plateShade);
      drawIngredient(c, kind, 47, 19, palette, 1);
      c.rect(52, 18, 4, 1, C.metalLight);
      c.set(55, 20 + (f % 3), C.oil);
      c.set(56, 21 + ((f + 1) % 3), C.oilDark);
      return { hx: 50, hy: 15 + (f % 2), tool: 'spatula', tx: 55, ty: 19 };
    }
    case 'dry': {
      c.rect(46, 21, 11, 1, C.panLight);
      drawBits(c, 47, 21, Math.min(5, 2 + Math.floor(f / 2)), palette, f, 9);
      for (let i = 0; i < 4; i++) c.set(47 + ((i * 3 + f) % 9), 19 - ((i + f) % 3), palette.light);
      drawSteam(c, 48, 18, f, 2);
      return { hx: 44, hy: 15 + (f % 2), tool: 'spatula', tx: 51 + (f % 2), ty: 21 };
    }
    case 'sear': {
      // Miếng thịt áp chảo với lớp cháy cạnh và khói nhẹ.
      drawIngredient(c, kind, 47, 18, palette, 2);
      c.rect(47, 23, 9, 1, '#4A2A18');
      for (let i = 0; i < 3; i++) c.set(48 + ((i * 3 + f) % 8), 22, '#7A4322');
      drawSmoke(c, 48, 15, f, 2);
      return { hx: 45, hy: 15 + (f % 2), tool: 'spatula', tx: 51, ty: 21 };
    }
    case 'saute': {
      drawBits(c, 47, 21, 5, palette, f, 9);
      drawSteam(c, 48, 16, f, 3, true);
      c.rect(47, 22, 9, 1, '#E9D7A8');
      return { hx: 44, hy: 15 + (f % 2), tool: 'spatula', tx: 50 + (f % 3), ty: 21 };
    }
    case 'scramble': {
      // Trứng chín thành từng cụm mềm, đảo nhẹ.
      const curds = Math.min(6, 2 + Math.floor(f / 1.2));
      c.rect(46, 21, 12, 2, '#F7D46B');
      for (let i = 0; i < curds; i++) {
        const cx = 46 + ((i * 2) % 10);
        const cy = 20 - ((i + f) % 2);
        c.rect(cx, cy, 2, 2, i % 2 ? '#FFE9A8' : '#F7C948');
        c.set(cx, cy, C.white);
        c.set(cx + 1, cy + 1, '#E3A82F');
      }
      drawSteam(c, 48, 16, f, 2);
      return { hx: 45, hy: 15, tool: 'spatula', tx: 50 + Math.round(Math.cos(t) * 3), ty: 21 };
    }
    case 'turn_off': {
      // Núm bếp vặn về vị trí tắt, lửa tắt hẳn, còn chút hơi nóng.
      c.rect(59, 25, 4, 4, C.metalDark);
      c.frame(58, 24, 6, 6, C.metalEdge);
      const turn = f % 4 < 2 ? 0 : 1;
      c.rect(60, 25 + turn, 2, 2, C.metalLight);
      c.set(60, 25 + turn, turn ? C.flameCore : C.flameMid);
      c.rect(46, 21, 10, 2, palette.main);
      c.rect(46, 21, 10, 1, palette.light);
      c.rect(57, 27, 2, 1, '#7CE0A3');
      drawSteam(c, 48, 17, f, 2);
      return { hx: 55, hy: 21 + turn, tool: 'none' };
    }
    case 'brush': {
      // Quét lớp sốt/bơ lên mặt chảo theo nhịp.
      c.rect(46, 21, 11, 2, '#F3E3C5');
      const coatW = Math.min(10, 2 + Math.floor(f / 1.2));
      c.rect(46, 21, coatW, 2, palette.main);
      c.rect(46, 21, coatW, 1, palette.light);
      c.rect(46, 23, 11, 1, palette.dark);
      return { hx: 45 + (f % 3), hy: 15, tool: 'brush', tx: 47 + (f % 4), ty: 21 };
    }
    default: {
      // stir, fry: nguyên liệu đảo trong chảo theo vòng tròn.
      const cx = 51 + Math.round(Math.cos(t) * 2);
      const cy = 21 + Math.round(Math.sin(t));
      if (scene === 'fry') {
        // Chiên: dầu ngập mặt chảo, sủi bọt li ti.
        c.rect(47, 21, 9, 2, C.oil);
        c.rect(47, 21, 9, 1, '#FFE08A');
        for (let i = 0; i < 5; i++) {
          const bx = 47 + ((i * 2 + f) % 8);
          const by = 20 - ((i + f) % 2);
          c.set(bx, by, C.white);
        }
        drawIngredient(c, kind, cx, 19 - (f % 2), palette, 1);
        drawIngredient(c, kind, 55 - (f % 2), 20, palette, 1);
      } else {
        drawIngredient(c, kind, cx, cy, palette, 1);
        drawBits(c, 47, 21, 4, palette, f, 8);
      }
      for (let i = 0; i < 4; i++) c.set(47 + ((i * 3 + f) % 9), 20 - ((i + f) % 2), C.oil);
      drawSteam(c, 48, 16, f, scene === 'fry' ? 4 : 3, true);
      return {
        hx: 44 + Math.round(Math.cos(t)),
        hy: 15 + Math.round(Math.sin(t)),
        tool: 'spatula',
        tx: 50 + Math.round(Math.cos(t) * 3),
        ty: 21 + Math.round(Math.sin(t)),
      };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Nồi: đun, nấu, hấp, kho, xào nồi, nấu cháo, áp suất, cách thủy...   */
/* ------------------------------------------------------------------ */

function drawOvenBase(c: PixelCanvas, f: number): void {
  c.rect(43, 31, 19, 1, C.shadowDark);
  // Tủ lò nướng đặt trên mặt bàn.
  c.rect(43, 6, 19, 25, C.steel);
  c.rect(43, 6, 19, 2, C.steelDark);
  c.rect(44, 8, 17, 1, C.white);
  c.rect(60, 8, 2, 22, C.steelDark);
  c.frame(42, 5, 21, 27, C.metalEdge);
  // Núm vặn và đèn báo nhiệt.
  c.rect(45, 8, 2, 2, '#263238');
  c.rect(48, 8, 2, 2, '#263238');
  c.rect(53, 8, 5, 2, '#263238');
  c.set(55 + (f % 3), 9, '#7CE0A3');
  const hot = f % 4 < 2 ? C.flameCore : C.flameOuter;
  c.set(54, 10, hot);
  c.set(46, 8, C.flameMid);
  c.set(49, 8, C.flameMid);
  // Cửa kính lò lớn nhìn thấy vỉ và thực phẩm.
  c.rect(45, 13, 14, 14, '#2E3B45');
  c.frame(44, 12, 16, 16, C.metalEdge);
  c.rect(46, 14, 12, 12, '#465863');
  c.rect(46, 14, 12, 1, '#60737E');
  // Thanh nhiệt trên/dưới phát sáng.
  const glow = f % 4 < 2;
  for (let i = 0; i < 5; i++) {
    c.set(47 + i * 2, 15, glow ? C.flameOuter : '#B5521E');
    c.set(47 + i * 2, 24, glow ? C.flameOuter : '#8C3B22');
  }
  // Vỉ nướng giữa lò.
  c.rect(46, 21, 12, 1, C.metalLight);
  for (let x = 47; x <= 57; x += 2) c.set(x, 21, C.metalDark);
  c.rect(46, 23, 12, 1, C.metal);
  // Tay nắm cửa lò.
  c.rect(46, 11, 12, 1, C.metalLight);
  c.rect(46, 11, 12, 1, C.white);
  // Khe thoát nhiệt.
  c.rect(47, 29, 10, 1, C.stoveDark);
}

function drawOvenScene(c: PixelCanvas, scene: SceneKind, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawOvenBase(c, f);
  const t = (f / frameCount) * Math.PI * 2;
  switch (scene) {
    case 'preheat_oven': {
      // Kim nhiệt tăng dần, đèn báo sáng, hơi nóng thoát phía trên.
      const heat = Math.min(3, Math.floor(f / 2));
      c.rect(45, 9 + (3 - heat), 2, 1 + heat, C.flameOuter);
      drawSteam(c, 48, 5, f, 2, true);
      drawSparkles(c, 52, 7, f, ['#FFD166', C.white]);
      return { hx: 45, hy: 9 + (f % 2), tool: 'none' };
    }
    case 'roast': {
      // Khay thịt/rau củ quay vàng dần trên vỉ, hơi bốc lên.
      c.rect(48, 18, 9, 2, C.metalDark);
      c.rect(48, 18, 9, 1, C.metalLight);
      drawIngredient(c, kind, 50, 15, palette, 2);
      const brown = Math.min(2, Math.floor(f / 3));
      c.rect(50, 19, 6, 1, brown ? '#B5521E' : palette.dark);
      for (let i = 0; i < 3; i++) c.set(48 + ((i * 3 + f) % 8), 17 - ((f + i) % 2), C.oil);
      drawSmoke(c, 48, 11, f, 2);
      return { hx: 47, hy: 15 + (f % 2), tool: 'none' };
    }
    default: {
      // bake: khuôn bánh nở dần trong lò.
      const rise = Math.min(2, Math.floor(f / 3));
      c.rect(48, 18, 9, 3, C.board);
      c.rect(48, 18, 9, 1, C.boardLight);
      c.frame(47, 17, 11, 5, C.boardEdge);
      c.rect(50, 15 - rise, 5, 3 + rise, C.dough);
      c.rect(50, 15 - rise, 5, 1, C.doughLight);
      c.set(51, 16 - rise, C.doughShade);
      c.set(54, 17 - rise, C.doughShade);
      drawSteam(c, 48, 11, f, 2);
      return { hx: 46, hy: 16 + (f % 2), tool: 'none' };
    }
  }
}

function drawPotScene(c: PixelCanvas, scene: SceneKind, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): Pose {
  const t = (f / frameCount) * Math.PI * 2;
  switch (scene) {
    case 'heat': {
      drawPotBase(c);
      // Lửa dưới nồi mạnh dần.
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.55 + (f % 4) * 0.08);
      // Mặt nước chưa sôi, chỉ có gợn.
      c.rect(44, 17, 16, 2, C.water);
      c.rect(44, 17, 16, 1, C.waterLight);
      c.set(47 + (f % 4), 17, C.waterDark);
      c.set(54 - (f % 3), 18, C.waterDark);
      drawSteam(c, 48, 13, f, 2);
      return { hx: 44 + (f % 2), hy: 17, tool: 'none' };
    }
    case 'boil':
    case 'soup':
    case 'blanch':
    case 'poach': {
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.85);
      // Nước sôi sùng sục: mặt nước, bọt khí nổi và hơi trắng.
      c.rect(44, 16, 16, 3, C.water);
      c.rect(44, 16, 16, 1, C.waterLight);
      c.rect(45, 18, 14, 1, C.waterDark);
      for (let i = 0; i < 6; i++) {
        const bx = 45 + ((i * 3 + f) % 13);
        const by = 16 - ((i + f) % 3);
        c.set(bx, by, C.white);
        c.set(bx, by + 1, C.waterLight);
      }
      if (scene === 'soup') {
        // Rau củ nhấp nhô trong nước dùng.
        drawBits(c, 47, 15, 4, palette, f, 10);
        for (let i = 0; i < 3; i++) c.set(47 + ((i * 4 + f) % 11), 16, i % 2 ? C.green : palette.light);
      }
      if (scene === 'blanch') {
        // Vớt rau củ chần chín xanh mướt bằng vợt/thìa lỗ.
        const lift = f % 4 < 2 ? 0 : 1;
        c.rect(47, 15 - lift, 10, 2, C.green);
        c.rect(47, 15 - lift, 10, 1, C.greenLight);
        for (let i = 0; i < 3; i++) c.set(49 + i * 3, 16 - lift, C.greenDark);
        drawSparkles(c, 55, 12, f, ['#B9F0C6', C.white]);
        drawSteam(c, 47, 10, f, 3, true);
        return { hx: 45, hy: 12 - lift, tool: 'none' };
      }
      if (scene === 'poach') {
        drawIngredient(c, kind, 50, 13 + (f % 2), palette, 1);
      }
      drawSteam(c, 47, 11, f, 4, true);
      return { hx: 43 + (f % 2), hy: 15, tool: 'none' };
    }
    case 'simmer':
    case 'stew':
    case 'keep_warm':
    case 'reheat':
    case 'braise': {
      if (scene === 'keep_warm') {
        drawPotBase(c, true, 0);
      } else if (scene === 'braise') {
        // Kho: nắp hé mở, nước kho sánh màu nâu cánh gián.
        drawPotBase(c, true, 1);
      } else if (scene === 'reheat') {
        drawPotBase(c, true, f % 2);
      } else {
        drawPotBase(c);
      }
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, scene === 'braise' || scene === 'stew' ? 0.62 : 0.4);
      const stewed = scene === 'stew' || scene === 'braise';
      const sauce = scene === 'braise' ? '#7A3E1D' : '#B5652A';
      const sauceLight = scene === 'braise' ? '#A55A2A' : '#D5844A';
      c.rect(44, 17, 16, 2, stewed ? sauce : C.water);
      c.rect(44, 17, 16, 1, stewed ? sauceLight : C.waterLight);
      // Bọt li ti nổi nhẹ.
      for (let i = 0; i < 4; i++) {
        const bx = 46 + ((i * 3 + f) % 11);
        const by = 16 - ((i + f) % 2);
        c.set(bx, by, C.waterLight);
      }
      if (scene === 'stew' || scene === 'braise' || scene === 'reheat') {
        drawBits(c, 47, 15, 3, palette, f % 3, 9);
        c.rect(48, 16, 4, 1, palette.dark);
      }
      if (scene === 'keep_warm' || scene === 'simmer' || scene === 'braise') drawSteam(c, 48, 12, f, 2);
      return { hx: 44 + (f % 2), hy: 16, tool: scene === 'stew' || scene === 'braise' ? 'ladle' : 'none', tx: 52, ty: 16 };
    }
    case 'steam': {
      // Nồi hấp với xửng tầng trên và hơi trắng phụt ra.
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.7);
      c.rect(42, 8, 20, 7, C.woodMid);
      c.rect(42, 8, 20, 1, C.woodTop);
      c.rect(42, 10, 20, 1, C.woodEdge);
      c.rect(42, 13, 20, 1, C.woodEdge);
      c.rect(43, 14, 18, 1, C.woodDark);
      c.frame(41, 7, 22, 9, C.woodDark);
      // Lỗ thoát hơi trên xửng.
      for (let i = 0; i < 5; i++) c.set(45 + i * 3, 9, C.woodDark);
      for (let i = 0; i < 6; i++) {
        const sx = 43 + ((i * 3 + f) % 17);
        const sy = 7 - ((f + i) % 4);
        c.set(sx, sy, C.white);
        c.set(sx + 1, sy, C.steamB);
      }
      drawSteam(c, 45, 4, f, 4, true);
      return { hx: 44, hy: 11 + (f % 2), tool: 'none' };
    }
    case 'reduce': {
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.9);
      // Mặt nước hạ dần theo khung hình, hơi bốc mạnh.
      const level = Math.max(0, 3 - Math.floor(f / 3));
      c.rect(44, 17 + level, 16, 3 - level + 1, '#B8752F');
      c.rect(44, 17 + level, 16, 1, '#D9994E');
      for (let i = 0; i < 4; i++) c.set(46 + ((i * 3 + f) % 12), 16 + level, C.waterLight);
      drawSteam(c, 46, 10, f, 5, true);
      return { hx: 44, hy: 16, tool: 'spoon', tx: 52, ty: 18 };
    }
    case 'thicken': {
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.62);
      c.rect(44, 17, 16, 2, '#E3B266');
      c.rect(44, 17, 16, 1, '#F3CE8C');
      // Vòng xoáy đặc dần khi khuấy bột.
      const r = 5 - Math.min(3, Math.floor(f / 2));
      drawArc(c, 52, 17, Math.max(2, r), f, '#FFF1D0');
      c.rect(48 + (f % 3), 16, 4, 1, '#D9A24F');
      drawSteam(c, 48, 12, f, 2);
      return { hx: 44, hy: 15, tool: 'whisk', tx: 50 + Math.round(Math.cos(t) * 3), ty: 17 };
    }
    case 'bloom': {
      // Cho bột/bột ngọt vào chảo/nồi dầu nóng, sủi bọt thơm.
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.45);
      c.rect(44, 17, 16, 3, '#C98B3A');
      c.rect(44, 17, 16, 1, '#E8B35E');
      drawBits(c, 48, 16, Math.min(6, 2 + Math.floor(f / 1.5)), palette, f, 9);
      for (let i = 0; i < 4; i++) drawBubble(c, 46 + ((i * 3 + f) % 11), 17 - (i % 2), '#FFF3D6');
      drawSparkles(c, 44, 14, f, ['#FFD166', C.white]);
      return { hx: 46 + (f % 2), hy: 13, tool: 'none' };
    }
    case 'skim': {
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.5);
      c.rect(44, 16, 16, 3, '#E3BE6B');
      c.rect(44, 16, 16, 1, '#F3D48E');
      // Vớt bọt/váng nổi lên trên muôi.
      for (let i = 0; i < 4; i++) c.set(47 + ((i * 3 + f) % 12), 17, '#F7E8BE');
      const scoop = 2 + (f % 4);
      c.rect(46 + scoop, 14 - (f % 2), 5, 2, '#9A958C');
      c.set(47 + scoop, 14 - (f % 2), '#CBC5BB');
      drawSteam(c, 48, 12, f, 2);
      return { hx: 44, hy: 14, tool: 'ladle', tx: 48 + scoop, ty: 15 - (f % 2) };
    }
    case 'measure': {
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.5);
      c.rect(44, 17, 16, 2, C.water);
      c.rect(44, 17, 16, 1, C.waterLight);
      // Ca đong rót nước vào nồi.
      c.rect(44, 8, 8, 6, C.glass);
      c.rect(45, 9, 6, 4, C.waterLight);
      c.frame(43, 7, 10, 8, C.metalDark);
      c.rect(46, 7, 4, 1, C.metal);
      c.rect(42, 10, 2, 2, C.metalDark);
      for (let i = 0; i < 4; i++) c.set(47 + i, 14 + ((f + i) % 2), C.water);
      c.rect(47, 17, 6, 1, C.white);
      return { hx: 45, hy: 10 + (f % 2), tool: 'none' };
    }
    case 'cover':
    case 'uncover': {
      const open = scene === 'uncover';
      const lift = open ? Math.min(5, Math.floor(f / 1.5)) : Math.max(0, 5 - Math.floor(f / 1.5));
      drawPotBase(c, open ? lift > 0 : lift === 0, lift);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, open ? 0.55 : 0.3);
      if (open) {
        c.rect(44, 16, 16, 2, C.water);
        c.rect(44, 16, 16, 1, C.waterLight);
        drawSteam(c, 47, 12 - Math.min(2, lift), f, 3, true);
      }
      return { hx: 54, hy: 8 - lift + (f % 2), tool: 'none' };
    }
    case 'cool': {
      drawPotBase(c, false);
      // Nồi bốc hơi nguội dần, quạt giấy bên cạnh.
      c.rect(44, 16, 16, 2, C.water);
      c.rect(44, 16, 16, 1, C.waterLight);
      drawSteam(c, 48, 12, f, 3);
      const fan = f % 2;
      c.rect(36, 14 + fan, 3, 5, '#F4C4B0');
      c.rect(36, 14 + fan, 3, 1, '#FBE0D4');
      c.rect(38, 18 + fan, 2, 1, C.woodMid);
      return { hx: 44 - fan, hy: 15, tool: 'none' };
    }
    case 'cook_rice': {
      drawPotBase(c, true, 0);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.35);
      // Hơi trắng thoát qua khe nắp và đèn báo nồi cơm điện.
      for (let i = 0; i < 5; i++) {
        const sx = 45 + ((i * 3 + f) % 13);
        c.set(sx, 10 - ((f + i) % 3), C.white);
        c.set(sx + 1, 9 - ((f + i) % 3), C.steamB);
      }
      c.rect(43, 27, 18, 2, C.stoveDark);
      c.rect(46, 27, 3, 1, f % 2 ? '#7CE0A3' : '#3E8F5E');
      return { hx: 44, hy: 13, tool: 'none' };
    }
    case 'deodorize': {
      // Nồi nước sôi với gừng/sả/chanh khử mùi, hơi thơm bay lên.
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.7);
      c.rect(44, 16, 16, 3, C.water);
      c.rect(44, 16, 16, 1, C.waterLight);
      drawBits(c, 47, 15, 4, palette, f, 10);
      for (let i = 0; i < 4; i++) c.set(46 + ((i * 3 + f) % 12), 15, C.green);
      drawSteam(c, 47, 11, f, 4, true);
      drawSparkles(c, 54, 10, f, ['#9FE3B0', C.white]);
      return { hx: 44, hy: 14, tool: 'none' };
    }
    case 'deep_fry': {
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.9);
      c.rect(44, 16, 16, 3, C.oil);
      c.rect(44, 16, 16, 1, '#FFE08A');
      c.rect(45, 18, 14, 1, C.oilDark);
      for (let i = 0; i < 7; i++) {
        const bx = 45 + ((i * 2 + f) % 14);
        const by = 15 - ((i + f) % 2);
        c.set(bx, by, i % 2 ? C.white : '#FFF3C4');
      }
      // Rổ chiên nhúng trong dầu, nguyên liệu vàng giòn.
      for (let i = 0; i < 4; i++) {
        const sx = 47 + ((i * 3 + f) % 10);
        drawIngredient(c, kind, sx, 13 + (i % 2), palette, 1);
      }
      c.rect(42, 12, 20, 1, C.metalLight);
      c.set(42, 12, C.metalDark);
      c.set(61, 12, C.metalDark);
      c.rect(59, 9, 2, 4, C.woodDark);
      drawSteam(c, 48, 10, f, 3, true);
      return { hx: 44, hy: 11 + (f % 2), tool: 'none' };
    }
    case 'ladle': {
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.55);
      c.rect(44, 16, 16, 3, '#E8B96B');
      c.rect(44, 16, 16, 1, '#F7D28E');
      drawBits(c, 47, 16, 3, palette, f % 2, 10);
      // Muôi múc canh đưa lên khỏi miệng nồi.
      const lift = f % 4 < 2 ? 0 : 2;
      drawLadle(c, 43, 12 - lift, 50, 15 - lift);
      c.set(52, 18 + (f % 3), '#E8B96B');
      c.set(52, 19 + (f % 3), '#D19A45');
      drawSteam(c, 48, 11, f, 2);
      return { hx: 43, hy: 12 + (f % 2), tool: 'none' };
    }
    case 'porridge': {
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.45);
      // Cháo trắng sánh, hạt gạo và rau nhấp nhô.
      c.rect(44, 16, 16, 3, '#F2E6C8');
      c.rect(44, 16, 16, 1, C.white);
      c.rect(45, 18, 14, 1, '#DBC9A2');
      for (let i = 0; i < 6; i++) {
        const bx = 45 + ((i * 3 + f) % 13);
        c.set(bx, 17 - (i % 2), i % 3 === 0 ? C.green : '#FFF9EC');
      }
      drawBits(c, 48, 15, 2, palette, f % 3, 8);
      drawSteam(c, 47, 11, f, 4, true);
      return { hx: 44, hy: 14, tool: 'spoon', tx: 50 + Math.round(Math.cos(t) * 3), ty: 17 };
    }
    case 'double_boil': {
      // Nồi nước sôi bên dưới, tô đặt trên miệng nồi.
      drawPotBase(c);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.7);
      c.rect(44, 16, 16, 2, C.water);
      c.rect(44, 16, 16, 1, C.waterLight);
      for (let i = 0; i < 4; i++) drawBubble(c, 46 + ((i * 3 + f) % 11), 15 - (i % 2), C.white);
      // Tô chịu nhiệt trên miệng nồi.
      c.rect(46, 9, 12, 6, C.white);
      c.rect(46, 9, 12, 1, C.white);
      c.frame(45, 8, 14, 8, C.plateLine);
      c.rect(48, 11, 8, 3, palette.main);
      c.rect(48, 11, 8, 1, palette.light);
      drawBits(c, 49, 11, 2, palette, f % 2, 5);
      drawSteam(c, 48, 6, f, 2);
      return { hx: 44, hy: 14, tool: 'spoon', tx: 51 + (f % 2), ty: 12 };
    }
    case 'pressure_cook': {
      drawPotBase(c, false);
      for (let i = 0; i < 5; i++) drawFlame(c, 44 + i * 3, 28, f + i, 0.75);
      // Nồi áp suất: nắp khóa, van xả và đồng hồ.
      c.rect(42, 12, 20, 3, C.metalLight);
      c.rect(42, 12, 20, 1, C.white);
      c.rect(42, 14, 20, 1, C.metalDark);
      c.frame(41, 11, 22, 5, C.metalEdge);
      c.rect(46, 9, 4, 2, C.metalDark);
      c.rect(47, 8, 2, 1, C.metal);
      c.rect(51, 10, 3, 2, C.flameCore);
      c.rect(52, 9, 1, 1, C.flameOuter);
      // Van xả phụt hơi theo nhịp.
      for (let i = 0; i < 3; i++) {
        if ((f + i) % 2 === 0) continue;
        c.set(48 - i, 7 - ((f + i) % 2), C.white);
        c.set(47 - i, 6 - ((f + i) % 2), C.steamB);
      }
      drawSteam(c, 52, 8, f, 2, true);
      return { hx: 43, hy: 11, tool: 'none' };
    }
    default: {
      drawPotBase(c);
      c.rect(44, 16, 16, 2, C.water);
      c.rect(44, 16, 16, 1, C.waterLight);
      return { hx: 44, hy: 15, tool: 'none' };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Chảo nướng / vỉ, nồi chiên không dầu, lò vi sóng                    */
/* ------------------------------------------------------------------ */

function drawGrillScene(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  c.rect(41, 20, 21, 9, C.stoveDark);
  c.rect(41, 20, 21, 1, C.metalLight);
  c.rect(42, 21, 19, 7, C.stove);
  c.rect(43, 25, 17, 2, C.metalEdge);
  // Vỉ sắt có các thanh dọc.
  for (let x = 43; x <= 59; x += 3) c.rect(x, 21, 1, 7, C.metalDark);
  c.rect(43, 22, 17, 1, C.metal);
  c.rect(43, 24, 17, 1, C.metal);
  for (let i = 0; i < 5; i++) c.set(45 + i * 3, 25, i % 2 ? C.flameCore : C.flameOuter);
  // Vỉ nướng giữ xiên hoặc miếng nguyên liệu.
  c.rect(42, 17, 19, 1, C.woodMid);
  c.rect(42, 17, 2, 1, C.woodDark);
  drawIngredient(c, kind, 45, 14, palette, 2);
  drawIngredient(c, kind, 53, 14, palette, 2);
  // Vết nướng sẫm và khói thơm.
  c.rect(47, 18, 2, 1, '#7A4322');
  c.rect(55, 18, 2, 1, '#7A4322');
  drawSmoke(c, 45, 11, f, 3);
  c.set(44 + ((f * 3) % 15), 16 - (f % 2), C.flameOuter);
  return { hx: 57, hy: 14 + (f % 2), tool: 'tongs', tx: 53, ty: 16 - (f % 2) };
}

function drawAirFryerScene(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawAirFryerBase(c, f);
  // Giỏ chiên có nguyên liệu vàng ruộm, lắc giỏ nhẹ.
  const shake = f % 4 < 2 ? 0 : 1;
  c.rect(49 + shake, 19, 3, 2, palette.main);
  c.rect(54 - shake, 19, 3, 2, palette.light);
  for (let i = 0; i < 3; i++) c.set(50 + ((i * 2 + f) % 6), 18, '#FFE08A');
  drawIngredient(c, kind, 51, 16 + (f % 2), palette, 1);
  drawSparkles(c, 48, 14, f, ['#FFD166', C.white]);
  return { hx: 46, hy: 15 + (f % 2), tool: 'none' };
}

function drawMicrowaveScene(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawMicrowaveBase(c, f);
  // Hộp chịu nhiệt hâm lại, hơi bốc lên khi mở cửa.
  const hot = f % 4 < 2;
  c.rect(49, 19, 5, 3, hot ? '#FFE08A' : '#F7D46B');
  c.rect(49, 19, 5, 1, C.white);
  c.set(50, 21, palette.main);
  c.set(52, 21, palette.main);
  drawSparkles(c, 48, 15, f, ['#FFD166', C.white]);
  return { hx: 45, hy: 13 + (f % 2), tool: 'none' };
}

function drawJarScene(c: PixelCanvas, scene: SceneKind, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawJarBase(c);
  const brine = scene === 'pickle' ? '#D9E7A8' : '#E8D6A8';
  c.rect(46, 19, 12, 8, brine);
  c.rect(46, 19, 12, 1, '#F2E6C8');
  c.rect(46, 27, 12, 1, scene === 'pickle' ? '#B7C77A' : '#CDB987');
  // Nguyên liệu ngâm và bọt khí nhỏ.
  drawIngredient(c, kind, 48, 20, palette, 1);
  drawIngredient(c, kind, 52, 22, palette, 1);
  for (let i = 0; i < 3; i++) {
    if ((f + i) % 2 === 0) drawBubble(c, 47 + ((i * 3 + f) % 9), 25 - ((f + i) % 3));
  }
  // Lá thơm/ớt và nhãn lọ.
  c.set(53, 21, C.flameCore);
  c.set(54, 23, C.green);
  c.rect(49, 14, 6, 3, '#FFF9EC');
  c.frame(49, 14, 6, 3, '#D9C9AA');
  c.set(50, 15, C.inkSoft);
  c.set(52, 15, C.inkSoft);
  c.rect(50, 16, 4, 1, C.inkSoft);
  drawSparkles(c, 44, 12, f, ['#FFD166', C.white]);
  return { hx: 45, hy: 12 + (f % 2), tool: 'none' };
}

/* ------------------------------------------------------------------ */
/* Đĩa: bày món, chia phần, dọn ra bàn, đóng hộp                       */
/* ------------------------------------------------------------------ */

function drawPlateScene(c: PixelCanvas, scene: SceneKind, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawPlateBase(c);
  drawIngredient(c, kind, 48, 20, palette, 2);
  drawBits(c, 55, 23, 3, palette, f % 2, 6);
  c.rect(46, 27, 2, 1, C.shirt);
  c.rect(58, 27, 2, 1, C.shirt);

  switch (scene) {
    case 'garnish': {
      // Rắc rau thơm và tỉa lát ớt/chanh lên mặt món.
      for (let i = 0; i < 4; i++) {
        const gx = 51 + ((i * 2 + f) % 8);
        const gy = 18 - ((i + f) % 2);
        c.set(gx, gy, i % 2 ? C.greenLight : C.green);
        c.set(gx + 1, gy, C.greenDark);
      }
      c.rect(55, 22, 3, 2, C.oil);
      c.set(55, 22, '#FFE08A');
      drawSparkles(c, 45, 15, f, ['#FFD166', C.white]);
      return { hx: 47, hy: 15 + (f % 2), tool: 'none' };
    }
    case 'portion': {
      // Chia các phần đều nhau ra đĩa.
      c.rect(44, 23, 4, 3, palette.main);
      c.rect(44, 23, 4, 1, palette.light);
      c.rect(49, 22, 4, 3, palette.main);
      c.rect(49, 22, 4, 1, palette.light);
      c.rect(54, 23, 4, 3, palette.main);
      c.rect(54, 23, 4, 1, palette.light);
      c.frame(44, 22, 4, 4, palette.dark);
      c.frame(54, 22, 4, 4, palette.dark);
      return { hx: 50, hy: 15 + (f % 2), tool: 'spoon', tx: 52, ty: 22 };
    }
    case 'serve': {
      // Bưng đĩa dọn ra bàn, hơi nóng và ánh sáng lấp lánh.
      c.rect(43, 26, 2, 3, C.skin);
      c.rect(59, 26, 2, 3, C.skin);
      c.rect(43, 26, 2, 1, C.skinLight);
      c.rect(59, 26, 2, 1, C.skinLight);
      drawSteam(c, 48, 16, f, 3);
      drawSparkles(c, 44, 15, f, ['#FFD166', C.white]);
      return { hx: 43, hy: 20 + (f % 2), tool: 'none' };
    }
    case 'pack': {
      drawLunchboxBase(c, f);
      return { hx: 46, hy: 15 + (f % 2), tool: 'spoon', tx: 52, ty: 23 };
    }
    default: {
      // plate: đặt món vào giữa đĩa.
      return { hx: 45 + (f % 2), hy: 14, tool: 'none' };
    }
  }
}

function drawLunchboxBase(c: PixelCanvas, f: number): void {
  c.rect(42, 32, 21, 1, C.shadowDark);
  c.rect(43, 24, 20, 4, '#C96F52');
  c.rect(43, 24, 20, 1, '#E58B6B');
  c.rect(44, 25, 18, 2, '#FFF6EA');
  c.rect(47, 25, 1, 3, '#F7B39A');
  c.rect(55, 25, 1, 3, '#F7B39A');
  c.frame(42, 23, 22, 6, C.inkSoft);
  // Nắp mở nghiêng phía sau.
  c.rect(42, 13, 22, 5, '#F7B39A');
  c.rect(42, 13, 22, 1, '#FFD3C2');
  c.rect(42, 17, 22, 1, '#C96F52');
  c.frame(41, 12, 24, 7, C.inkSoft);
  c.rect(50, 11, 6, 1, '#E58B6B');
  drawSteam(c, 47, 10, f, 2);
}

function drawScaleRecipe(c: PixelCanvas, scene: SceneKind, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawScaleBase(c);
  if (scene === 'weigh') {
    // Bát trên mặt cân có nguyên liệu thêm dần, màn hình nhảy số.
    c.rect(46, 16, 14, 6, '#F8F1E4');
    c.rect(46, 16, 14, 1, C.white);
    c.rect(47, 21, 12, 1, '#DFD2BC');
    c.frame(45, 15, 16, 8, C.plateLine);
    drawIngredient(c, kind, 49, 11 + (f % 2), palette, 2);
    drawBits(c, 48, 15, Math.min(5, 2 + Math.floor(f / 2)), palette, f % 2, 9);
    c.rect(48, 26, 7, 2, '#263238');
    const bars = 3 + (f % 4);
    for (let i = 0; i < bars; i++) c.set(49 + i, 26, '#7CE0A3');
    c.rect(52, 16, 2, 2, palette.main);
    return { hx: 52, hy: 7 + (f % 2), tool: 'none' };
  }
  return { hx: 44, hy: 20, tool: 'none' };
}

function drawFridgeScene(c: PixelCanvas, scene: SceneKind, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  const frozen = scene === 'freeze';
  drawFridgeBase(c, frozen, f);
  // Túi/hộp nguyên liệu đặt vào ngăn hoặc lấy ra.
  if (frozen) {
    c.rect(48, 9, 5, 4, '#E8F6FC');
    c.frame(47, 8, 7, 6, C.blue);
    drawIngredient(c, kind, 50, 10, palette, 1);
    drawSparkles(c, 45, 7, f, ['#BFE9FF', C.white]);
    return { hx: 46, hy: 10 + (f % 2), tool: 'none' };
  }
  drawIngredient(c, kind, 50, 9 + (f % 2), palette, 1);
  for (let i = 0; i < 3; i++) c.set(47 + ((i * 3 + f) % 8), 14 - ((f + i) % 2), C.waterLight);
  return { hx: 47, hy: 11 + (f % 2), tool: 'none' };
}

/* ------------------------------------------------------------------ */
/* Đĩa, nghỉ, chuẩn bị, nhặt rau, lau dọn, hoàn thiện                   */
/* ------------------------------------------------------------------ */

function drawRestScene(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawPlateBase(c);
  drawIngredient(c, kind, 49, 21, palette, 2);
  // Lồng bàn úp lên đĩa, hơi bốc ra qua khe.
  c.rect(45, 19, 15, 1, C.metalLight);
  c.rect(46, 17, 13, 2, C.metal);
  c.rect(47, 15, 11, 2, C.metalLight);
  c.rect(50, 13, 5, 2, C.metal);
  c.rect(52, 12, 1, 1, C.metalDark);
  c.frame(44, 12, 17, 8, C.metalEdge);
  drawSteam(c, 49, 10, f, 2);
  return { hx: 43, hy: 18 + (f % 2), tool: 'none' };
}

function drawPrepScene(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawBoard(c);
  const xs = [43, 49, 55];
  xs.forEach((x, i) => {
    const hop = f === (i + 1) % 6 || f === i ? 1 : 0;
    drawIngredient(c, kind, x, 17 - hop, palette, 2);
  });
  // Bát và thìa đặt sẵn bên cạnh.
  c.rect(59, 20, 4, 4, '#F8F1E4');
  c.rect(59, 20, 4, 1, C.white);
  c.frame(58, 19, 6, 6, C.plateLine);
  c.rect(55, 26, 11, 1, C.boardDark);
  return { hx: 45 + ((f * 2) % 10), hy: 12 - (f % 2), tool: 'none' };
}

function drawPickScene(c: PixelCanvas, f: number, palette: PaletteColor): Pose {
  // Rổ rau trên bàn, tay nhặt từng lá.
  c.rect(43, 20, 18, 4, C.woodMid);
  c.rect(43, 20, 18, 1, C.woodTop);
  c.rect(44, 24, 16, 3, C.woodDark);
  c.rect(45, 27, 14, 1, C.woodEdge);
  c.frame(42, 19, 20, 9, C.woodDark);
  for (let i = 0; i < 7; i++) {
    const lx = 44 + ((i * 3 + f) % 15);
    const ly = 18 - (i % 2);
    c.rect(lx, ly, 2, 2, i % 2 ? C.greenLight : C.green);
    c.set(lx, ly, C.greenDark);
  }
  drawIngredient(c, 'greens', 56, 13 - (f % 2), palette);
  return { hx: 45, hy: 17 + (f % 2), tool: 'none' };
}

function drawCleanScene(c: PixelCanvas, f: number): Pose {
  // Lau mặt bàn bằng khăn, bọt xà phòng và ánh sáng sạch sẽ.
  c.rect(42, 26, 19, 2, C.waterLight);
  c.rect(43, 27, 17, 1, C.water);
  c.rect(48, 23, 8, 3, '#F4C4B0');
  c.rect(48, 23, 8, 1, '#FBE0D4');
  c.rect(54, 25, 2, 1, '#D99C86');
  for (let i = 0; i < 5; i++) {
    drawBubble(c, 43 + ((i * 3 + f) % 16), 21 - ((f + i) % 3));
  }
  drawSparkles(c, 46, 16, f, ['#FFD166', C.white]);
  return { hx: 47 + (f % 2), hy: 22, tool: 'none' };
}

function drawFinishScene(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): Pose {
  drawPlateBase(c);
  drawIngredient(c, kind, 48, 20, palette, 2);
  // Rắc rau thơm, vài giọt dầu và hạt tiêu rồi bày biện hoàn tất.
  c.rect(55, 21, 2, 1, '#E5484D');
  c.set(57, 22, palette.dark);
  for (let i = 0; i < 4; i++) {
    const gx = 52 + ((i * 2 + f) % 8);
    const gy = 17 - ((i + f) % 2);
    c.set(gx, gy, i % 2 ? C.green : C.greenDark);
  }
  drawSteam(c, 49, 15, f, 2);
  drawSparkles(c, 44, 14, f, ['#FFD166', C.white]);
  drawSparkles(c, 54, 17, (f + 2) % 8, ['#FFD166', C.white]);
  return { hx: 46, hy: 14 + (f % 2), tool: 'spoon', tx: 52, ty: 17 };
}

/* ------------------------------------------------------------------ */
/* Vẽ dụng cụ + lắp ráp                                                */
/* ------------------------------------------------------------------ */

function drawTool(c: PixelCanvas, pose: Pose, f: number, palette: PaletteColor): void {
  if (!pose.tool || pose.tool === 'none') return;
  const tx = pose.tx ?? pose.hx + 4;
  const ty = pose.ty ?? pose.hy + 2;
  switch (pose.tool) {
    case 'knife':
      drawKnife(c, pose.hx, pose.hy);
      break;
    case 'peeler':
      drawPeeler(c, pose.hx, pose.hy);
      break;
    case 'scraper':
      drawScraper(c, pose.hx, pose.hy);
      break;
    case 'spoon':
      drawSpoon(c, pose.hx, pose.hy, tx, ty);
      break;
    case 'spatula':
      drawSpatula(c, pose.hx, pose.hy, tx, ty);
      break;
    case 'whisk':
      drawWhisk(c, pose.hx, pose.hy, tx, ty);
      break;
    case 'ladle':
      drawLadle(c, pose.hx, pose.hy, tx, ty);
      break;
    case 'pestle':
      drawPestle(c, pose.hx, pose.hy, tx, ty);
      break;
    case 'masher':
      drawMasher(c, pose.hx, pose.hy, tx, ty);
      break;
    case 'brush':
      drawBrush(c, pose.hx, pose.hy, tx, ty);
      break;
    case 'shaker':
      drawShaker(c, pose.hx, pose.hy, f, palette);
      break;
    case 'tongs':
      drawTongs(c, pose.hx, pose.hy, tx, ty);
      break;
    case 'fork':
      drawFork(c, pose.hx, pose.hy, tx, ty);
      break;
    default:
      break;
  }
}

function renderAction(c: PixelCanvas, scene: SceneKind, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): Pose {
  switch (scene) {
    case 'prep':
      return drawPrepScene(c, f, palette, kind);
    case 'pick':
      return drawPickScene(c, f, palette);
    case 'wash':
    case 'rinse':
    case 'scrub':
    case 'soak':
    case 'thaw':
    case 'refresh_herbs':
    case 'drain':
    case 'squeeze':
    case 'scale':
    case 'gut':
    case 'remove_shell':
    case 'strain':
      return drawSinkScene(c, scene, f, frameCount, palette, kind);
    case 'wash_rice':
      return drawWashRice(c, f, palette);
    case 'peel':
    case 'scrape':
    case 'deseed':
    case 'trim':
    case 'devein':
    case 'debone':
    case 'poke':
    case 'zest':
      return drawBoardPrep(c, scene, f, palette, kind);
    case 'cut_chunks':
    case 'chop':
    case 'slice':
    case 'mince':
    case 'julienne':
    case 'dice':
    case 'shred':
    case 'grate':
    case 'score':
    case 'halve':
    case 'wedge':
    case 'baton':
    case 'rings':
    case 'diagonal':
      return drawBoardCut(c, scene, f, frameCount, palette, kind);
    case 'knead':
    case 'roll':
    case 'wrap':
    case 'skewer':
    case 'press':
    case 'flatten':
    case 'spread':
    case 'stuff':
      return drawDoughScene(c, scene, f, palette, kind);
    case 'crush':
    case 'pound':
      return drawMortarScene(c, scene, f, palette);
    case 'blend':
      return drawBlenderScene(c, f, palette, kind);
    case 'mix':
    case 'toss':
    case 'whisk':
    case 'beat':
    case 'egg_split':
    case 'marinate':
    case 'season':
    case 'adjust':
    case 'taste':
    case 'coat':
    case 'crumbs':
    case 'fold':
    case 'drizzle':
    case 'sprinkle':
    case 'mash':
    case 'sift':
    case 'dissolve':
    case 'batter':
    case 'juice':
      return drawBowlScene(c, scene, f, frameCount, palette, kind);
    case 'preheat':
    case 'toast':
    case 'melt':
    case 'caramelize':
    case 'flip':
    case 'toss_pan':
    case 'drain_oil':
    case 'dry':
    case 'sear':
    case 'saute':
    case 'stir':
    case 'fry':
    case 'brush':
    case 'scramble':
    case 'turn_off':
      return drawPanScene(c, scene, f, frameCount, palette, kind);
    case 'heat':
    case 'boil':
    case 'simmer':
    case 'braise':
    case 'stew':
    case 'soup':
    case 'steam':
    case 'blanch':
    case 'poach':
    case 'reduce':
    case 'thicken':
    case 'bloom':
    case 'skim':
    case 'reheat':
    case 'cover':
    case 'uncover':
    case 'cool':
    case 'keep_warm':
    case 'measure':
    case 'deep_fry':
    case 'ladle':
    case 'cook_rice':
    case 'deodorize':
    case 'porridge':
    case 'double_boil':
    case 'pressure_cook':
      return drawPotScene(c, scene, f, frameCount, palette, kind);
    case 'preheat_oven':
    case 'roast':
    case 'bake':
      return drawOvenScene(c, scene, f, frameCount, palette, kind);
    case 'grill':
      return drawGrillScene(c, f, palette, kind);
    case 'air_fry':
      return drawAirFryerScene(c, f, palette, kind);
    case 'microwave':
      return drawMicrowaveScene(c, f, palette, kind);
    case 'ferment':
    case 'pickle':
      return drawJarScene(c, scene, f, palette, kind);
    case 'plate':
    case 'portion':
    case 'serve':
    case 'garnish':
    case 'pack':
      return drawPlateScene(c, scene, f, palette, kind);
    case 'weigh':
      return drawScaleRecipe(c, scene, f, palette, kind);
    case 'chill':
    case 'freeze':
      return drawFridgeScene(c, scene, f, palette, kind);
    case 'finish':
      return drawFinishScene(c, f, palette, kind);
    case 'rest':
      return drawRestScene(c, f, palette, kind);
    case 'clean':
      return drawCleanScene(c, f);
    default:
      return drawPrepScene(c, f, palette, kind);
  }
}

export function detailedLeafyCut(action: CookingActionId, ingredient: string): Leaf | undefined {
  if (action !== 'chop' && action !== 'slice' && action !== 'cut_chunks') return undefined;
  const normalized = ` ${normalizeVi(ingredient)} `;
  if (normalized.includes(' rau muong ')) return 'water-spinach';
  if ([' rau cai ', ' cai xanh ', ' cai ngot '].some(name => normalized.includes(name))) return 'mustard-greens';
  return undefined;
}

/** Dựng một khung hình hoàn chỉnh (đã nén thành các hình chữ nhật màu). */
export function buildCookingScene(
  action: CookingActionId,
  frame: number,
  palette: PaletteColor = INGREDIENT_PALETTE.neutral,
  kind: IngredientKind = 'neutral',
  leafyCut?: Leaf,
): CookingScene {
  if (leafyCut) {
    return buildLeafyCutScene(frame % LEAF_CUT_FRAME_COUNT, leafyCut, action === 'slice', action === 'cut_chunks');
  }
  const def = COOKING_ACTIONS[action] ?? COOKING_ACTIONS.prep;
  const f = ((Math.floor(frame) % def.frameCount) + def.frameCount) % def.frameCount;
  if (action === 'sprinkle') return buildSprinkleScene(f, palette);
  if (action === 'turn_off') return buildStoveScene(f, 0);
  const c = new PixelCanvas();
  drawExtendedKitchen(c);
  drawKitchen(c);
  drawNativeKitchenDetails(c, f);
  drawCharacter(c, f);
  const pose = renderAction(c, def.scene, f, def.frameCount, palette, kind);
  drawArm(c, pose.hx, pose.hy);
  drawTool(c, pose, f, palette);
  drawNativeFrameAccents(c, def.scene, f);
  return { width: SCENE_WIDTH, height: SCENE_HEIGHT, runs: c.toRuns() };
}
