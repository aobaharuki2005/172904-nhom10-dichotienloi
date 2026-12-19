import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, speckle } from './shared';

function porkShoulder(p: ArtCanvas): void {
  p.ellipse(16, 19, 10, 8, '#B5484E');
  p.ellipse(16, 18.4, 9.2, 7.2, '#E88A8A');
  p.ellipse(16, 12, 8.4, 3.8, '#FBEAD6');
  p.ellipse(16, 11.4, 7.4, 2.8, '#FFF6E8');
  p.stroke(8, 14.6, 24, 12.6, '#E8B0A0', 0.6);
  p.stroke(10, 22, 16, 21, '#F6C6B8', 0.6);
  p.stroke(15, 24, 22, 22, '#F6C6B8', 0.5);
  p.stroke(11, 18, 21, 16.6, '#F6C6B8', 0.5);
  p.ellipse(11.4, 14.6, 1.8, 1.4, '#FFD9CE');
  p.dots([[8, 19], [19, 20], [24, 19], [14, 15.6]], '#C96A6A', 0.8);
}

function beefShank(p: ArtCanvas): void {
  p.ellipse(16, 18, 9.6, 8.6, '#6E1714');
  p.ellipse(16, 17.6, 8.8, 7.8, '#A92722');
  p.ellipse(15, 16.4, 6.6, 5.6, '#C84A3E');
  p.ellipse(18, 13.4, 3.4, 2.2, '#F3E0C8');
  p.stroke(18, 13.4, 18.4, 14.2, '#C98D6F', 0.5);
  p.stroke(7.4, 14, 25, 21, '#F3E0C8', 0.7);
  p.stroke(7.6, 21, 25, 14, '#F3E0C8', 0.7);
  p.ellipse(11.6, 13, 1.8, 1.2, '#E8A89A');
  p.dots([[10, 19], [14, 22], [20, 20], [22, 17], [12, 16]], '#8A1F1A', 0.8);
}

function chickenWing(p: ArtCanvas): void {
  const wing = (x0: number, y0: number, ex: number, ey: number, tx: number, ty: number) => {
    p.taper(x0, y0, ex, ey, 3.8, 2.8, '#C98D6F');
    p.taper(ex, ey, tx, ty, 2.8, 1.3, '#C98D6F');
    p.taper(x0, y0, ex, ey, 3.1, 2.1, '#F5CFA0');
    p.taper(ex, ey, tx, ty, 2.1, 0.8, '#F5CFA0');
    p.ellipse(ex, ey, 2.6, 2.4, '#E8B48A');
    p.ellipse(ex - 0.5, ey - 0.5, 1.4, 1, '#FFE8C8');
    p.circle(tx, ty, 1.5, '#FFF6E8');
    p.stroke(x0 - 0.6, y0, ex - 0.8, ey - 1, '#FFE8C8', 0.45);
    p.dots([[x0 + 1, y0 - 2], [x0 + 2, ey + 3], [tx - 1, ty + 3]], '#D99A6A', 0.7);
  };
  wing(8, 25, 15.4, 16.4, 12.4, 6.4);
  wing(24, 25, 17.6, 16.6, 21.6, 6.6);
  p.circle(16, 16, 2, '#E8B48A');
}


function chickenThigh(p: ArtCanvas): void {
  p.taper(19, 18, 9, 27, 4.4, 2.6, '#C98D6F');
  p.ellipse(19, 16, 6.4, 5.6, '#C98D6F');
  p.taper(19, 18, 9.6, 26.6, 3.6, 2, '#F5CFA0');
  p.ellipse(19, 15.4, 5.4, 4.6, '#F5CFA0');
  p.taper(8, 27.6, 5, 29.4, 1.8, 1.6, '#FFF6E8');
  p.circle(4.6, 29.6, 1.8, '#FFF6E8');
  p.ellipse(17, 13.4, 2.2, 1.4, '#FFE8C8');
  p.stroke(12, 22, 15, 19, '#E8B48A', 0.5);
  p.dots([[20, 17], [22, 14], [15, 22]], '#D99A6A', 0.7);
}

function chaLua(p: ArtCanvas): void {
  p.taper(10, 26, 14, 6, 4.2, 3.6, '#D6B09A');
  p.taper(10, 26, 14, 6, 3.4, 3, '#F3D6C8');
  p.stroke(8, 24, 12, 6.4, '#FBEADF', 0.45);
  p.ellipse(14, 6.4, 3.4, 2, '#E8C2AE');
  p.rect(8.6, 22, 7.6, 2.6, C.green);
  p.rect(8.6, 22, 7.6, 0.9, C.greenLight);
  p.stroke(7, 24, 5, 26, C.greenDark, 0.5);
  const slice = (x: number, y: number) => {
    p.circle(x, y, 3.8, '#D6B09A');
    p.circle(x, y, 3.1, '#F3D6C8');
    p.circle(x, y, 2.2, '#FBEADF');
    p.dots([[x - 1, y - 0.6], [x + 0.8, y + 0.8], [x - 0.2, y + 1.2]], '#3B2A20', 0.7);
  };
  slice(23.4, 21);
  slice(23.8, 13.6);
}

