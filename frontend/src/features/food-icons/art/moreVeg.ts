import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, calyx, stem } from './shared';

function celery(p: ArtCanvas): void {
  for (const [x, top] of [[10, 12], [16, 9], [22, 12]] as const) {
    p.taper(x, 27, x, top, 2.2, 1.4, C.stem);
    p.stroke(x - 0.4, 26, x - 0.4, top + 2, C.greenLight, 0.4);
    p.leaf(x, top, x - 3, top - 5, 4, C.green, C.greenLight);
    p.leaf(x, top, x + 2, top - 6, 4, C.greenDark, C.greenLight);
  }
  p.rect(7, 23, 18, 2, C.greenLight);
  p.rect(7, 25, 18, 1, C.green);
}

function katuk(p: ArtCanvas): void {
  stem(p, 16, 27, 16, 5, C.greenDark, 0.7);
  for (let i = 0; i < 4; i++) {
    const y = 10 + i * 4;
    p.leaf(16, y, 8, y - 3, 4.4, C.green, C.greenLight);
    p.leaf(16, y + 2, 24, y - 1, 4.4, C.greenDark, C.greenLight);
  }
  p.leaf(16, 6, 13, 2, 3.6, C.greenLight, C.green);
  p.leaf(16, 6, 19, 2, 3.6, C.green, C.greenLight);
}

function amaranth(p: ArtCanvas): void {
  stem(p, 12, 27, 10, 9, '#7A3B4E', 0.7);
  stem(p, 20, 27, 23, 10, '#7A3B4E', 0.7);
  p.leaf(11, 12, 5, 7, 5, '#C94A5A', '#F08A8A');
  p.leaf(11, 17, 4, 14, 5, C.greenDark, C.greenLight);
  p.leaf(10, 22, 5, 21, 4.6, '#C94A5A', '#F08A8A');
  p.leaf(22, 13, 28, 8, 5, C.green, C.greenLight);
  p.leaf(22, 18, 29, 15, 5, '#C94A5A', '#F08A8A');
  p.leaf(21, 23, 27, 22, 4.6, C.greenDark, C.greenLight);
  p.leaf(12, 8, 9, 3, 3.6, '#C94A5A', '#F08A8A');
  p.leaf(22, 8, 24, 3, 3.6, '#C94A5A', '#F08A8A');
}

function malabar(p: ArtCanvas): void {
  p.stroke(9, 28, 12, 18, C.stemDark, 0.8);
  p.stroke(12, 18, 22, 10, C.stemDark, 0.7);
  p.stroke(8, 18, 6, 10, C.stemDark, 0.6);
  const leaf = (cx: number, cy: number, rx: number, ry: number, color: string, light: string) => {
    p.ellipse(cx, cy, rx, ry, C.greenDark);
    p.ellipse(cx, cy - 0.4, rx - 0.7, ry - 0.7, color);
    p.ellipse(cx - rx * 0.3, cy - ry * 0.35, rx * 0.35, ry * 0.3, light);
    p.stroke(cx, cy - ry + 1, cx, cy + ry - 1, C.greenLight, 0.4);
  };
  leaf(6, 9, 4.4, 5.4, C.green, C.greenLight);
  leaf(13, 12, 5, 5.8, '#3F8F55', C.greenLight);
  leaf(23, 9, 4.6, 5.2, C.green, C.greenLight);
  leaf(18, 21, 5.2, 5.8, '#3F8F55', C.greenLight);
  leaf(9, 21, 3.8, 4.4, C.green, C.greenLight);
}

function gotuKola(p: ArtCanvas): void {
  stem(p, 16, 28, 16, 22, C.green, 0.6);
  stem(p, 16, 22, 8, 17, C.green, 0.5);
  stem(p, 16, 22, 24, 17, C.green, 0.5);
  const fan = (cx: number, cy: number, r: number, color: string, light: string) => {
    p.circle(cx, cy, r, C.greenDark);
    p.circle(cx, cy, r - 0.7, color);
    p.ellipse(cx - r * 0.3, cy - r * 0.3, r * 0.34, r * 0.26, light);
    p.dots([[cx, cy - r + 1], [cx, cy], [cx - r + 1.4, cy + r - 2], [cx + r - 1.4, cy + r - 2]], C.greenDark, 0.6);
  };
  fan(7, 14, 5, '#4E9B55', C.greenLight);
  fan(25, 14, 5, '#4E9B55', C.greenLight);
  fan(16, 9, 5.6, '#5EAE5E', C.greenLight);
  fan(12, 22, 4.6, '#4E9B55', C.greenLight);
  fan(21, 22, 4.6, '#4E9B55', C.greenLight);
}

