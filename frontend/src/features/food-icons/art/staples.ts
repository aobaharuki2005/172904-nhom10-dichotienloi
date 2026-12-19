import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, sheen } from './shared';

function rice(p: ArtCanvas): void {
  p.poly([[8, 13], [24, 13], [26, 27], [6, 27]], '#C9A46B');
  p.poly([[9, 14], [23, 14], [24, 26], [8, 26]], '#E6CD9F');
  p.poly([[8, 13], [24, 13], [22, 10], [10, 10]], '#B8905A');
  p.rect(10, 9, 12, 2, '#A87F4C');
  p.ellipse(16, 10, 6, 3, C.white);
  p.ellipse(15, 9.5, 5, 2.4, '#FFFDF2');
  p.rect(9, 17, 14, 2, '#B5484E');
  p.rect(9, 17, 14, 1, '#D96A6A');
  p.stroke(9, 21, 23, 24, '#D0B17C', 0.4);
  p.stroke(8, 23, 24, 20, '#D0B17C', 0.4);
  p.dots([[7, 26], [10, 28], [24, 27], [26, 25]], C.white, 1);
}

function bun(p: ArtCanvas): void {
  p.ellipse(16, 19, 10, 7, '#B8AD94');
  p.ellipse(16, 18, 10, 7, '#D6CEB8');
  for (let i = 1; i <= 4; i++) {
    p.ellipse(16, 18, 10 - i * 1.8, 7 - i * 1.2, i % 2 === 0 ? '#F4F0E4' : C.white);
  }
  p.stroke(5, 22, 10, 26, C.white, 0.5);
  p.stroke(27, 16, 22, 24, C.white, 0.5);
  p.stroke(7, 15, 12, 10, C.white, 0.45);
  p.rect(9, 17, 14, 3, C.greenDark);
  p.rect(9, 17, 14, 1, C.green);
}

function pho(p: ArtCanvas): void {
  p.poly([[7, 9], [20, 6], [25, 9], [22, 13], [8, 15]], '#D6CEB8');
  p.poly([[8, 8.5], [20, 6], [24, 8.5], [21, 12], [8, 14]], '#F4EEDC');
  p.poly([[5, 16], [20, 10], [27, 14], [26, 18], [12, 24], [5, 21]], '#C9BFA6');
  p.poly([[6, 15], [20, 10], [26, 13], [24, 17], [12, 23], [6, 20]], '#F8F3E4');
  p.stroke(8, 18, 22, 13, '#E3DAC6', 0.5);
  p.stroke(8, 15, 23, 11, '#E3DAC6', 0.4);
  p.stroke(10, 21, 24, 15, '#E3DAC6', 0.4);
  p.rect(14, 11, 2, 11, C.greenDark);
  p.rect(14, 11, 1, 11, C.green);
}

function glassNoodles(p: ArtCanvas): void {
  p.ellipse(16, 19, 10, 7, '#8C7A5E');
  p.ellipse(16, 18, 10, 7, '#B9A78A');
  for (let i = 1; i <= 4; i++) {
    p.ellipse(16, 18, 10 - i * 1.8, 7 - i * 1.2, i % 2 === 0 ? '#D6C9AE' : '#E6DCC8');
  }
  p.stroke(5, 23, 10, 26, '#B9A78A', 0.5);
  p.stroke(27, 17, 22, 25, '#B9A78A', 0.5);
  p.dots([[8, 14], [22, 13], [12, 24], [24, 22]], '#E6DCC8', 1);
  p.rect(9, 17, 14, 3, C.greenDark);
  p.rect(9, 17, 14, 1, C.green);
}

function eggNoodles(p: ArtCanvas): void {
  p.ellipse(16, 19, 10, 7, '#C99A24');
  p.ellipse(16, 18, 10, 7, '#E8B834');
  for (let i = 1; i <= 4; i++) {
    p.ellipse(16, 18, 10 - i * 1.8, 7 - i * 1.2, i % 2 === 0 ? '#F2C84B' : '#FBE39A');
  }
  p.stroke(5, 22, 10, 26, '#F2C84B', 0.5);
  p.stroke(27, 16, 22, 24, '#F2C84B', 0.5);
  p.stroke(7, 15, 12, 10, '#F2C84B', 0.45);
  p.rect(9, 17, 14, 3, '#B5484E');
  p.rect(9, 17, 14, 1, '#D96A6A');
}