function chaGio(p: ArtCanvas): void {
  const roll = (x0: number, y0: number, x1: number, y1: number) => {
    p.taper(x0, y0, x1, y1, 2.9, 2.9, '#A86A24');
    p.taper(x0, y0, x1, y1, 2.3, 2.3, '#E8B04A');
    p.stroke(x0 + 0.6, y0 - 1.2, x1 - 0.6, y1 - 1.2, '#FFD98A', 0.5);
    p.dots([[x0 + 2, y0 + 1], [x0 + 5, y0 - 0.6], [x0 + 8, y0 + 0.8], [x1 - 1.4, y1 + 0.8]], '#C98A3E', 0.7);
  };
  roll(5.4, 13, 22, 8);
  roll(7, 19.6, 24, 14.6);
  roll(9, 26.4, 26, 21.4);
  p.leaf(27, 11, 30, 6, 3.4, C.green, C.greenLight);
}

function bacon(p: ArtCanvas): void {
  const strip = (dy: number) => {
    p.poly([[5, 10 + dy], [24, 6 + dy], [27, 11 + dy], [8, 16 + dy]], '#A92722');
    p.poly([[5.6, 10.6 + dy], [23, 6.8 + dy], [25, 10.4 + dy], [7.6, 14.8 + dy]], '#D96A6A');
    p.stroke(8, 12 + dy, 24, 8.2 + dy, '#FBEAD6', 1.1);
    p.stroke(11, 14 + dy, 25, 10.6 + dy, '#FBEAD6', 0.9);
    p.stroke(6, 9.4 + dy, 24, 5.6 + dy, '#F6C6B8', 0.5);
  };
  strip(1);
  strip(11);
}

function porkLiver(p: ArtCanvas): void {
  p.ellipse(13, 17, 7.2, 8.2, '#5E2222');
  p.ellipse(13, 16.6, 6.4, 7.4, '#8A3232');
  p.ellipse(22.4, 21.6, 4.8, 5.4, '#5E2222');
  p.ellipse(22.4, 21.2, 4, 4.6, '#8A3232');
  p.ellipse(10.6, 13, 2, 2.8, '#B85850');
  p.ellipse(21, 19, 1.2, 1.8, '#B85850');
  p.stroke(9, 20, 12, 22, '#6E2626', 0.5);
  p.stroke(18, 24, 20, 25, '#6E2626', 0.5);
  p.stroke(15, 14, 17, 18, '#6E2626', 0.5);
  p.leaf(24, 14, 28, 10, 3.4, C.green, C.greenLight);
}

function saltedEgg(p: ArtCanvas): void {
  p.ellipse(9.6, 18, 4.8, 6.2, '#C8B8A0');
  p.ellipse(9.6, 17.6, 4, 5.4, '#FFFDF6');
  p.ellipse(8.2, 15.4, 1.2, 1.8, C.white);
  p.circle(21.4, 20, 6.4, '#C8B8A0');
  p.circle(21.4, 20, 5.7, '#FFFDF6');
  p.circle(21.4, 20, 3.4, '#D96E14');
  p.circle(21.2, 19.6, 2.6, '#F5A02C');
  p.ellipse(20.2, 18.4, 1, 0.7, '#FFD27A');
}

function lambChop(p: ArtCanvas): void {
  p.poly([[5, 17], [12, 10], [23, 12], [25, 19], [18, 26], [8, 24]], '#F3E0C8');
  p.poly([[7, 17.4], [12.6, 12], [21, 13.6], [22.6, 18.8], [17, 24], [9.6, 22.6]], '#A92722');
  p.ellipse(14.6, 17.6, 4.8, 4.2, '#C84A3E');
  p.ellipse(13.2, 15.8, 1.6, 1.4, '#E8A89A');
  p.stroke(18, 18, 27, 27, '#F3E0C8', 1.3);
  p.circle(27.6, 27.6, 1.5, '#FFF6E8');
  p.dots([[10.4, 19], [16, 21], [19, 15]], '#F3E0C8', 0.8);
  p.leaf(8, 11, 4, 7, 3.6, C.green, C.greenLight);
}

function tuna(p: ArtCanvas): void {
  p.poly([[27, 16], [30, 10], [25, 14], [25, 18], [30, 22]], '#244E7A');
  p.ellipse(14, 16, 9.4, 5.6, '#1F3F66');
  p.ellipse(14, 15.6, 8.6, 4.8, '#2E5E92');
  p.ellipse(13.6, 18.4, 7.8, 2.8, '#D6E2E8');
  p.poly([[10, 10.6], [13, 8.4], [17, 10]], '#1F3F66');
  p.poly([[14, 21], [18, 23], [20, 20.6]], '#244E7A');
  for (const x of [20, 22, 24]) p.poly([[x, 18.6], [x + 1.6, 17.4], [x + 0.4, 19.6]], '#F5C842');
  p.circle(7.4, 15, 1.8, C.white);
  p.circle(7.2, 15, 1, '#1A1A1A');
  p.stroke(13, 17, 22, 16.8, '#8CC9E8', 0.5);
}