function perilla(p: ArtCanvas): void {
  stem(p, 16, 28, 16, 6, '#5B3E5E', 0.7);
  p.leaf(16, 17, 6, 8, 7, '#4E8B56', C.greenLight);
  p.leaf(16, 16, 26, 7, 7.4, C.green, C.greenLight);
  p.leaf(16, 13, 8, 4, 7.2, '#8C4E9C', C.purpleLight);
  p.leaf(16, 12, 23, 3, 6.4, '#7A4388', C.purpleLight);
  p.circle(16, 7, 1.6, '#C94A5A');
}

function balm(p: ArtCanvas): void {
  stem(p, 16, 28, 16, 6, C.greenDark, 0.7);
  for (let i = 0; i < 4; i++) {
    const y = 11 + i * 4;
    p.leaf(16, y, 8, y - 3, 4.6, C.green, C.greenLight);
    p.leaf(16, y, 24, y - 3, 4.6, C.greenLight, C.green);
  }
  p.leaf(16, 6, 12, 2, 4, C.green, C.greenLight);
  p.leaf(16, 6, 20, 2, 4, C.greenDark, C.greenLight);
}

function laksa(p: ArtCanvas): void {
  stem(p, 9, 28, 21, 12, '#7A3B4E', 0.6);
  for (let i = 0; i < 5; i++) {
    const x = 8 + i * 2.6;
    const y = 22 - i * 2.6;
    p.leaf(x, y, x - 3.5, y - 2.5, 3.4, C.green, C.greenLight);
    p.leaf(x, y, x + 4.5, y - 1, 3.4, C.greenDark, C.greenLight);
  }
  p.leaf(21, 12, 26, 6, 4, C.green, C.greenLight);
  p.leaf(21, 12, 16, 4, 3.6, C.greenDark, C.greenLight);
}

function mint(p: ArtCanvas): void {
  stem(p, 16, 28, 16, 6, C.greenDark, 0.7);
  for (let i = 0; i < 4; i++) {
    const y = 12 + i * 4;
    p.leaf(16, y, 7, y - 1, 5, '#4FA765', C.greenLight);
    p.leaf(16, y, 25, y - 1, 5, '#3E8E55', C.greenLight);
  }
  p.leaf(16, 6, 11, 2, 4.2, '#5EB874', C.greenLight);
  p.ellipse(16, 6, 3.4, 3, '#4FA765');
  p.circle(14, 5, 1.2, C.greenLight);
}

function chives(p: ArtCanvas): void {
  for (let i = 0; i < 5; i++) {
    const x = 8 + i * 4;
    p.taper(x, 28, x + (i - 2) * 0.8, 4 + (i % 2) * 2, 1.3, 0.9, i % 2 === 0 ? C.green : C.greenDark);
  }
  p.rect(7, 22, 19, 3, '#C98A3E');
  p.rect(7, 22, 19, 1, '#E8B45E');
  p.stroke(11, 27, 11, 18, C.greenLight, 0.4);
}

function leek(p: ArtCanvas): void {
  p.taper(16, 28, 16, 14, 3.4, 3, '#F1F5EC');
  p.taper(16, 15, 16, 10, 3, 2.4, C.stem);
  p.leaf(16, 11, 7, 3, 5, C.green, C.greenLight);
  p.leaf(16, 11, 14, 2, 5, C.greenDark, C.greenLight);
  p.leaf(16, 11, 21, 1, 5, C.green, C.greenLight);
  p.leaf(16, 11, 27, 5, 4.6, C.greenDark, C.greenLight);
  p.stroke(12, 27, 10, 29, C.creamDark, 0.4);
  p.stroke(17, 27, 18, 29, C.creamDark, 0.4);
  p.stroke(14, 27, 14, 29, C.creamDark, 0.4);
}

