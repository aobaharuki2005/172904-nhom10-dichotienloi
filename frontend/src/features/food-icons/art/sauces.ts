import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, sheen } from './shared';

function salt(p: ArtCanvas): void {
  p.poly([[6, 17], [26, 17], [23, 26], [9, 26]], '#D9E4E8');
  p.ellipse(16, 17, 10, 3, '#5A9BC4');
  p.ellipse(16, 16.8, 9.2, 2.2, C.bluePale);
  p.ellipse(16, 15, 7, 4, C.white);
  p.ellipse(15, 14, 5, 2.8, '#FFFDF2');
  p.dots([[12, 14], [15, 12], [18, 14], [14, 16], [19, 16]], C.bluePale, 1);
  p.taper(22, 15, 26, 10, 1.2, 0.8, C.tan);
  p.ellipse(26, 9, 1.8, 1.2, C.tan);
}

function sugar(p: ArtCanvas): void {
  const cube = (x: number, y: number, s: number) => {
    p.poly([[x, y], [x + s / 2, y - s / 3], [x + s, y], [x + s / 2, y + s / 3]], C.white);
    p.poly([[x, y], [x + s / 2, y + s / 3], [x + s / 2, y + s], [x, y + s * 0.66]], '#F1E9D8');
    p.poly([[x + s, y], [x + s / 2, y + s / 3], [x + s / 2, y + s], [x + s, y + s * 0.66]], '#E3D8C2');
  };
  cube(6, 17, 9);
  cube(17, 19, 8);
  p.ellipse(24, 24, 5, 2.5, C.creamDark);
  p.ellipse(24, 23.5, 4.5, 2, '#F1D7A0');
  p.dots([[22, 23], [25, 22], [26, 24]], C.white, 1);
}

function fishSauce(p: ArtCanvas): void {
  p.poly([[11, 12], [21, 12], [23, 26], [9, 26]], '#C98A3E');
  p.poly([[12, 13], [20, 13], [21.5, 25], [10.5, 25]], '#E8B45E');
  p.rect(13, 7, 6, 6, '#C98A3E');
  p.rect(14, 7, 4, 6, '#E8B45E');
  p.rect(13, 4, 6, 3, C.redDark);
  p.rect(13, 4, 6, 1, C.red);
  p.rect(10, 17, 12, 5, C.cream);
  p.rect(10, 17, 12, 1, C.creamDark);
  p.ellipse(15.5, 19.5, 3, 1.2, C.red);
  p.poly([[18.5, 19.5], [21, 18], [21, 21]], C.red);
  p.circle(14, 19.2, 0.5, C.white);
  p.rect(11, 14, 1, 9, '#F7D892');
}

function soySauce(p: ArtCanvas): void {
  p.poly([[11, 12], [21, 12], [23, 26], [9, 26]], '#2F1D14');
  p.poly([[12, 13], [20, 13], [21.5, 25], [10.5, 25]], '#5D3A22');
  p.rect(13, 7, 6, 6, '#2F1D14');
  p.rect(14, 7, 4, 6, '#5D3A22');
  p.rect(13, 4, 6, 3, C.redDark);
  p.rect(13, 4, 6, 1, C.red);
  p.rect(10, 17, 12, 5, '#F6E9CB');
  p.rect(10, 17, 12, 1, C.creamDark);
  p.circle(14, 19.5, 0.9, C.brownDark);
  p.circle(17, 19.5, 0.9, C.brownDark);
  p.circle(15.5, 21, 0.9, C.brownDark);
  p.rect(11, 14, 1, 9, '#8A6547');
}

function cookingOil(p: ArtCanvas): void {
  p.poly([[10, 11], [22, 11], [23, 27], [9, 27]], '#D9E4E8');
  p.poly([[11, 15], [21, 15], [22, 26], [10, 26]], '#F2C13C');
  p.rect(12, 7, 8, 5, '#D9E4E8');
  p.rect(13, 7, 6, 5, '#F2C13C');
  p.rect(12, 4, 8, 3, C.yellowDark);
  p.rect(12, 4, 8, 1, C.yellow);
  p.stroke(22, 12, 25, 15, C.bluePale, 1.2);
  p.stroke(25, 15, 25, 20, C.bluePale, 1.2);
  p.rect(10, 18, 12, 5, C.greenDark);
  p.rect(10, 18, 12, 1, C.green);
  p.circle(16, 20.5, 1.4, C.yellow);
  p.dots([[16, 18], [14, 20], [18, 20]], C.yellowLight, 1);
  p.rect(11, 12, 1, 3, C.white);
}

