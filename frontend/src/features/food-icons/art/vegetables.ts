import type { FoodArtDef } from '../artCanvas';
import { ArtCanvas } from '../artCanvas';
import { C, calyx, leafSpray, sheen, stem } from './shared';

function tomato(p: ArtCanvas): void {
  p.ellipse(17, 18.5, 8.6, 8.2, C.redDark);
  p.ellipse(15.5, 17.5, 8.4, 8, C.red);
  p.ellipse(12.6, 14.2, 2.4, 1.6, C.redLight);
  sheen(p, 11.5, 13.2, 2, 1);
  p.stroke(10.5, 21, 11.5, 23.5, C.redDark, 0.45);
  p.stroke(21.5, 20, 20.5, 23, C.redDark, 0.45);
  calyx(p, 15.5, 10.2, C.greenDark, 5.6);
  stem(p, 15.5, 9.4, 18.5, 5.4, C.greenDark, 0.8);
}

function carrot(p: ArtCanvas): void {
  p.leaf(21, 13, 27, 4.5, 3.8, C.green, C.greenLight);
  p.leaf(21, 13, 23, 2.5, 3.4, C.greenDark);
  p.leaf(21, 13, 16, 3.5, 3.4, C.green, C.greenLight);
  p.leaf(21, 13, 11, 8, 3.2, C.greenLight);
  stem(p, 21, 13, 20, 10, C.stemDark, 0.7);
  p.taper(21, 13, 10, 27.5, 5.4, 0.7, C.orangeDark);
  p.taper(20.4, 12.6, 10.8, 26.2, 4.8, 0.6, C.orange);
  p.taper(19.4, 14.2, 13.2, 22.6, 1.5, 0.5, C.orangeLight);
  p.stroke(15.2, 17.2, 14, 18.8, C.orangeDark, 0.4);
  p.stroke(18, 20, 16.8, 21.6, C.orangeDark, 0.4);
  p.stroke(13, 22.2, 11.8, 23.8, C.orangeDark, 0.4);
}

function potato(p: ArtCanvas): void {
  p.ellipse(13, 16.5, 7, 6, C.tanDark);
  p.ellipse(21, 18.5, 6.5, 6.5, C.tanDark);
  p.ellipse(16, 17.5, 8.5, 7, '#C99758');
  p.ellipse(13, 15.5, 5.2, 4.4, '#D8AB6C');
  p.ellipse(21, 19, 4.4, 4, '#BF8A4E');
  p.ellipse(12, 13.8, 2.4, 1.5, '#E7C28A');
  p.dots([[10.5, 15.5], [18, 12.5], [23, 17.5], [14, 21], [20, 22.5], [9, 19]], C.brownDark, 1);
  p.dots([[11, 14.5], [18.5, 11.5], [23.5, 16.5]], '#E7C28A', 1);
}

function sweetPotato(p: ArtCanvas): void {
  p.taper(8, 21, 25, 11, 5, 2.2, '#7E334A');
  p.taper(8.5, 20, 24.5, 11, 4.2, 1.8, '#B5506B');
  p.taper(10, 19, 22, 12, 1.3, 0.8, '#D07A8B');
  p.circle(26, 11, 2.6, C.creamDark);
  p.circle(26, 11, 1.7, '#F2D08A');
  p.dots([[12, 19], [17, 16], [20, 14], [15, 21]], '#7E334A', 1);
  stem(p, 8, 21, 5, 23, C.brownDark, 0.6);
}

function taro(p: ArtCanvas): void {
  p.ellipse(16, 19, 8.5, 7, C.brownDark);
  p.ellipse(16, 18, 8, 6.5, '#8D6A4F');
  p.ellipse(16, 18, 6, 4.8, '#A98669');
  p.ellipse(16, 18, 4, 3.2, '#8D6A4F');
  p.ellipse(16, 18, 2, 1.6, '#6E5039');
  p.stroke(10, 17, 12, 22, C.brownDark, 0.4);
  p.stroke(22, 17, 20, 22, C.brownDark, 0.4);
  p.stroke(9, 21, 7, 24, C.brownDark, 0.4);
  p.stroke(23, 21, 25, 24, C.brownDark, 0.4);
  p.rect(15, 9, 2, 4, C.stemDark);
  p.leaf(16, 9, 12, 4, 3.2, C.green);
  p.leaf(16, 9, 20, 4, 3.2, C.green);
}

function cassava(p: ArtCanvas): void {
  p.taper(6, 13, 26, 20, 4.4, 2.2, C.brownDark);
  p.taper(6.5, 12.5, 25.5, 19.5, 3.7, 1.8, '#8A6547');
  p.taper(8, 12, 24, 18.5, 1.2, 0.8, '#B58E68');
  p.circle(27, 20, 2.4, C.creamDark);
  p.circle(27, 20, 1.4, C.cream);
  p.stroke(11, 12, 12, 15, C.brownDark, 0.4);
  p.stroke(17, 15, 18, 18, C.brownDark, 0.4);
  p.stroke(22, 17, 23, 20, C.brownDark, 0.4);
  stem(p, 6, 13, 4, 11, C.brownDark, 0.6);
}

