import { ART_INK, ArtCanvas } from '../artCanvas';

/** Bảng màu dùng chung cho thư viện ảnh nguyên liệu (tông ấm, viền nâu). */
export const C = {
  ink: ART_INK,
  white: '#FFFDF6',
  cream: '#F6E9CB',
  creamDark: '#D6C29C',
  skin: '#F3C7A8',
  skinDark: '#C98D6F',

  red: '#E2453C',
  redDark: '#A92722',
  redLight: '#FF8B80',
  pink: '#F2A0A0',
  pinkDark: '#C76A70',
  pinkLight: '#FBD9D2',

  orange: '#F08A2C',
  orangeDark: '#B85C16',
  orangeLight: '#FFC273',

  yellow: '#F5C842',
  yellowDark: '#C08E1B',
  yellowLight: '#FFE89B',

  green: '#4E9B55',
  greenDark: '#2E6B3B',
  greenLight: '#8FCF78',
  greenPale: '#C8E8A8',
  stem: '#B7D98A',
  stemDark: '#6F9E4E',

  purple: '#8C4E9C',
  purpleDark: '#5E2F6E',
  purpleLight: '#C58AD0',

  brown: '#8B5A36',
  brownDark: '#5D3A22',
  brownLight: '#B88458',
  tan: '#E6BC82',
  tanDark: '#B5844E',

  blue: '#8CC9E8',
  blueDark: '#4E8FB8',
  bluePale: '#D9EEF7',

  silver: '#B8C7D1',
  silverDark: '#6E8798',
  silverLight: '#E8F0F4',

  shadow: '#B9A48C',
} as const;

/** Điểm sáng nhỏ trên bề mặt. */
export function sheen(p: ArtCanvas, x: number, y: number, w = 2, h = 1, color: string = C.white): void {
  p.rect(x, y, w, h, color);
}

/** Cuống/cành mảnh. */
export function stem(p: ArtCanvas, x0: number, y0: number, x1: number, y1: number, color: string = C.stemDark, r = 0.6): void {
  p.stroke(x0, y0, x1, y1, color, r);
}

/** Đài hoa 5 cánh nhỏ trên quả cà chua, cà tím… */
export function calyx(p: ArtCanvas, cx: number, cy: number, color: string = C.greenDark, spread = 5): void {
  p.circle(cx, cy, 1.8, color);
  for (let i = 0; i < 5; i++) {
    const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * spread * 0.72;
    const y = cy + Math.sin(angle) * spread * 0.5;
    p.leaf(cx, cy, x, y, 2.8, color);
  }
}

/** Cụm lá tua rua quanh một điểm (ngò, thì là…). */
export function leafSpray(p: ArtCanvas, cx: number, cy: number, count: number, length: number, color: string, vein?: string): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + 0.3;
    const x = cx + Math.cos(angle) * length;
    const y = cy + Math.sin(angle) * length * 0.8;
    p.leaf(cx, cy, x, y, Math.max(2.2, length * 0.7), color, vein);
  }
}

/** Rắc hạt/điểm vân lên một vùng. */
export function speckle(p: ArtCanvas, points: readonly (readonly [number, number])[], color: string, size = 1): void {
  p.dots(points, color, size);
}
