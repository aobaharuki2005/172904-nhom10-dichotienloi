import { buildSprinkleScene, buildStoveScene } from './stoveScene';
import { buildLeafyCutScene } from './cutScene';
import { COOKING_ACTIONS, type CookingActionId, type CookingEffect } from './actions';
import { INGREDIENT_PALETTE, type IngredientKind, type PaletteColor } from './ingredients';

/**
 * Dựng hoạt cảnh pixel 64×44 cho người mẫu nấu ăn. Mỗi hành động là một chuỗi
 * khung hình lặp lại; mọi nguyên liệu đều đổ màu + hình khối từ `palette`/`kind`
 * nên cùng một bộ chuyển động dùng lại được cho mọi món.
 */

export const SCENE_WIDTH = 64;
export const SCENE_HEIGHT = 44;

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
  wall: '#FFF5DF',
  wallDot: '#F5E6C9',
  tile: '#F8ECD6',
  grout: '#E7D4B4',
  woodTop: '#E4B77D',
  woodMid: '#C68C52',
  woodEdge: '#9B6638',
  woodDark: '#7C4E29',
  cabinet: '#EBD3AB',
  cabinetDark: '#D2B387',
  cabinetLine: '#C3A273',
  floor: '#A97C4E',
  skin: '#F2C9A0',
  skinDark: '#D8A477',
  hair: '#3E2A20',
  blush: '#EEA896',
  shirt: '#5DB075',
  shirtLight: '#7CCB92',
  shirtDark: '#4B9460',
  apron: '#FFF8EA',
  apronShade: '#E8DCC4',
  metal: '#98A6B0',
  metalDark: '#63707A',
  metalLight: '#D5DEE4',
  metalEdge: '#3F4952',
  board: '#DCA563',
  boardDark: '#A9743F',
  pan: '#363B42',
  panLight: '#565D67',
  stove: '#484E56',
  stoveDark: '#2F343B',
  water: '#9ED9F2',
  waterDark: '#5FB3D6',
  steamA: '#D5E4EB',
  steamB: '#F2F8FA',
  flameOuter: '#F5A524',
  flameMid: '#FFD166',
  flameCore: '#E5484D',
  white: '#FFFFFF',
  plateShade: '#DCE3E8',
  green: '#2F6B40',
} as const;

class PixelCanvas {
  private data: (string | null)[] = new Array(SCENE_WIDTH * SCENE_HEIGHT).fill(null);

  set(x: number, y: number, color: string | null | undefined): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!color || ix < 0 || iy < 0 || ix >= SCENE_WIDTH || iy >= SCENE_HEIGHT) return;
    this.data[iy * SCENE_WIDTH + ix] = color;
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) this.set(x + xx, y + yy, color);
    }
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

  /** Nén điểm ảnh thành các hình chữ nhật ngang, gộp các dòng liền nhau cùng màu. */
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

// ---- Hoạt cảnh nền: căn bếp ấm, cửa sổ, kệ gia vị và mặt bàn gỗ ----

function drawKitchen(c: PixelCanvas): void {
  c.rect(0, 0, SCENE_WIDTH, 21, C.wall);
  // Chấm tường trang trí thưa để nền không phẳng.
  for (let y = 2; y < 20; y += 4) {
    for (let x = 18 + ((y / 4) % 2) * 3; x < 42; x += 7) c.set(x, y, C.wallDot);
  }
  // Gạch ốp tường sau bàn bếp.
  c.rect(0, 21, SCENE_WIDTH, 7, C.tile);
  for (let x = 0; x < SCENE_WIDTH; x += 8) c.rect(x, 21, 1, 7, C.grout);
  c.rect(0, 24, SCENE_WIDTH, 1, C.grout);
  c.rect(4, 22, 3, 1, '#EFE0C5');
  c.rect(20, 25, 4, 1, '#EFE0C5');
  c.rect(36, 22, 2, 1, '#EFE0C5');

  // Cửa sổ bên trái.
  c.rect(3, 3, 14, 13, C.woodDark);
  c.rect(4, 4, 12, 11, '#A8DDF2');
  c.rect(4, 4, 12, 3, '#BFE9F7');
  c.rect(4, 10, 12, 2, '#D9F2FB');
  c.rect(11, 5, 2, 2, '#FFE07A');
  c.rect(6, 8, 3, 1, C.white);
  c.rect(7, 7, 2, 1, C.white);
  c.rect(9, 4, 2, 11, C.woodDark);
  c.rect(4, 9, 12, 1, C.woodDark);
  c.rect(2, 16, 16, 1, C.woodMid);
  c.rect(2, 17, 16, 1, '#B9824E');
  // Rèm xanh hai bên cửa sổ.
  c.rect(3, 4, 2, 5, C.shirt);
  c.rect(3, 9, 2, 2, C.shirtDark);
  c.rect(15, 4, 2, 5, C.shirt);
  c.rect(15, 9, 2, 2, C.shirtDark);

  // Kệ gia vị bên phải.
  c.rect(42, 16, 19, 1, C.woodDark);
  c.rect(42, 17, 19, 1, C.woodMid);
  c.rect(44, 17, 1, 2, C.woodDark);
  c.rect(58, 17, 1, 2, C.woodDark);
  // Lọ ớt/đường/muối.
  c.rect(44, 11, 4, 5, '#F5A524');
  c.rect(44, 11, 1, 5, '#FFD166');
  c.rect(45, 10, 2, 1, C.woodDark);
  c.rect(49, 12, 4, 4, C.shirt);
  c.rect(49, 12, 1, 4, C.shirtLight);
  c.rect(50, 11, 2, 1, C.woodDark);
  c.rect(54, 10, 4, 6, '#E5484D');
  c.rect(54, 10, 1, 6, '#FF9A9E');
  c.rect(55, 9, 2, 1, C.woodDark);
  // Chậu cây nhỏ.
  c.rect(59, 13, 3, 3, C.woodMid);
  c.rect(59, 13, 3, 1, C.woodDark);
  c.rect(59, 10, 1, 3, C.shirt);
  c.rect(61, 11, 1, 2, C.shirt);
  c.rect(60, 9, 1, 1, C.shirtLight);

  // Thanh treo dụng cụ cạnh cửa sổ.
  c.rect(19, 4, 1, 1, C.metalDark);
  c.rect(20, 4, 4, 1, C.metalDark);
  c.rect(21, 5, 1, 4, C.metal);
  c.rect(20, 9, 3, 2, C.metalDark);

  // Mặt bàn gỗ và tủ dưới.
  c.rect(0, 28, SCENE_WIDTH, 1, C.woodTop);
  c.rect(0, 29, SCENE_WIDTH, 1, C.woodMid);
  c.rect(0, 30, SCENE_WIDTH, 1, C.woodEdge);
  c.rect(0, 31, SCENE_WIDTH, 12, C.cabinet);
  c.rect(0, 31, SCENE_WIDTH, 1, C.cabinetDark);
  // Cánh tủ, ngăn kéo và tay nắm.
  for (const x of [7, 22, 40, 55]) c.rect(x, 31, 1, 11, C.cabinetLine);
  c.rect(2, 33, 4, 7, C.cabinetDark);
  c.rect(2, 33, 4, 1, C.cabinet);
  c.rect(9, 33, 12, 7, C.cabinetDark);
  c.rect(9, 33, 12, 6, C.cabinet);
  c.rect(14, 35, 2, 1, C.metalDark);
  c.rect(24, 33, 14, 7, C.cabinetDark);
  c.rect(24, 33, 14, 6, C.cabinet);
  c.rect(30, 35, 2, 1, C.metalDark);
  c.rect(42, 33, 12, 7, C.cabinetDark);
  c.rect(42, 33, 12, 6, C.cabinet);
  c.rect(47, 35, 2, 1, C.metalDark);
  c.rect(57, 33, 5, 7, C.cabinetDark);
  c.rect(57, 33, 5, 6, C.cabinet);
  c.rect(59, 35, 2, 1, C.metalDark);
  // Chân tường.
  c.rect(0, 42, SCENE_WIDTH, 1, C.cabinetLine);
  c.rect(0, 43, SCENE_WIDTH, 1, C.floor);
}