function daikon(p: ArtCanvas): void {
  p.leaf(16, 12, 9, 3.5, 4.6, C.green, C.greenLight);
  p.leaf(16, 12, 16, 2, 4.2, C.greenDark);
  p.leaf(16, 12, 23, 3.5, 4.6, C.green, C.greenLight);
  stem(p, 16, 12, 16, 8, C.stemDark, 0.6);
  p.taper(16, 12, 15, 28, 6, 1.2, '#CFD3CC');
  p.taper(15.5, 12, 14.5, 27, 5.2, 1, '#F2F0E6');
  p.taper(14, 15, 14, 24, 1.5, 0.8, C.white);
  p.stroke(12, 17, 13, 18, '#D8DBD2', 0.4);
  p.stroke(17, 20, 18, 21, '#D8DBD2', 0.4);
  p.stroke(12.5, 23, 13.5, 24, '#D8DBD2', 0.4);
}

function beet(p: ArtCanvas): void {
  p.leaf(16, 13, 9, 3.5, 4.6, C.greenDark, '#C0507A');
  p.leaf(16, 13, 17, 2, 4.2, C.green, '#C0507A');
  p.leaf(16, 13, 24, 4.5, 4.6, C.greenDark);
  stem(p, 16, 13, 10, 5.5, '#B04A6A', 0.6);
  stem(p, 16, 13, 23, 6, '#B04A6A', 0.6);
  p.ellipse(16, 20, 7.5, 6.5, '#8E2C55');
  p.ellipse(16, 19.5, 7, 6, '#B83A6B');
  p.ellipse(13, 17.5, 2.2, 1.4, '#DE6D96');
  p.taper(16, 25, 17, 30, 1.4, 0.4, '#A02D59');
  p.stroke(10, 20, 12, 23, '#8E2C55', 0.4);
  p.stroke(21, 19, 20, 23, '#8E2C55', 0.4);
}

function kohlrabi(p: ArtCanvas): void {
  p.leaf(10, 13, 4.5, 6.5, 4.2, C.green, C.greenLight);
  p.leaf(22, 13, 27.5, 6.5, 4.2, C.greenDark);
  p.leaf(16, 12, 16, 4.5, 3.6, C.green, C.greenLight);
  stem(p, 16, 13, 16, 9, C.stemDark, 0.6);
  p.ellipse(16, 19, 7.5, 7, '#8DB36B');
  p.ellipse(15.5, 18.5, 6.8, 6.3, '#BFD98C');
  p.ellipse(13, 16.5, 2.2, 1.5, '#DCEBAC');
  p.stroke(10, 19, 12, 17, '#9BB87A', 0.4);
  p.stroke(22, 19, 20, 17, '#9BB87A', 0.4);
  p.rect(15, 25, 2, 3, C.stemDark);
}

function pumpkin(p: ArtCanvas): void {
  p.ellipse(11.5, 19, 5, 6.5, '#D96A1E');
  p.ellipse(20.5, 19, 5, 6.5, '#D96A1E');
  p.ellipse(16, 19, 8, 7.5, '#EE7F2D');
  p.ellipse(15, 17, 5.5, 5.5, '#F59A3F');
  p.ellipse(12.5, 15.5, 2, 1.4, C.orangeLight);
  p.stroke(11.5, 14, 11.5, 24, '#C85D17', 0.4);
  p.stroke(20.5, 14, 20.5, 24, '#C85D17', 0.4);
  p.rect(15, 10, 3, 4, '#7E6B35');
  p.rect(15, 10, 1, 4, '#A58A45');
  p.taper(18, 11, 22, 9, 0.6, 0.4, '#7E6B35');
}

function winterMelon(p: ArtCanvas): void {
  p.ellipse(16, 18, 7.5, 10, '#2F5E38');
  p.ellipse(15.5, 17.5, 7, 9.5, '#3F7B47');
  p.ellipse(14, 17, 4.8, 8, '#5E9C62');
  p.ellipse(12.5, 14, 1.8, 3, '#79B27A');
  p.dots([[11, 20], [20, 13], [18, 22], [13, 11]], '#A8C9A0', 1);
  p.rect(15, 7, 2, 4, C.brown);
  p.rect(15, 7, 1, 4, C.brownLight);
}

function zucchini(p: ArtCanvas): void {
  p.taper(8, 23, 24, 11, 4.8, 4.2, '#2F5E38');
  p.taper(8.5, 22.5, 23.5, 11, 4, 3.6, '#3E7544');
  p.taper(10, 21, 22, 12, 1.2, 1.1, '#79A85E');
  p.stroke(9, 19, 21, 11, '#5E9A4E', 0.45);
  p.stroke(11, 22, 23, 14, '#5E9A4E', 0.45);
  p.rect(24, 9, 3, 2, '#8FBF6A');
  p.circle(6, 24, 2.2, C.yellow);
  p.circle(6, 24, 1.2, C.yellowDark);
}

