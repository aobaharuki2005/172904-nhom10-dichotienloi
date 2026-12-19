import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, speckle } from './shared';

function instantNoodles(p: ArtCanvas): void {
  p.poly([[7, 8], [25, 8], [25, 27], [7, 27]], '#A92722');
  p.poly([[8, 9], [24, 9], [24, 26], [8, 26]], '#E8643A');
  for (let i = 0; i < 6; i++) {
    p.rect(7.4 + i * 3.2, 6.6, 2.2, 1.6, i % 2 === 0 ? '#F5C842' : '#C9352A');
    p.rect(7.4 + i * 3.2, 26.8, 2.2, 1.6, i % 2 === 0 ? '#F5C842' : '#C9352A');
  }
  p.ellipse(16, 15, 6.2, 4.6, '#D9A24A');
  p.ellipse(16, 14.6, 5.4, 3.8, '#F5D48A');
  for (let i = 0; i < 4; i++) p.stroke(11.6, 12.6 + i * 1.5, 20.4, 13 + (i % 2) * 1.4, '#D9A24A', 0.45);
  p.rect(8, 20.2, 16, 4.4, '#C9352A');
  p.rect(8, 20.2, 16, 1.2, '#F07A4A');
  p.rect(11, 22, 10, 1.4, '#FFF2C8');
  p.rect(9, 9.4, 1.2, 16, '#F08A2C');
}

function ricePaper(p: ArtCanvas): void {
  p.circle(16, 21, 9.6, '#B8C8C2');
  p.circle(16, 20.4, 9.6, '#D6E2DC');
  p.circle(16, 18.6, 9.4, '#A8BAB4');
  p.circle(16, 18, 9, '#F6F8F4');
  p.ellipse(14.4, 16, 1.2, 4, '#FFFFFF');
  speckle(p, [[10, 14], [14, 12], [18, 13], [21, 16], [12, 19], [16, 20], [19, 22], [12, 23], [9, 19], [20, 12]], '#D6E0DA', 0.9);
  p.stroke(8.4, 22, 23.6, 22, '#D6E0DA', 0.4);
}

function steamedBun(p: ArtCanvas): void {
  p.ellipse(16, 22, 10, 4, '#D6C29C');
  p.circle(16, 18.4, 9.4, '#D6C29C');
  p.circle(16, 17.8, 8.8, '#F6F0E4');
  p.circle(16, 16.4, 8, '#FFFDF6');
  p.ellipse(12.4, 13.4, 2.2, 1.6, C.white);
  p.stroke(16, 10.4, 16, 16.6, '#D6C29C', 0.5);
  for (let i = 1; i <= 5; i++) {
    const a = Math.PI + (Math.PI * i) / 6;
    p.stroke(16 + Math.cos(a) * 2, 12.6 + Math.sin(a) * 1, 16 + Math.cos(a) * 6.8, 15 + Math.sin(a) * 5, '#D6C29C', 0.4);
  }
  p.circle(16, 10.4, 1.2, '#E6D8C0');
  p.stroke(15, 20, 17.4, 20.6, '#E6D8C0', 0.4);
}

function stickyRice(p: ArtCanvas): void {
  p.poly([[4, 21], [16, 25], [28, 21], [16, 17]], '#3F8F55');
  p.poly([[6, 21], [16, 24], [26, 21], [16, 18.4]], C.green);
  p.ellipse(16, 18.6, 8.8, 6.4, '#B88322');
  p.ellipse(16, 17.6, 8.4, 6, '#E8B83A');
  p.ellipse(16, 16.4, 7.2, 4.8, '#F8D86A');
  p.ellipse(13.4, 14.6, 2.4, 1.4, '#FFE89B');
  speckle(p, [[9, 18.4], [11, 21], [14, 22.4], [17, 21.6], [20, 21.6], [22.6, 18.6], [20.6, 15.6], [14.4, 13.4], [18, 13]], '#FFE89B', 0.9);
  speckle(p, [[10, 16.6], [13, 19.6], [16, 19], [19, 17.4], [21, 20], [16, 15.6]], '#C99A2A', 0.8);
  p.rect(13, 11.4, 6, 2, '#5E9E52');
  p.rect(13, 11.4, 6, 0.8, C.greenLight);
}