// ---- Người mẫu pixel: đầu, khăn rằn, tạp dề, tay áo động ----

function drawCharacter(c: PixelCanvas, frame: number): void {
  const blink = frame % 8 === 4;
  // Tay trái khoanh nhẹ bên hông.
  c.rect(21, 17, 3, 5, C.shirt);
  c.rect(21, 17, 1, 5, C.shirtDark);
  c.rect(21, 22, 3, 3, C.skin);
  c.rect(21, 25, 3, 2, C.skinDark);

  // Thân + tạp dề.
  c.rect(23, 15, 13, 13, C.shirt);
  c.rect(23, 15, 2, 13, C.shirtDark);
  c.rect(34, 15, 2, 13, C.shirtDark);
  c.rect(28, 15, 4, 1, C.skinDark);
  c.rect(26, 16, 1, 2, C.apron);
  c.rect(33, 16, 1, 2, C.apron);
  c.rect(26, 17, 9, 11, C.apron);
  c.rect(34, 17, 1, 11, C.apronShade);
  c.rect(28, 23, 5, 3, '#EFE4CE');
  c.rect(28, 25, 5, 1, C.apronShade);
  // Huy hiệu lá xanh nhỏ trên tạp dề.
  c.rect(30, 19, 1, 2, C.shirt);
  c.rect(31, 20, 1, 1, C.shirtDark);

  // Cổ và đầu.
  c.rect(28, 14, 4, 1, C.skinDark);
  c.rect(26, 7, 9, 6, C.skin);
  c.rect(27, 13, 7, 1, C.skin);
  c.rect(25, 9, 1, 3, C.skin);
  c.rect(34, 10, 1, 2, C.skin);
  // Tóc + khăn rằn xanh.
  c.rect(26, 3, 8, 2, C.hair);
  c.rect(24, 5, 2, 3, C.hair);
  c.rect(25, 5, 10, 2, C.shirt);
  c.rect(26, 5, 8, 1, C.shirtLight);
  c.rect(22, 5, 3, 2, C.shirt);
  c.rect(21, 7, 2, 2, C.shirtDark);
  // Mắt, mày, má, mũi, miệng.
  c.rect(27, 8, 2, 1, C.hair);
  c.rect(31, 8, 2, 1, C.hair);
  if (blink) {
    c.rect(27, 10, 2, 1, C.hair);
    c.rect(31, 10, 2, 1, C.hair);
  } else {
    c.rect(27, 9, 2, 2, C.hair);
    c.rect(31, 9, 2, 2, C.hair);
    c.rect(28, 9, 1, 1, C.white);
    c.rect(32, 9, 1, 1, C.white);
  }
  c.rect(26, 11, 1, 1, C.blush);
  c.rect(33, 11, 1, 1, C.blush);
  c.rect(30, 11, 1, 1, C.skinDark);
  c.rect(29, 12, 3, 1, '#B85C5C');
}

function drawArm(c: PixelCanvas, hx: number, hy: number): void {
  const sx = 34;
  const sy = 17;
  const dx = hx - sx;
  const dy = hy - sy;
  const len = Math.hypot(dx, dy) || 1;
  const sleeveLen = Math.min(len * 0.45, 6);
  const ex = Math.round(sx + (dx / len) * sleeveLen);
  const ey = Math.round(sy + (dy / len) * sleeveLen);
  c.line(sx, sy, ex, ey, C.shirt, 3);
  c.line(ex, ey, hx, hy, C.skin, 2);
  c.rect(hx - 1, hy - 1, 3, 3, C.skin);
  c.rect(hx - 1, hy + 2, 3, 1, C.skinDark);
}

// ---- Họa tiết dùng chung ----