function cucumber(p: ArtCanvas): void {
  p.taper(8, 21, 25, 14, 4.6, 4.2, '#2F6638');
  p.taper(8.5, 20.5, 24.5, 13.8, 3.9, 3.5, '#3F8048');
  p.taper(10, 19, 22, 14, 1.2, 1.1, '#79B466');
  p.dots([[11, 17], [14, 22], [18, 16], [21, 20], [23, 16], [9, 22]], '#A9D08E', 1);
  stem(p, 24, 14, 28, 12, C.stemDark, 0.6);
  p.circle(6, 22, 2, C.yellow);
}

function eggplant(p: ArtCanvas): void {
  p.ellipse(16, 20, 7.2, 8.5, '#5E2F6E');
  p.ellipse(15.5, 19, 6.6, 8, C.purple);
  p.taper(13, 15, 14, 24, 1.6, 1.1, C.purpleLight);
  p.ellipse(19, 22, 2.5, 3, '#6E3B80');
  p.circle(16, 28, 1.2, '#5E2F6E');
  p.ellipse(16, 11, 4, 2.5, C.greenDark);
  p.leaf(16, 11, 11, 13, 3.4, C.green);
  p.leaf(16, 11, 21, 13, 3.4, C.green);
  stem(p, 16, 10, 19, 6, C.greenDark, 0.8);
}

function cabbage(p: ArtCanvas): void {
  p.circle(16, 18, 10, '#7FAE63');
  p.circle(15.5, 17.5, 9.2, '#9CC77A');
  p.ellipse(16, 17, 7, 6.5, '#B7DB91');
  p.ellipse(16, 16.5, 4.2, 3.8, '#D3EAB4');
  p.stroke(16, 17, 11, 12, '#7FAE63', 0.45);
  p.stroke(16, 17, 21, 12, '#7FAE63', 0.45);
  p.stroke(16, 17, 12, 22, '#7FAE63', 0.45);
  p.stroke(16, 17, 20, 22, '#7FAE63', 0.45);
  p.leaf(10, 20, 6, 15, 3.5, '#6E9E57');
  p.leaf(22, 20, 26, 15, 3.5, '#6E9E57');
  p.rect(15, 27, 2, 2, C.stemDark);
}

function mustardGreens(p: ArtCanvas): void {
  p.leaf(16, 29, 8, 8, 6.5, C.greenDark, C.greenLight);
  p.leaf(16, 29, 13, 4, 6, C.green, C.greenLight);
  p.leaf(16, 29, 20, 4, 6, C.greenDark, C.greenLight);
  p.leaf(16, 29, 25, 9, 6.5, C.green, C.greenLight);
  p.dots([[8, 12], [11, 8], [18, 8], [23, 13], [14, 15], [19, 16]], C.greenPale, 1);
  p.rect(14, 27, 4, 2, C.stemDark);
}

function bokChoy(p: ArtCanvas): void {
  p.taper(13, 28, 11, 18, 2.2, 1.6, '#EFF3DC');
  p.taper(16, 28, 16, 16, 2.4, 1.8, '#F7F8E8');
  p.taper(19, 28, 21, 18, 2.2, 1.6, '#EFF3DC');
  p.ellipse(10, 12, 4.5, 6, C.greenDark);
  p.ellipse(16, 9, 4.8, 6.5, C.green);
  p.ellipse(22, 12, 4.5, 6, C.greenDark);
  p.ellipse(10, 11, 2.8, 4.2, C.greenLight);
  p.ellipse(16, 8, 2.8, 4.4, C.greenLight);
  p.ellipse(22, 11, 2.8, 4.2, C.greenLight);
  p.stroke(10, 16, 10, 11, C.greenPale, 0.4);
  p.stroke(16, 14, 16, 8, C.greenPale, 0.4);
  p.stroke(22, 16, 22, 11, C.greenPale, 0.4);
  p.rect(14, 27, 4, 2, '#DDE6C6');
}

function waterSpinach(p: ArtCanvas): void {
  p.taper(12, 29, 8, 14, 1.1, 0.8, C.stemDark);
  p.taper(16, 29, 17, 11, 1.1, 0.8, C.stemDark);
  p.taper(20, 29, 24, 15, 1.1, 0.8, C.stemDark);
  p.leaf(8, 14, 5, 8, 5, C.green, C.greenLight);
  p.leaf(8, 14, 11, 7, 5, C.greenDark);
  p.leaf(17, 11, 13, 5, 5.4, C.green, C.greenLight);
  p.leaf(17, 11, 21, 5, 5.4, C.greenDark);
  p.leaf(24, 15, 27, 9, 5, C.green);
  p.leaf(24, 15, 22, 21, 4.5, C.greenDark);
  p.rect(11, 27, 2, 2, C.stem);
  p.rect(15, 27, 2, 2, C.stem);
  p.rect(19, 27, 2, 2, C.stem);
}