function galangal(p: ArtCanvas): void {
  p.ellipse(13, 19, 6, 4.6, '#C98F72');
  p.ellipse(20, 15, 5, 4, '#D9A588');
  p.ellipse(22, 22, 4.2, 3.6, '#C98F72');
  p.ellipse(12, 18.4, 4.6, 3, '#E9BFA2');
  p.stroke(9, 18, 10, 18, '#F3D9C4', 0.5);
  p.stroke(14, 20, 15, 20, '#F3D9C4', 0.5);
  p.stroke(19, 15, 20, 15, '#F3D9C4', 0.5);
  p.stroke(21, 23, 22, 23, '#F3D9C4', 0.5);
  p.leaf(18, 11, 21, 4, 3.6, C.green, C.greenLight);
  p.leaf(18, 11, 15, 4, 3.4, C.greenDark);
}

function turmeric(p: ArtCanvas): void {
  p.ellipse(12, 19, 6, 4.6, '#D96E14');
  p.ellipse(19, 15, 5.2, 4.2, '#E88420');
  p.ellipse(22, 22, 4.2, 3.6, '#D96E14');
  p.ellipse(12, 18.2, 4.6, 3, '#F5A02C');
  p.ellipse(19, 14.4, 3.8, 2.8, '#FFB53A');
  p.ellipse(22, 21.4, 3, 2.4, '#F5A02C');
  p.stroke(9, 18, 10, 18, '#FFD27A', 0.5);
  p.stroke(12, 20, 13, 20, '#FFD27A', 0.5);
  p.stroke(18, 14, 19, 14, '#FFD27A', 0.5);
  p.stroke(21, 22, 22, 22, '#FFD27A', 0.5);
}

function asparagus(p: ArtCanvas): void {
  for (const [x, top] of [[10, 6], [16, 4], [22, 7]] as const) {
    p.taper(x, 28, x, top, 2.1, 1.5, C.green);
    p.stroke(x - 0.4, 26, x - 0.4, top + 3, C.greenLight, 0.4);
    p.poly([[x - 1.6, top + 5], [x + 1.6, top + 5], [x, top + 2.4]], C.greenDark);
    p.poly([[x - 1.6, top + 9], [x + 1.6, top + 9], [x + 1.6, top + 7.4], [x - 1.6, top + 7.4]], '#3E8E55');
    p.poly([[x - 1.4, top], [x + 1.4, top], [x, top - 2.2]], C.purpleLight);
  }
  p.rect(8, 21, 17, 2, '#E8B45E');
  p.rect(8, 21, 17, 0.8, '#F5D48A');
}

function bambooShoot(p: ArtCanvas): void {
  p.poly([[16, 3], [24, 12], [25, 25], [16, 29], [7, 25], [8, 12]], '#D9B26E');
  p.poly([[16, 5], [22, 13], [23, 24], [16, 27], [9, 24], [10, 13]], '#F0D495');
  for (let i = 0; i < 3; i++) {
    const y = 10 + i * 6;
    p.poly([[16, y - 4], [22 - i, y + 2], [16, y + 1], [10 + i, y + 2]], '#B5844E');
    p.poly([[16, y - 3], [20 - i, y + 1.4], [16, y + 0.4]], '#F7E7BE');
  }
  p.poly([[16, 2], [18, 6], [16, 8], [14, 6]], '#8FA64A');
  p.poly([[10, 25], [16, 28], [22, 25], [16, 23]], '#D9B26E');
}

function chayote(p: ArtCanvas): void {
  p.ellipse(16, 20, 8, 8.5, '#5E9E52');
  p.ellipse(16, 19.5, 7.5, 8, '#A9CF62');
  p.ellipse(14, 16, 3.2, 4.2, '#CBE38A');
  p.stroke(16, 12.5, 16, 27.5, '#7CA84A', 0.7);
  p.stroke(11, 16, 12, 24, '#7CA84A', 0.5);
  p.dots([[13, 14], [18, 22], [12, 23], [20, 17]], '#7CA84A', 0.8);
  p.stroke(16, 11.5, 18, 7, C.greenDark, 0.6);
  p.leaf(18, 7, 22, 4, 3.4, C.green, C.greenLight);
  p.taper(15, 11, 13, 8, 0.8, 0.5, C.greenDark);
}