function brownRice(p: ArtCanvas): void {
  p.poly([[8, 10], [24, 10], [26, 13], [9.6, 13]], '#D6C29C');
  p.poly([[9.4, 11.4], [23.4, 11.4], [24.4, 13], [9.8, 13]], '#F3EAD8');
  p.poly([[9, 13], [24, 13], [22.4, 27], [10.6, 27]], '#F3EAD8');
  p.poly([[9, 13], [12, 13], [12.6, 27], [10.6, 27]], '#D6C29C');
  p.rect(12, 16, 10, 6, '#8B5A36');
  p.rect(12, 16, 10, 1.2, '#B5844E');
  p.ellipse(17, 19.4, 3, 1.6, '#E6BC82');
  p.dots([[15.6, 19], [17, 19.8], [18.4, 18.8]], '#8B5A36', 0.8);
  p.stroke(9.4, 12.2, 24, 12.2, '#B5844E', 0.5);
  p.stroke(11, 25, 21.6, 25, '#D6C29C', 0.4);
}

function oats(p: ArtCanvas): void {
  p.taper(19, 16, 29, 8, 1, 0.8, '#8B5A36');
  p.ellipse(28.6, 7.4, 2.2, 1.4, '#C98A3E');
  p.ellipse(16, 16.4, 9.4, 4.6, '#B58A4E');
  p.ellipse(16, 15.8, 8.8, 4, '#E8D2A8');
  p.ellipse(16, 15.2, 8, 3.2, '#F6E6C4');
  speckle(p, [[10, 15], [12.4, 13.6], [15, 13.2], [17.6, 13.4], [20.4, 14.4], [22, 16], [12, 16.8], [15.4, 16.6], [18.6, 16], [20.6, 12.8]], '#D9B888', 1.2);
  speckle(p, [[11.4, 14.4], [13.8, 15], [16.4, 14.4], [19, 15.6], [21.4, 15.2], [14.6, 17.2]], '#FFF6E4', 0.9);
  p.poly([[5, 17.6], [27, 17.6], [23, 26.6], [9, 26.6]], '#4E8FB8');
  p.ellipse(16, 17.6, 11, 3, '#8CC9E8');
  p.ellipse(16, 17.2, 10.2, 2.2, '#D9EEF7');
  p.rect(7.6, 21, 16.8, 1.2, '#8CC9E8');
  p.rect(13, 24, 6, 1.2, '#8CC9E8');
}

function riceFlour(p: ArtCanvas): void {
  p.poly([[8, 9], [24, 9], [23, 27], [9, 27]], '#E6E1D2');
  p.poly([[8, 9], [12, 9], [12.4, 27], [9, 27]], '#FFFDF6');
  p.poly([[12, 9], [24, 9], [23, 27], [12.4, 27]], '#F8F4E8');
  p.poly([[8, 9], [10, 6], [22, 6], [24, 9]], '#FFFDF6');
  p.poly([[10, 6], [12, 6], [12, 9], [10, 9]], '#D6D0C0');
  p.rect(12, 15, 10, 6, '#5CA6D6');
  p.rect(12, 15, 10, 1.2, '#8CC9E8');
  p.ellipse(17, 18, 3, 1.8, '#FFFDF6');
  speckle(p, [[16, 17.8], [17.8, 18.2], [17, 19]], '#5CA6D6', 0.7);
  p.dots([[11, 24], [13, 23], [20, 12], [21, 24.4]], '#E0DAC8', 0.8);
}