function sesameOil(p: ArtCanvas): void {
  p.poly([[11, 14], [21, 14], [22, 26], [10, 26]], '#3F271B');
  p.poly([[12, 15], [20, 15], [21, 25], [11, 25]], '#8C4A1F');
  p.rect(13, 9, 6, 5, '#3F271B');
  p.rect(14, 9, 4, 5, '#8C4A1F');
  p.rect(13, 6, 6, 3, C.yellowDark);
  p.rect(13, 6, 6, 1, C.yellow);
  p.rect(11, 18, 10, 4, C.cream);
  p.dots([[13, 20], [15, 20], [17, 20], [19, 20]], C.brownDark, 1);
  p.rect(11, 15, 1, 8, '#B88458');
}

function seasoning(p: ArtCanvas): void {
  p.poly([[10, 13], [22, 13], [23, 27], [9, 27]], '#D9E4E8');
  p.poly([[11, 17], [21, 17], [22, 26], [10, 26]], '#E8A62E');
  p.ellipse(16, 13, 6.5, 2, C.redDark);
  p.ellipse(16, 12.6, 6, 1.6, C.red);
  p.rect(10, 17, 12, 4, C.cream);
  p.rect(10, 17, 12, 1, C.creamDark);
  p.circle(16, 19, 1.2, C.orange);
  p.leaf(16, 18, 18, 16, 1.4, C.green);
  p.dots([[12, 22], [15, 24], [18, 22], [20, 24], [13, 25]], C.orangeDark, 1);
}

function msg(p: ArtCanvas): void {
  p.poly([[11, 12], [21, 12], [22, 26], [10, 26]], '#D9D2BE');
  p.poly([[12, 13], [20, 13], [21, 25], [11, 25]], C.white);
  p.ellipse(16, 12, 5.5, 2.2, C.red);
  p.ellipse(16, 11.6, 5, 1.6, C.redDark);
  p.dots([[14, 11.5], [16, 11], [18, 11.5]], C.white, 1);
  p.rect(10, 17, 12, 4, '#F1D7A0');
  p.dots([[13, 19], [16, 19], [19, 19]], C.red, 1);
  p.dots([[8, 27], [9, 28], [23, 27], [24, 28]], C.white, 1);
}

function blackPepper(p: ArtCanvas): void {
  p.stroke(9, 16, 23, 9, C.stemDark, 0.6);
  p.leaf(9, 16, 5, 12, 3, C.green, C.greenLight);
  p.leaf(17, 12, 21, 8, 3, C.greenDark);
  for (const [x, y] of [[11, 14], [14, 12], [17, 11], [20, 10]] as const) {
    p.circle(x, y, 1.1, '#5D3A22');
    p.circle(x - 0.3, y - 0.3, 0.4, C.brownLight);
  }
  p.ellipse(16, 22, 10, 4.5, '#2F1D14');
  for (let y = 18; y <= 25; y += 2) {
    for (let x = 8; x <= 24; x += 2) {
      const dx = (x - 16) / 10;
      const dy = (y - 22) / 4.5;
      if (dx * dx + dy * dy < 1) {
        p.circle(x, y, 1.1, (x + y) % 3 === 0 ? '#5D3A22' : '#3F2A1E');
        p.rect(x - 0.5, y - 0.5, 1, 1, '#7A4E2E');
      }
    }
  }
}

