import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, sheen } from './shared';

function firmTofu(p: ArtCanvas): void {
  p.ellipse(16, 24, 10, 4, '#2F6B3B');
  p.ellipse(15, 23.5, 9.5, 3.5, '#4E8F4A');
  p.stroke(8, 23, 23, 26, C.greenLight, 0.4);
  p.poly([[8, 13], [16, 9], [25, 13], [25, 23], [16, 27], [8, 23]], '#D6D2BC');
  p.poly([[8, 13], [16, 9], [25, 13], [16, 17]], '#FFFDF2');
  p.poly([[8, 13], [16, 17], [16, 27], [8, 23]], '#F4F0DE');
  p.poly([[16, 17], [25, 13], [25, 23], [16, 27]], '#DDD8C4');
  p.stroke(11, 15, 11, 22, '#E3DFCC', 0.4);
  p.stroke(19, 15, 19, 22, '#C9C4AF', 0.4);
  p.dots([[13, 12], [15, 11], [18, 12], [21, 14], [12, 19], [19, 20]], '#E7E3D0', 1);
}

function silkenTofu(p: ArtCanvas): void {
  p.poly([[6, 13], [26, 13], [24, 27], [8, 27]], '#D9E4E8');
  p.poly([[7, 15], [25, 15], [23, 25], [9, 25]], '#F7FAFA');
  p.rect(5, 12, 22, 3, '#5CA6D6');
  p.rect(5, 12, 22, 1, C.blue);
  p.ellipse(16, 20, 8, 5, '#FFFDF5');
  p.ellipse(15, 19, 5, 3, C.white);
  sheen(p, 12, 18, 2, 1);
  p.rect(10, 23, 12, 3, '#D9EEF7');
  p.circle(13, 24.5, 0.8, '#5CA6D6');
  p.circle(16, 24.5, 0.8, '#5CA6D6');
  p.circle(19, 24.5, 0.8, '#5CA6D6');
}

function tofuSkin(p: ArtCanvas): void {
  for (let i = 0; i < 4; i++) {
    p.taper(6, 10 + i * 4, 26, 13 + i * 4, 2.2, 1.8, '#C98F3E');
    p.taper(6.5, 9.5 + i * 4, 25.5, 12.5 + i * 4, 1.5, 1.2, '#E5B45A');
    p.stroke(10, 11 + i * 4, 20, 13 + i * 4, '#F7D892', 0.4);
    p.circle(6, 10 + i * 4, 1.3, '#B9852E');
    p.circle(26, 13 + i * 4, 1.1, '#B9852E');
  }
  p.rect(15, 9, 2, 18, C.greenDark);
  p.rect(15, 9, 1, 18, C.green);
}

function beanSprouts(p: ArtCanvas): void {
  const sprouts: [number, number, number, number][] = [
    [9, 26, 7, 14], [12, 27, 11, 10], [16, 27, 17, 8], [19, 27, 21, 11], [23, 26, 24, 15],
  ];
  for (const [x0, y0, x1, y1] of sprouts) {
    p.taper(x0, y0, x1, y1, 1.3, 0.6, '#D3CAB4');
    p.taper(x0 - 0.2, y0 - 0.3, x1, y1 - 0.2, 1, 0.45, '#F5F1E4');
    p.circle(x1, y1 - 1.2, 1.7, '#E8B93E');
    p.circle(x1, y1 - 1.4, 1.3, C.yellow);
    p.circle(x1 - 0.4, y1 - 1.8, 0.4, C.yellowLight);
    p.stroke(x0, y0, x0 - 1, y0 + 2, '#D3CAB4', 0.35);
    p.stroke(x0 + 0.5, y0, x0 + 1, y0 + 2, '#D3CAB4', 0.35);
  }
}

function greenBeans(p: ArtCanvas): void {
  for (let i = 0; i < 4; i++) {
    p.taper(5, 12 + i * 3, 27, 15 + i * 2, 1.9, 1.6, C.greenDark);
    p.taper(5, 11.5 + i * 3, 26.5, 14.5 + i * 2, 1.3, 1.1, C.green);
    p.stroke(7, 11 + i * 3, 24, 14 + i * 2, C.greenLight, 0.35);
    p.circle(27, 15 + i * 2, 0.9, C.stemDark);
    p.circle(5, 12 + i * 3, 0.8, C.stemDark);
  }
  p.rect(15, 11, 2, 15, C.cream);
  p.rect(15, 11, 1, 15, C.creamDark);
}

function snowPeas(p: ArtCanvas): void {
  p.taper(6, 22, 24, 12, 2.8, 2.4, C.greenDark);
  p.taper(6.5, 21.5, 23.5, 11.5, 2, 1.8, C.green);
  p.stroke(8, 20, 21, 12, C.greenLight, 0.4);
  p.taper(8, 25, 26, 18, 2.6, 2.2, '#A9CF78');
  p.taper(9, 24.5, 25, 18, 2, 1.7, '#C9E8A3');
  for (const [x, y] of [[12, 23], [16, 21.5], [20, 20], [24, 19]] as const) {
    p.circle(x, y, 1.7, C.greenDark);
    p.circle(x, y - 0.2, 1.4, '#8FD070');
    p.circle(x - 0.4, y - 0.6, 0.5, C.greenPale);
  }
  p.circle(7, 26, 1, C.stemDark);
}

function mungBeans(p: ArtCanvas): void {
  p.taper(5, 14, 20, 10, 2.4, 2, '#4E7A2E');
  p.taper(5.5, 13.5, 19.5, 9.5, 1.8, 1.5, '#6E9E3F');
  p.dots([[8, 12], [12, 11], [16, 10]], C.greenPale, 1);
  p.ellipse(16, 21, 10, 5, '#3F6426');
  for (let y = 17; y <= 25; y += 2) {
    for (let x = 8; x <= 24; x += 2) {
      const dx = (x - 16) / 10;
      const dy = (y - 21) / 5;
      if (dx * dx + dy * dy < 1) {
        p.ellipse(x, y, 1.2, 1, (x + y) % 3 === 0 ? '#8FBF5A' : '#6E9E3F');
        p.rect(x, y - 0.5, 1, 1, C.greenPale);
      }
    }
  }
}

export const TOFU_ARTS: FoodArtDef[] = [
  { id: 'firm_tofu', name: 'Đậu phụ', category: 'tofu', aliases: ['đậu hũ', 'tofu'], draw: firmTofu },
  { id: 'silken_tofu', name: 'Đậu hũ non', category: 'tofu', aliases: ['đậu phụ non', 'silken tofu'], draw: silkenTofu },
  { id: 'tofu_skin', name: 'Tàu hũ ky', category: 'tofu', aliases: ['đậu hũ ky', 'váng đậu', 'tofu skin'], draw: tofuSkin },
  { id: 'bean_sprouts', name: 'Giá đỗ', category: 'tofu', aliases: ['giá', 'bean sprouts'], draw: beanSprouts },
  { id: 'green_beans', name: 'Đậu que', category: 'tofu', aliases: ['đậu cô ve', 'green beans', 'string beans'], draw: greenBeans },
  { id: 'snow_peas', name: 'Đậu Hà Lan', category: 'tofu', aliases: ['đậu hòa lan', 'đậu tây', 'snow peas', 'peas'], draw: snowPeas },
  { id: 'mung_beans', name: 'Đậu xanh', category: 'tofu', aliases: ['mung beans', 'green gram'], draw: mungBeans },
];
