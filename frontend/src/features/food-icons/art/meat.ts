import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, sheen } from './shared';

function pork(p: ArtCanvas): void {
  p.poly([[6, 12], [15, 8], [26, 11], [25, 14], [15, 12], [7, 15]], C.pinkLight);
  p.ellipse(16, 18, 9, 7.5, '#C76A70');
  p.ellipse(16, 17.5, 8.5, 7, '#E88E8B');
  p.ellipse(12, 14, 2.6, 1.5, '#F7C7BF');
  sheen(p, 11, 13, 2, 1);
  p.stroke(10, 17, 16, 19.5, C.pinkLight, 0.5);
  p.stroke(14, 21, 20, 18, C.pinkLight, 0.5);
  p.stroke(19, 21, 23, 19, C.pinkLight, 0.4);
  p.dots([[21, 22], [12, 21]], '#C76A70', 1);
}

function porkBelly(p: ArtCanvas): void {
  p.poly([[5, 12], [27, 15], [26, 26], [4, 23]], '#D96F6F');
  p.poly([[5, 12], [27, 15], [27, 18], [5, 15]], '#F9E7DD');
  p.poly([[5, 15], [27, 18], [27, 20], [5, 17]], '#E88E8B');
  p.poly([[5, 17], [27, 20], [26, 22], [5, 19]], '#F9E7DD');
  p.poly([[5, 19], [26, 22], [26, 26], [4, 23]], '#D96F6F');
  p.poly([[4, 23], [5, 12], [6.5, 12], [6, 23]], '#F2C7B6');
  p.stroke(8, 14, 24, 17, '#FFF3EC', 0.5);
  p.stroke(7, 21, 23, 24, '#B8535C', 0.5);
  p.dots([[10, 18], [17, 21], [21, 18]], '#B8535C', 1);
}

function ribs(p: ArtCanvas): void {
  p.poly([[5, 10], [25, 13], [27, 19], [24, 23], [9, 22], [5, 17]], '#D97C72');
  p.ellipse(16, 17, 9, 6, '#E0887C');
  for (let i = 0; i < 4; i++) {
    p.taper(9 + i * 4, 11 + i * 0.4, 10 + i * 4, 24 - i * 0.5, 1.1, 1.3, C.cream);
    p.circle(10 + i * 4, 25 - i * 0.5, 1.5, C.cream);
    p.circle(10.5 + i * 4, 25 - i * 0.5, 0.6, C.creamDark);
    p.stroke(9 + i * 4, 12, 10 + i * 4, 21, '#B8535C', 0.35);
  }
  p.stroke(7, 14, 24, 17, '#F7C7BF', 0.5);
  p.dots([[14, 14], [20, 16], [12, 19]], '#C96A64', 1);
}

function beef(p: ArtCanvas): void {
  p.poly([[5, 14], [13, 9], [26, 12], [27, 20], [22, 26], [8, 24], [4, 19]], '#7A242C');
  p.ellipse(16, 18, 9, 7, '#B83A3E');
  p.stroke(6, 13, 26, 17, '#F2D7CB', 0.9);
  p.stroke(10, 15, 15, 20, '#F2D7CB', 0.5);
  p.stroke(15, 21, 21, 15, '#F2D7CB', 0.5);
  p.stroke(18, 22, 23, 19, '#F2D7CB', 0.45);
  p.ellipse(11, 14, 2, 1.2, '#D96A6A');
  p.dots([[13, 18], [19, 20], [22, 16]], '#8F2C32', 1);
}

function chicken(p: ArtCanvas): void {
  p.ellipse(14, 15, 6.5, 6, '#C97F78');
  p.ellipse(13.5, 14.5, 5.8, 5.2, '#F0B1A6');
  p.ellipse(11.5, 12.5, 2, 1.2, '#FBD9D2');
  p.dots([[10, 16], [15, 18], [17, 13], [12, 12]], '#D98D86', 1);
  p.taper(18, 19, 25, 26, 1.8, 1.4, C.cream);
  p.circle(25.5, 26.5, 2.2, C.cream);
  p.circle(26.2, 27, 0.9, C.creamDark);
  p.stroke(17, 18, 23, 24, C.creamDark, 0.4);
}

function duck(p: ArtCanvas): void {
  p.poly([[6, 12], [26, 10], [27, 22], [8, 25]], '#B5484E');
  p.poly([[6, 12], [26, 10], [26, 15], [6, 17]], '#E7B06A');
  p.poly([[6, 17], [26, 15], [26, 18], [6, 20]], '#F7E7D2');
  p.stroke(10, 13, 13, 15, '#C98A3E', 0.5);
  p.stroke(15, 12, 18, 14, '#C98A3E', 0.5);
  p.stroke(20, 11, 23, 13, '#C98A3E', 0.5);
  p.ellipse(14, 21, 3, 1.5, '#D96A6A');
  p.stroke(8, 22, 22, 19, '#F7C7BF', 0.45);
}

function sausage(p: ArtCanvas): void {
  p.taper(8, 21, 18, 11, 3.2, 2.8, '#C9564E');
  p.taper(8, 20, 17, 10.5, 2.4, 2.1, '#E9796B');
  p.taper(13, 24, 23, 13, 3.3, 2.9, '#C9564E');
  p.taper(13, 23, 22, 12.5, 2.5, 2.2, '#E9796B');
  p.circle(7, 22, 1.4, C.cream);
  p.circle(24, 12, 1.4, C.cream);
  p.stroke(10, 21, 16, 15, '#F7A79A', 0.5);
  p.stroke(15, 23, 21, 17, '#F7A79A', 0.5);
  p.dots([[12, 17], [18, 19], [16, 14], [21, 21]], C.greenLight, 1);
}

