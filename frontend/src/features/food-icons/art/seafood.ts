import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, sheen } from './shared';

function snakehead(p: ArtCanvas): void {
  p.poly([[4, 15], [8, 12], [8, 20]], '#4A4630');
  p.taper(8, 17, 26, 15, 4.5, 3.8, '#4A4630');
  p.taper(8, 16.5, 26, 14.5, 3.8, 3.2, '#6B6440');
  p.taper(10, 19, 24, 18, 1.8, 1.4, '#C9C49A');
  p.dots([[11, 14], [15, 13], [18, 16], [21, 13], [13, 18], [23, 16]], '#3F3B25', 2);
  p.circle(24, 13, 1.5, C.white);
  p.circle(24.3, 13.3, 0.7, C.ink);
  p.stroke(25, 17, 27, 17, C.ink, 0.45);
  p.poly([[16, 11], [20, 10], [19, 13]], '#4A4630');
  p.taper(18, 19, 21, 21, 1.5, 0.8, '#4A4630');
}

function basa(p: ArtCanvas): void {
  p.poly([[4, 18], [8, 14], [8, 22]], C.silverDark);
  p.taper(8, 18, 26, 15, 4.2, 3.2, C.silverDark);
  p.taper(8, 17.5, 26, 14.5, 3.6, 2.8, '#9BAEB8');
  p.taper(10, 20, 24, 18, 1.6, 1.2, C.silverLight);
  p.ellipse(24, 15.5, 4, 3.4, '#9BAEB8');
  p.circle(25, 14, 1.2, C.white);
  p.circle(25.2, 14.2, 0.6, C.ink);
  p.stroke(27, 17, 29, 19, C.ink, 0.3);
  p.stroke(26, 18, 27, 21, C.ink, 0.3);
  p.dots([[12, 15], [16, 17], [19, 14], [22, 17]], C.silverDark, 1);
  p.taper(14, 11, 18, 10, 1.5, 0.6, C.silverDark);
}

function salmon(p: ArtCanvas): void {
  p.poly([[5, 13], [19, 8], [28, 14], [26, 23], [12, 26], [4, 20]], '#D96A54');
  p.poly([[5, 13], [19, 9], [27, 14], [25, 22], [12, 25], [5, 19]], '#F3876B');
  p.poly([[4, 20], [12, 26], [26, 23], [27, 20], [12, 23]], C.silverDark);
  p.stroke(8, 15, 23, 12, '#FBE3D6', 0.8);
  p.stroke(8, 18, 22, 15, '#FBE3D6', 0.6);
  p.stroke(10, 21, 21, 19, '#FBE3D6', 0.6);
  p.ellipse(12, 14, 2.4, 1.4, '#FFD3C4');
  sheen(p, 10.5, 13, 2, 1);
}

function mackerel(p: ArtCanvas): void {
  p.poly([[4, 16], [8, 12], [8, 21]], '#274A5C');
  p.taper(8, 17, 26, 16, 4.4, 3.4, '#274A5C');
  p.taper(8, 16.5, 26, 15.5, 3.8, 2.9, '#5D8FA5');
  p.taper(10, 19, 24, 18.5, 1.6, 1.2, C.silverLight);
  for (const x of [12, 15, 18, 21]) p.stroke(x, 13, x + 1, 17, '#274A5C', 0.6);
  p.circle(25, 15, 1.2, C.white);
  p.circle(25.2, 15.2, 0.6, C.ink);
  p.poly([[13, 11], [18, 10], [17, 13]], '#274A5C');
}

function smallFish(p: ArtCanvas, x0: number, y0: number, x1: number, y1: number): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  p.poly([[x0, y0], [x0 - 3, y0 - 2], [x0 - 2.5, y0 + 2]], C.silverDark);
  p.taper(x0, y0, x1, y1, 1.9, 1.1, C.silverDark);
  p.taper(x0, y0 - 0.3, x1, y1 - 0.3, 1.4, 0.8, '#8FAAB8');
  p.stroke(x0 + dx * 0.15, y0 + dy * 0.15 + 1.1, x1 - dx * 0.1, y1 - dy * 0.1 + 0.7, C.silverLight, 0.35);
  p.circle(x1 - nx * 0.2, y1 - ny * 0.2, 0.7, C.ink);
}