function luffa(p: ArtCanvas): void {
  p.taper(8, 25, 23, 8, 4.4, 3.6, '#3F8F55');
  p.taper(8, 24, 23, 7.5, 3.8, 3, '#5EB066');
  p.stroke(10, 24, 22, 10, '#8FCF78', 0.5);
  p.stroke(9, 21, 21, 7.5, '#4E9B55', 0.4);
  p.stroke(11, 26, 23, 12, '#4E9B55', 0.4);
  p.stroke(23, 8, 26, 5, C.stemDark, 0.6);
  p.leaf(26, 5, 29, 3, 2.8, C.green, C.greenLight);
  p.circle(26, 7, 2, C.yellow);
  p.circle(26, 7, 1, C.yellowLight);
}

function bitterMelon(p: ArtCanvas): void {
  p.taper(16, 6, 16, 27, 3.8, 4.4, '#2E7B45');
  p.taper(16, 6, 16, 27, 3.2, 3.8, '#4EAA62');
  p.stroke(14.6, 10, 14.6, 25, '#8FCF78', 0.4);
  for (let i = 0; i < 6; i++) {
    const y = 9 + i * 3;
    p.circle(12.4 + (i % 2) * 0.6, y, 1, '#2E7B45');
    p.circle(19.6 - (i % 2) * 0.6, y + 1.2, 1, '#2E7B45');
    p.circle(16, y + 1.6, 0.9, '#3F9255');
  }
  p.stroke(16, 5.5, 19, 2.4, C.stemDark, 0.6);
  p.leaf(19, 3, 24, 2, 3, C.green, C.greenLight);
}

function okra(p: ArtCanvas): void {
  for (const [x0, y0, x1, y1] of [[8, 27, 14, 6], [16, 28, 18, 5], [24, 26, 22, 8]] as const) {
    p.taper(x0, y0, x1, y1, 2.2, 1.8, '#2E7B45');
    p.taper(x0 - 0.3, y0, x1 - 0.3, y1, 1.6, 1.2, '#57A85A');
    p.stroke(x0 - 0.8, y0 - 3, x1 - 0.8, y1 + 3, '#8FCF78', 0.4);
    p.poly([[x1 - 2, y1], [x1 + 2, y1], [x1, y1 - 2.6]], '#4E9B55');
    p.rect(x1 - 1.4, y1 + 1.5, 2.8, 1.4, '#3F8A4C');
  }
}

function broccoli(p: ArtCanvas): void {
  p.taper(16, 28, 16, 17, 3.4, 3, '#C8E3A8');
  p.stroke(16, 27, 16, 20, '#9CC97E', 0.5);
  const floret = (cx: number, cy: number, r: number) => {
    p.circle(cx, cy, r, '#2E7B45');
    p.circle(cx, cy - 0.4, r - 0.8, '#3F9255');
    p.dots([[cx - r * 0.4, cy - r * 0.4], [cx + r * 0.3, cy - r * 0.5], [cx, cy + r * 0.3]], '#57A85A', 1);
  };
  floret(9, 13, 4.6);
  floret(23, 13, 4.6);
  floret(16, 9, 5.4);
  floret(12.5, 16, 4.4);
  floret(19.5, 16, 4.4);
  p.leaf(11, 21, 5, 21, 4, C.greenLight, C.green);
  p.leaf(21, 21, 27, 21, 4, C.greenLight, C.green);
}

function cauliflower(p: ArtCanvas): void {
  const floret = (cx: number, cy: number, r: number) => {
    p.circle(cx, cy, r, '#D6C29C');
    p.circle(cx, cy - 0.4, r - 0.8, C.cream);
    p.dots([[cx - r * 0.3, cy - r * 0.3], [cx + r * 0.3, cy], [cx - r * 0.1, cy + r * 0.3]], '#FFFDF2', 1);
  };
  floret(9, 15, 4.6);
  floret(23, 15, 4.6);
  floret(16, 10, 5.6);
  floret(12.5, 17, 4.4);
  floret(19.5, 17, 4.4);
  p.leaf(10, 22, 4, 25, 5, C.green, C.greenLight);
  p.leaf(22, 22, 28, 25, 5, C.green, C.greenLight);
  p.ellipse(16, 25, 7.5, 3, C.green);
  p.ellipse(16, 24.4, 6.2, 2, C.greenLight);
}

