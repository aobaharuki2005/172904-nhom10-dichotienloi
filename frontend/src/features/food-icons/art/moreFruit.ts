import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, sheen } from './shared';

function grape(p: ArtCanvas): void {
  p.stroke(16, 8, 16, 4, C.brownDark, 0.7);
  p.leaf(16, 6, 23, 3, 4, C.green, C.greenLight);
  p.leaf(16, 6, 10, 3, 3.4, C.greenDark);
  const berry = (x: number, y: number) => {
    p.circle(x, y, 2.8, C.purpleDark);
    p.circle(x - 0.2, y - 0.2, 2.2, '#7B3F8E');
    p.circle(x - 0.8, y - 0.9, 0.7, C.purpleLight);
  };
  for (const x of [12, 16, 20]) berry(x, 11);
  for (const x of [10, 14, 18, 22]) berry(x, 15.5);
  for (const x of [12, 16, 20]) berry(x, 20);
  for (const x of [14, 18]) berry(x, 24.2);
  berry(16, 27);
}

function apple(p: ArtCanvas): void {
  p.circle(12.8, 17.5, 5.8, C.redDark);
  p.circle(19.2, 17.5, 5.8, C.redDark);
  p.ellipse(16, 19.5, 7.4, 6.6, C.redDark);
  p.circle(12.8, 17.2, 5.1, C.red);
  p.circle(19.2, 17.2, 5.1, C.red);
  p.ellipse(16, 19.2, 6.8, 5.9, C.red);
  p.ellipse(11.6, 14.6, 1.8, 2.6, C.redLight);
  sheen(p, 11, 13.2, 1.2, 1.6);
  p.dots([[21, 16], [22, 20], [18, 24], [14, 23]], '#C93530', 0.9);
  p.stroke(16, 11, 16.6, 5.6, C.brownDark, 0.7);
  p.leaf(16.3, 7.4, 23, 4, 4.2, C.green, C.greenLight);
}

function pear(p: ArtCanvas): void {
  p.ellipse(16, 21, 7.4, 6.8, '#8FA63E');
  p.ellipse(16, 13.6, 4.4, 5.2, '#8FA63E');
  p.ellipse(16, 20.4, 6.6, 6, '#C8D45A');
  p.ellipse(16, 13.2, 3.7, 4.6, '#C8D45A');
  p.ellipse(13, 16.5, 1.8, 4, '#EEF08A');
  sheen(p, 12.4, 13, 1.2, 2.4);
  p.dots([[10, 21], [14, 24], [19, 22], [21, 18], [12, 18], [17, 15]], '#9AA83E', 0.9);
  p.stroke(16, 9, 17, 4.6, C.brownDark, 0.7);
  p.leaf(16.6, 6.4, 23, 4, 4, C.green, C.greenLight);
}

function strawberry(p: ArtCanvas): void {
  p.poly([[16, 29], [6, 14], [8, 9], [16, 11], [24, 9], [26, 14]], C.redDark);
  p.poly([[16, 27], [8, 14.4], [9.4, 10.8], [16, 12.4], [22.6, 10.8], [24, 14.4]], C.red);
  p.ellipse(11.8, 14.5, 1.8, 2.6, C.redLight);
  sheen(p, 11.2, 12.6, 1.1, 1.8);
  p.dots([[11, 18], [16, 20], [21, 18], [13, 23], [19, 23], [16, 15.4], [16, 25.4], [9.6, 12.8], [22.4, 12.8]], C.yellowLight, 0.9);
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    p.leaf(16, 10.6, 16 + Math.cos(a) * 5.4, 10.6 + Math.sin(a) * 2.6, 3.4, C.green, C.greenLight);
  }
  p.stroke(16, 10, 17, 5.4, C.greenDark, 0.7);
}

function blueberry(p: ArtCanvas): void {
  const berry = (x: number, y: number, r: number) => {
    p.circle(x, y, r, '#2E3A8A');
    p.circle(x - 0.2, y - 0.2, r - 0.7, '#4E5FBE');
    p.ellipse(x - r * 0.3, y - r * 0.35, r * 0.28, r * 0.2, '#93A6F0');
    p.dots([[x, y - r + 0.8], [x - 0.8, y - r + 1.4], [x + 0.8, y - r + 1.4]], '#243070', 0.8);
  };
  berry(9.6, 20, 4.8);
  berry(22.4, 20, 4.8);
  berry(16, 12.6, 5.2);
  leaf(p, 11, 23, 4, 24, 3.4);
}

