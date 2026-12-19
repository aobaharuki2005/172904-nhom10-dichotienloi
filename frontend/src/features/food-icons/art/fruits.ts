import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, sheen, stem } from './shared';

function lime(p: ArtCanvas): void {
  p.ellipse(16, 18.5, 8, 7.5, C.greenDark);
  p.ellipse(16, 18, 7.6, 7, '#5EA34F');
  p.ellipse(12.8, 15, 2.4, 1.7, C.greenLight);
  sheen(p, 11.8, 14, 2, 1);
  p.dots([[10, 19], [15, 23], [20, 16], [22, 21], [13, 12]], '#7FBF62', 1);
  stem(p, 16, 11, 16, 8, C.stemDark, 0.6);
  p.leaf(16, 9, 22, 4, 4.2, C.green, C.greenLight);
}

function calamansi(p: ArtCanvas): void {
  p.stroke(9, 8, 20, 15, C.stemDark, 0.8);
  p.stroke(20, 15, 19, 19, C.stemDark, 0.5);
  p.leaf(9, 8, 4, 4, 3.2, C.green, C.greenLight);
  p.leaf(15, 11, 21, 7, 3, C.greenDark);
  p.ellipse(11, 16, 4.2, 4.6, C.orangeDark);
  p.ellipse(11, 15.5, 4, 4.2, '#F49B2A');
  p.ellipse(20, 14, 3.6, 4, '#D97A1E');
  p.ellipse(20, 13.5, 3.4, 3.6, '#F49B2A');
  p.ellipse(19, 23, 3.4, 3.8, '#D97A1E');
  p.ellipse(19, 22.5, 3.2, 3.4, '#F49B2A');
  p.dots([[9, 14], [19, 12], [18, 21]], C.orangeLight, 1);
}

function orange(p: ArtCanvas): void {
  p.ellipse(16, 18.5, 9, 8.5, '#D97A1E');
  p.ellipse(16, 18, 8.6, 8.1, '#F59A2D');
  p.ellipse(12.5, 14.5, 2.6, 1.8, C.orangeLight);
  sheen(p, 11.5, 13.5, 2, 1);
  p.dots([[10, 19], [14, 23], [19, 16], [22, 21], [17, 12], [13, 11]], '#C97A1E', 1);
  stem(p, 16, 10, 16, 8, C.stemDark, 0.6);
  p.leaf(16, 9, 22, 4, 4.2, C.green, C.greenLight);
  p.leaf(16, 9, 11, 4, 3.6, C.greenDark);
}

function pomelo(p: ArtCanvas): void {
  p.ellipse(16, 20, 8.5, 9, '#9E9F3E');
  p.ellipse(16, 19.5, 8.1, 8.6, '#C8C95A');
  p.ellipse(16, 11.5, 4.5, 4, '#9E9F3E');
  p.ellipse(16, 11, 4, 3.5, '#D9D478');
  p.ellipse(13, 17, 2.6, 2, '#E6E39A');
  p.dots([[10, 20], [15, 24], [20, 18], [22, 23], [13, 13]], '#B4B54A', 1);
  stem(p, 16, 8, 16, 5.5, C.stemDark, 0.6);
  p.leaf(16, 7, 23, 3, 4.2, C.green, C.greenLight);
}

function mango(p: ArtCanvas): void {
  p.ellipse(15, 17, 7, 9, '#D99A24');
  p.ellipse(19, 19, 6.5, 7, '#E8A62E');
  p.ellipse(17, 17, 7.5, 8.5, '#F5B62E');
  p.ellipse(20, 16, 4, 5, '#E86A3A');
  p.ellipse(21, 17, 2.4, 3.5, '#F08A4A');
  p.ellipse(12.5, 12, 2.2, 3, '#9DB24E');
  p.ellipse(13, 14, 2, 1.4, '#FFD57A');
  stem(p, 13, 8.5, 11, 5.5, C.brownDark, 0.7);
  p.leaf(13, 8, 8, 4.5, 3.4, C.green, C.greenLight);
}

function banana(p: ArtCanvas): void {
  const arc = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, color: string, highlight: string) => {
    let px = x0;
    let py = y0;
    let radius = 3.1;
    for (let i = 1; i <= 7; i++) {
      const t = i / 7;
      const nx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const ny = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      const nextRadius = 3.1 - 1.6 * t;
      p.taper(px, py, nx, ny, radius, nextRadius, color);
      px = nx;
      py = ny;
      radius = nextRadius;
    }
    p.circle(x1, y1, 0.9, C.brownDark);
    p.stroke(x0 + 0.5, y0 + 0.5, x1 - 1, y1 - 2, highlight, 0.45);
  };
  arc(15, 9, 24, 13, 22, 24, '#D9AE27', C.yellowLight);
  arc(13, 9, 12, 17, 16, 26, '#F5CC3F', C.yellowLight);
  arc(14, 8, 21, 17, 20, 25, '#E8BC30', C.yellowLight);
  p.rect(13, 7, 4, 3, C.stemDark);
  p.rect(13, 7, 4, 1, C.greenDark);
}

function pineapple(p: ArtCanvas): void {
  p.leaf(16, 11, 7, 3, 3.5, C.greenDark);
  p.leaf(16, 11, 11, 2, 3.2, C.green);
  p.leaf(16, 11, 16, 1.5, 3.5, C.green);
  p.leaf(16, 11, 21, 2, 3.2, C.greenDark);
  p.leaf(16, 11, 25, 4, 3.5, C.green);
  p.ellipse(16, 20, 7.5, 8.5, '#C98A1F');
  p.ellipse(16, 19.5, 7.1, 8.1, '#E8A62E');
  p.ellipse(13, 16, 2.2, 3, C.orangeLight);
  for (let y = 14; y <= 25; y += 3) {
    for (let x = 10; x <= 22; x += 3) {
      const dx = (x + 1 - 16) / 7.1;
      const dy = (y - 19.5) / 8.1;
      if (dx * dx + dy * dy < 1.05) p.rect(x, y, 2, 1, '#B7761C');
    }
  }
}

