import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, sheen } from './shared';

function milk(p: ArtCanvas): void {
  p.poly([[8, 12], [24, 12], [24, 27], [8, 27]], '#D9E4E8');
  p.poly([[9, 13], [23, 13], [23, 26], [9, 26]], '#F8FAFB');
  p.poly([[8, 12], [12, 6], [20, 6], [24, 12]], '#F8FAFB');
  p.poly([[8, 12], [12, 6], [16, 6], [12, 12]], '#E7EEF2');
  p.poly([[12, 6], [20, 6], [18, 3], [14, 3]], '#D9E4E8');
  p.rect(14, 2, 4, 2, C.blue);
  p.rect(8, 18, 16, 4, '#5CA6D6');
  p.rect(8, 18, 16, 1, C.blue);
  p.circle(16, 20.5, 1.7, C.white);
  p.poly([[16, 23], [14.8, 20.5], [17.2, 20.5]], C.white);
  p.rect(10, 24, 12, 1, '#C9D8DF');
  sheen(p, 10, 14, 1, 8);
}

function yogurt(p: ArtCanvas): void {
  p.poly([[9, 13], [23, 13], [21, 27], [11, 27]], '#C9D8DF');
  p.poly([[10, 14], [22, 14], [20.5, 26], [11.5, 26]], '#F7FAFA');
  p.poly([[9.5, 17], [22.5, 17], [22, 21], [10, 21]], '#5CA6D6');
  p.ellipse(16, 13, 7.5, 2.5, C.blueDark);
  p.ellipse(16, 12.6, 7, 2, C.bluePale);
  p.poly([[20, 11], [26, 8], [26, 11], [21, 13]], '#D9EEF7');
  p.circle(16, 19, 1.4, C.red);
  p.leaf(16, 17.8, 18.5, 16, 1.8, C.green);
  sheen(p, 11, 15, 1, 7);
}

function cheese(p: ArtCanvas): void {
  p.poly([[20, 9], [27, 12], [22, 16]], '#FBE39A');
  p.poly([[6, 18], [16, 9], [27, 15], [17, 24]], '#F6C94B');
  p.poly([[6, 18], [17, 24], [17, 27], [6, 21]], '#E0A92C');
  p.poly([[17, 24], [27, 15], [27, 19], [17, 27]], '#C48C1E');
  p.circle(12, 16, 1.6, '#D9A522');
  p.circle(20, 17, 1.2, '#D9A522');
  p.circle(14, 21, 1, '#D9A522');
  p.circle(22, 21, 1.5, '#D9A522');
  p.ellipse(12, 13, 2, 1, C.yellowLight);
  p.stroke(7, 19, 15, 23, '#FBE39A', 0.4);
}

export const DAIRY_ARTS: FoodArtDef[] = [
  { id: 'milk', name: 'Sữa tươi', category: 'dairy', aliases: ['sữa', 'sữa bò', 'fresh milk', 'milk'], draw: milk },
  { id: 'yogurt', name: 'Sữa chua', category: 'dairy', aliases: ['da ua', 'yogurt', 'yoghurt'], draw: yogurt },
  { id: 'cheese', name: 'Phô mai', category: 'dairy', aliases: ['pho mai', 'cheese'], draw: cheese },
];