function spinach(p: ArtCanvas): void {
  p.taper(16, 29, 11, 16, 1.2, 0.8, C.stemDark);
  p.taper(16, 29, 17, 14, 1.2, 0.8, C.stemDark);
  p.taper(16, 29, 22, 17, 1.2, 0.8, C.stemDark);
  p.leaf(11, 16, 6, 8, 8, C.greenDark, C.greenLight);
  p.leaf(17, 14, 17, 4, 8.5, C.green, C.greenLight);
  p.leaf(22, 17, 27, 9, 8, C.greenDark, C.greenLight);
  p.leaf(16, 21, 12, 24, 6, C.green);
  p.leaf(16, 21, 20, 24, 6, C.greenDark);
  p.dots([[8, 11], [13, 7], [20, 8], [25, 12]], C.greenPale, 1);
}

function lettuce(p: ArtCanvas): void {
  p.circle(16, 18, 9.5, '#6E9E57');
  p.circle(16, 17.5, 8.7, '#8FC46A');
  for (const [x, y] of [[8, 11], [16, 8], [24, 11], [26, 18], [23, 24], [16, 27], [9, 24], [6, 18]] as const) {
    p.circle(x, y, 2.6, '#B6DE8A');
  }
  p.ellipse(16, 18, 6, 5.5, '#CBE8A4');
  p.ellipse(16, 17, 3.5, 3, '#DFF2C2');
  p.stroke(16, 18, 11, 14, '#9CC77A', 0.45);
  p.stroke(16, 18, 21, 14, '#9CC77A', 0.45);
  p.stroke(16, 18, 13, 22, '#9CC77A', 0.45);
  p.stroke(16, 18, 19, 22, '#9CC77A', 0.45);
  p.rect(15, 27, 2, 2, C.stemDark);
}

function cilantroLeaf(p: ArtCanvas, cx: number, cy: number, scale: number): void {
  p.leaf(cx, cy, cx - 4.2 * scale, cy - 3.2 * scale, 3.2 * scale, C.green, C.greenLight);
  p.leaf(cx, cy, cx, cy - 5.2 * scale, 3.2 * scale, C.greenDark);
  p.leaf(cx, cy, cx + 4.2 * scale, cy - 3.2 * scale, 3.2 * scale, C.green, C.greenLight);
}

function cilantro(p: ArtCanvas): void {
  stem(p, 15, 29, 9, 14, C.stemDark, 0.6);
  stem(p, 16, 29, 17, 12, C.stemDark, 0.6);
  stem(p, 17, 29, 23, 16, C.stemDark, 0.6);
  cilantroLeaf(p, 9, 13, 1);
  cilantroLeaf(p, 17, 11, 1.1);
  cilantroLeaf(p, 23, 15, 0.95);
  p.dots([[7, 9], [17, 6], [26, 12]], C.greenPale, 1);
}

function scallion(p: ArtCanvas): void {
  p.ellipse(10, 26, 2.4, 2.8, C.cream);
  p.ellipse(15, 26, 2.2, 2.6, C.cream);
  p.ellipse(20, 26, 2.2, 2.6, C.cream);
  p.taper(10, 26, 6, 9, 1.6, 1, C.greenDark);
  p.taper(10.5, 26, 7, 8, 1.1, 0.7, C.green);
  p.taper(15, 26, 13, 5, 1.5, 0.9, C.greenDark);
  p.taper(15.5, 26, 14, 5, 1, 0.6, C.green);
  p.taper(20, 26, 24, 8, 1.6, 1, C.greenDark);
  p.taper(20.5, 26, 25, 9, 1.1, 0.7, C.green);
  p.stroke(11, 24, 7, 11, C.greenLight, 0.35);
  p.stroke(16, 24, 14, 7, C.greenLight, 0.35);
  p.stroke(21, 24, 24, 10, C.greenLight, 0.35);
  p.stroke(10, 29, 9, 30, C.creamDark, 0.4);
  p.stroke(15, 29, 15, 30, C.creamDark, 0.4);
  p.stroke(20, 29, 21, 30, C.creamDark, 0.4);
}