function drawIngredient(c: PixelCanvas, kind: IngredientKind, x: number, y: number, palette: PaletteColor, scale = 1): void {
  const p = palette;
  const map: Record<string, string> = { a: p.main, b: p.dark, c: p.light, g: C.green, w: C.white, y: '#F7C948', k: C.hair, o: '#F08C2E' };
  const glyphs: Record<IngredientKind, string[]> = {
    tomato: ['..gg..', '.ggg..', '.aaaa.', 'aaacaa', '.aaaa.'],
    egg: ['.www.', 'wwwww', 'wyyyw', '.www.'],
    fish: ['...aaaa.', 'aacaaaaa', 'baaaaak.', '...aaaa.'],
    meat: ['.aaaa.', 'aacaaa', 'aaaaab', '.bbbb.'],
    'mustard-greens': ['..bb..', '.baab.', 'baccab', '.bccb.', '..cc..'],
    'water-spinach': ['ba....', '.ba...', '..aaa.', '..caaa', '.c...a'],
    greens: ['..g.g.', '.gagag', 'gagaag', '.gagg.', '..gg..'],
    carrot: ['.....gg', 'aaaaaag', 'caaaaab', '.aaaa..'],
    tofu: ['.cccc.', 'caaaab', 'caaaab', '.bbbb.'],
    bread: ['.bbbb.', 'caaaac', 'baaaab', '.bbbb.'],
    spice: ['...b.', '..bab', '.baaab', 'bbabbb'],
    liquid: ['..a.', '.aaa', 'aacaa', '.aaa.'],
    neutral: ['.aaa.', 'aacaa', 'aaaaa', '.bbb.'],
  };
  c.sprite(x, y, glyphs[kind], map, scale);
}

export function buildIngredientSprite(kind: IngredientKind, palette: PaletteColor): CookingScene {
  const canvas = new PixelCanvas();
  drawIngredient(canvas, kind, 0, 0, palette);
  return { width: 8, height: 5, runs: canvas.toRuns() };
}

/** Mẩu nguyên liệu đã cắt: các cụm 2×2/3×2 nhỏ rải trên thớt/chảo/bát. */
function drawBits(c: PixelCanvas, x: number, y: number, count: number, palette: PaletteColor, phase = 0, spread = 9): void {
  for (let i = 0; i < count; i++) {
    const bx = x + ((i * 3 + phase) % spread);
    const by = y + ((i * 2 + Math.floor(i / 3)) % 3);
    c.rect(bx, by, 2, 2, i % 3 === 0 ? palette.light : palette.main);
    c.set(bx + 1, by + 1, i % 2 === 0 ? palette.dark : palette.main);
  }
}

function drawSteam(c: PixelCanvas, x: number, topY: number, f: number, puffs = 3): void {
  for (let i = 0; i < puffs; i++) {
    const rise = (f + i * 2) % 4;
    const cx = x + i * 4 + [0, 1, 0, -1][(f + i) % 4];
    const cy = topY - rise;
    c.rect(cx, cy, 2, 1, C.steamB);
    c.rect(cx + (i % 2 ? 1 : -1), cy + 2, 1, 2, C.steamA);
    c.rect(cx, cy + 3, 2, 1, C.steamA);
  }
}

function drawFlame(c: PixelCanvas, x: number, baseY: number, f: number, level: number): void {
  if (level <= 0) return;
  const maxH = Math.max(1, Math.round(level * 4));
  for (let i = 0; i < 3; i++) {
    const h = Math.max(1, maxH - ((f + i) % 2));
    for (let k = 0; k < h; k++) {
      c.set(x + i, baseY - k, k === h - 1 ? C.flameOuter : k === 0 ? C.flameCore : C.flameMid);
    }
  }
}

function drawSparkles(c: PixelCanvas, x: number, y: number, f: number): void {
  const pts = [
    [x, y],
    [x + 5, y + 2],
    [x + 2, y + 5],
  ];
  const active = f % 3;
  const colors = ['#F5A524', '#FFD166', C.white];
  pts.forEach(([px, py], i) => {
    if (i === active || i === (active + 1) % 3) {
      c.set(px, py, colors[i]);
      c.set(px - 1, py, colors[(i + 1) % 3]);
      c.set(px + 1, py, colors[(i + 1) % 3]);
      c.set(px, py - 1, colors[(i + 1) % 3]);
      c.set(px, py + 1, colors[(i + 1) % 3]);
    }
  });
}

// ---- Dụng cụ cầm tay ----

function drawKnife(c: PixelCanvas, hx: number, hy: number, raised: boolean): void {
  c.rect(hx - 1, hy, 5, 2, C.woodDark);
  c.rect(hx + 4, hy, 1, 2, C.metalDark);
  for (let i = 0; i < 6; i++) {
    const bx = hx + 5 + i;
    const by = hy + (raised ? -1 : 0) + (i >= 3 ? 1 : 0);
    c.rect(bx, by, 1, i >= 5 ? 1 : 2, i === 0 ? C.white : C.metalLight);
  }
  c.rect(hx + 8, hy + (raised ? 1 : 2), 2, 1, C.metal);
}

function drawSpoon(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number, headColor: string = C.metalLight): void {
  c.line(hx, hy, tx, ty, '#96673A', 2);
  c.rect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3, headColor);
  c.set(Math.round(tx), Math.round(ty), C.metalDark);
}

function drawSpatula(c: PixelCanvas, hx: number, hy: number, tx: number, ty: number): void {
  c.line(hx, hy, tx, ty, '#8E5A34', 2);
  const bx = Math.round(tx);
  const by = Math.round(ty);
  c.rect(bx - 1, by - 1, 4, 3, C.metalLight);
  c.rect(bx, by, 2, 1, C.metalDark);
}

// ---- Từng trạm nấu + chuyển động ----

function drawPrepStation(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): { hx: number; hy: number } {
  const xs = [43, 49, 55];
  xs.forEach((x, i) => {
    const hop = f === (i + 1) % 6 || f === i ? 1 : 0;
    drawIngredient(c, kind, x, 25 - hop, i === 0 ? palette : { main: palette.light, dark: palette.main, light: palette.light }, 1);
  });
  // Thớt và bát nhỏ đặt sẵn.
  c.rect(58, 26, 4, 2, C.board);
  c.rect(58, 27, 4, 1, C.boardDark);
  const hx = 44 + ((f * 2) % 12);
  const hy = 21 - (f % 2);
  return { hx, hy };
}