function seaBass(p: ArtCanvas): void {
  p.poly([[26.6, 16], [30, 10.6], [28.6, 16], [30, 21.4]], '#5E7A8A');
  p.poly([[12, 11.4], [14, 8.6], [16, 11.4]], '#3E5868');
  p.poly([[16, 11.4], [18, 9], [19.6, 11.8]], '#3E5868');
  p.poly([[20, 12.4], [22, 10.2], [23, 13]], '#3E5868');
  p.ellipse(14, 16.4, 10, 5, '#3E5868');
  p.ellipse(14, 16.4, 9.4, 4.4, '#A8BEC8');
  p.ellipse(13.6, 18.2, 8.6, 2.8, '#E8F0F2');
  p.stroke(8, 15, 23, 14.6, '#5E7A8A', 0.55);
  p.stroke(9, 18, 22, 17.8, '#7E9AA8', 0.45);
  p.poly([[15, 20.6], [19, 23.4], [21, 20.4]], '#5E7A8A');
  p.circle(5.8, 15.4, 1.7, C.white);
  p.circle(5.6, 15.4, 0.9, '#1A1A1A');
  p.stroke(6.4, 18.2, 5.6, 18.6, '#3E5868', 0.4);
}

function grassCarp(p: ArtCanvas): void {
  p.poly([[27, 16.6], [30, 11], [28.8, 16.8], [30, 22], [26.6, 18]], '#6E5A4A');
  p.poly([[11, 11.6], [14, 7.6], [18, 11]], '#3E5A4A');
  p.ellipse(14.4, 17, 10, 6, '#2E4A3E');
  p.ellipse(14.4, 16.6, 9.2, 5.2, '#7A9A8A');
  p.ellipse(13.8, 18.8, 8.4, 3.2, '#D6E2DC');
  for (let i = 0; i < 5; i++) p.stroke(9 + i * 3, 13.4, 10 + i * 3, 18.4, '#5E7A6A', 0.4);
  for (let i = 0; i < 4; i++) p.stroke(10 + i * 3, 16.4, 11 + i * 3, 20.6, '#5E7A6A', 0.35);
  p.poly([[15, 21.6], [19, 24], [21, 21]], '#8A5A4A');
  p.circle(6.2, 15.8, 1.8, C.white);
  p.circle(6, 15.8, 1, '#1A1A1A');
  p.stroke(6.6, 19, 5.6, 19.6, '#3E5A4A', 0.4);
}

function climbingPerch(p: ArtCanvas): void {
  p.poly([[26, 17], [30, 13], [28.4, 17], [30, 21.6]], '#C98A3E');
  p.poly([[10, 12.6], [12, 9.4], [13.6, 13]], '#5D3A22');
  p.poly([[14, 12.8], [16, 9.6], [17.6, 13.2]], '#5D3A22');
  p.poly([[18, 13.4], [20, 10.6], [21.4, 14]], '#5D3A22');
  p.ellipse(14, 17, 8.8, 5, '#7A5A34');
  p.ellipse(14, 16.6, 8, 4.2, '#C99A4E');
  p.ellipse(13.6, 18.4, 7.2, 2.4, '#F0D9A0');
  for (const x of [10.4, 14.4, 18.4]) p.rect(x, 13.6, 1.6, 7, '#5D3A22');
  p.poly([[15, 21], [18.6, 23.6], [20.4, 20.6]], '#B5844E');
  p.circle(6, 16.4, 1.7, C.white);
  p.circle(5.8, 16.4, 0.9, '#1A1A1A');
  p.stroke(6.4, 19.2, 5.6, 19.8, '#5D3A22', 0.4);
}

function scad(p: ArtCanvas): void {
  p.poly([[26.4, 16.4], [30.4, 11.6], [29, 16.6], [30.4, 21.6]], '#F5C842');
  p.poly([[11, 12.4], [13.4, 9.4], [15.6, 12.8]], '#3E7A7A');
  p.ellipse(14, 16.8, 9, 4.6, '#2E5E6A');
  p.ellipse(14, 16.4, 8.3, 3.9, '#5EA0A0');
  p.ellipse(13.6, 18.2, 7.6, 2.2, '#E8F0F2');
  p.stroke(9, 16.6, 23, 16.4, '#3E7A7A', 0.5);
  for (let i = 0; i < 6; i++) p.circle(11 + i * 2.2, 17.4, 0.55, '#2E5E6A');
  p.poly([[15, 20.8], [18.4, 23], [20, 20.6]], '#F5C842');
  p.circle(6, 15.8, 2, C.white);
  p.circle(5.8, 15.8, 1.1, '#1A1A1A');
}