function macaroni(p: ArtCanvas): void {
  const elbow = (x: number, y: number, c: string, l: string, flip: boolean) => {
    const d = flip ? -1 : 1;
    p.taper(x, y + 3, x + d * 2.6, y + 2, 1.4, 1.4, '#C99A2A');
    p.taper(x + d * 2.6, y + 2, x + d * 3.8, y - 1.6, 1.4, 1.4, '#C99A2A');
    p.taper(x, y + 2.6, x + d * 2.6, y + 1.6, 0.9, 0.9, l);
    p.taper(x + d * 2.6, y + 1.6, x + d * 3.6, y - 1.4, 0.9, 0.9, l);
  };
  elbow(8, 16, '', C.yellowLight, false);
  elbow(17, 13, '', '#FFE89B', true);
  elbow(12, 22, '', C.yellowLight, true);
  elbow(19, 22, '', '#FFE89B', false);
  elbow(7, 8, '', '#FFE89B', true);
  elbow(14, 7, '', C.yellowLight, false);
  elbow(23, 8, '', '#FFE89B', false);
  elbow(9, 26, '', C.yellowLight, false);
  elbow(19, 27, '', '#FFE89B', true);
  p.ellipse(16, 18, 2.4, 1.6, C.yellow);
}

function glutinousRice(p: ArtCanvas): void {
  p.poly([[8, 10], [24, 10], [25.4, 14], [8.6, 14]], '#B8A8C8');
  p.poly([[9.6, 11.4], [23.4, 11.4], [24.4, 14], [9, 14]], '#FFFDF6');
  p.poly([[9, 14], [24, 14], [22.4, 27], [10.6, 27]], '#F8F4E8');
  p.poly([[9, 14], [12, 14], [12.6, 27], [10.6, 27]], '#D6D0C0');
  p.rect(12, 17, 10, 5, '#8C4E9C');
  p.rect(12, 17, 10, 1.2, C.purpleLight);
  speckle(p, [[14, 19.6], [15.6, 20.2], [17.4, 19.4], [18.6, 20.4], [16.4, 18.8]], '#FFFDF6', 0.8);
  p.stroke(9, 13.4, 24.2, 13.4, '#8C4E9C', 0.5);
}

function condensedMilk(p: ArtCanvas): void {
  p.ellipse(16, 25.4, 6.6, 2.2, '#B8A890');
  p.poly([[9.6, 11], [22.4, 11], [22.4, 25], [9.6, 25]], '#E8D8B8');
  p.ellipse(16, 25, 6.4, 2, '#D6C29C');
  p.ellipse(16, 11, 6.4, 2.4, '#C8D0D8');
  p.ellipse(16, 11, 5.4, 1.8, '#E8F0F4');
  p.rect(16, 8.6, 4.4, 1.2, '#B8C7D1');
  p.rect(9.6, 15, 12.8, 6.4, '#3E7AB8');
  p.rect(9.6, 15, 12.8, 1.4, '#5CA6D6');
  p.ellipse(16, 18.2, 3, 2.2, '#FFFDF6');
  p.poly([[16, 16.6], [17.8, 18.4], [16, 20.2], [14.2, 18.4]], '#3E7AB8');
  p.rect(11, 22.2, 10, 1.2, '#5CA6D6');
  p.rect(11.4, 12, 1.4, 12.4, '#FFF6E4');
  p.rect(20.6, 12.6, 1, 11, '#C9B896');
}

function milkPowder(p: ArtCanvas): void {
  p.ellipse(16, 25.6, 8.4, 2.8, '#B8A46A');
  p.poly([[8, 12], [24, 12], [24, 25.4], [8, 25.4]], '#E8D8A8');
  p.ellipse(16, 25.2, 8, 2.6, '#D6C28A');
  p.ellipse(16, 12, 8, 2.8, '#B8A46A');
  p.ellipse(16, 11.4, 7.4, 2.2, '#F3EAD8');
  p.rect(8, 15.6, 16, 6.4, '#5CA6D6');
  p.rect(8, 15.6, 16, 1.4, '#8CC9E8');
  p.ellipse(14, 19, 3.4, 2.2, '#FFFDF6');
  p.dots([[13, 18.6], [15, 19.6], [14.4, 20]], '#5CA6D6', 0.8);
  p.rect(12, 23.4, 8, 1.2, '#8CC9E8');
  p.taper(24.4, 24, 27.6, 20, 1.4, 1, '#8CC9E8');
  p.ellipse(28, 19.4, 2.4, 1.8, '#D9EEF7');
  p.ellipse(27.6, 19.2, 1.6, 1.1, '#FFFDF6');
  p.rect(10, 13, 1.4, 11, '#FFF6E4');
}