function drawBoardAction(c: PixelCanvas, action: CookingActionId, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): { hx: number; hy: number } {
  c.rect(41, 27, 20, 1, '#8B5A32');
  c.rect(42, 25, 18, 2, C.board);
  c.rect(42, 25, 18, 1, '#E7B675');
  c.rect(42, 27, 18, 1, C.boardDark);
  c.rect(60, 26, 3, 1, C.boardDark);

  const cycle = f % 4;
  const drop = cycle === 2 || cycle === 3;
  let hx = 43;
  let hy = drop ? 21 : 17;

  if (action === 'peel') {
    drawIngredient(c, kind, 47, 20, palette, 2);
    const px = 43 + (f % 3);
    hx = px;
    hy = cycle < 2 ? 16 : 20;
    c.line(hx + 3, hy + 1, hx + 5, hy + 2, C.metalLight, 2);
    // Vỏ mỏng rơi xuống thớt.
    const fall = 21 + (f % 4);
    c.rect(50 + (f % 3), fall, 2, 1, palette.light);
    c.rect(52, fall + 1, 1, 1, palette.dark);
  } else if (action === 'slice') {
    const cut = Math.min(4, Math.floor((f + 1) / 2));
    drawIngredient(c, kind, 46, 21, palette, 1);
    for (let i = 0; i < cut; i++) c.rect(52 + i * 2, 24 - (i % 2), 2, 2, i % 2 ? palette.main : palette.light);
    hx = 43;
    hy = drop ? 20 : 16;
  } else if (action === 'mince') {
    const count = 2 + Math.floor(f / 2);
    drawBits(c, 48, 23, Math.min(count, 6), palette, f);
    hx = 43 + (f % 2);
    hy = cycle < 2 ? 17 : 20;
    // Hai tay cầm hai lưỡi dao băm nhịp nhàng.
    c.rect(58, 25, 2, 2, palette.dark);
  } else {
    // chop
    const count = 1 + Math.floor(f / 2);
    drawIngredient(c, kind, 53, 21, palette, 1);
    drawBits(c, 46, 23, Math.min(count, 5), palette, 0, 8);
    hx = 43;
    hy = cycle < 2 ? 17 : 21;
  }
  return { hx, hy };
}

function drawSinkAction(c: PixelCanvas, action: CookingActionId, f: number, palette: PaletteColor, kind: IngredientKind): { hx: number; hy: number } {
  // Vòi nước.
  c.rect(31, 0, 0, 0, C.metal);
  c.rect(52, 13, 2, 12, C.metal);
  c.rect(53, 13, 1, 12, C.metalLight);
  c.rect(49, 12, 4, 2, C.metal);
  c.rect(49, 14, 2, 2, C.metal);
  c.rect(49, 16, 2, 1, C.metalDark);
  c.rect(54, 16, 2, 1, C.flameCore);
  c.rect(54, 17, 1, 1, C.metalDark);
  // Chậu rửa ăn vào mặt bàn.
  c.rect(44, 26, 16, 1, '#E6F1F5');
  c.rect(44, 27, 16, 3, '#BFD7E2');
  c.rect(45, 28, 14, 3, '#9BBCCB');
  c.rect(46, 29, 12, 2, '#7FA5B6');
  c.rect(46, 29, 12, 1, '#6E96A8');

  let hx: number;
  let hy: number;
  if (action === 'drain') {
    // Rổ inox có lỗ, nước nhỏ xuống chậu.
    c.rect(45, 21, 12, 4, C.metalLight);
    c.rect(45, 21, 12, 1, C.white);
    c.rect(45, 25, 12, 1, C.metal);
    c.rect(43, 22, 2, 1, C.metalDark);
    for (let x = 47; x <= 55; x += 2) c.set(x, 23, C.metalDark);
    drawBits(c, 47, 22, 4, palette, f, 8);
    for (let i = 0; i < 4; i++) {
      const dx = 46 + ((i * 3 + f) % 11);
      const dy = 26 + ((f + i) % 3);
      c.set(dx, dy, C.water);
      if ((f + i) % 2 === 0) c.set(dx, dy + 1, C.waterDark);
    }
    hx = 42;
    hy = 21;
  } else {
    // Rửa: dòng nước chảy + tay xoa nguyên liệu.
    c.rect(49, 18, 1, 3 + (f % 2), C.water);
    c.rect(50, 19 + (f % 2), 1, 4 - (f % 2), C.waterDark);
    drawIngredient(c, kind, 46 + (f % 2), 21, palette, 1);
    // Bọt xà phòng.
    c.set(45 + (f % 2), 23, C.white);
    c.set(54, 22 + (f % 2), C.white);
    c.set(51, 24, C.white);
    c.set(47, 19 + (f % 3), C.water);
    hx = 44 + (f % 2);
    hy = 19 + (f % 2);
    // Tay kia đỡ nguyên liệu dưới vòi.
    c.rect(52, 22, 2, 2, C.skin);
    c.rect(52, 24, 2, 1, C.skinDark);
  }
  return { hx, hy };
}

function drawBowlAction(c: PixelCanvas, action: CookingActionId, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): { hx: number; hy: number; tx?: number; ty?: number } {
  // Bát trộn.
  c.rect(44, 22, 16, 2, '#F7F1E5');
  c.rect(44, 22, 16, 1, C.white);
  c.rect(45, 24, 14, 2, '#E8DCC7');
  c.rect(46, 26, 12, 1, '#DACAB0');
  c.rect(48, 27, 8, 1, '#C4B396');
  c.rect(55, 24, 4, 2, '#D9CBB3');
  drawBits(c, 47, 21, 4, palette, f % 2, 9);
  c.set(48, 20, palette.light);
  c.set(54, 21, C.shirt);

  let hx = 44;
  let hy = 15;
  if (action === 'marinate') {
    const t = (f / frameCount) * Math.PI * 2;
    const tx = 51 + Math.round(Math.cos(t) * 3);
    const ty = 22 + Math.round(Math.sin(t) * 1);
    hx = 43;
    hy = 15 + (f % 2);
    return { hx, hy, tx, ty };
  }
  // Rắc gia vị: tay cầm lọ lắc lên xuống, hạt rơi vào bát.
  hy = 15 + (f % 2);
  hx = 45;
  return { hx, hy };
}