function leaf(p: ArtCanvas, x0: number, y0: number, x1: number, y1: number, w: number): void {
  p.leaf(x0, y0, x1, y1, w, C.green, C.greenLight);
}

function kiwi(p: ArtCanvas): void {
  p.ellipse(9.5, 20, 5, 6.6, '#7A5A36');
  p.ellipse(9.5, 19.4, 4.3, 5.9, '#A67B4C');
  p.dots([[7.6, 16.4], [10.4, 18], [8.2, 21], [11, 22], [8.4, 24], [10.6, 15.4]], '#6E4A2C', 0.8);
  p.circle(21.4, 18.5, 6.8, '#7A5A36');
  p.circle(21.4, 18.5, 6, '#9BBE4A');
  p.circle(21.4, 18.5, 5, '#B7D65E');
  p.ellipse(21.4, 18.5, 2, 2.6, '#EFF4D0');
  p.ellipse(21.4, 18.5, 1.1, 1.5, C.white);
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10;
    p.circle(21.4 + Math.cos(a) * 3.4, 18.5 + Math.sin(a) * 3.4, 0.55, '#2F2016');
  }
  p.stroke(21, 14, 21.6, 18, '#D6E89A', 0.3);
  p.stroke(25, 20, 21.8, 21, '#D6E89A', 0.3);
  p.stroke(17.8, 20, 20.6, 21, '#D6E89A', 0.3);
}

function peach(p: ArtCanvas): void {
  p.circle(13, 18, 6.2, '#D96A4A');
  p.circle(19, 18, 6.2, '#D96A4A');
  p.circle(13, 17.7, 5.5, '#F59A6A');
  p.circle(19, 17.7, 5.5, '#F59A6A');
  p.ellipse(16, 19, 5, 5.4, '#F59A6A');
  p.ellipse(20.4, 17.4, 3, 4.4, '#F07A6A');
  p.ellipse(11.4, 14.6, 1.8, 2.4, '#FFD0A8');
  p.stroke(16.4, 12, 16.8, 24, '#D96A4A', 0.5);
  p.stroke(16.4, 10.6, 17.4, 5.6, C.brownDark, 0.7);
  p.leaf(17, 7.2, 23, 3.4, 4, C.green, C.greenLight);
  p.leaf(17, 7.2, 11, 3.6, 3.6, C.greenDark);
}

function plum(p: ArtCanvas): void {
  p.ellipse(16, 19, 6.8, 7.8, C.purpleDark);
  p.ellipse(16, 18.4, 6, 7, '#7A3E8A');
  p.ellipse(16, 17.6, 5, 5.6, '#9B58A8');
  p.ellipse(12.6, 14.4, 1.8, 2.4, C.purpleLight);
  sheen(p, 12, 13, 1.2, 1.6);
  p.stroke(16, 12, 18, 7, C.brownDark, 0.7);
  p.leaf(17, 9, 23, 5, 4, C.green, C.greenLight);
  p.dots([[20, 20], [19, 23], [22, 17]], '#6A3378', 0.8);
}

function longan(p: ArtCanvas): void {
  p.stroke(6, 27, 23, 8, C.brownDark, 0.8);
  p.leaf(20, 10, 27, 4, 4.2, C.green, C.greenLight);
  p.leaf(14, 16, 5, 15, 3.8, C.greenDark);
  const fruit = (x: number, y: number) => {
    p.circle(x, y, 3.6, '#8B5A36');
    p.circle(x - 0.3, y - 0.3, 2.9, '#C99A5E');
    p.ellipse(x - 1, y - 1.3, 1, 0.8, '#E8C88E');
    p.stroke(x + 1, y + 1, x + 2.2, y + 2, '#6E4A2C', 0.4);
  };
  fruit(10, 21);
  fruit(18, 22.5);
  fruit(22, 14.5);
  fruit(13, 12.5);
  p.circle(25, 23, 3.4, '#A67B4C');
  p.circle(25, 23, 2.7, '#F3EAD8');
  p.circle(25, 23, 1.2, '#3B2A20');
}