function shallot(p: ArtCanvas): void {
  p.ellipse(24, 22, 4, 4.5, '#7A3F62');
  p.taper(24, 18, 25, 14, 1.1, 0.4, '#7A3F62');
  p.ellipse(23, 21, 2.4, 2.8, '#8F4E72');
  p.ellipse(16, 19, 6.5, 7.5, '#7A3F62');
  p.ellipse(15.5, 18.5, 5.8, 6.8, '#8F4E72');
  p.taper(16, 13, 17, 8, 1.6, 0.5, '#8F4E72');
  p.ellipse(13, 17, 1.8, 3, '#C68AA8');
  p.ellipse(20, 19, 1.5, 2.5, '#6E3557');
  p.ellipse(16, 26, 3.2, 1.2, C.creamDark);
  p.stroke(13, 27, 12, 29, C.creamDark, 0.4);
  p.stroke(16, 27, 16, 30, C.creamDark, 0.4);
  p.stroke(19, 27, 20, 29, C.creamDark, 0.4);
}

function onion(p: ArtCanvas): void {
  p.ellipse(16, 19, 8.5, 9, '#8F6424');
  p.ellipse(16, 18.5, 8, 8.5, '#C9963F');
  p.ellipse(13, 16, 2.5, 4, '#E8C67D');
  p.stroke(9, 20, 10, 12, '#A97A2E', 0.45);
  p.stroke(12, 23, 14, 11, '#A97A2E', 0.45);
  p.stroke(20, 23, 19, 11, '#A97A2E', 0.45);
  p.stroke(23, 20, 22, 12, '#A97A2E', 0.45);
  p.taper(16, 11, 17, 5, 1.2, 0.5, C.creamDark);
  p.ellipse(16, 27, 3, 1.2, C.creamDark);
  p.stroke(14, 28, 13, 30, C.creamDark, 0.4);
  p.stroke(16, 28, 16, 30, C.creamDark, 0.4);
  p.stroke(18, 28, 19, 30, C.creamDark, 0.4);
}

function garlic(p: ArtCanvas): void {
  p.ellipse(16, 19, 8, 7.5, C.creamDark);
  p.ellipse(16, 18.5, 7.4, 7, '#F2ECDC');
  p.stroke(16, 11.5, 12, 25, '#C9B9A0', 0.5);
  p.stroke(16, 11.5, 20, 25, '#C9B9A0', 0.5);
  p.stroke(16, 11.5, 16, 26, '#C9B9A0', 0.5);
  p.stroke(12, 19, 13, 23, '#C39AB8', 0.4);
  p.stroke(20, 19, 19, 23, '#C39AB8', 0.4);
  p.rect(15, 9, 2, 4, C.creamDark);
  p.ellipse(16, 27, 3, 1.2, C.creamDark);
  p.stroke(13, 28, 12, 30, C.creamDark, 0.4);
  p.stroke(19, 28, 20, 30, C.creamDark, 0.4);
  p.ellipse(26, 23, 2.2, 3.5, C.cream);
  p.taper(26, 20, 26, 18, 0.9, 0.4, C.creamDark);
}

function ginger(p: ArtCanvas): void {
  // Củ gừng: thân ngang phình to, vài nhánh phụ ngắn.
  p.ellipse(15, 19.5, 7.5, 4.8, C.tanDark);
  p.ellipse(21.5, 20.5, 4.8, 3.6, C.tanDark);
  p.ellipse(9.5, 17.5, 4.4, 3.4, C.tanDark);
  p.ellipse(14, 24.5, 4.2, 2.9, C.tanDark);
  p.ellipse(22, 14.5, 3.6, 2.8, C.tanDark);

  p.ellipse(15, 19, 6.8, 4.1, '#D9A967');
  p.ellipse(21.3, 20, 4.1, 2.9, '#D9A967');
  p.ellipse(9.7, 17.2, 3.7, 2.7, '#D9A967');
  p.ellipse(14, 24, 3.5, 2.2, '#D9A967');
  p.ellipse(22, 14.2, 2.9, 2.1, '#D9A967');

  p.ellipse(12.5, 17.5, 3.2, 1.7, '#EFC98E');
  p.ellipse(20, 19, 1.8, 1.1, '#EFC98E');
  p.ellipse(9.5, 16.2, 1.5, 1, '#F3D6A2');
  p.ellipse(21.8, 13.2, 1.2, 0.8, '#F3D6A2');

  p.stroke(13, 20, 16, 21, '#A97A42', 0.4);
  p.stroke(17, 18.5, 19, 19.5, '#A97A42', 0.4);
  p.stroke(14.5, 23, 16, 24, '#A97A42', 0.4);
  p.dots([[11, 19], [18, 21], [21, 21]], '#8A5E33', 1);
  p.circle(6, 12, 1, '#D98A8A');
  p.circle(26, 11, 1, '#D98A8A');
}

