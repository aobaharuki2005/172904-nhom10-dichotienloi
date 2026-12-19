import type { SceneRun } from './scene';

type Point = readonly [number, number];

export function createPixelCanvas() {
  const runs: SceneRun[] = [];
  const rect = (x: number, y: number, w: number, h: number, color: string) => runs.push({ x, y, w, h, color });
  function shape(points: readonly Point[], color: string) {
    const ys = points.map((point) => point[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const edges = points.flatMap(([x0, y0], i) => {
        const [x1, y1] = points[(i + 1) % points.length];
        return (y0 > y + 0.5) !== (y1 > y + 0.5) ? [x0 + (y + 0.5 - y0) * (x1 - x0) / (y1 - y0)] : [];
      }).sort((a, b) => a - b);
      for (let i = 0; i + 1 < edges.length; i += 2) {
        const left = Math.ceil(edges[i]);
        const right = Math.ceil(edges[i + 1]);
        if (right > left) rect(left, y, right - left, 1, color);
      }
    }
  }

  return { runs, rect, shape };
}