function lychee(p: ArtCanvas): void {
  p.stroke(16, 6, 18, 13, C.brownDark, 0.8);
  p.stroke(18, 13, 10, 19, C.brownDark, 0.6);
  p.stroke(18, 13, 23, 21, C.brownDark, 0.6);
  p.leaf(16, 8, 9, 5, 4.2, C.green, C.greenLight);
  p.leaf(16, 8, 23, 5, 4.2, C.greenDark, C.greenLight);
  const fruit = (x: number, y: number, r: number) => {
    p.circle(x, y, r, C.redDark);
    p.circle(x - 0.2, y - 0.2, r - 0.8, '#D9433C');
    p.circle(x - 0.5, y - 0.5, r - 1.6, '#F06A5A');
    p.dots([[x - r * 0.5, y - r * 0.2], [x + r * 0.3, y - r * 0.5], [x + r * 0.1, y + r * 0.3], [x - r * 0.3, y + r * 0.5]], '#B5302A', 0.8);
    p.ellipse(x - r * 0.35, y - r * 0.4, 0.9, 0.7, C.redLight);
  };
  fruit(10, 20, 4.8);
  fruit(22, 13, 4.6);
  fruit(23, 22.5, 4.6);
}

function rambutan(p: ArtCanvas): void {
  p.stroke(16, 8, 16, 4, C.brownDark, 0.8);
  p.leaf(16, 6, 24, 3, 4, C.green, C.greenLight);
  const fruit = (x: number, y: number, r: number) => {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + 0.2;
      const x1 = x + Math.cos(a) * (r + 2.2);
      const y1 = y + Math.sin(a) * (r + 2.4);
      p.stroke(x + Math.cos(a) * (r - 1.2), y + Math.sin(a) * (r - 1.2), x1, y1, i % 2 === 0 ? '#D9433C' : '#A92722', 0.5);
      p.circle(x1, y1, 0.7, i % 3 === 0 ? '#E8B45E' : '#8FCF78');
    }
    p.circle(x, y, r, '#A92722');
    p.circle(x - 0.2, y - 0.2, r - 0.7, '#D9433C');
    p.ellipse(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.2, C.redLight);
  };
  fruit(10.4, 20, 4.4);
  fruit(22, 21, 4.4);
  fruit(16, 12, 4.8);
}

function mangosteen(p: ArtCanvas): void {
  p.circle(16, 19, 8.4, '#4E2458');
  p.circle(16, 18.6, 7.7, '#7A3E8A');
  p.circle(15.6, 18, 6.4, '#9350A0');
  p.ellipse(12.4, 14.6, 2, 2.6, C.purpleLight);
  sheen(p, 11.8, 13, 1.2, 1.8);
  p.stroke(16, 10, 16, 5.4, '#6E4A2C', 1);
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
    p.leaf(16, 11, 16 + Math.cos(a) * 5.4, 11 + Math.sin(a) * 2.4, 3.4, C.green, C.greenLight);
  }
  p.circle(16, 11, 1.6, C.greenDark);
}

function durian(p: ArtCanvas): void {
  p.ellipse(16, 19, 8.4, 9.4, '#6E6E2A');
  p.ellipse(16, 18.6, 7.6, 8.6, '#A8A840');
  p.stroke(16, 9.4, 16, 5, C.brownDark, 1.1);
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * 2 * i) / 16;
    const bx = 16 + Math.cos(a) * 7.4;
    const by = 18.6 + Math.sin(a) * 8.2;
    const tx = 16 + Math.cos(a) * 10.6;
    const ty = 18.6 + Math.sin(a) * 11.4;
    p.taper(bx, by, tx, ty, 1.4, 0.2, i % 2 === 0 ? '#C8C45A' : '#8A8A34');
  }
  p.dots([[12, 14], [16, 12.6], [20, 14], [10, 19], [14, 18], [18, 18], [22, 19], [12, 23.4], [16, 24.6], [20, 23.4]], '#D9D478', 1);
  p.dots([[13, 16], [17, 15.6], [20, 20.4], [13, 21], [16, 20.4]], '#8A8A34', 0.9);
  p.ellipse(11.6, 13.6, 1.8, 2.4, '#D9D478');
}

function dragonFruit(p: ArtCanvas): void {
  p.ellipse(16, 18, 7.2, 9, '#8F1F4E');
  p.ellipse(16, 17.6, 6.5, 8.2, '#D93A78');
  p.ellipse(14.4, 13.6, 1.8, 3, '#F06A9A');
  p.leaf(16, 8, 14, 3.4, 3.6, C.green, C.greenLight);
  p.leaf(21, 11, 26, 7, 3.8, C.green, C.greenLight);
  p.leaf(23, 18, 28, 17, 3.4, C.greenDark);
  p.leaf(21, 24, 26, 27, 3.8, C.green, C.greenLight);
  p.leaf(10, 13, 5, 9, 3.8, C.green, C.greenLight);
  p.leaf(9, 20, 3.6, 21, 3.4, C.greenDark);
  p.leaf(11, 25, 6, 28, 3.6, C.green, C.greenLight);
  p.dots([[13, 16], [18, 14], [20, 21], [13, 23], [17, 25]], C.pinkLight, 0.8);
}