function oysterMushroom(p: ArtCanvas): void {
  const cap = (cx: number, cy: number, rx: number, ry: number, color: string, dark: string) => {
    p.ellipse(cx, cy, rx, ry, dark);
    p.ellipse(cx, cy - 0.5, rx - 0.8, ry - 0.8, color);
    p.ellipse(cx - rx * 0.25, cy - ry * 0.3, rx * 0.4, ry * 0.3, C.white);
  };
  p.taper(16, 28, 16, 18, 2.4, 2, '#D6C29C');
  cap(10, 14, 6.4, 5, '#B8B0A0', '#8C8475');
  cap(22, 13, 6.2, 5, '#C8C0B0', '#8C8475');
  cap(16, 9, 6.6, 5.2, '#B8B0A0', '#8C8475');
  cap(14, 20, 5, 3.8, '#D6CEB8', '#A09685');
  p.stroke(10, 16, 11, 18, '#8C8475', 0.4);
  p.stroke(22, 15, 21, 17, '#8C8475', 0.4);
}

function kingOyster(p: ArtCanvas): void {
  p.taper(11, 27, 11, 13, 3.8, 3.2, '#D6C29C');
  p.taper(11, 27, 11, 13, 3.1, 2.5, '#F3EAD8');
  p.stroke(10, 25, 10, 15, C.white, 0.4);
  p.ellipse(11, 11, 4.4, 2.4, '#B5844E');
  p.ellipse(11, 10.4, 3.6, 1.7, '#D9A268');
  p.taper(21, 28, 21, 9, 3.6, 3, '#D6C29C');
  p.taper(21, 28, 21, 9, 2.9, 2.3, '#F3EAD8');
  p.stroke(20, 26, 20, 11, C.white, 0.4);
  p.ellipse(21, 7, 4.2, 2.4, '#B5844E');
  p.ellipse(21, 6.4, 3.4, 1.7, '#D9A268');
}

function babyCorn(p: ArtCanvas): void {
  for (const [x, y, w, h] of [[8, 13, 4.4, 12], [14, 11, 4.6, 14], [20, 13, 4.4, 12]] as const) {
    p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, '#C99A24');
    p.ellipse(x + w / 2, y + h / 2, w / 2 - 0.7, h / 2 - 0.7, '#F5C842');
    for (let i = 0; i < 5; i++) p.rect(x + 0.6, y + 2 + i * 2, w - 1.2, 0.8, '#E0A82A');
  }
  p.poly([[5, 25], [10, 21], [14, 27], [8, 28]], C.green);
  p.poly([[27, 25], [22, 21], [18, 27], [24, 28]], C.greenDark);
  p.rect(7, 25, 18, 2.4, '#8FA64A');
}

function cowpea(p: ArtCanvas): void {
  for (const [y0, y1, x] of [[8, 27, 11], [6, 28, 16], [9, 28, 21]] as const) {
    p.taper(x, y0, x, y1, 1.9, 2.1, '#3F8F55');
    p.taper(x - 0.3, y0, x - 0.3, y1, 1.3, 1.5, '#7BC27A');
    for (let i = 0; i < 5; i++) p.circle(x, y0 + 3 + i * 3.8, 0.8, '#4E9B55');
    p.circle(x, y0 - 0.6, 1.1, C.stemDark);
  }
  p.rect(8, 18, 16, 2.2, '#E8B45E');
  p.rect(8, 18, 16, 0.8, '#F5D48A');
}