function butter(p: ArtCanvas): void {
  p.poly([[6, 16], [12, 10.6], [27, 14.6], [21, 20]], '#FFF2B0');
  p.poly([[6, 16], [21, 20], [21, 28], [6, 24]], '#F5D66A');
  p.poly([[21, 20], [27, 14.6], [27, 22.4], [21, 28]], '#D9B840');
  p.poly([[6, 19], [9.4, 19.8], [9.4, 26.4], [6, 24]], '#E8F0F4');
  p.poly([[9.4, 19.8], [10.4, 19.4], [10.4, 25.4], [9.4, 26.4]], '#B8C7D1');
  p.rect(6.4, 21, 2.4, 2, '#5CA6D6');
  p.stroke(13, 18.6, 25, 15.6, '#FFE89B', 0.6);
}

function cream(p: ArtCanvas): void {
  p.poly([[9, 13], [19, 13], [21, 27], [11, 27]], '#F3EAD8');
  p.poly([[9, 13], [11, 6], [17, 6], [19, 13]], '#FFFDF6');
  p.poly([[11, 6], [17, 6], [16, 4.4], [12, 4.4]], '#D9E4E8');
  p.poly([[9, 13], [11, 13], [13, 27], [11, 27]], '#E0D6C2');
  p.rect(10, 15, 9.4, 6.4, '#5CA6D6');
  p.ellipse(14.8, 18.2, 3, 2.4, '#FFFDF6');
  p.circle(14.8, 17, 1.4, C.white);
  p.circle(13.8, 18.4, 1.2, C.white);
  p.circle(15.8, 18.4, 1.2, C.white);
  p.dots([[12.6, 22.8], [17, 22.8]], '#8CC9E8', 1);
  p.ellipse(24.4, 23, 4, 3.4, '#D9E4E8');
  p.ellipse(24.4, 22.4, 3.4, 2.8, '#FFFDF6');
  p.circle(24.4, 20, 1.8, C.white);
  p.circle(23, 21.6, 1.6, C.white);
  p.circle(25.8, 21.6, 1.6, C.white);
}

function vinegar(p: ArtCanvas): void {
  p.poly([[10, 12], [22, 12], [23, 27], [9, 27]], '#DCE8EC');
  p.poly([[10.6, 13], [21.4, 13], [22.2, 26.2], [9.8, 26.2]], '#F3E2A0');
  p.poly([[10.6, 13], [21.4, 13], [21.8, 17], [10.2, 17]], '#F8F4E8');
  p.poly([[11.4, 13.6], [12.6, 13.6], [12.8, 26], [11.4, 26]], '#FFF2C8');
  p.rect(13, 6, 6, 7, '#DCE8EC');
  p.rect(13, 6, 2, 7, '#F3F6F6');
  p.rect(12.4, 4, 7.2, 2.6, '#C94A3A');
  p.rect(12.4, 4, 7.2, 1, '#F07A6A');
  p.rect(11, 17.4, 10, 4.4, '#FFFDF6');
  p.rect(11, 17.4, 10, 1, '#F5C842');
  p.rect(11, 21, 10, 1.4, '#4E9B55');
  p.rect(12.6, 19, 6.8, 0.8, '#8C7A5E');
}

function oysterSauce(p: ArtCanvas): void {
  p.poly([[10, 12], [22, 12], [23, 27], [9, 27]], '#3E2A20');
  p.poly([[10.6, 13], [21.4, 13], [22.2, 26.2], [9.8, 26.2]], '#5D3A22');
  p.poly([[11.4, 13.6], [12.6, 13.6], [12.8, 26], [11.4, 26]], '#8B5A36');
  p.rect(13, 6, 6, 7, '#3E2A20');
  p.rect(13, 6, 2, 7, '#5D3A22');
  p.rect(12.4, 4, 7.2, 2.6, '#B5302A');
  p.rect(12.4, 4, 7.2, 1, '#E85A4A');
  p.rect(10.8, 16.4, 10.4, 6, '#3F8F55');
  p.rect(10.8, 16.4, 10.4, 1.2, '#8FCF78');
  p.ellipse(16, 19.6, 3.4, 1.8, '#FFFDF6');
  p.stroke(13.6, 19.6, 18.4, 19.6, '#3F8F55', 0.5);
  p.ellipse(15.4, 19.2, 1, 0.7, '#8CC9E8');
}