function lemongrass(p: ArtCanvas): void {
  p.taper(11, 29, 8, 6, 1.6, 1.1, '#A9BE78');
  p.taper(15, 29, 16, 3, 1.7, 1.1, '#C8D68D');
  p.taper(19, 29, 24, 7, 1.6, 1.1, '#A9BE78');
  p.leaf(8, 8, 3, 4, 3.4, C.green);
  p.leaf(16, 5, 12, 2, 3, C.greenDark);
  p.leaf(24, 9, 29, 5, 3.2, C.green);
  for (const y of [22, 18, 14]) {
    p.stroke(9.5, y, 12.5, y - 0.5, C.stemDark, 0.4);
    p.stroke(13.5, y, 16.5, y - 0.5, C.stemDark, 0.4);
    p.stroke(17.5, y, 20.5, y - 0.5, C.stemDark, 0.4);
  }
  p.rect(10, 27, 3, 2, C.cream);
  p.rect(14, 27, 3, 2, C.cream);
  p.rect(18, 27, 3, 2, C.cream);
}

function chili(p: ArtCanvas): void {
  p.taper(14, 11, 8, 24, 2.2, 0.6, '#B52A22');
  p.taper(21, 12, 22, 17, 3.2, 2.9, '#D63428');
  p.taper(22, 17, 19, 22, 2.9, 2.2, '#E23B2E');
  p.taper(19, 22, 12, 26, 2.2, 0.7, '#D63428');
  p.taper(20, 13, 20, 17, 1, 0.8, C.redLight);
  p.taper(20, 18, 18, 22, 0.8, 0.6, C.redLight);
  p.ellipse(21, 11, 3.2, 1.8, C.greenDark);
  p.leaf(21, 11, 25, 13, 2.8, C.green);
  p.leaf(21, 11, 17, 13, 2.8, C.green);
  stem(p, 21, 10, 18, 5, C.greenDark, 0.7);
}

function kaffirLime(p: ArtCanvas): void {
  p.leaf(16, 27, 7, 7, 8, C.greenDark, C.greenLight);
  p.leaf(16, 27, 25, 7, 8, C.greenDark, C.greenLight);
  p.leaf(16, 25, 9, 9, 4, C.green, C.greenPale);
  p.leaf(16, 25, 23, 9, 4, C.green, C.greenPale);
  stem(p, 16, 28, 16, 24, C.stemDark, 0.7);
}

function thaiBasil(p: ArtCanvas): void {
  stem(p, 16, 29, 16, 6, '#7C5A8F', 0.7);
  p.leaf(16, 22, 9, 18, 5.5, C.green, '#8B5B9E');
  p.leaf(16, 22, 23, 18, 5.5, C.greenDark, '#8B5B9E');
  p.leaf(16, 17, 10, 13, 5.5, C.greenDark);
  p.leaf(16, 17, 22, 13, 5.5, C.green);
  p.leaf(16, 12, 11, 8, 5, C.green);
  p.leaf(16, 12, 21, 8, 5, C.greenDark);
  p.leaf(16, 8, 16, 3, 4.5, C.green, C.greenPale);
  p.dots([[15, 4], [17, 3], [16, 2]], C.purpleLight, 1);
}

function dill(p: ArtCanvas): void {
  stem(p, 16, 29, 16, 13, '#6E9E50', 0.4);
  // Ba tầng nhánh mảnh, đầu nhánh có hạt vàng nhạt.
  const tiers: [number, number][] = [[23, 6.5], [18, 7.5], [13, 6]];
  for (const [y, spread] of tiers) {
    p.stroke(16, y, 16 - spread, y - 4, '#7FB55C', 0.28);
    p.stroke(16, y, 16 + spread, y - 4, '#7FB55C', 0.28);
    p.stroke(16 - spread, y - 4, 16 - spread - 2.5, y - 7, '#8FC46A', 0.24);
    p.stroke(16 - spread, y - 4, 16 - spread + 1.5, y - 7.5, '#8FC46A', 0.24);
    p.stroke(16 + spread, y - 4, 16 + spread + 2.5, y - 7, '#8FC46A', 0.24);
    p.stroke(16 + spread, y - 4, 16 + spread - 1.5, y - 7.5, '#8FC46A', 0.24);
    p.dots([[16 - spread, y - 8], [16 + spread, y - 8], [16 - spread - 2.5, y - 8], [16 + spread + 2.5, y - 8]], C.yellowLight, 1);
  }
  p.dots([[16, 5], [14, 7], [18, 7]], C.yellowLight, 1);
}

function strawMushroom(p: ArtCanvas): void {
  p.ellipse(21, 20, 4.5, 4, C.brown);
  p.ellipse(21, 19, 4, 3.4, '#B07A52');
  p.rect(20, 22, 3, 5, C.cream);
  p.rect(22, 22, 1, 5, C.creamDark);
  p.ellipse(18, 13, 3, 2.6, '#C08A5E');
  p.rect(17, 14, 2, 3, C.cream);
  p.ellipse(12, 18, 5.2, 4.6, C.brownDark);
  p.ellipse(12, 17, 4.7, 4, '#C08A5E');
  p.rect(11, 20, 3, 6, C.cream);
  p.rect(13, 20, 1, 6, C.creamDark);
  p.ellipse(10, 16, 1.4, 1, '#D9AC7E');
  p.ellipse(20, 18, 1.2, 0.9, '#D9AC7E');
}

