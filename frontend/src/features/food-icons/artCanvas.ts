/**
 * Bộ vẽ pixel-art cho thư viện ảnh nguyên liệu: toạ độ vẽ 0..32, raster hoá
 * trên lưới 128×128 để nét cong mịn và chi tiết nhỏ rõ hơn.
 *
 * Mỗi ảnh được dựng từ các khối hình cơ bản (chữ nhật, elip, đa giác, nét
 * thuôn, lá) rồi tự động thêm viền nâu 2px quanh bóng và gộp các điểm cùng
 * màu thành các dải ngang -> đường SVG gọn để hiển thị sắc nét trên thiết bị.
 */

export type FoodCategory = 'veg' | 'fruit' | 'meat' | 'seafood' | 'tofu' | 'staple' | 'dairy' | 'sauce';

export interface ArtRun {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export interface ArtLayer {
  color: string;
  d: string;
}

export interface FoodArtDef {
  id: string;
  name: string;
  category: FoodCategory;
  /** Tên gọi khác / cách viết không dấu để nhận diện nguyên liệu. */
  aliases?: string[];
  draw: (p: ArtCanvas) => void;
}

/** Lưới ảnh: mọi hình vẽ dùng toạ độ 0..32, raster hoá ở 128×128 để nét mảnh và chi tiết hơn. */
export const ART_SIZE = 128;
export const ART_SCALE = 4;
/** Độ dày viền tự động (điểm ảnh) — 2px trên lưới 128 tương đương 1px trên lưới 64. */
const ART_OUTLINE = 2;
export const ART_INK = '#3B2A20';

type Point = readonly [number, number];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export class ArtCanvas {
  private readonly cells: (string | null)[] = new Array(ART_SIZE * ART_SIZE).fill(null);

  set(x: number, y: number, color: string): void {
    const ix = Math.round(x * ART_SCALE);
    const iy = Math.round(y * ART_SCALE);
    if (ix < 0 || iy < 0 || ix >= ART_SIZE || iy >= ART_SIZE) return;
    this.cells[iy * ART_SIZE + ix] = color;
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    const x0 = Math.round(x * ART_SCALE);
    const y0 = Math.round(y * ART_SCALE);
    const x1 = Math.round((x + w) * ART_SCALE);
    const y1 = Math.round((y + h) * ART_SCALE);
    for (let iy = y0; iy < y1; iy++) {
      for (let ix = x0; ix < x1; ix++) this.setPixel(ix, iy, color);
    }
  }

  private setPixel(ix: number, iy: number, color: string): void {
    if (ix < 0 || iy < 0 || ix >= ART_SIZE || iy >= ART_SIZE) return;
    this.cells[iy * ART_SIZE + ix] = color;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): void {
    if (rx <= 0 || ry <= 0) return;
    const dcx = cx * ART_SCALE;
    const dcy = cy * ART_SCALE;
    const drx = rx * ART_SCALE;
    const dry = ry * ART_SCALE;
    const y0 = Math.floor(dcy - dry - 1);
    const y1 = Math.ceil(dcy + dry + 1);
    const x0 = Math.floor(dcx - drx - 1);
    const x1 = Math.ceil(dcx + drx + 1);
    for (let iy = y0; iy <= y1; iy++) {
      for (let ix = x0; ix <= x1; ix++) {
        const dx = ix + 0.5 - dcx;
        const dy = iy + 0.5 - dcy;
        if ((dx * dx) / (drx * drx) + (dy * dy) / (dry * dry) <= 1) this.setPixel(ix, iy, color);
      }
    }
  }

  circle(cx: number, cy: number, r: number, color: string): void {
    this.ellipse(cx, cy, r, r, color);
  }

  poly(points: readonly Point[], color: string): void {
    if (points.length < 3) return;
    const scaled = points.map(([x, y]) => [x * ART_SCALE, y * ART_SCALE] as const);
    const ys = scaled.map((point) => point[1]);
    const y0 = Math.floor(Math.min(...ys));
    const y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const cy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < scaled.length; i++) {
        const [ax, ay] = scaled[i];
        const [bx, by] = scaled[(i + 1) % scaled.length];
        if ((ay <= cy && by > cy) || (by <= cy && ay > cy)) {
          xs.push(ax + ((cy - ay) * (bx - ax)) / (by - ay));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const left = Math.ceil(xs[i] - 0.5);
        const right = Math.ceil(xs[i + 1] - 0.5);
        for (let x = left; x < right; x++) this.setPixel(x, y, color);
      }
    }
  }