function bread(p: ArtCanvas): void {
  p.taper(7, 23, 25, 10, 4.2, 3.4, '#A96B2C');
  p.taper(7.5, 22.5, 24.5, 10, 3.4, 2.8, '#D99A4E');
  p.taper(9, 21, 23, 11, 1.2, 1, '#F0C17C');
  p.stroke(12, 19, 15, 17, '#8F5A26', 0.7);
  p.stroke(16, 16.5, 19, 14.5, '#8F5A26', 0.7);
  p.stroke(20, 14, 23, 12, '#8F5A26', 0.7);
  p.circle(6, 24, 1.6, '#C98A3E');
  p.circle(26, 9, 1.4, '#C98A3E');
}

function flour(p: ArtCanvas): void {
  p.poly([[8, 13], [24, 13], [26, 27], [6, 27]], '#D9B98A');
  p.poly([[9, 14], [23, 14], [24, 26], [8, 26]], '#EBD6AE');
  p.poly([[8, 13], [24, 13], [22, 9], [10, 9]], '#C9A46B');
  p.rect(10, 8, 12, 2, '#B8905A');
  p.ellipse(16, 9, 6, 3, C.white);
  p.ellipse(15, 8.5, 4, 2, '#FFFDF2');
  p.stroke(10, 26, 24, 13, C.yellowDark, 0.7);
  for (const [x, y] of [[12, 23], [14, 20], [16, 18], [18, 16], [20, 14], [22, 12]] as const) {
    p.ellipse(x, y, 1.3, 2, C.yellow);
    p.ellipse(x - 0.3, y - 0.5, 0.7, 1.1, C.yellowLight);
  }
  p.dots([[7, 26], [11, 28], [23, 27], [25, 24]], C.white, 1);
}

function corn(p: ArtCanvas): void {
  p.leaf(16, 24, 6, 18, 5, C.greenDark, C.greenLight);
  p.leaf(16, 24, 26, 18, 5, C.greenDark, C.greenLight);
  p.leaf(16, 25, 9, 28, 4, C.green);
  p.leaf(16, 25, 23, 28, 4, C.green);
  p.ellipse(16, 16, 5.5, 9.5, '#C99A24');
  p.ellipse(16, 15.5, 5, 9, '#F6C93B');
  for (let y = 8; y <= 23; y += 2) {
    for (let x = 12; x <= 20; x += 2) {
      const dx = (x - 16) / 5;
      const dy = (y - 15.5) / 9;
      if (dx * dx + dy * dy < 1) {
        p.ellipse(x, y, 0.9, 0.8, (x + y) % 4 === 0 ? '#FFE89B' : '#E0A81F');
        p.rect(x - 0.5, y - 0.5, 1, 1, C.yellowLight);
      }
    }
  }
  p.stroke(16, 7, 14, 3, C.brownLight, 0.5);
  p.stroke(16, 7, 18, 3, C.brownLight, 0.5);
  p.stroke(16, 7, 16, 2, C.brownLight, 0.4);
}

export const STAPLE_ARTS: FoodArtDef[] = [
  { id: 'rice', name: 'Gạo', category: 'staple', aliases: ['gạo tẻ', 'rice'], draw: rice },
  { id: 'rice_vermicelli', name: 'Bún', category: 'staple', aliases: ['bún tươi', 'rice vermicelli', 'vermicelli'], draw: bun },
  { id: 'rice_noodles', name: 'Phở', category: 'staple', aliases: ['bánh phở', 'phở khô', 'rice noodles'], draw: pho },
  { id: 'glass_noodles', name: 'Miến', category: 'staple', aliases: ['miến dong', 'glass noodles', 'cellophane noodles'], draw: glassNoodles },
  { id: 'egg_noodles', name: 'Mì sợi', category: 'staple', aliases: ['mì', 'mì vàng', 'egg noodles', 'noodles'], draw: eggNoodles },
  { id: 'bread', name: 'Bánh mì', category: 'staple', aliases: ['ổ bánh mì', 'bread', 'baguette'], draw: bread },
  { id: 'flour', name: 'Bột mì', category: 'staple', aliases: ['bột', 'flour', 'wheat flour'], draw: flour },
  { id: 'corn', name: 'Ngô', category: 'staple', aliases: ['bắp', 'ngô ngọt', 'corn', 'maize'], draw: corn },
];