function eel(p: ArtCanvas): void {
  const pts: [number, number][] = [[7, 23], [11, 17], [16, 20], [20, 15], [24, 9], [27, 6]];
  for (let i = 0; i < pts.length - 1; i++) {
    const r0 = 4.2 - i * 0.62;
    const r1 = 4.2 - (i + 1) * 0.62;
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    p.taper(x0, y0, x1, y1, r0, r1, '#5D3A22');
    p.taper(x0, y0 + 0.7, x1, y1 + 0.7, r0 - 0.9, r1 - 0.8, '#B5844E');
    p.taper(x0, y0 + 1.4, x1, y1 + 1.4, r0 - 1.8, r1 - 1.5, '#E8C88E');
  }
  p.circle(7, 23, 3.4, '#8B5A36');
  p.circle(6, 22.4, 1, C.white);
  p.circle(5.8, 22.4, 0.55, '#1A1A1A');
  p.stroke(4.6, 25, 3.6, 27, C.brownDark, 0.4);
}

function frog(p: ArtCanvas): void {
  p.ellipse(8, 23.4, 3.6, 2.6, '#5E7A3A');
  p.ellipse(24, 23.4, 3.6, 2.6, '#5E7A3A');
  p.ellipse(16, 20, 7.4, 6, '#5E7A3A');
  p.ellipse(16, 19.4, 6.6, 5.2, '#8FAE4E');
  p.ellipse(16, 21.4, 4.6, 3.4, '#D6DBA0');
  p.circle(11.6, 12.6, 3.2, '#5E7A3A');
  p.circle(20.4, 12.6, 3.2, '#5E7A3A');
  p.circle(11.6, 12.4, 2.4, '#A8C46A');
  p.circle(20.4, 12.4, 2.4, '#A8C46A');
  p.circle(11.6, 12.4, 1.3, '#1A1A1A');
  p.circle(20.4, 12.4, 1.3, '#1A1A1A');
  p.circle(11.2, 11.8, 0.5, C.white);
  p.circle(20, 11.8, 0.5, C.white);
  p.stroke(12.6, 19, 19.4, 19, '#4E6A30', 0.6);
  p.stroke(7, 24.4, 5, 26.4, '#5E7A3A', 0.8);
  p.stroke(25, 24.4, 27, 26.4, '#5E7A3A', 0.8);
}

function octopus(p: ArtCanvas): void {
  const tentacle = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, r: number) => {
    p.taper(x0, y0, cx, cy, r, r * 0.75, C.purpleDark);
    p.taper(cx, cy, x1, y1, r * 0.75, r * 0.35, C.purpleDark);
    p.taper(x0, y0, cx, cy, r * 0.72, r * 0.5, '#9B58A8');
    p.taper(cx, cy, x1, y1, r * 0.5, r * 0.22, '#9B58A8');
    p.circle(x1, y1, 0.8, C.purpleLight);
  };
  tentacle(11, 20, 7, 24, 4, 22, 2.8);
  tentacle(13.6, 22, 11, 27, 8, 27, 2.8);
  tentacle(16, 22, 16, 28, 15, 30, 2.8);
  tentacle(18.4, 22, 21, 27, 24, 27, 2.8);
  tentacle(21, 20, 25, 24, 28, 22, 2.8);
  p.ellipse(16, 12.4, 6.4, 6.4, C.purpleDark);
  p.ellipse(16, 12, 5.8, 5.8, '#9B58A8');
  p.ellipse(16, 10.6, 4.2, 3.6, '#BE78C8');
  p.ellipse(13.6, 9.4, 1.4, 1.8, C.purpleLight);
  p.circle(13.4, 14.6, 1.3, C.white);
  p.circle(18.6, 14.6, 1.3, C.white);
  p.circle(13.4, 14.6, 0.7, '#1A1A1A');
  p.circle(18.6, 14.6, 0.7, '#1A1A1A');
  p.stroke(14.6, 17.4, 17.4, 17.4, C.purpleDark, 0.5);
}

function bloodCockle(p: ArtCanvas): void {
  const shell = (x: number, y: number, r: number, rot: number) => {
    p.circle(x, y, r, '#5E2A22');
    p.circle(x - 0.2, y - 0.2, r - 0.8, '#9E4E3E');
    p.circle(x - 0.4, y - 0.4, r - 1.8, '#C96A5A');
    for (let i = 0; i < 3; i++) {
      p.stroke(x - r + 1.4 + i * 1.6, y - r + 1.6 + rot, x - r + 2.4 + i * 1.6, y + r - 1.6 + rot, '#7A3A2E', 0.45);
    }
    p.ellipse(x - r * 0.2, y - r * 0.25, r * 0.24, r * 0.16, C.redLight);
  };
  shell(9.6, 20, 5, 0);
  shell(22.4, 20.4, 5, 0.6);
  shell(16, 13, 5.4, -0.3);
  p.ellipse(16, 27.4, 9, 1.8, '#D9EEF7');
}