function ketchup(p: ArtCanvas): void {
  p.poly([[11, 12], [21, 12], [22, 26], [10, 26]], '#B52A22');
  p.poly([[12, 13], [20, 13], [21, 25], [11, 25]], C.red);
  p.poly([[12, 12], [20, 12], [18, 8], [14, 8]], '#B52A22');
  p.rect(14, 6, 4, 3, C.greenDark);
  p.rect(14, 6, 4, 1, C.green);
  p.rect(10, 17, 12, 5, C.cream);
  p.rect(10, 17, 12, 1, C.creamDark);
  p.circle(16, 19.5, 1.8, C.red);
  p.leaf(16, 17.8, 18.5, 16, 1.4, C.green);
  p.rect(11, 13, 1, 9, C.redLight);
}

function chiliSauce(p: ArtCanvas): void {
  p.poly([[8, 14], [24, 14], [23, 27], [9, 27]], '#D9E4E8');
  p.poly([[9, 17], [23, 17], [22, 26], [10, 26]], '#C92A20');
  p.ellipse(16, 14, 8, 2.2, '#A9761A');
  p.ellipse(16, 13.6, 7.4, 1.8, C.yellow);
  p.rect(10, 18, 12, 4, C.cream);
  p.rect(10, 18, 12, 1, C.creamDark);
  p.taper(14, 20.5, 18, 19, 1.2, 0.6, C.red);
  p.stroke(18, 19, 19, 17.5, C.greenDark, 0.4);
  p.rect(11, 18, 1, 6, C.redLight);
}

function mayonnaise(p: ArtCanvas): void {
  p.poly([[11, 12], [21, 12], [22, 27], [10, 27]], '#E3D8C2');
  p.poly([[12, 13], [20, 13], [21, 26], [11, 26]], C.white);
  p.poly([[12, 12], [20, 12], [18, 8], [14, 8]], '#E3D8C2');
  p.rect(14, 6, 4, 3, C.blueDark);
  p.rect(14, 6, 4, 1, C.blue);
  p.rect(10, 18, 12, 5, C.bluePale);
  p.circle(16, 20.5, 1.7, C.yellow);
  p.ellipse(16, 20.5, 1, 1.2, C.orange);
  p.stroke(10, 23, 22, 23, C.blue, 0.4);
  p.rect(11, 13, 1, 9, C.creamDark);
}

export const SAUCE_ARTS: FoodArtDef[] = [
  { id: 'salt', name: 'Muối', category: 'sauce', aliases: ['muối ăn', 'salt'], draw: salt },
  { id: 'sugar', name: 'Đường', category: 'sauce', aliases: ['đường trắng', 'sugar'], draw: sugar },
  { id: 'fish_sauce', name: 'Nước mắm', category: 'sauce', aliases: ['mắm', 'fish sauce'], draw: fishSauce },
  { id: 'soy_sauce', name: 'Nước tương', category: 'sauce', aliases: ['xì dầu', 'nước tàu', 'soy sauce'], draw: soySauce },
  { id: 'cooking_oil', name: 'Dầu ăn', category: 'sauce', aliases: ['dầu thực vật', 'cooking oil', 'vegetable oil'], draw: cookingOil },
  { id: 'sesame_oil', name: 'Dầu mè', category: 'sauce', aliases: ['dầu vừng', 'sesame oil'], draw: sesameOil },
  { id: 'seasoning', name: 'Hạt nêm', category: 'sauce', aliases: ['bột nêm', 'seasoning powder'], draw: seasoning },
  { id: 'msg', name: 'Bột ngọt', category: 'sauce', aliases: ['mì chính', 'bột ngọt umami', 'msg'], draw: msg },
  { id: 'black_pepper', name: 'Tiêu', category: 'sauce', aliases: ['hạt tiêu', 'tiêu đen', 'hồ tiêu', 'pepper', 'black pepper'], draw: blackPepper },
  { id: 'ketchup', name: 'Tương cà', category: 'sauce', aliases: ['sốt cà chua', 'ketchup'], draw: ketchup },
  { id: 'chili_sauce', name: 'Tương ớt', category: 'sauce', aliases: ['sốt ớt', 'chili sauce'], draw: chiliSauce },
  { id: 'mayonnaise', name: 'Sốt mayonnaise', category: 'sauce', aliases: ['mayonnaise', 'mayo', 'sốt mai-o'], draw: mayonnaise },
];
