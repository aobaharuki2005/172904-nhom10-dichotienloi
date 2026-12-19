import { createPixelCanvas } from './pixelCanvas';

export const CLOSEUP_COLORS = {
  outline: '#25342D',
  skin: '#F1C39B',
  skinShadow: '#BA785F',
  apron: '#E8D9AA',
  jacket: '#4C7960',
};

export function buildCloseupKitchen() {
  const { outline, skin, skinShadow, apron, jacket } = CLOSEUP_COLORS;
  const { runs, rect, shape } = createPixelCanvas();

  rect(0, 0, 96, 60, '#F6E9CF');
  rect(0, 1, 96, 14, '#F1E1C0');
  rect(73, 5, 17, 16, '#AF8050');
  rect(75, 7, 13, 12, '#ADCBBF');
  rect(81, 7, 1, 12, '#F4E6BD');
  rect(75, 12, 13, 1, '#F4E6BD');
  rect(0, 38, 96, 22, '#BF8C59');
  rect(0, 41, 96, 2, '#D9AD76');
  rect(7, 56, 21, 1, '#AC724B');
  rect(69, 53, 21, 1, '#AC724B');

  const chefStart = runs.length;
  // Silhouette, sleeve and apron.
  shape([[7, 13], [14, 7], [33, 7], [40, 13], [40, 25], [33, 30], [34, 34],
    [45, 38], [46, 56], [4, 56], [5, 38], [13, 32], [13, 27], [7, 23]], outline);
  shape([[12, 13], [19, 10], [34, 12], [38, 17], [37, 23], [31, 28], [20, 29],
    [15, 25], [12, 23]], skin);
  rect(29, 17, 2, 3, outline);
  rect(34, 17, 2, 3, outline);
  rect(31, 24, 5, 1, skinShadow);
  rect(11, 13, 6, 7, '#47332B');
  rect(15, 14, 21, 2, '#5C4630');
  shape([[9, 9], [14, 5], [30, 4], [36, 8], [40, 12], [37, 15], [9, 14]], jacket);
  rect(10, 12, 28, 2, '#83A672');
  shape([[14, 31], [34, 31], [41, 37], [43, 55], [6, 55], [7, 38]], jacket);
  shape([[17, 33], [20, 33], [23, 39], [34, 39], [35, 34], [38, 35], [38, 55],
    [15, 55], [15, 39]], apron);
  rect(20, 48, 13, 1, '#BDAD7E');
  rect(20, 49, 1, 5, '#BDAD7E');
  rect(32, 49, 1, 5, '#BDAD7E');

  return { runs, shape, rect, chefStart };
}