function scallop(p: ArtCanvas): void {
  p.ellipse(16, 19, 8.6, 8.6, '#B5844E');
  p.ellipse(16, 18.4, 7.9, 7.9, '#F0C8A8');
  p.ellipse(16, 17.6, 6.8, 6.8, '#F7E0CC');
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (Math.PI * i) / 5;
    p.stroke(16, 23, 16 + Math.cos(a) * 7, 18.6 + Math.sin(a) * 7, '#D9A588', 0.5);
  }
  p.poly([[12, 25], [20, 25], [21.4, 28.4], [10.6, 28.4]], '#C99A6A');
  p.poly([[13, 25.6], [19, 25.6], [20, 28], [12, 28]], '#E8C2AE');
  p.ellipse(13, 14, 1.6, 1.2, '#FFF6EC');
}

function lobster(p: ArtCanvas): void {
  p.stroke(11, 10, 6, 4, '#A92722', 0.5);
  p.stroke(21, 10, 26, 4, '#A92722', 0.5);
  p.poly([[7, 9], [11, 11], [10, 16], [6, 15], [4, 11]], '#C94A2E');
  p.poly([[25, 9], [21, 11], [22, 16], [26, 15], [28, 11]], '#C94A2E');
  p.poly([[7.4, 10.2], [10.4, 11.6], [9.6, 14.6], [7, 13.8], [5.6, 11.2]], '#F07A4A');
  p.poly([[24.6, 10.2], [21.6, 11.6], [22.4, 14.6], [25, 13.8], [26.4, 11.2]], '#F07A4A');
  p.ellipse(16, 18.4, 5.4, 6.4, '#A92722');
  p.ellipse(16, 18, 4.7, 5.8, '#E8643A');
  p.ellipse(14.6, 15.4, 1.6, 2.4, '#F8A06A');
  p.rect(13, 21.4, 6, 1.2, '#A92722');
  p.rect(13.6, 23.2, 4.8, 1.2, '#A92722');
  p.ellipse(16, 26, 4.2, 2.6, '#C94A2E');
  p.ellipse(16, 25.6, 3.4, 2, '#F07A4A');
  p.poly([[12, 28], [16, 26.6], [20, 28], [16, 29.4]], '#C94A2E');
  p.stroke(11.4, 14, 8, 18.4, '#C94A2E', 0.7);
  p.stroke(20.6, 14, 24, 18.4, '#C94A2E', 0.7);
  p.circle(13.8, 14.2, 0.8, C.white);
  p.circle(18.2, 14.2, 0.8, C.white);
  p.circle(13.8, 14.2, 0.4, '#1A1A1A');
  p.circle(18.2, 14.2, 0.4, '#1A1A1A');
}

function fishCake(p: ArtCanvas): void {
  p.poly([[5, 14], [16, 9], [26, 13], [26, 21], [15, 26], [5, 22]], '#C98A1E');
  p.poly([[5.6, 13], [16, 8.4], [25.4, 12.4], [15, 17.4]], '#FFE08A');
  p.poly([[5.6, 13], [15, 17.4], [15, 25.4], [5.6, 21.4]], '#F5C842');
  p.poly([[15, 17.4], [25.4, 12.4], [25.4, 20.4], [15, 25.4]], '#E0A82C');
  p.dots([[9, 15.6], [12, 18.6], [18, 16], [21, 18], [11, 21], [19, 22]], '#5E9E52', 0.9);
  p.dots([[8, 18], [13, 14.6], [20, 14.8], [22, 21.4]], '#C98A1E', 0.8);
  p.ellipse(18, 11.4, 2, 1, '#FFF2C8');
}

function blackBeans(p: ArtCanvas): void {
  p.poly([[5, 17], [27, 17], [23, 27], [9, 27]], '#6E8798');
  p.ellipse(16, 17, 11, 3, '#E8F0F4');
  p.ellipse(16, 16.6, 10, 2.4, '#FFFDF6');
  const bean = (x: number, y: number) => {
    p.circle(x, y, 2, '#241C2E');
    p.circle(x - 0.2, y - 0.2, 1.5, '#3F3450');
    p.circle(x - 0.6, y - 0.6, 0.5, '#8C7AA8');
  };
  for (const [x, y] of [[11, 14], [15.6, 12.6], [20.4, 14], [8.6, 16.4], [13.6, 16.6], [18.6, 16.8], [23.4, 16.6], [16, 15.6], [11, 19], [21, 19]] as const) bean(x, y);
  p.rect(9, 21.6, 14, 1.2, '#4E6A7A');
  p.rect(11, 24.6, 10, 1.2, '#4E6A7A');
}