function drawSeasonShakerAndGrains(c: PixelCanvas, hx: number, hy: number, f: number): void {
  c.rect(hx + 2, hy - 2, 3, 1, C.metalDark);
  c.rect(hx + 2, hy - 1, 3, 4, C.metalLight);
  c.rect(hx + 2, hy - 1, 1, 4, C.white);
  c.set(hx + 3, hy - 2, C.stoveDark);
  c.set(hx + 4, hy - 2, C.stoveDark);
  const startX = hx + 5;
  const startY = hy + 2;
  for (let i = 0; i < 5; i++) {
    if ((f + i) % 3 === 0) continue;
    const gx = startX + (i % 3) - 1;
    const gy = startY + i * 1.5;
    if (gy <= 21) c.set(gx, gy, i % 2 ? '#E8D6B0' : '#8C5A2B');
  }
}

function drawPanAction(c: PixelCanvas, action: CookingActionId, f: number, frameCount: number, palette: PaletteColor): { hx: number; hy: number; tx: number; ty: number } {
  // Bếp và lửa dưới chảo.
  c.rect(42, 27, 18, 2, C.stove);
  c.rect(45, 27, 12, 1, C.stoveDark);
  c.rect(58, 28, 2, 1, C.metalLight);
  c.rect(42, 24, 16, 3, C.flameCore);
  for (let i = 0; i < 5; i++) {
    const fx = 43 + i * 3;
    const level = action === 'fry' ? 0.9 : 0.65;
    drawFlame(c, fx, 27, f + i, level);
  }
  // Thân chảo.
  c.rect(52, 25, 11, 1, C.boardDark);
  c.rect(57, 22, 7, 2, C.woodDark);
  c.rect(57, 22, 7, 1, C.woodMid);
  c.rect(43, 21, 14, 4, C.pan);
  c.rect(43, 21, 14, 1, C.panLight);
  c.rect(44, 22, 12, 2, '#25292F');
  c.rect(44, 24, 12, 1, '#1F2328');
  c.rect(45, 23, 2, 1, palette.light);
  c.rect(53, 23, 2, 1, palette.dark);
  c.rect(43, 25, 14, 1, C.panLight);

  if (action === 'stir') {
    const t = (f / frameCount) * Math.PI * 2;
    const tx = 50 + Math.round(Math.cos(t) * 4);
    const ty = 22 + Math.round(Math.sin(t) * 1);
    drawBits(c, 46, 22, 5, palette, f, 9);
    drawSteam(c, 47, 18, f, 3);
    return { hx: 44 + Math.round(Math.cos(t) * 1.5), hy: 16 + Math.round(Math.sin(t) * 1.5), tx, ty };
  }
  // Chiên: nguyên liệu bật nhảy khi lật, dầu bắn lách tách.
  const hop = [0, 0, 1, 2, 1, 0, 0, 1][f % 8];
  drawBits(c, 46, 22 - hop, 4, palette, 0, 9);
  c.set(47 + ((f * 3) % 10), 19 - (f % 2), '#FFD166');
  c.set(49 + ((f * 2) % 8), 19 - ((f + 1) % 2), '#FFD166');
  c.rect(50 + (f % 3), 20 - (f % 2), 1, 1, palette.main);
  drawSteam(c, 48, 17, f, 2);
  return { hx: 44, hy: 15 + (f % 2), tx: 49 + (f % 3), ty: 21 };
}

function drawPotAction(c: PixelCanvas, action: CookingActionId, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): { hx: number; hy: number; tx?: number; ty?: number } {
  // Bếp + lửa.
  c.rect(42, 27, 18, 2, C.stove);
  c.rect(45, 27, 13, 1, C.stoveDark);
  c.rect(59, 28, 2, 1, C.metalLight);
  const levelByAction: Record<string, number> = { boil: 0.85, simmer: 0.4, steam: 0.7, measure: 0.55, heat: 0.25 + (0.75 * (f + 1)) / frameCount };
  const level = levelByAction[action] ?? 0.6;
  for (let i = 0; i < 5; i++) drawFlame(c, 43 + i * 3, 27, f + i, level);
  // Nồi inox.
  c.rect(41, 19, 3, 2, C.metalDark);
  c.rect(59, 19, 3, 2, C.metalDark);
  c.rect(44, 17, 16, 1, C.metalLight);
  c.rect(44, 18, 16, 9, C.metal);
  c.rect(46, 18, 2, 8, C.metalLight);
  c.rect(56, 18, 3, 8, C.metalDark);
  c.rect(45, 26, 14, 1, C.metalEdge);
  c.rect(44, 18, 16, 1, C.metalDark);

  let hx = 44;
  let hy = 15;
  let tx: number | undefined;
  let ty: number | undefined;

  if (action === 'boil') {
    c.rect(46, 18, 12, 2, C.water);
    c.rect(46, 18, 12, 1, '#D7F0FA');
    drawBits(c, 48, 17, 4, palette, f, 9);
    for (let i = 0; i < 3; i++) {
      const bx = 47 + ((i * 4 + f) % 11);
      const by = 17 - ((f + i) % 2);
      c.rect(bx, by, 2, 1, C.white);
    }
    drawSteam(c, 46, 14, f, 3);
    const t = (f / frameCount) * Math.PI * 2;
    hx = 43;
    hy = 14 + (f % 2);
    tx = 50 + Math.round(Math.cos(t) * 2);
    ty = 19;
  } else if (action === 'simmer') {
    const lift = f % 4 === 2 ? -1 : 0;
    c.rect(44, 15 + lift, 16, 2, C.metalLight);
    c.rect(44, 16 + lift, 16, 1, C.metalDark);
    c.rect(51, 13 + lift, 2, 2, C.metalDark);
    c.rect(51, 13 + lift, 1, 1, C.metalLight);
    drawSteam(c, 43, 13, f, 2);
    c.set(61, 12 + (f % 3), C.steamB);
    c.set(60, 10 + (f % 2), C.steamA);
    hx = 42;
    hy = 20;
  } else if (action === 'steam') {
    // Xửng hấp xếp trên nồi.
    c.rect(43, 11, 18, 6, '#DDB57E');
    c.rect(43, 11, 18, 1, '#F0CE9B');
    c.rect(43, 16, 18, 1, '#B98A52');
    for (const x of [47, 51, 55, 58]) c.rect(x, 12, 1, 4, '#C79B62');
    c.rect(42, 10, 20, 1, '#B98A52');
    c.rect(50, 9, 4, 1, '#F0CE9B');
    drawSteam(c, 45, 9, f, 4);
    c.rect(49 + (f % 2), 5 + ((f + 1) % 3), 3, 1, C.steamB);
    c.rect(54 - (f % 2), 3 + (f % 3), 2, 1, C.steamA);
    hx = 44;
    hy = 12 + (f % 2);
  } else if (action === 'measure') {
    // Rót nguyên liệu lỏng từ cốc đong vào nồi.
    c.rect(46, 19, 12, 1, C.water);
    drawIngredient(c, kind === 'liquid' ? 'liquid' : 'neutral', 48, 18, palette, 1);
    const cupX = 46;
    const cupY = 12 + (f % 2);
    c.rect(cupX, cupY, 6, 4, C.metalLight);
    c.rect(cupX, cupY, 6, 1, C.white);
    c.rect(cupX + 1, cupY + 1, 4, 2, C.water);
    c.rect(cupX - 1, cupY + 1, 1, 2, C.metalDark);
    for (let i = 0; i < 4; i++) {
      if ((f + i) % 2 === 0) c.set(52, cupY + 4 + i, C.water);
      c.set(53, cupY + 5 + ((i + f) % 3), i % 2 ? C.waterDark : C.water);
    }
    c.set(50, 20, C.steamB);
    hx = 44;
    hy = 13 + (f % 2);
  } else {
    // heat: vặn núm bật bếp, lửa lớn dần.
    c.rect(41, 27, 3, 2, C.metalDark);
    const knob = (f % frameCount) / frameCount;
    c.rect(42 + (knob > 0.5 ? 1 : 0), 28, 1, 1, C.flameCore);
    c.rect(45, 13, 14, 2, C.metalLight);
    c.rect(45, 14, 14, 1, C.metalDark);
    c.rect(50, 11, 4, 2, C.metalDark);
    hx = 42;
    hy = 25 - (f % 2);
  }
  return { hx, hy, tx, ty };
}