function blackBeanPaste(p: ArtCanvas): void {
  p.poly([[9, 13], [23, 13], [22.4, 27], [9.6, 27]], '#E0D6C2');
  p.poly([[9.8, 14], [22.2, 14], [21.6, 26], [10.4, 26]], '#4E2A1E');
  p.poly([[10.4, 14], [22.2, 14], [22, 16.4], [10.2, 16.4]], '#6E3E2A');
  p.ellipse(16, 14.4, 6.6, 2, '#2F1A12');
  p.poly([[8, 12], [24, 12], [22.6, 8.6], [9.4, 8.6]], '#F3EAD8');
  p.rect(11, 9.4, 10, 1.2, '#C94A3A');
  p.rect(13.4, 6.4, 5.2, 2.4, '#F3EAD8');
  p.rect(12.6, 9.6, 1.4, 2.4, '#C94A3A');
  p.rect(18, 9.6, 1.4, 2.4, '#C94A3A');
  p.taper(21, 12, 26, 5, 1.2, 0.9, '#8B5A36');
  p.ellipse(26.4, 4.6, 2, 1.4, '#C98A3E');
  p.ellipse(26, 4.4, 1.3, 0.8, '#4E2A1E');
  p.stroke(11.4, 18, 12, 24, '#7A4A32', 0.5);
  speckle(p, [[14, 19], [17.6, 20.6], [19.4, 18.6], [15.4, 23], [18.4, 23.6]], '#8A5A3A', 0.8);
}

function honey(p: ArtCanvas): void {
  p.poly([[9, 13], [23, 13], [22.4, 27], [9.6, 27]], '#D9B26E');
  p.poly([[9.8, 14], [22.2, 14], [21.6, 26], [10.4, 26]], '#F5B62E');
  p.poly([[10.4, 14], [22.2, 14], [22, 17], [10.2, 17]], '#FFD27A');
  p.rect(11.2, 15, 2, 9.4, '#FFE89B');
  p.ellipse(16, 12.6, 7.2, 2.2, '#F3EAD8');
  p.ellipse(16, 12, 6.4, 1.6, '#FFFDF6');
  p.rect(12.4, 8.4, 7.2, 2.8, '#E8B45E');
  p.poly([[14.4, 27], [16, 21.4], [17.6, 27]], '#C98A1E');
  p.ellipse(16, 26.4, 2.2, 1.2, '#E8A62E');
  p.rect(10.4, 18.4, 11.2, 4, '#FFFDF6');
  p.ellipse(14.4, 20.4, 2.2, 1.2, '#F5B62E');
  p.stroke(12.2, 20.4, 16.6, 20.4, '#C98A1E', 0.4);
  p.taper(19, 8, 25.4, 2.6, 1.2, 0.9, '#C98A1E');
  p.ellipse(26, 2.2, 2, 1.4, '#E8B45E');
  p.rect(20, 6.4, 3, 1.4, '#F5C842');
}

function cinnamon(p: ArtCanvas): void {
  const stick = (x0: number, y0: number, x1: number, y1: number) => {
    p.taper(x0, y0, x1, y1, 2.6, 2.4, '#6E4226');
    p.taper(x0, y0, x1, y1, 2, 1.8, '#A86A3E');
    p.taper(x0 - 0.8, y0, x1 - 0.8, y1, 0.7, 0.6, '#E0B278');
    p.circle(x1, y1, 2.4, '#5D3A22');
    p.circle(x1, y1, 1.6, '#C98A4E');
    p.circle(x1, y1, 0.7, '#5D3A22');
  };
  stick(7, 27, 17, 5);
  stick(12, 28, 22, 6);
  stick(18, 27, 27, 9);
  p.stroke(8, 22, 25, 22, '#F3EAD8', 0.9);
  p.circle(15, 18.4, 1.6, C.red);
  p.circle(21, 19.6, 1.4, C.red);
}