function ham(p: ArtCanvas): void {
  p.ellipse(16, 20, 9, 6, '#D97A7C');
  p.ellipse(16, 19, 8.6, 5.6, '#F09A9B');
  p.ellipse(16, 15, 8, 5, '#D97A7C');
  p.ellipse(16, 14, 7.6, 4.6, '#F4AAAA');
  p.stroke(9, 18, 22, 14, '#FBE3D6', 0.5);
  p.stroke(10, 21, 20, 17, '#FBE3D6', 0.5);
  p.stroke(8, 20, 24, 20, '#FBE9DF', 0.6);
  p.circle(19, 19, 1.2, '#C76A70');
  p.ellipse(12, 12, 2, 1.2, '#FFD3CE');
}

function mincedMeat(p: ArtCanvas): void {
  p.ellipse(16, 21, 10, 5.5, '#C9565E');
  p.ellipse(16, 19, 8.5, 5, '#D96B6B');
  p.ellipse(16, 17, 6.5, 4, '#E37B7B');
  const bits: [number, number, string][] = [
    [8, 20, '#C9565E'], [11, 18, '#E88E8B'], [13, 21, '#F7C7BF'], [16, 18, '#D96B6B'],
    [19, 20, '#E88E8B'], [22, 19, '#C9565E'], [14, 16, '#F7C7BF'], [18, 16, '#E88E8B'],
    [21, 22, '#D96B6B'], [10, 22, '#F7C7BF'], [24, 21, '#C9565E'], [16, 22, '#E88E8B'],
    [12, 16, '#D96B6B'], [20, 17, '#F7C7BF'], [23, 17, '#E88E8B'],
  ];
  for (const [x, y, color] of bits) p.circle(x, y, 1.2, color);
  p.dots([[9, 19], [15, 20], [20, 18], [17, 23]], C.cream, 1);
}

function chickenEgg(p: ArtCanvas): void {
  p.ellipse(16, 18, 7, 8.8, '#C28B55');
  p.ellipse(16, 17.5, 6.6, 8.4, '#E3B27C');
  p.ellipse(13, 13, 2, 1.4, '#FCD9A6');
  sheen(p, 12, 12, 2, 1);
  p.dots([[18, 20], [12, 19], [20, 14], [15, 23]], '#D6A36B', 1);
}

function duckEgg(p: ArtCanvas): void {
  p.ellipse(16, 18, 7.2, 9, '#7A9C90');
  p.ellipse(16, 17.5, 6.8, 8.6, '#B9D6C8');
  p.ellipse(13, 13, 2, 1.4, C.white);
  p.dots([[18, 20], [12, 18], [20, 14], [14, 23], [17, 12]], '#8FB5A8', 1);
}

function quailEgg(p: ArtCanvas): void {
  p.ellipse(12, 20, 4.6, 5.4, '#C9B893');
  p.ellipse(12, 19.5, 4.2, 5, '#F0E4C8');
  p.ellipse(21, 19, 4.2, 5, '#F0E4C8');
  p.ellipse(17, 13, 3.8, 4.4, '#F0E4C8');
  p.ellipse(11, 17, 1.4, 1, C.white);
  p.ellipse(20, 16.5, 1.2, 0.9, C.white);
  p.ellipse(16, 11.5, 1.2, 0.9, C.white);
  p.dots([[10, 21], [13, 18], [19, 21], [23, 18], [17, 14], [15, 11]], '#8B5E3C', 1);
}

export const MEAT_ARTS: FoodArtDef[] = [
  { id: 'pork', name: 'Thịt heo', category: 'meat', aliases: ['thịt lợn', 'thịt nạc', 'pork'], draw: pork },
  { id: 'pork_belly', name: 'Thịt ba chỉ', category: 'meat', aliases: ['ba chỉ', 'ba rọi', 'thịt ba rọi', 'pork belly'], draw: porkBelly },
  { id: 'ribs', name: 'Sườn heo', category: 'meat', aliases: ['sườn non', 'sườn', 'spare ribs', 'ribs'], draw: ribs },
  { id: 'beef', name: 'Thịt bò', category: 'meat', aliases: ['bò', 'beef'], draw: beef },
  { id: 'chicken', name: 'Thịt gà', category: 'meat', aliases: ['gà', 'chicken'], draw: chicken },
  { id: 'duck', name: 'Thịt vịt', category: 'meat', aliases: ['vịt', 'duck'], draw: duck },
  { id: 'sausage', name: 'Xúc xích', category: 'meat', aliases: ['sausage'], draw: sausage },
  { id: 'ham', name: 'Giăm bông', category: 'meat', aliases: ['jambon', 'ham'], draw: ham },
  { id: 'minced_meat', name: 'Thịt xay', category: 'meat', aliases: ['thịt bằm', 'thịt heo xay', 'minced meat', 'ground meat'], draw: mincedMeat },
  { id: 'chicken_egg', name: 'Trứng gà', category: 'meat', aliases: ['trứng', 'egg', 'eggs'], draw: chickenEgg },
  { id: 'duck_egg', name: 'Trứng vịt', category: 'meat', aliases: ['duck egg'], draw: duckEgg },
  { id: 'quail_egg', name: 'Trứng cút', category: 'meat', aliases: ['quail egg'], draw: quailEgg },
];