function drawPlateAction(c: PixelCanvas, f: number, palette: PaletteColor, kind: IngredientKind): { hx: number; hy: number } {
  // Đĩa sứ trắng.
  c.rect(47, 24, 12, 1, C.white);
  c.rect(44, 25, 18, 2, C.white);
  c.rect(43, 27, 20, 1, C.plateShade);
  c.rect(46, 28, 14, 1, '#C9D1D8');
  c.rect(46, 24, 2, 1, '#F1F5F7');
  // Món ăn đã bày + rau thơm.
  drawIngredient(c, kind, 48, 21, palette, 1);
  drawBits(c, 54, 22, 3, palette, f % 2, 6);
  c.set(46, 24, C.shirt);
  c.set(58, 24, C.shirt);
  c.rect(52, 20, 1, 2, C.shirtLight);
  drawSparkles(c, 45, 17, f);
  return { hx: 43, hy: 16 + (f % 2) };
}

function renderAction(c: PixelCanvas, action: CookingActionId, f: number, frameCount: number, palette: PaletteColor, kind: IngredientKind): void {
  if (action === 'prep') {
    const hand = drawPrepStation(c, f, palette, kind);
    drawArm(c, hand.hx, hand.hy);
    return;
  }
  if (action === 'wash' || action === 'drain') {
    const hand = drawSinkAction(c, action, f, palette, kind);
    drawArm(c, hand.hx, hand.hy);
    return;
  }
  if (action === 'peel' || action === 'chop' || action === 'slice' || action === 'mince') {
    const hand = drawBoardAction(c, action, f, frameCount, palette, kind);
    drawArm(c, hand.hx, hand.hy);
    drawKnife(c, hand.hx, hand.hy, !(f % 4 === 2 || f % 4 === 3));
    return;
  }
  if (action === 'marinate' || action === 'season') {
    const hand = drawBowlAction(c, action, f, frameCount, palette, kind);
    drawArm(c, hand.hx, hand.hy);
    if (action === 'season') drawSeasonShakerAndGrains(c, hand.hx, hand.hy, f);
    else if (hand.tx !== undefined && hand.ty !== undefined) {
      drawSpoon(c, hand.hx + 1, hand.hy + 1, hand.tx, hand.ty);
      c.set(47 + (f % 8), 16 + (f % 3), palette.light);
    }
    return;
  }
  if (action === 'stir' || action === 'fry') {
    const hand = drawPanAction(c, action, f, frameCount, palette);
    drawArm(c, hand.hx, hand.hy);
    drawSpatula(c, hand.hx + 1, hand.hy + 1, hand.tx, hand.ty);
    return;
  }
  if (action === 'boil' || action === 'simmer' || action === 'steam' || action === 'measure' || action === 'heat') {
    const hand = drawPotAction(c, action, f, frameCount, palette, kind);
    drawArm(c, hand.hx, hand.hy);
    if (hand.tx !== undefined && hand.ty !== undefined) drawSpoon(c, hand.hx + 1, hand.hy + 1, hand.tx, hand.ty);
    return;
  }
  if (action === 'plate') {
    const hand = drawPlateAction(c, f, palette, kind);
    drawArm(c, hand.hx, hand.hy);
    drawSpoon(c, hand.hx + 1, hand.hy + 1, 50 + (f % 2), 22, C.metalLight);
  }
}