function starAnise(p: ArtCanvas): void {
  p.stroke(16, 18, 17.4, 28, '#8B5A36', 0.9);
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    p.taper(16, 17, 16 + Math.cos(a) * 8.4, 17 + Math.sin(a) * 8.4, 2.8, 1, '#6E4226');
  }
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    const x = 16 + Math.cos(a) * 5.4;
    const y = 17 + Math.sin(a) * 5.4;
    p.ellipse(x, y, 1.8, 1.1, '#B5783E');
    p.ellipse(x, y, 0.8, 0.5, '#E8B45E');
  }
  p.circle(16, 17, 2.4, '#5D3A22');
  p.circle(16, 17, 1.4, '#8B5A36');
  p.circle(16, 17, 0.5, '#E8B45E');
}

function cloves(p: ArtCanvas): void {
  const clove = (x: number, y: number, angle: number) => {
    const dx = Math.cos(angle) * 5;
    const dy = Math.sin(angle) * 5;
    p.circle(x, y, 2.4, '#6E4226');
    p.circle(x - 0.3, y - 0.3, 1.8, '#A86A3E');
    p.taper(x, y, x + dx, y + dy, 1.4, 1, '#8B5A36');
    p.taper(x - 0.2, y, x + dx - 0.2, y + dy, 0.7, 0.4, '#E0B278');
    p.circle(x + dx, y + dy, 0.9, '#C98A4E');
  };
  clove(10, 10, 2.4);
  clove(22, 10, 0.7);
  clove(15.6, 16, 1.6);
  clove(9, 22, -0.4);
  clove(22, 23, 3.6);
  p.leaf(25, 6, 30, 3, 3, C.green, C.greenLight);
}

function curryPowder(p: ArtCanvas): void {
  p.taper(20, 14, 29, 6, 1, 0.8, '#8B5A36');
  p.ellipse(29, 5.4, 2.2, 1.4, '#C98A3E');
  p.ellipse(16, 16, 9.4, 5, '#B86A1E');
  p.ellipse(16, 15, 8.8, 4.4, '#E88420');
  p.ellipse(16, 13.8, 7.6, 3.6, '#FFA23E');
  speckle(p, [[10, 14.4], [12.6, 12.6], [15.4, 12], [18.4, 12.4], [21, 13.8], [22.4, 15.6], [12, 16.4], [15.6, 16], [19, 16], [17, 14]], '#C9352A', 0.9);
  speckle(p, [[11, 13.4], [14, 11.6], [17, 11.4], [20, 12.8], [13.6, 15.4], [18, 14.8]], '#FFE89B', 0.8);
  p.poly([[5, 17.6], [27, 17.6], [23, 26.6], [9, 26.6]], '#C98A3E');
  p.ellipse(16, 17.6, 11, 3, '#E8B45E');
  p.ellipse(16, 17.2, 10.2, 2.2, '#FFD27A');
  p.rect(8, 22.4, 16, 1.2, '#A86A24');
  p.rect(12.6, 25, 6.8, 1.2, '#A86A24');
}

function saTe(p: ArtCanvas): void {
  p.poly([[9, 12], [23, 12], [22.4, 27], [9.6, 27]], '#E0D6C2');
  p.poly([[9.8, 14], [22.2, 14], [21.6, 26], [10.4, 26]], '#B5302A');
  p.poly([[9.8, 14], [22.2, 14], [22, 17.6], [10, 17.6]], '#F08A2C');
  p.rect(11.2, 15, 2, 2.6, '#FFD27A');
  speckle(p, [[13.4, 19], [15.6, 21.4], [18, 18.6], [20, 22], [14, 24], [17.4, 24.6], [20.4, 19.4]], '#F08A2C', 0.9);
  speckle(p, [[12, 21.6], [16.4, 18.6], [19, 20.6], [15, 23.4]], '#FFD27A', 0.7);
  p.ellipse(16, 12, 7, 2.2, '#C94A3A');
  p.ellipse(16, 11.4, 6.2, 1.6, '#E86A4A');
  p.ellipse(16, 10, 2, 1.2, '#F5C842');
  p.rect(10.4, 18.4, 11.2, 3.4, '#FFFDF6');
  p.rect(12.4, 19.6, 7.2, 0.9, '#C9352A');
}