function custardApple(p: ArtCanvas): void {
  p.stroke(16, 8, 17, 4, C.brownDark, 0.8);
  const bump = (x: number, y: number, r: number) => {
    p.circle(x, y, r, C.greenDark);
    p.circle(x - 0.2, y - 0.2, r - 0.8, '#6FA85A');
    p.ellipse(x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.2, C.greenLight);
  };
  for (const x of [12.4, 16, 19.6]) bump(x, 12.6, 3);
  for (const x of [9.4, 13.2, 18.8, 22.6]) bump(x, 17.4, 3.2);
  for (const x of [11, 16, 21]) bump(x, 22.2, 3.2);
  for (const x of [13.4, 18.6]) bump(x, 26, 2.6);
  p.leaf(15, 8.6, 21, 6, 3.6, C.green, C.greenLight);
}

function guava(p: ArtCanvas): void {
  p.ellipse(10.6, 18, 6, 7.4, '#7A9A3A');
  p.ellipse(10.6, 17.6, 5.3, 6.7, '#B8CF62');
  p.ellipse(8.6, 14.6, 1.6, 2.6, '#E8F09A');
  p.dots([[7, 21], [11, 23], [13.6, 18], [9, 16]], '#8FA63E', 0.8);
  p.circle(22, 20, 5.8, '#7A9A3A');
  p.circle(22, 20, 5, '#B8CF62');
  p.circle(22, 20, 4.2, '#F2C0A0');
  p.circle(22, 20, 2.6, '#F2A0A0');
  p.dots([[21, 19], [23, 20], [21.6, 22], [22.8, 18.4], [20.4, 20.8]], C.cream, 0.8);
  p.stroke(10, 11, 11, 7, C.brownDark, 0.7);
  p.leaf(11, 8.6, 17, 5, 3.8, C.green, C.greenLight);
}

function persimmon(p: ArtCanvas): void {
  p.ellipse(16, 19.4, 9, 7.6, '#B85C16');
  p.ellipse(16, 18.8, 8.3, 6.9, '#F08A2C');
  p.ellipse(16, 17.6, 6.8, 5, '#FFA23E');
  p.ellipse(11.6, 15, 2, 2, '#FFD27A');
  p.stroke(20, 17, 21, 24, '#D97A1E', 0.4);
  p.stroke(16, 14, 16.4, 26, '#D97A1E', 0.4);
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
    p.leaf(16, 11.6, 16 + Math.cos(a) * 5.4, 11.6 + Math.sin(a) * 2.2, 3.6, C.greenDark, C.green);
  }
  p.circle(16, 11.6, 1.6, C.greenDark);
  p.stroke(16, 11, 16.4, 6, C.brownDark, 0.8);
}

function mulberry(p: ArtCanvas): void {
  p.stroke(16, 6, 16, 11, C.brownDark, 0.8);
  p.leaf(16, 8, 24, 4, 4.4, C.green, C.greenLight);
  p.leaf(16, 8, 8, 5, 4, C.greenDark, C.greenLight);
  const drupe = (x: number, y: number) => {
    p.circle(x, y, 2, '#3F2156');
    p.circle(x - 0.2, y - 0.2, 1.5, '#6B3486');
    p.circle(x - 0.5, y - 0.6, 0.5, C.purpleLight);
  };
  for (let i = 0; i < 9; i++) drupe(12.6 + (i % 3) * 3.4, 12 + i * 1.9);
  for (const [x, y] of [[9.4, 14], [22.6, 14], [9.6, 20], [22.4, 20], [11, 25], [21, 25], [16, 30]] as const) drupe(x, y);
}

function fig(p: ArtCanvas): void {
  p.ellipse(16, 20, 7.2, 7.6, '#5E2F6E');
  p.taper(16, 13, 17, 6, 3.2, 1.4, '#5E2F6E');
  p.ellipse(16, 19.6, 6.4, 6.8, '#8C4E9C');
  p.taper(16, 13, 16.8, 7, 2.4, 0.9, '#8C4E9C');
  p.ellipse(12.6, 15.4, 1.8, 2.6, C.purpleLight);
  p.stroke(11, 20, 13, 24, '#E8B45E', 0.5);
  p.stroke(16, 21, 18, 25, '#E8B45E', 0.5);
  p.stroke(21, 19, 20, 23, '#E8B45E', 0.4);
  p.stroke(17, 6.6, 19, 4, C.brownDark, 0.8);
  p.leaf(18, 5.6, 25, 3, 4, C.green, C.greenLight);
}