function shiitake(p: ArtCanvas): void {
  p.taper(15, 27, 16, 19, 2.2, 2.6, C.cream);
  p.stroke(14, 27, 14, 20, C.creamDark, 0.5);
  p.ellipse(16, 15, 11, 6.5, C.brownDark);
  p.ellipse(16, 14.5, 10, 5.5, '#7A4E2E');
  p.ellipse(16, 13.5, 8.5, 4.2, '#8A5A36');
  p.stroke(9, 12, 12, 14, '#E8D6B8', 0.5);
  p.stroke(14, 10, 15, 13, '#E8D6B8', 0.5);
  p.stroke(19, 12, 21, 14, '#E8D6B8', 0.5);
  p.stroke(8, 18, 24, 18, '#5D3A22', 0.5);
  p.stroke(9, 19, 23, 19, '#5D3A22', 0.4);
  p.ellipse(16, 18, 9, 2, '#6A4228');
}

function enoki(p: ArtCanvas): void {
  const tops: [number, number][] = [[10, 12], [12, 8], [14, 5], [17, 4], [19, 6], [21, 9], [22, 13]];
  for (const [x, y] of tops) {
    p.taper(x, 27, x + (x - 16) * 0.18, y + 2, 1.2, 1.1, C.white);
    p.taper(x + 0.5, 27, x + (x - 16) * 0.18 + 0.5, y + 2, 0.5, 0.5, '#D8CDB6');
  }
  for (const [x, y] of tops) {
    p.circle(x + (x - 16) * 0.18, y + 1, 2, '#F7F1E2');
    p.ellipse(x + (x - 16) * 0.18, y + 0.6, 1.7, 1, '#D8B98C');
  }
  p.rect(10, 26, 13, 2, '#E6DCC8');
}

function buttonMushroom(p: ArtCanvas): void {
  p.ellipse(16, 16, 10.5, 7, '#D8CBB4');
  p.ellipse(16, 14, 10.5, 7, '#F2EBDA');
  p.ellipse(14, 12, 4, 2.4, C.white);
  p.stroke(7, 18, 25, 18, '#8A7458', 0.6);
  for (const x of [9, 12, 15, 18, 21, 24]) p.stroke(x, 18, x, 20, '#B9A98F', 0.35);
  p.taper(15, 18, 16, 27, 2.8, 2.2, '#EAE0CC');
  p.stroke(18, 18, 18, 26, '#CFC2AA', 0.5);
  p.dots([[10, 11], [15, 9], [21, 12], [24, 15]], '#D8CBB4', 1);
}

function woodEar(p: ArtCanvas): void {
  // Mộc nhĩ: các thuỳ nấm nhăn nheo xếp quanh tâm.
  const lobes: [number, number, number][] = [
    [16, 10, 4.8], [9.5, 13.5, 4.4], [22.5, 13.5, 4.4],
    [8, 20, 4], [24, 20, 4], [12, 24, 3.8], [20, 24, 3.8],
  ];
  for (const [x, y, r] of lobes) p.circle(x, y, r, '#3F271B');
  for (const [x, y, r] of lobes) p.circle(x, y - 0.4, r - 0.8, '#5A3A28');
  p.ellipse(16, 17.5, 6.5, 5.5, '#4A2D1E');
  p.ellipse(16, 17.5, 5, 4, '#6B4630');
  p.ellipse(15, 16.5, 2.6, 1.8, '#8A5C3F');
  p.stroke(10, 12, 13, 15, '#B98E6C', 0.5);
  p.stroke(22, 12, 19, 15, '#B98E6C', 0.5);
  p.stroke(9, 20, 12, 19, '#B98E6C', 0.45);
  p.stroke(23, 20, 20, 19, '#B98E6C', 0.45);
  p.stroke(13, 24, 15, 21, '#B98E6C', 0.45);
  p.stroke(19, 24, 17, 21, '#B98E6C', 0.45);
  p.dots([[14, 18], [18, 18], [16, 20], [12, 16], [20, 16]], '#3F271B', 1);
  p.rect(15, 26, 2, 3, C.tanDark);
}