function drawTechnique(
  c: PixelCanvas, effect: CookingEffect, frame: number, frames: number, palette: PaletteColor, kind: IngredientKind,
): boolean {
  const phase = frame / frames;
  const swing = frame % 4;
  if (effect.startsWith('heat-')) {
    const powers = { 'heat-off': 0, 'heat-low': 1, 'heat-medium': 2, 'heat-high': 3 };
    const level = powers[effect as keyof typeof powers];
    const power = phase < 0.35 ? (level === 0 ? 2 : 0) : level;
    c.rect(42, 24, 20, 5, C.stove);
    c.rect(46, 24, 13, 1, C.stoveDark);
    c.rect(42, 26, 4, 3, C.metalDark);
    c.set(43 + (phase > 0.35 ? 1 : 0), 27, C.white);
    for (let j = 0; j < 3; j++) {
      c.rect(48 + 4 * j, 26, 3, 1, j < power ? C.flameCore : C.metalDark);
      drawFlame(c, 48 + 4 * j, 24, frame + j, power / 3);
    }
    drawArm(c, 40 + (phase > 0.35 ? 1 : 0), 24);
    return true;
  }
  if (effect === 'oven' || effect === 'machine') {
    c.rect(43, 9, 18, 19, C.metalDark);
    c.rect(43, 9, 18, 3, C.metal);
    c.rect(45, 14, 14, 11, effect === 'oven' ? '#593728' : '#243741');
    c.rect(46, 24, 12, 1, C.metalLight);
    drawIngredient(c, kind, 50, 20 - (swing % 2), palette, 1);
    c.rect(47, 11, 3 + (frame % 3), 1, C.flameCore);
    c.rect(56, 10, 2, 2, C.white);
    drawArm(c, 42, phase < 0.35 ? 20 : 10);
    return true;
  }
  if (effect === 'scale' || effect === 'clock' || effect === 'probe') {
    const x = 48;
    const y = 21;
    drawIngredient(c, kind, x + 2, y - 3, palette, 1);
    c.rect(x - 3, y + 3, 13, 4, C.metal);
    c.rect(x, y + 4, 7, 2, C.stoveDark);
    const display = phase < 0.35 ? 1 : 3;
    for (let j = 0; j < display; j++) c.set(x + 1 + j * 2, y + 4, '#D1FAE5');
    if (effect === 'probe') c.line(43, 16, x + 2, y - 1, C.metalLight, 1);
    if (effect === 'clock') c.line(57, 17, 57 + (frame % 3) - 1, 14 + (frame % 2), C.woodDark, 1);
    drawArm(c, 41 + (frame % 2), 15 + (phase > 0.35 ? 2 : 0));
    return true;
  }
  if (effect === 'dough' || effect === 'skewer' || effect === 'pestle' || effect === 'cleaver') {
    c.rect(42, 25, 20, 3, C.board);
    c.rect(42, 27, 20, 1, C.boardDark);
    const down = swing >= 2;
    const handX = effect === 'dough' || effect === 'skewer' ? 43 + swing * 2 : 43;
    const handY = down ? 21 : 16;
    drawIngredient(c, kind, 52, 23, palette, 1);
    drawArm(c, handX, handY);
    if (effect === 'cleaver') {
      c.rect(handX, handY, 4, 2, C.woodDark);
      c.rect(handX + 4, handY - 2, 7, 5, C.metalLight);
      c.rect(handX + 4, handY + 2, 7, 1, C.metalDark);
    } else if (effect === 'pestle') {
      c.rect(48, 24, 10, 3, C.metalDark);
      c.line(handX + 1, handY, 52, down ? 24 : 20, C.woodDark, 3);
    } else {
      c.line(handX + 1, handY + 1, effect === 'skewer' ? 57 : handX + 8, 23, C.woodDark, effect === 'skewer' ? 1 : 3);
      if (effect === 'dough') c.rect(48, 23, 5 + swing, 2, palette.light);
    }
    return true;
  }
  return false;
}

function drawResult(c: PixelCanvas, effect: CookingEffect, frame: number, palette: PaletteColor): void {
  const x = 55, y = 24;
  switch (effect) {
    case 'cubes':
    case 'slabs':
    case 'strips':
    case 'rings':
    case 'pieces':
      for (let i = 0; i < Math.min(3, 1 + Math.floor(frame / 2)); i++) {
        if (effect === 'rings') {
          c.rect(x + 3 * i, y - 3, 3, 3, palette.main);
          c.set(x + 3 * i + 1, y - 2, palette.light);
        } else {
          const w = effect === 'slabs' ? 3 : effect === 'pieces' ? 1 : 2;
          c.rect(x + 3 * i, y - (effect === 'strips' ? 4 : 1), w, effect === 'strips' ? 4 : 2, i % 2 ? palette.dark : palette.main);
        }
      }
      break;
    case 'water':
    case 'oil':
    case 'ice':
    case 'foam':
    case 'grains': {
      const color = effect === 'oil' ? '#F4BD62' : effect === 'grains' ? palette.light : effect === 'foam' ? C.white : C.water;
      for (let i = 0; i < 4; i++) {
        const dy = (frame + i * 2) % 6;
        c.rect(53 + i * 2, 15 + dy, effect === 'ice' ? 2 : 1, effect === 'water' ? 2 : 1, color);
      }
      break;
    }
    case 'lid':
    case 'lid-up': {
      const offset = effect === 'lid-up' ? -Math.min(frame, 4) : -Math.max(0, 3 - frame);
      c.rect(44, 15 + offset, 16, 2, C.metalLight);
      c.rect(50, 13 + offset, 4, 2, C.metalDark);
      break;
    }
    case 'flip':
      c.rect(51 + (frame % 3), 21 - [0, 1, 3, 5, 4, 2, 1, 0][frame % 8], frame % 2 ? 3 : 5, 2, palette.main);
      break;
    case 'egg':
      c.rect(x, y - 2, 6, 3, C.white);
      c.rect(x + (frame % 2) + 1, y - 2, 2, 2, '#FFCC54');
      break;
  }
}