  /** Nét thuôn hai đầu bán kính khác nhau (thân, rễ, đuôi, ống, xúc xích…). */
  taper(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, color: string): void {
    const sx0 = x0 * ART_SCALE;
    const sy0 = y0 * ART_SCALE;
    const sx1 = x1 * ART_SCALE;
    const sy1 = y1 * ART_SCALE;
    const sr0 = r0 * ART_SCALE;
    const sr1 = r1 * ART_SCALE;
    const dx = sx1 - sx0;
    const dy = sy1 - sy0;
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq === 0) {
      this.circle(x0, y0, Math.max(r0, r1), color);
      return;
    }
    const pad = Math.max(sr0, sr1) + 1;
    const minX = Math.floor(Math.min(sx0, sx1) - pad);
    const maxX = Math.ceil(Math.max(sx0, sx1) + pad);
    const minY = Math.floor(Math.min(sy0, sy1) - pad);
    const maxY = Math.ceil(Math.max(sy0, sy1) + pad);
    for (let iy = minY; iy <= maxY; iy++) {
      for (let ix = minX; ix <= maxX; ix++) {
        const px = ix + 0.5 - sx0;
        const py = iy + 0.5 - sy0;
        const t = clamp((px * dx + py * dy) / lengthSq, 0, 1);
        const cx = px - dx * t;
        const cy = py - dy * t;
        const radius = sr0 + (sr1 - sr0) * t;
        if (cx * cx + cy * cy <= radius * radius) this.setPixel(ix, iy, color);
      }
    }
  }

  /** Nét thẳng độ dày đều. */
  stroke(x0: number, y0: number, x1: number, y1: number, color: string, r = 0.55): void {
    this.taper(x0, y0, x1, y1, r, r, color);
  }

  /** Lá hình thoi cong, có gân giữa. */
  leaf(x0: number, y0: number, x1: number, y1: number, width: number, color: string, vein?: string): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len === 0) return;
    const nx = -dy / len;
    const ny = dx / len;
    const sideA: Point[] = [];
    const sideB: Point[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const half = (width / 2) * Math.pow(Math.sin(Math.PI * t), 0.72);
      const px = x0 + dx * t;
      const py = y0 + dy * t;
      sideA.push([px + nx * half, py + ny * half]);
      sideB.push([px - nx * half, py - ny * half]);
    }
    this.poly([...sideA, ...sideB.reverse()], color);
    if (vein) this.stroke(x0 + dx * 0.12, y0 + dy * 0.12, x0 + dx * 0.88, y0 + dy * 0.88, vein, 0.45);
  }

  /** Vài chấm nhỏ trang trí (hạt, lỗ, vân…). */
  dots(points: readonly Point[], color: string, size = 1): void {
    for (const [x, y] of points) this.rect(x, y, size, size, color);
  }

  /**
   * Hoàn thiện: thêm viền 1px quanh bóng (8 hướng), gộp điểm cùng màu thành
   * dải ngang rồi thành đường SVG theo từng lớp màu.
   */
  finish(ink: string = ART_INK): { runs: ArtRun[]; layers: ArtLayer[] } {
    const filled = this.cells;
    const outline: (string | null)[] = new Array(ART_SIZE * ART_SIZE).fill(null);
    const r = ART_OUTLINE;
    for (let y = 0; y < ART_SIZE; y++) {
      for (let x = 0; x < ART_SIZE; x++) {
        if (filled[y * ART_SIZE + x] === null) continue;
        const y0 = Math.max(0, y - r);
        const y1 = Math.min(ART_SIZE - 1, y + r);
        const x0 = Math.max(0, x - r);
        const x1 = Math.min(ART_SIZE - 1, x + r);
        for (let ny = y0; ny <= y1; ny++) {
          for (let nx = x0; nx <= x1; nx++) {
            const index = ny * ART_SIZE + nx;
            if (filled[index] === null) outline[index] = ink;
          }
        }
      }
    }
    const finalCells = filled.map((color, index) => color ?? outline[index]);

    const byColor = new Map<string, ArtRun[]>();
    const push = (color: string, run: ArtRun) => {
      const list = byColor.get(color);
      if (list) list.push(run);
      else byColor.set(color, [run]);
    };
    for (let y = 0; y < ART_SIZE; y++) {
      let x = 0;
      while (x < ART_SIZE) {
        const color = finalCells[y * ART_SIZE + x];
        if (!color) {
          x += 1;
          continue;
        }
        let end = x + 1;
        while (end < ART_SIZE && finalCells[y * ART_SIZE + end] === color) end += 1;
        push(color, { x, y, w: end - x, h: 1, color });
        x = end;
      }
    }

    // Viền trước để nằm dưới, các màu còn lại giữ thứ tự quét.
    const entries = [...byColor.entries()].sort((a, b) => {
      if (a[0] === ink) return -1;
      if (b[0] === ink) return 1;
      return 0;
    });
    const runs: ArtRun[] = [];
    const layers: ArtLayer[] = [];
    for (const [color, colorRuns] of entries) {
      runs.push(...colorRuns);
      layers.push({
        color,
        d: colorRuns.map((run) => `M${run.x} ${run.y}h${run.w}v1h-${run.w}z`).join(''),
      });
    }
    return { runs, layers };
  }
}