export const VEGETABLE_ARTS: FoodArtDef[] = [
  { id: 'tomato', name: 'Cà chua', category: 'veg', aliases: ['cà chua bi', 'tomato'], draw: tomato },
  { id: 'carrot', name: 'Cà rốt', category: 'veg', aliases: ['carrot', 'củ cà rốt'], draw: carrot },
  { id: 'potato', name: 'Khoai tây', category: 'veg', aliases: ['potato'], draw: potato },
  { id: 'sweet_potato', name: 'Khoai lang', category: 'veg', aliases: ['sweet potato'], draw: sweetPotato },
  { id: 'taro', name: 'Khoai môn', category: 'veg', aliases: ['khoai sọ', 'taro'], draw: taro },
  { id: 'cassava', name: 'Khoai mì', category: 'veg', aliases: ['sắn', 'cassava'], draw: cassava },
  { id: 'daikon', name: 'Củ cải trắng', category: 'veg', aliases: ['củ cải đường', 'củ cải', 'daikon', 'white radish'], draw: daikon },
  { id: 'beet', name: 'Củ dền', category: 'veg', aliases: ['củ dền đỏ', 'beetroot', 'beet'], draw: beet },
  { id: 'kohlrabi', name: 'Su hào', category: 'veg', aliases: ['kohlrabi'], draw: kohlrabi },
  { id: 'pumpkin', name: 'Bí đỏ', category: 'veg', aliases: ['bí ngô', 'pumpkin'], draw: pumpkin },
  { id: 'winter_melon', name: 'Bí xanh', category: 'veg', aliases: ['bí đao', 'winter melon'], draw: winterMelon },
  { id: 'zucchini', name: 'Bí ngòi', category: 'veg', aliases: ['bí tây', 'zucchini'], draw: zucchini },
  { id: 'cucumber', name: 'Dưa leo', category: 'veg', aliases: ['dưa chuột', 'cucumber'], draw: cucumber },
  { id: 'eggplant', name: 'Cà tím', category: 'veg', aliases: ['cà dái dê', 'eggplant', 'aubergine'], draw: eggplant },
  { id: 'cabbage', name: 'Bắp cải', category: 'veg', aliases: ['cải bắp', 'bắp cải trắng', 'cabbage'], draw: cabbage },
  { id: 'mustard_greens', name: 'Rau cải', category: 'veg', aliases: ['cải xanh', 'cải ngọt', 'rau cải xanh', 'rau cải ngọt', 'mustard greens'], draw: mustardGreens },
  { id: 'bok_choy', name: 'Cải thìa', category: 'veg', aliases: ['cải chíp', 'bok choy', 'pak choi'], draw: bokChoy },
  { id: 'water_spinach', name: 'Rau muống', category: 'veg', aliases: ['water spinach', 'rau muống nước'], draw: waterSpinach },
  { id: 'spinach', name: 'Rau chân vịt', category: 'veg', aliases: ['rau bina', 'rau bó xôi', 'spinach'], draw: spinach },
  { id: 'lettuce', name: 'Xà lách', category: 'veg', aliases: ['rau diếp', 'diếp', 'lettuce'], draw: lettuce },
  { id: 'cilantro', name: 'Ngò rí', category: 'veg', aliases: ['ngò', 'rau mùi', 'mùi ta', 'cilantro', 'coriander'], draw: cilantro },
  { id: 'scallion', name: 'Hành lá', category: 'veg', aliases: ['hành xanh', 'hành hoa', 'scallion', 'spring onion', 'green onion'], draw: scallion },
  { id: 'shallot', name: 'Hành tím', category: 'veg', aliases: ['hành khô', 'shallot', 'red onion'], draw: shallot },
  { id: 'onion', name: 'Hành tây', category: 'veg', aliases: ['hành củ', 'onion'], draw: onion },
  { id: 'garlic', name: 'Tỏi', category: 'veg', aliases: ['củ tỏi', 'garlic'], draw: garlic },
  { id: 'ginger', name: 'Gừng', category: 'veg', aliases: ['củ gừng', 'ginger'], draw: ginger },
  { id: 'lemongrass', name: 'Sả', category: 'veg', aliases: ['cây sả', 'lemongrass'], draw: lemongrass },
  { id: 'chili', name: 'Ớt', category: 'veg', aliases: ['ớt tươi', 'ớt đỏ', 'chili', 'chilli'], draw: chili },
  { id: 'kaffir_lime', name: 'Lá chanh', category: 'veg', aliases: ['lá chanh kaffir', 'kaffir lime leaf', 'lime leaf'], draw: kaffirLime },
  { id: 'thai_basil', name: 'Húng quế', category: 'veg', aliases: ['húng', 'rau quế', 'basil', 'thai basil'], draw: thaiBasil },
  { id: 'dill', name: 'Thì là', category: 'veg', aliases: ['thìa là', 'dill'], draw: dill },
  { id: 'straw_mushroom', name: 'Nấm rơm', category: 'veg', aliases: ['straw mushroom'], draw: strawMushroom },
  { id: 'shiitake', name: 'Nấm hương', category: 'veg', aliases: ['nấm đông cô', 'shiitake'], draw: shiitake },
  { id: 'enoki', name: 'Nấm kim châm', category: 'veg', aliases: ['enoki'], draw: enoki },
  { id: 'button_mushroom', name: 'Nấm mỡ', category: 'veg', aliases: ['nấm trắng', 'button mushroom'], draw: buttonMushroom },
  { id: 'wood_ear', name: 'Mộc nhĩ', category: 'veg', aliases: ['nấm mèo', 'mộc nhĩ đen', 'wood ear'], draw: woodEar },
];