function cantaloupe(p: ArtCanvas): void {
  p.circle(12.4, 19, 7.2, '#8A8A4A');
  p.circle(12.4, 18.6, 6.5, '#C8C88A');
  p.stroke(8, 14, 17, 15, '#EFEFC8', 0.45);
  p.stroke(7, 19, 18, 20, '#EFEFC8', 0.45);
  p.stroke(10, 12.6, 11, 25, '#EFEFC8', 0.45);
  p.stroke(15, 13, 15.6, 24, '#EFEFC8', 0.45);
  p.stroke(8.4, 17, 17, 22, '#EFEFC8', 0.4);
  p.stroke(12, 11, 12.6, 6, C.brownDark, 0.7);
  p.poly([[22, 14], [29, 25], [16, 26]], C.green);
  p.poly([[22.6, 16.6], [27, 24.4], [17.8, 25]], '#F5A23E');
  p.dots([[21.6, 21], [23, 23], [20, 23.6]], '#D97A1E', 0.8);
}

export const MORE_FRUIT_ARTS: FoodArtDef[] = [
  { id: 'grape', name: 'Nho', category: 'fruit', aliases: ['nho tím', 'nho xanh', 'grape', 'grapes'], draw: grape },
  { id: 'apple', name: 'Táo', category: 'fruit', aliases: ['táo tây', 'apple', 'quả táo'], draw: apple },
  { id: 'pear', name: 'Lê', category: 'fruit', aliases: ['quả lê', 'pear'], draw: pear },
  { id: 'strawberry', name: 'Dâu tây', category: 'fruit', aliases: ['dau tay', 'strawberry'], draw: strawberry },
  { id: 'blueberry', name: 'Việt quất', category: 'fruit', aliases: ['viet quat', 'blueberry', 'blueberries'], draw: blueberry },
  { id: 'kiwi', name: 'Kiwi', category: 'fruit', aliases: ['quả kiwi', 'trái kiwi', 'kiwifruit'], draw: kiwi },
  { id: 'peach', name: 'Đào', category: 'fruit', aliases: ['dao', 'quả đào', 'peach'], draw: peach },
  { id: 'plum', name: 'Mận', category: 'fruit', aliases: ['man', 'quả mận', 'mận đỏ', 'plum'], draw: plum },
  { id: 'longan', name: 'Nhãn', category: 'fruit', aliases: ['nhan', 'quả nhãn', 'longan'], draw: longan },
  { id: 'lychee', name: 'Vải', category: 'fruit', aliases: ['vai', 'vải thiều', 'quả vải', 'lychee', 'litchi'], draw: lychee },
  { id: 'rambutan', name: 'Chôm chôm', category: 'fruit', aliases: ['chom chom', 'rambutan'], draw: rambutan },
  { id: 'mangosteen', name: 'Măng cụt', category: 'fruit', aliases: ['mang cut', 'mangosteen'], draw: mangosteen },
  { id: 'durian', name: 'Sầu riêng', category: 'fruit', aliases: ['sau rieng', 'durian'], draw: durian },
  { id: 'dragon_fruit', name: 'Thanh long', category: 'fruit', aliases: ['thanh long', 'dragon fruit', 'pitaya'], draw: dragonFruit },
  { id: 'custard_apple', name: 'Mãng cầu', category: 'fruit', aliases: ['mang cau', 'mãng cầu ta', 'quả na', 'custard apple', 'sugar apple'], draw: custardApple },
  { id: 'guava', name: 'Ổi', category: 'fruit', aliases: ['oi', 'quả ổi', 'ổi xanh', 'guava'], draw: guava },
  { id: 'persimmon', name: 'Hồng', category: 'fruit', aliases: ['hong', 'quả hồng', 'hồng giòn', 'persimmon'], draw: persimmon },
  { id: 'mulberry', name: 'Dâu tằm', category: 'fruit', aliases: ['dau tam', 'quả dâu tằm', 'mulberry'], draw: mulberry },
  { id: 'fig', name: 'Sung', category: 'fruit', aliases: ['qua sung', 'quả sung', 'fig'], draw: fig },
  { id: 'cantaloupe', name: 'Dưa lưới', category: 'fruit', aliases: ['dua luoi', 'dưa vàng', 'dua vang', 'cantaloupe', 'melon'], draw: cantaloupe },
];