function drawActionDetail(c: PixelCanvas, action: CookingActionId, frame: number, palette: PaletteColor): void {
  const f = frame % 4;
  switch (action) {
    case 'shape':
      c.rect(49 + f, 21 - f, 3, 3, palette.main);
      break;
    case 'stuff':
      c.rect(53, 22, 6, 4, palette.dark);
      c.rect(55, 23 - f, 2, 2, palette.light);
      break;
    case 'devein':
      c.line(49, 20, 52 + f, 18 - f, C.woodDark);
      break;
    case 'seed':
      for (let i = 0; i <= f; i++) c.set(54 + i, 25 - (i % 2), C.woodDark);
      break;
    case 'debone':
      c.line(50, 20, 57, 19 - f, C.white);
      c.set(49, 21, C.white);
      c.set(58, 18 - f, C.white);
      break;
    case 'baton':
      for (let i = 0; i < 3; i++) c.rect(52 + i * 3, 18 + f % 2, 2, 6, palette.main);
      break;
    case 'diagonal':
      c.line(51 + f, 23, 56 + f, 19, palette.light, 2);
      break;
    case 'score':
      for (let i = 0; i <= f; i++) c.line(50 + i * 2, 20, 52 + i * 2, 22, palette.dark);
      break;
    case 'grate':
      c.rect(55, 14, 5, 8, C.metalLight);
      for (let i = 0; i < 3; i++) c.set(56 + i % 2, 16 + i * 2, C.metalDark);
      c.rect(54 + f % 3, 23, 1, 3, palette.light);
      break;
    case 'halve':
      c.rect(51 - f, 20, 3, 3, palette.main);
      c.rect(55 + f, 20, 3, 3, palette.light);
      break;
    case 'wedge':
      c.line(49, 23, 55, 20 - f % 2, palette.light, 2);
      break;
    case 'crush':
      c.rect(49 + f % 2, 24, 6, 1, palette.light);
      break;
    case 'wash-hands':
      c.rect(48, 20 + f % 2, 5, 3, C.skin);
      c.rect(50, 19 + f % 2, 5, 2, C.skinDark);
      break;
    case 'wash-rice':
      c.rect(48, 23, 8, 3, C.metal);
      for (let i = 0; i < 4; i++) c.set(49 + i + f % 2, 23 - i % 2, C.white);
      break;
    case 'soak':
      c.rect(47, 22, 12, 5, C.waterDark);
      c.rect(48, 22, 10, 2, C.water);
      drawIngredient(c, 'neutral', 50 + f % 2, 23, palette, 1);
      break;
    case 'rinse':
      c.rect(52 - f, 17, 1, 5, C.water);
      break;
    case 'squeeze':
      c.rect(49, 18 + f % 2, 4, 2, palette.main);
      c.set(52, 21 + f, C.waterDark);
      break;
    case 'sift':
      c.rect(49, 16 - f % 2, 10, 2, C.metalLight);
      for (let i = 0; i < 4; i++) c.set(50 + i * 2, 19 + (i + f) % 3, palette.light);
      break;
    case 'measure-spoon':
      drawSpoon(c, 43, 17, 50, 18 + f % 2, palette.light);
      break;
    case 'add-water':
      c.rect(46, 19 - (f === 3 ? 1 : 0), 12, 1, C.steamA);
      break;
    case 'deglaze':
      c.rect(45, 23, 12, 3, C.pan);
      c.line(45, 17, 49 + f, 24, C.woodDark, 2);
      break;
    case 'drizzle':
      c.line(54, 17, 50 + f, 22, '#C68C52');
      break;
    case 'fold':
      drawSpatula(c, 43, 17 + f, 51 + f, 22);
      break;
    case 'knead':
      c.rect(49 - f, 21, 6 + f, 3, palette.light);
      c.rect(48, 20 + f % 2, 4, 2, C.skin);
      break;
    case 'wrap':
      c.rect(49, 20, 9 - f, 5, palette.light);
      c.rect(55 - f, 20, 3, 5, palette.main);
      break;
    case 'preheat-pan':
      c.rect(47, 21, 11, 2, C.pan);
      c.rect(57, 21, 5, 1, C.woodDark);
      break;
    case 'heat-oil':
      c.rect(45, 22, 11, 2, '#C89341');
      c.set(49 + f, 22, '#FFD166');
      break;
    case 'blanch':
      c.line(43, 14, 51, 18 + f, C.metalLight);
      c.rect(49, 18 + f, 5, 1, palette.main);
      break;
    case 'braise':
      c.rect(45, 19, 14, 2 + f % 2, '#C68C52');
      break;
    case 'pressure':
      c.rect(51, 11, 2, 3, C.stoveDark);
      drawSteam(c, 51, 8, f, 2);
      break;
    case 'sear':
      c.rect(48, 23, 7, 1, '#8C4D2D');
      c.rect(49, 22 - f % 2, 5, 1, palette.dark);
      break;
    case 'air-fry':
      c.rect(44, 12, 7, 1, C.stoveDark);
      c.rect(57, 16, 2, 5, C.metalLight);
      c.rect(46, 24 + f % 2, 11, 1, C.metal);
      break;
    case 'check-done':
      c.rect(51, 21 - f, 3, 2, palette.light);
      break;
  }
}

/** Dựng một khung hình hoàn chỉnh (đã nén thành các hình chữ nhật màu). */
export function buildCookingScene(
  action: CookingActionId,
  frame: number,
  palette: PaletteColor = INGREDIENT_PALETTE.neutral,
  kind: IngredientKind = 'neutral',
): CookingScene {
  const def = COOKING_ACTIONS[action] ?? COOKING_ACTIONS.prep;
  const f = ((Math.floor(frame) % def.frameCount) + def.frameCount) % def.frameCount;
  if ((action === 'chop' || action === 'slice' || action === 'chunks') &&
      (kind === 'mustard-greens' || kind === 'water-spinach')) {
    return buildLeafyCutScene(f, kind, action === 'slice', action === 'chunks');
  }
  switch (action) {
    case 'sprinkle': return buildSprinkleScene(f, palette);
    case 'turn-off': return buildStoveScene(f, 0);
    case 'low-heat': return buildStoveScene(f, 1);
    case 'medium-heat': return buildStoveScene(f, 2);
    case 'high-heat': return buildStoveScene(f, 3);
  }
  const c = new PixelCanvas();
  drawKitchen(c);
  drawCharacter(c, f);
  if (!def.effect || !drawTechnique(c, def.effect, f, def.frameCount, palette, kind)) {
    renderAction(c, def.motion ?? def.id, f, def.frameCount, palette, kind);
    if (def.effect) drawResult(c, def.effect, f, palette);
  }
  drawActionDetail(c, def.id, f, palette);
  return { width: SCENE_WIDTH, height: SCENE_HEIGHT, runs: c.toRuns() };
}