function whiteBeans(p: ArtCanvas): void {
  p.poly([[5, 17], [27, 17], [23, 27], [9, 27]], '#4E8FB8');
  p.ellipse(16, 17, 11, 3, '#8CC9E8');
  p.ellipse(16, 16.6, 10, 2.4, '#D9EEF7');
  const bean = (x: number, y: number) => {
    p.circle(x, y, 2.1, '#C8B896');
    p.circle(x - 0.2, y - 0.2, 1.6, '#F6ECD6');
    p.ellipse(x - 0.6, y - 0.6, 0.6, 0.4, C.white);
    p.stroke(x - 0.4, y + 0.6, x + 0.5, y + 0.4, '#D6C29C', 0.4);
  };
  for (const [x, y] of [[11, 14], [15.6, 12.6], [20.4, 14], [8.6, 16.4], [13.6, 16.6], [18.6, 16.8], [23.4, 16.6], [16, 15.6], [11, 19], [21, 19]] as const) bean(x, y);
  p.rect(9, 21.6, 14, 1.2, '#3E6E90');
  p.rect(11, 24.6, 10, 1.2, '#3E6E90');
}

function soyBeans(p: ArtCanvas): void {
  p.poly([[5, 17], [27, 17], [23, 27], [9, 27]], '#8FA64A');
  p.ellipse(16, 17, 11, 3, '#C8D47A');
  p.ellipse(16, 16.6, 10, 2.4, '#F3F4C8');
  const bean = (x: number, y: number) => {
    p.circle(x, y, 2.1, '#B58A24');
    p.circle(x - 0.2, y - 0.2, 1.6, '#F5C842');
    p.ellipse(x - 0.6, y - 0.6, 0.6, 0.4, C.yellowLight);
  };
  for (const [x, y] of [[11, 14], [15.6, 12.6], [20.4, 14], [8.6, 16.4], [13.6, 16.6], [18.6, 16.8], [23.4, 16.6], [16, 15.6], [11, 19], [21, 19]] as const) bean(x, y);
  p.rect(9, 21.6, 14, 1.2, '#6E8A34');
  p.rect(11, 24.6, 10, 1.2, '#6E8A34');
}

function peanut(p: ArtCanvas): void {
  const pod = (x0: number, y0: number, x1: number, y1: number) => {
    p.taper(x0, y0, x1, y1, 2.9, 2.1, '#8B5A36');
    p.taper(x0, y0, x1, y1, 2.2, 1.4, '#E6BC82');
    const steps = 7;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      p.circle(x, y, 2.3 - 0.9 * Math.abs(t - 0.5) * 2 + 0.3, i % 2 === 0 ? '#D9A86A' : '#F3D6A8');
      p.dots([[x - 1, y - 1], [x + 0.6, y + 0.8]], '#B5844E', 0.7);
    }
    p.circle(x0, y0, 1.2, '#E6BC82');
    p.circle(x1, y1, 1.1, '#E6BC82');
  };
  pod(7, 24, 13, 9);
  pod(25, 24, 19, 10);
  p.ellipse(9, 27.4, 0.9, 0.7, C.yellowLight);
  p.ellipse(24.4, 27.6, 2.4, 1.5, '#C94A4A');
  p.ellipse(24, 27.2, 1.6, 0.9, '#F08A80');
}

function cashew(p: ArtCanvas): void {
  const nut = (cx: number, cy: number, s: number) => {
    p.taper(cx - 3 * s, cy + 1.4 * s, cx, cy - 2.6 * s, 1.9 * s, 1.8 * s, '#C9A267');
    p.taper(cx, cy - 2.6 * s, cx + 3 * s, cy + 0.6 * s, 1.8 * s, 1.5 * s, '#C9A267');
    p.taper(cx - 3 * s, cy + 1.4 * s, cx, cy - 2.6 * s, 1.3 * s, 1.2 * s, '#F6E6C4');
    p.taper(cx, cy - 2.6 * s, cx + 3 * s, cy + 0.6 * s, 1.2 * s, 1 * s, '#F6E6C4');
    p.ellipse(cx - 1.6 * s, cy - 1.4 * s, 0.8 * s, 0.5 * s, C.white);
  };
  nut(10, 11.6, 1);
  nut(22, 11.6, 1);
  nut(16, 16.6, 1.1);
  nut(9.6, 21.6, 1);
  nut(22.4, 21.6, 1);
  nut(16, 26.4, 1);
}

function lotusSeed(p: ArtCanvas): void {
  const seed = (x: number, y: number, r: number) => {
    p.circle(x, y, r, '#C9A267');
    p.circle(x - 0.1, y - 0.2, r - 0.8, '#F6E7C8');
    p.ellipse(x - r * 0.35, y - r * 0.35, r * 0.28, r * 0.2, C.white);
    p.circle(x, y - r + 0.7, 0.7, '#8B5A36');
  };
  for (const [x, y, r] of [[10, 12.4, 3], [21.4, 12.4, 3], [7.6, 20.4, 3.2], [16, 19.4, 3.4], [24.4, 20.4, 3.2], [12.4, 26.4, 2.8], [19.6, 26.4, 2.8]] as const) seed(x, y, r);
  p.circle(16, 19.4, 1.1, '#5E9E52');
  p.circle(16, 19.4, 0.5, '#C8E3A8');
}