function bbqSauce(p: ArtCanvas): void {
  p.poly([[10, 12], [22, 12], [23, 27], [9, 27]], '#3E1E16');
  p.poly([[10.6, 13], [21.4, 13], [22.2, 26.2], [9.8, 26.2]], '#6E2E22');
  p.poly([[11.4, 13.6], [12.6, 13.6], [12.8, 26], [11.4, 26]], '#984A32');
  p.rect(13, 6, 6, 7, '#3E1E16');
  p.rect(13, 6, 2, 7, '#6E2E22');
  p.rect(12.4, 4, 7.2, 2.6, '#1F120E');
  p.rect(12.4, 4, 7.2, 0.9, '#C98A3E');
  p.rect(10.8, 16, 10.4, 6.4, '#FFF2D6');
  p.rect(10.8, 16, 10.4, 1.2, '#F08A2C');
  p.poly([[13.2, 21], [16, 17.6], [18.8, 21], [17.4, 21], [16, 19.6], [14.6, 21]], '#C94A2A');
  p.ellipse(16, 20.4, 1.6, 0.9, '#C94A2A');
  p.rect(11.4, 23.4, 9.2, 1, '#8A3A2A');
}

function mustard(p: ArtCanvas): void {
  p.poly([[9, 13], [23, 13], [22.4, 27], [9.6, 27]], '#B8A46A');
  p.poly([[9.8, 14], [22.2, 14], [21.6, 26], [10.4, 26]], '#F5C842');
  p.poly([[10.4, 14], [22.2, 14], [22, 18], [10.2, 18]], '#FFE89B');
  p.ellipse(16, 12.6, 7.2, 2.2, '#C94A3A');
  p.ellipse(16, 12, 6.4, 1.6, '#E86A4A');
  p.rect(11, 8.4, 10, 2.6, '#F3EAD8');
  p.rect(11, 8.4, 10, 0.8, '#D6C29C');
  p.rect(10.4, 18.4, 11.2, 4.2, '#FFFDF6');
  p.circle(14, 20.4, 1.6, '#F5C842');
  p.circle(18.4, 20.4, 1, '#E8B45E');
  p.stroke(12, 20.4, 16, 20.4, '#C99A2A', 0.4);
  p.rect(12.2, 14.4, 1.8, 10, '#FFF2C8');
}

function chiliPowder(p: ArtCanvas): void {
  p.taper(20, 14, 29, 6, 1, 0.8, '#8B5A36');
  p.ellipse(29, 5.4, 2.2, 1.4, '#C98A3E');
  p.ellipse(16, 16, 9.4, 5, '#8A1F1A');
  p.ellipse(16, 15, 8.8, 4.4, '#C9352A');
  p.ellipse(16, 13.8, 7.6, 3.6, '#E85A3A');
  speckle(p, [[10.4, 14.4], [13, 12.6], [15.6, 12], [18.6, 12.4], [21, 13.8], [22.2, 15.8], [12, 16.4], [15.6, 16], [19, 16], [17, 14]], '#FF9A5A', 0.9);
  speckle(p, [[11.4, 13.2], [14.4, 11.4], [17.4, 11.2], [20.2, 12.6], [13.8, 15.2], [18.2, 14.6]], '#FFD27A', 0.7);
  p.poly([[5, 17.6], [27, 17.6], [23, 26.6], [9, 26.6]], '#B8C7D1');
  p.ellipse(16, 17.6, 11, 3, '#E8F0F4');
  p.ellipse(16, 17.2, 10.2, 2.2, '#FFFDF6');
  p.rect(8, 22.4, 16, 1.2, '#8CA0AE');
  p.rect(12.6, 25, 6.8, 1.2, '#8CA0AE');
}