function yam(p: ArtCanvas): void {
  p.ellipse(16, 18, 8.5, 7, '#7A4E2C');
  p.ellipse(16, 17, 8, 6.4, '#A06A3E');
  p.ellipse(11, 13, 4.2, 3.6, '#8B5A36');
  p.ellipse(11, 12.4, 3.6, 3, '#B88458');
  p.stroke(7, 17, 8, 20, '#5D3A22', 0.4);
  p.stroke(12, 23, 16, 24, '#5D3A22', 0.4);
  p.stroke(19, 15, 21, 19, '#5D3A22', 0.4);
  p.stroke(15, 12, 17, 14, '#5D3A22', 0.4);
  p.stroke(22, 21, 24, 17, C.stemDark, 0.6);
  p.stroke(24, 20, 27, 23, C.stemDark, 0.5);
  p.dots([[9, 22], [20, 12], [24, 17], [13, 19]], '#6E4A2C', 0.8);
}

function lotusRoot(p: ArtCanvas): void {
  p.ellipse(11, 19, 5, 8.5, '#B5844E');
  p.ellipse(11, 19, 4.3, 7.8, '#E6BC82');
  p.stroke(11, 13, 11, 25, '#B5844E', 0.5);
  p.stroke(8, 15, 8, 24, '#C99A6A', 0.4);
  p.stroke(14, 15, 14, 24, '#C99A6A', 0.4);
  p.ellipse(23, 16, 5.4, 5.4, '#B5844E');
  p.ellipse(23, 16, 4.6, 4.6, '#F3E6C8');
  for (const [dx, dy] of [[0, 0], [-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6], [0, -2.6], [0, 2.6]] as const) {
    p.ellipse(23 + dx, 16 + dy, 0.9, 0.8, '#B8A78A');
  }
  p.ellipse(23, 16, 1.1, 1.1, C.tanDark);
  p.taper(16, 22, 27, 24, 2, 1.6, '#C99A6A');
}

function roundEggplant(p: ArtCanvas): void {
  const egg = (cx: number, cy: number, r: number, body: string, dark: string) => {
    p.circle(cx, cy, r, dark);
    p.circle(cx, cy - 0.3, r - 0.7, body);
    p.ellipse(cx - r * 0.3, cy - r * 0.3, r * 0.3, r * 0.22, C.white);
    calyx(p, cx, cy - r + 0.8, C.greenDark, 4);
    p.stroke(cx, cy - r - 1, cx, cy - r - 2.6, C.stemDark, 0.6);
  };
  egg(11, 12, 4.6, '#F0E6D0', '#C8B896');
  egg(21, 12, 4.4, '#F0E6D0', '#C8B896');
  egg(9, 23, 4.8, '#8C4E9C', C.purpleDark);
  egg(16, 21, 5, '#F0E6D0', '#C8B896');
  egg(23, 23, 4.6, '#8C4E9C', C.purpleDark);
}

function watercress(p: ArtCanvas): void {
  for (const [x, top] of [[9, 12], [14, 8], [19, 8], [24, 12]] as const) {
    p.stroke(x, 28, x + (x - 16) * 0.12, top, C.stem, 0.6);
    p.circle(x + (x - 16) * 0.25, top, 3.4, C.greenDark);
    p.circle(x + (x - 16) * 0.25, top - 0.4, 2.8, '#4E9B55');
    p.ellipse(x + (x - 16) * 0.25 - 1, top - 1.4, 1.2, 0.8, C.greenLight);
  }
  p.rect(8, 21, 17, 2, '#E8B45E');
  p.rect(8, 21, 17, 0.8, '#F5D48A');
}