function lentils(p: ArtCanvas): void {
  p.poly([[5, 18], [27, 18], [24, 27], [8, 27]], '#B8A78A');
  p.ellipse(16, 18, 11, 3, '#E6DCC8');
  p.ellipse(16, 17.6, 10, 2.4, '#FFF6E4');
  const lentil = (x: number, y: number, color: string, light: string) => {
    p.ellipse(x, y, 2.3, 1.6, '#6E4A2C');
    p.ellipse(x - 0.1, y - 0.2, 1.9, 1.2, color);
    p.ellipse(x - 0.5, y - 0.5, 0.8, 0.4, light);
  };
  for (const [x, y, c, l] of [
    [10.4, 13.6, '#E8843A', '#FFB26A'], [15.6, 12.4, '#E8843A', '#FFB26A'], [20.8, 13.8, '#7A9A4A', '#B8D478'],
    [8, 16.8, '#7A9A4A', '#B8D478'], [12.8, 16.8, '#E8843A', '#FFB26A'], [17.4, 16.2, '#D96E2E', '#FF9A5A'],
    [22.4, 17, '#7A9A4A', '#B8D478'], [14.6, 19.6, '#E8843A', '#FFB26A'], [19.6, 20, '#7A9A4A', '#B8D478'],
  ] as const) lentil(x, y, c, l);
  p.rect(9, 22.4, 14, 1.2, '#8C7A5E');
  p.rect(11, 25, 10, 1.2, '#8C7A5E');
}

function chickpeas(p: ArtCanvas): void {
  p.poly([[5, 19], [27, 19], [23, 27], [9, 27]], '#8C7A5E');
  p.ellipse(16, 19, 11, 3, '#C8B896');
  p.ellipse(16, 18.6, 10, 2.4, '#F3EAD8');
  const pea = (x: number, y: number, r: number) => {
    p.circle(x, y, r, '#A8874E');
    p.circle(x - 0.2, y - 0.2, r - 0.8, '#E6C88A');
    p.circle(x + r * 0.5, y - r * 0.2, r * 0.4, '#D4AE6A');
    p.ellipse(x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.2, '#F8EBC8');
    p.stroke(x - r * 0.4, y + r * 0.3, x + r * 0.2, y + r * 0.1, '#8B6A3E', 0.4);
  };
  pea(10, 14, 2.8);
  pea(16, 12, 3);
  pea(22, 14.2, 2.8);
  pea(8.4, 18, 2.6);
  pea(13.4, 18.4, 3);
  pea(19, 18, 3);
  pea(24, 18.2, 2.4);
}

function sesame(p: ArtCanvas): void {
  p.poly([[6, 18], [26, 18], [22.6, 27], [9.4, 27]], '#8B5A36');
  p.ellipse(16, 18, 10, 3, '#B5844E');
  p.ellipse(16, 17.6, 9.2, 2.4, '#F6E7C8');
  p.ellipse(16, 14, 8, 4.6, '#C9A267');
  p.ellipse(16, 13.4, 7.2, 4, '#F3E6CC');
  p.ellipse(14, 11.6, 2.6, 1.6, C.white);
  speckle(p, [
    [9.4, 13.4], [11.8, 11.4], [14.6, 10], [17.2, 10.4], [19.8, 12], [22.4, 13.8],
    [10.6, 15.6], [13.2, 14.2], [15.8, 13.2], [18.4, 14], [20.8, 15.4], [12, 16.8], [16.8, 16.2], [21.4, 16.8],
  ], '#8B6A3E', 0.9);
  speckle(p, [[11, 12.6], [15.8, 11.6], [19.2, 13.4], [14.2, 15.6], [17.8, 15.2], [8, 18.6], [24, 18.6]], '#FFFDF2', 0.8);
  p.rect(9.4, 22, 13.2, 1.2, '#6E4A2C');
  p.rect(11, 25, 10, 1.2, '#6E4A2C');
}