export const MORE_PANTRY_ARTS: FoodArtDef[] = [
  { id: 'instant_noodles', name: 'Mì gói', category: 'staple', aliases: ['mi goi', 'mì tôm', 'mi tom', 'instant noodles', 'instant noodle'], draw: instantNoodles },
  { id: 'rice_paper', name: 'Bánh tráng', category: 'staple', aliases: ['banh trang', 'bánh tráng cuốn', 'rice paper'], draw: ricePaper },
  { id: 'steamed_bun', name: 'Bánh bao', category: 'staple', aliases: ['banh bao', 'steamed bun', 'bao'], draw: steamedBun },
  { id: 'sticky_rice', name: 'Xôi', category: 'staple', aliases: ['xoi', 'xôi nếp', 'xoi nep', 'sticky rice'], draw: stickyRice },
  { id: 'brown_rice', name: 'Gạo lứt', category: 'staple', aliases: ['gao lut', 'gạo lật', 'gao lat', 'brown rice'], draw: brownRice },
  { id: 'oats', name: 'Yến mạch', category: 'staple', aliases: ['yen mach', 'oats', 'oatmeal', 'rolled oats'], draw: oats },
  { id: 'rice_flour', name: 'Bột gạo', category: 'staple', aliases: ['bot gao', 'rice flour'], draw: riceFlour },
  { id: 'macaroni', name: 'Nui', category: 'staple', aliases: ['nui', 'mì ống', 'mi ong', 'nui ống', 'pasta', 'macaroni'], draw: macaroni },
  { id: 'glutinous_rice', name: 'Gạo nếp', category: 'staple', aliases: ['gao nep', 'nếp', 'nep', 'glutinous rice'], draw: glutinousRice },

  { id: 'condensed_milk', name: 'Sữa đặc', category: 'dairy', aliases: ['sua dac', 'sữa đặc có đường', 'condensed milk'], draw: condensedMilk },
  { id: 'milk_powder', name: 'Sữa bột', category: 'dairy', aliases: ['sua bot', 'milk powder'], draw: milkPowder },
  { id: 'butter', name: 'Bơ lạt', category: 'dairy', aliases: ['bo lat', 'bơ nhạt', 'bơ tươi', 'butter'], draw: butter },
  { id: 'cream', name: 'Kem tươi', category: 'dairy', aliases: ['kem tuoi', 'whipping cream', 'fresh cream'], draw: cream },

  { id: 'vinegar', name: 'Giấm', category: 'sauce', aliases: ['giam', 'giấm ăn', 'vinegar'], draw: vinegar },
  { id: 'oyster_sauce', name: 'Dầu hào', category: 'sauce', aliases: ['dau hao', 'oyster sauce'], draw: oysterSauce },
  { id: 'black_bean_paste', name: 'Tương đen', category: 'sauce', aliases: ['tuong den', 'tương hột', 'tuong hot', 'black bean paste'], draw: blackBeanPaste },
  { id: 'honey', name: 'Mật ong', category: 'sauce', aliases: ['mat ong', 'honey'], draw: honey },
  { id: 'cinnamon', name: 'Quế', category: 'sauce', aliases: ['que', 'quế khô', 'cinnamon'], draw: cinnamon },
  { id: 'star_anise', name: 'Hoa hồi', category: 'sauce', aliases: ['hoa hoi', 'hồi', 'hoi', 'star anise'], draw: starAnise },
  { id: 'cloves', name: 'Đinh hương', category: 'sauce', aliases: ['dinh huong', 'cloves', 'clove'], draw: cloves },
  { id: 'curry_powder', name: 'Bột cà ri', category: 'sauce', aliases: ['bot ca ri', 'cà ri', 'ca ri', 'curry powder', 'curry'], draw: curryPowder },
  { id: 'sa_te', name: 'Sa tế', category: 'sauce', aliases: ['sa te', 'sốt sa tế', 'chili oil'], draw: saTe },
  { id: 'bbq_sauce', name: 'Sốt BBQ', category: 'sauce', aliases: ['sot bbq', 'bbq sauce', 'sốt thịt nướng', 'barbecue sauce'], draw: bbqSauce },
  { id: 'mustard', name: 'Mù tạt', category: 'sauce', aliases: ['mu tat', 'mustard'], draw: mustard },
  { id: 'chili_powder', name: 'Ớt bột', category: 'sauce', aliases: ['ot bot', 'bột ớt', 'bot ot', 'chili powder', 'paprika'], draw: chiliPowder },
];