function anchovy(p: ArtCanvas): void {
  smallFish(p, 8, 20, 20, 14);
  smallFish(p, 11, 25, 24, 21);
  smallFish(p, 14, 10, 27, 8);
  smallFish(p, 9, 15, 19, 11);
  p.dots([[17, 12], [22, 18], [16, 22]], C.silverLight, 1);
}

function redTilapia(p: ArtCanvas): void {
  p.poly([[4, 17], [8, 13], [8, 21]], '#B5485A');
  p.ellipse(16, 17, 10, 7, '#B5485A');
  p.ellipse(16, 16.5, 9.5, 6.5, '#E87A82');
  p.ellipse(16, 19, 7, 3.5, '#FBD3C8');
  p.dots([[10, 15], [13, 14], [16, 13], [19, 14], [22, 15], [12, 18], [15, 18], [18, 18], [21, 18]], '#F2A0A0', 1);
  p.poly([[14, 10], [19, 9], [18, 13]], '#B5485A');
  p.poly([[11, 22], [16, 23], [13, 20]], '#B5485A');
  p.circle(24, 15, 1.4, C.white);
  p.circle(24.2, 15.2, 0.7, C.ink);
  p.stroke(25, 18, 27, 18, C.ink, 0.4);
}

function shrimp(p: ArtCanvas): void {
  p.poly([[10, 23], [6, 20], [7, 25]], '#F5A06A');
  p.taper(22, 12, 23, 16, 3.2, 3, '#C2512F');
  p.taper(23, 16, 20, 21, 3, 2.6, '#C2512F');
  p.taper(20, 21, 15, 24, 2.6, 1.6, '#C2512F');
  p.taper(15, 24, 10, 23, 1.6, 0.8, '#C2512F');
  p.taper(22, 11.5, 23, 15.5, 2.6, 2.4, '#F08058');
  p.taper(23, 15.5, 20, 20.5, 2.4, 2, '#F08058');
  p.taper(20, 20.5, 15, 23.5, 2, 1.2, '#F08058');
  p.stroke(22, 13, 20, 18, '#FFB08A', 0.5);
  p.stroke(18, 21, 14, 23, '#FFB08A', 0.4);
  p.circle(23, 12, 1.1, C.white);
  p.circle(23.2, 12.2, 0.6, C.ink);
  p.taper(24, 10, 28, 7, 0.7, 0.3, '#8F3A22');
  p.taper(24, 11, 28, 13, 0.7, 0.3, '#8F3A22');
  for (let i = 0; i < 3; i++) p.stroke(20 + i, 21 - i, 18 + i, 24 - i, '#C2512F', 0.3);
}

function squid(p: ArtCanvas): void {
  p.taper(15, 19, 23, 8, 4.8, 2.4, '#C9A6A0');
  p.taper(15, 18.5, 22.5, 8, 4, 2, '#EADFD5');
  p.poly([[22, 9], [27, 6], [25, 12]], '#DCA6A0');
  p.poly([[22, 9], [18, 5], [21, 12]], '#DCA6A0');
  p.ellipse(14, 20, 4.5, 3.5, '#EADFD5');
  p.circle(12, 19, 1.2, C.ink);
  p.circle(16, 19, 1.2, C.ink);
  p.circle(11.8, 18.8, 0.4, C.white);
  p.circle(15.8, 18.8, 0.4, C.white);
  for (const [x, bend] of [[10, -1], [12, 1], [14, -1], [16, 1], [18, -1]] as const) {
    p.taper(x, 22, x + bend, 27, 1.2, 0.5, '#DCA6A0');
    p.taper(x + bend, 27, x + bend * 2, 29, 0.5, 0.3, '#C9A6A0');
  }
}