export const MORE_PROTEIN_ARTS: FoodArtDef[] = [
  { id: 'pork_shoulder', name: 'Thịt vai', category: 'meat', aliases: ['thit vai', 'thịt vai heo', 'pork shoulder'], draw: porkShoulder },
  { id: 'beef_shank', name: 'Bắp bò', category: 'meat', aliases: ['bap bo', 'bắp hoa', 'beef shank', 'shank'], draw: beefShank },
  { id: 'chicken_wing', name: 'Cánh gà', category: 'meat', aliases: ['canh ga', 'cánh gà giữa', 'chicken wing', 'wings'], draw: chickenWing },
  { id: 'chicken_thigh', name: 'Đùi gà', category: 'meat', aliases: ['dui ga', 'đùi gà góc tư', 'chicken thigh', 'drumstick'], draw: chickenThigh },
  { id: 'cha_lua', name: 'Chả lụa', category: 'meat', aliases: ['cha lua', 'giò lụa', 'gio lua', 'chả heo', 'vietnamese ham'], draw: chaLua },
  { id: 'cha_gio', name: 'Chả giò', category: 'meat', aliases: ['cha gio', 'nem rán', 'nem ran', 'spring roll', 'fried spring roll'], draw: chaGio },
  { id: 'bacon', name: 'Thịt xông khói', category: 'meat', aliases: ['thit xong khoi', 'ba rọi xông khói', 'bacon'], draw: bacon },
  { id: 'pork_liver', name: 'Gan heo', category: 'meat', aliases: ['gan heo', 'gan lợn', 'gan lon', 'pork liver'], draw: porkLiver },
  { id: 'salted_egg', name: 'Trứng muối', category: 'meat', aliases: ['trung muoi', 'trứng vịt muối', 'salted egg'], draw: saltedEgg },
  { id: 'lamb_chop', name: 'Thịt cừu', category: 'meat', aliases: ['thit cuu', 'sườn cừu', 'suon cuu', 'lamb', 'lamb chop'], draw: lambChop },

  { id: 'tuna', name: 'Cá ngừ', category: 'seafood', aliases: ['ca ngu', 'cá ngừ đại dương', 'tuna'], draw: tuna },
  { id: 'sea_bass', name: 'Cá chẽm', category: 'seafood', aliases: ['ca chem', 'cá vược', 'ca vuoc', 'sea bass', 'barramundi'], draw: seaBass },
  { id: 'grass_carp', name: 'Cá trắm', category: 'seafood', aliases: ['ca tram', 'cá trắm đen', 'grass carp', 'carp'], draw: grassCarp },
  { id: 'climbing_perch', name: 'Cá rô đồng', category: 'seafood', aliases: ['ca ro dong', 'cá rô', 'ca ro', 'climbing perch'], draw: climbingPerch },
  { id: 'scad', name: 'Cá nục', category: 'seafood', aliases: ['ca nuc', 'cá nục sồ', 'scad', 'horse mackerel'], draw: scad },
  { id: 'eel', name: 'Lươn', category: 'seafood', aliases: ['luon', 'lươn đồng', 'eel'], draw: eel },
  { id: 'frog', name: 'Ếch', category: 'seafood', aliases: ['ech', 'ếch đồng', 'frog'], draw: frog },
  { id: 'octopus', name: 'Bạch tuộc', category: 'seafood', aliases: ['bach tuoc', 'octopus'], draw: octopus },
  { id: 'blood_cockle', name: 'Sò huyết', category: 'seafood', aliases: ['so huyet', 'blood cockle', 'cockle'], draw: bloodCockle },
  { id: 'scallop', name: 'Sò điệp', category: 'seafood', aliases: ['so diep', 'scallop'], draw: scallop },
  { id: 'lobster', name: 'Tôm hùm', category: 'seafood', aliases: ['tom hum', 'lobster'], draw: lobster },
  { id: 'fish_cake', name: 'Chả cá', category: 'seafood', aliases: ['cha ca', 'fish cake'], draw: fishCake },

  { id: 'black_beans', name: 'Đậu đen', category: 'tofu', aliases: ['dau den', 'black beans', 'black bean'], draw: blackBeans },
  { id: 'white_beans', name: 'Đậu trắng', category: 'tofu', aliases: ['dau trang', 'white beans', 'navy beans'], draw: whiteBeans },
  { id: 'soybeans', name: 'Đậu nành', category: 'tofu', aliases: ['dau nanh', 'đậu tương', 'dau tuong', 'soybeans', 'soy bean'], draw: soyBeans },
  { id: 'peanut', name: 'Lạc', category: 'tofu', aliases: ['lac', 'đậu phộng', 'dau phong', 'peanut', 'peanuts'], draw: peanut },
  { id: 'cashew', name: 'Hạt điều', category: 'tofu', aliases: ['hat dieu', 'cashew', 'cashews'], draw: cashew },
  { id: 'lotus_seed', name: 'Hạt sen', category: 'tofu', aliases: ['hat sen', 'lotus seed', 'lotus seeds'], draw: lotusSeed },
  { id: 'lentils', name: 'Đậu lăng', category: 'tofu', aliases: ['dau lang', 'lentils', 'lentil'], draw: lentils },
  { id: 'chickpeas', name: 'Đậu gà', category: 'tofu', aliases: ['dau ga', 'chickpeas', 'garbanzo'], draw: chickpeas },
  { id: 'sesame', name: 'Hạt mè', category: 'tofu', aliases: ['hat me', 'vừng', 'hung', 'sesame', 'sesame seed'], draw: sesame },
];