function papaya(p: ArtCanvas): void {
  p.ellipse(16, 19, 7.5, 10, '#8FA64A');
  p.ellipse(16, 18.5, 7.1, 9.6, '#D7B23E');
  p.ellipse(16, 12, 5.6, 4.5, '#8FA64A');
  p.ellipse(16, 11.5, 5, 4, '#A9BC57');
  p.ellipse(16, 19, 5.6, 8.4, '#F4A23E');
  p.ellipse(16, 19, 4.4, 7.2, '#FBC168');
  p.ellipse(16, 20, 3, 5, '#D9822B');
  p.ellipse(16, 20, 2.2, 4.2, '#6B4226');
  p.dots([[14, 17], [18, 17], [15, 20], [17, 20], [16, 23], [14, 22], [18, 22]], '#2F2016', 1);
  stem(p, 16, 8, 16, 5.5, C.stemDark, 0.6);
}

function watermelon(p: ArtCanvas): void {
  p.ellipse(14, 15, 8, 7.5, '#1F5C33');
  p.ellipse(14, 14.5, 7.6, 7.1, '#3E8E4E');
  p.stroke(9, 11, 10, 19, '#1F5C33', 0.8);
  p.stroke(13, 9, 14, 20, '#1F5C33', 0.8);
  p.stroke(17, 10, 18, 19, '#1F5C33', 0.8);
  p.stroke(20, 12, 20, 18, '#1F5C33', 0.6);
  p.ellipse(10, 11, 2, 1.4, '#79B466');
  p.circle(22, 22, 6.5, '#2F6B40');
  p.circle(22, 22, 5.7, '#3E8E4E');
  p.circle(22, 22, 4.9, '#F5E7C8');
  p.circle(22, 22, 4.3, '#E84A4A');
  p.dots([[20, 20], [23, 21], [21, 24], [24, 24]], '#2F2016', 1);
  p.ellipse(20, 20, 1.1, 0.7, '#FF8B80');
}

function coconut(p: ArtCanvas): void {
  p.circle(11, 12, 5, '#5D3A22');
  p.circle(11, 11.5, 4.6, '#8A5A34');
  p.stroke(8, 9, 10, 8, '#B88458', 0.4);
  p.stroke(13, 9, 14, 11, '#B88458', 0.4);
  p.dots([[9, 10], [12, 9], [11, 13]], '#3F271B', 1);
  p.ellipse(18, 21, 8, 7, '#5D3A22');
  p.ellipse(18, 21, 7.5, 6.5, '#8A5A34');
  p.ellipse(18, 21, 6, 5, '#F7F2E4');
  p.ellipse(18, 21, 4.2, 3.3, '#E3D6B8');
  p.ellipse(18, 20.5, 3, 2.3, C.bluePale);
  p.stroke(12, 25, 10, 27, '#6E4A2C', 0.5);
  p.stroke(23, 25, 25, 27, '#6E4A2C', 0.5);
}

function tamarind(p: ArtCanvas): void {
  p.stroke(8, 8, 20, 14, C.brownDark, 0.8);
  p.leaf(8, 8, 4, 4, 3, C.green, C.greenLight);
  const pod = (x0: number, y0: number, x1: number, y1: number) => {
    for (let i = 0; i <= 2; i++) {
      const t = i / 2;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      p.ellipse(x, y, 3.2, 3, '#9A6A3F');
      p.ellipse(x - 0.4, y - 0.5, 2.6, 2.4, '#C79A63');
      p.stroke(x - 2, y + 1.4, x + 2, y + 1.4, '#7A4E2C', 0.4);
    }
    p.circle(x1, y1, 1.8, '#5A3517');
  };
  pod(9, 15, 17, 23);
  pod(19, 13, 24, 22);
  p.stroke(9, 15, 8, 11, C.stemDark, 0.5);
}

export const FRUIT_ARTS: FoodArtDef[] = [
  { id: 'lime', name: 'Chanh', category: 'fruit', aliases: ['chanh xanh', 'lime'], draw: lime },
  { id: 'calamansi', name: 'Quất', category: 'fruit', aliases: ['tắc', 'quả tắc', 'calamansi', 'kumquat'], draw: calamansi },
  { id: 'orange', name: 'Cam', category: 'fruit', aliases: ['cam sành', 'orange'], draw: orange },
  { id: 'pomelo', name: 'Bưởi', category: 'fruit', aliases: ['bưởi da xanh', 'pomelo', 'grapefruit'], draw: pomelo },
  { id: 'mango', name: 'Xoài', category: 'fruit', aliases: ['xoài cát', 'mango'], draw: mango },
  { id: 'banana', name: 'Chuối', category: 'fruit', aliases: ['nải chuối', 'banana'], draw: banana },
  { id: 'pineapple', name: 'Dứa', category: 'fruit', aliases: ['thơm', 'khóm', 'pineapple'], draw: pineapple },
  { id: 'papaya', name: 'Đu đủ', category: 'fruit', aliases: ['papaya'], draw: papaya },
  { id: 'watermelon', name: 'Dưa hấu', category: 'fruit', aliases: ['watermelon'], draw: watermelon },
  { id: 'coconut', name: 'Dừa', category: 'fruit', aliases: ['coconut', 'dừa tươi'], draw: coconut },
  { id: 'tamarind', name: 'Me', category: 'fruit', aliases: ['me chua', 'tamarind'], draw: tamarind },
];