function crab(p: ArtCanvas): void {
  for (let i = 0; i < 3; i++) {
    p.stroke(12, 20, 5 + i, 23 - i * 2, '#C2512F', 0.5);
    p.stroke(20, 20, 27 - i, 23 - i * 2, '#C2512F', 0.5);
  }
  p.taper(10, 14, 5, 10, 1.6, 1.2, '#C2512F');
  p.circle(5, 9, 2.4, '#E0643B');
  p.poly([[3, 8], [6, 6], [7, 9]], '#F39A6D');
  p.taper(22, 14, 27, 10, 1.6, 1.2, '#C2512F');
  p.circle(27, 9, 2.4, '#E0643B');
  p.poly([[29, 8], [26, 6], [25, 9]], '#F39A6D');
  p.ellipse(16, 18, 8.5, 5.5, '#B5482E');
  p.ellipse(16, 17.5, 8, 5, '#E0643B');
  p.ellipse(14, 15.5, 3, 1.5, '#F39A6D');
  p.stroke(13, 14, 13, 11, C.orangeDark, 0.5);
  p.circle(13, 10, 1.1, C.ink);
  p.stroke(19, 14, 19, 11, C.orangeDark, 0.5);
  p.circle(19, 10, 1.1, C.ink);
  p.dots([[12, 18], [17, 19], [21, 17]], '#B5482E', 1);
}

function clam(p: ArtCanvas): void {
  p.ellipse(24, 22, 4.2, 3.4, '#B89B6B');
  p.ellipse(24, 22, 3.6, 2.8, '#D9C39A');
  p.poly([[16, 27], [6, 18], [9, 10], [16, 8], [23, 10], [26, 18]], '#B89B6B');
  p.poly([[16, 26], [7, 18], [10, 11], [16, 9], [22, 11], [25, 18]], '#E8D5B0');
  for (const [x, y] of [[7, 18], [9, 12], [12, 10], [16, 9], [20, 10], [23, 12], [25, 18]] as const) {
    p.stroke(16, 25, x, y, '#B89B6B', 0.4);
  }
  p.ellipse(16, 25, 3, 1.6, '#8B6A44');
  p.stroke(10, 20, 22, 20, '#D2BE97', 0.4);
  p.ellipse(13, 15, 2, 1, '#F7EDD6');
}

function oyster(p: ArtCanvas): void {
  p.poly([[4, 17], [7, 10], [14, 7], [22, 8], [27, 13], [26, 20], [20, 24], [10, 23]], '#6E6455');
  p.poly([[5, 17], [8, 11], [15, 9], [21, 10], [25, 14], [24, 19], [19, 22], [11, 21]], '#9A8F7D');
  p.dots([[8, 13], [13, 9], [20, 11], [24, 17], [18, 21], [10, 20]], '#6E6455', 1);
  p.ellipse(16, 16, 7, 5, '#B0A591');
  p.ellipse(16, 16, 6, 4.2, '#F1E8D0');
  p.ellipse(16, 16.5, 4.4, 3, '#E5CFA6');
  p.ellipse(14, 15, 2, 1.2, C.white);
  p.stroke(9, 19, 23, 19, '#7A6E5C', 0.4);
  p.stroke(12, 13, 20, 13, '#D9CBAF', 0.4);
}

export const SEAFOOD_ARTS: FoodArtDef[] = [
  { id: 'snakehead', name: 'Cá lóc', category: 'seafood', aliases: ['cá quả', 'cá tràu', 'snakehead'], draw: snakehead },
  { id: 'basa', name: 'Cá basa', category: 'seafood', aliases: ['cá tra', 'basa', 'catfish'], draw: basa },
  { id: 'salmon', name: 'Cá hồi', category: 'seafood', aliases: ['salmon'], draw: salmon },
  { id: 'mackerel', name: 'Cá thu', category: 'seafood', aliases: ['mackerel'], draw: mackerel },
  { id: 'anchovy', name: 'Cá cơm', category: 'seafood', aliases: ['anchovy'], draw: anchovy },
  { id: 'red_tilapia', name: 'Cá diêu hồng', category: 'seafood', aliases: ['cá rô phi', 'tilapia', 'red tilapia'], draw: redTilapia },
  { id: 'shrimp', name: 'Tôm', category: 'seafood', aliases: ['tôm sú', 'tôm thẻ', 'shrimp', 'prawn'], draw: shrimp },
  { id: 'squid', name: 'Mực', category: 'seafood', aliases: ['mực ống', 'squid'], draw: squid },
  { id: 'crab', name: 'Cua', category: 'seafood', aliases: ['cua biển', 'crab'], draw: crab },
  { id: 'clam', name: 'Nghêu', category: 'seafood', aliases: ['nghêu trắng', 'clam'], draw: clam },
  { id: 'oyster', name: 'Hàu', category: 'seafood', aliases: ['hàu biển', 'oyster'], draw: oyster },
];