export const MORE_VEG_ARTS: FoodArtDef[] = [
  { id: 'celery', name: 'Cần tây', category: 'veg', aliases: ['celery', 'cần tàu'], draw: celery },
  { id: 'katuk', name: 'Rau ngót', category: 'veg', aliases: ['rau ngot', 'katuk', 'sauropus'], draw: katuk },
  { id: 'amaranth', name: 'Rau dền', category: 'veg', aliases: ['rau den', 'rau dền đỏ', 'amaranth'], draw: amaranth },
  { id: 'malabar', name: 'Rau mồng tơi', category: 'veg', aliases: ['mong toi', 'malabar spinach', 'rau mồng tơi đỏ'], draw: malabar },
  { id: 'gotu_kola', name: 'Rau má', category: 'veg', aliases: ['rau ma', 'gotu kola', 'pennywort'], draw: gotuKola },
  { id: 'perilla', name: 'Tía tô', category: 'veg', aliases: ['tia to', 'perilla', 'shiso'], draw: perilla },
  { id: 'balm', name: 'Kinh giới', category: 'veg', aliases: ['kinh gioi', 'Vietnamese balm', 'lemon balm'], draw: balm },
  { id: 'laksa', name: 'Rau răm', category: 'veg', aliases: ['rau ram', 'laksa leaf', 'Vietnamese coriander'], draw: laksa },
  { id: 'mint', name: 'Húng lủi', category: 'veg', aliases: ['hung lui', 'bạc hà', 'bac ha', 'mint', 'spearmint'], draw: mint },
  { id: 'chives', name: 'Hẹ', category: 'veg', aliases: ['he la', 'chives', 'garlic chives'], draw: chives },
  { id: 'leek', name: 'Tỏi tây', category: 'veg', aliases: ['toi tay', 'leek', 'hành boaro'], draw: leek },
  { id: 'galangal', name: 'Riềng', category: 'veg', aliases: ['rieng', 'galangal', 'củ riềng'], draw: galangal },
  { id: 'turmeric', name: 'Nghệ', category: 'veg', aliases: ['nghe', 'củ nghệ', 'turmeric'], draw: turmeric },
  { id: 'asparagus', name: 'Măng tây', category: 'veg', aliases: ['mang tay', 'asparagus'], draw: asparagus },
  { id: 'bamboo_shoot', name: 'Măng tươi', category: 'veg', aliases: ['mang tuoi', 'măng tre', 'bamboo shoot'], draw: bambooShoot },
  { id: 'chayote', name: 'Su su', category: 'veg', aliases: ['su su', 'chayote', 'trái su'], draw: chayote },
  { id: 'luffa', name: 'Mướp hương', category: 'veg', aliases: ['muop huong', 'mướp', 'muop', 'luffa'], draw: luffa },
  { id: 'bitter_melon', name: 'Mướp đắng', category: 'veg', aliases: ['muop dang', 'khổ qua', 'kho qua', 'bitter melon'], draw: bitterMelon },
  { id: 'okra', name: 'Đậu bắp', category: 'veg', aliases: ['dau bap', 'okra', 'gumbo'], draw: okra },
  { id: 'broccoli', name: 'Bông cải xanh', category: 'veg', aliases: ['bong cai xanh', 'súp lơ xanh', 'sup lo xanh', 'broccoli'], draw: broccoli },
  { id: 'cauliflower', name: 'Bông cải trắng', category: 'veg', aliases: ['bong cai trang', 'súp lơ trắng', 'sup lo trang', 'cauliflower'], draw: cauliflower },
  { id: 'oyster_mushroom', name: 'Nấm bào ngư', category: 'veg', aliases: ['nam bao ngu', 'oyster mushroom'], draw: oysterMushroom },
  { id: 'king_oyster', name: 'Nấm đùi gà', category: 'veg', aliases: ['nam dui ga', 'king oyster mushroom', 'eryngii'], draw: kingOyster },
  { id: 'baby_corn', name: 'Bắp non', category: 'veg', aliases: ['bap non', 'bắp bao tử', 'baby corn'], draw: babyCorn },
  { id: 'cowpea', name: 'Đậu đũa', category: 'veg', aliases: ['dau dua', 'cowpea', 'yardlong bean'], draw: cowpea },
  { id: 'yam', name: 'Khoai từ', category: 'veg', aliases: ['khoai tu', 'khoai mỡ', 'khoai mo', 'yam'], draw: yam },
  { id: 'lotus_root', name: 'Củ sen', category: 'veg', aliases: ['cu sen', 'ngó sen', 'ngo sen', 'lotus root'], draw: lotusRoot },
  { id: 'round_eggplant', name: 'Cà pháo', category: 'veg', aliases: ['ca phao', 'cà tròn', 'round eggplant'], draw: roundEggplant },
  { id: 'watercress', name: 'Cải xoong', category: 'veg', aliases: ['cai xoong', 'xà lách xoong', 'watercress'], draw: watercress },
];
