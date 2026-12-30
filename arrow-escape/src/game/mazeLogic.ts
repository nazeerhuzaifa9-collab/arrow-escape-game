import { ArrowPiece, BlockerInfo, Cell, Direction } from './types';

export const DIR_VECTORS: Record<Direction, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

export function directionFromCells(from: Cell, to: Cell): Direction {
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  if (dr < 0) return 'up';
  if (dr > 0) return 'down';
  if (dc < 0) return 'left';
  return 'right';
}

export function buildOccupancyGrid(
  arrows: ArrowPiece[],
  rows: number,
  cols: number
): Int32Array {
  const grid = new Int32Array(rows * cols);
  grid.fill(-1);
  for (let i = 0; i < arrows.length; i++) {
    const arrow = arrows[i];
    for (let j = 0; j < arrow.cells.length; j++) {
      const cell = arrow.cells[j];
      grid[cell.row * cols + cell.col] = arrow.id;
    }
  }
  return grid;
}

export function findBlocker(
  arrow: ArrowPiece,
  occupancy: Int32Array,
  rows: number,
  cols: number
): BlockerInfo | null {
  const head = arrow.cells[arrow.cells.length - 1];
  const { dr, dc } = DIR_VECTORS[arrow.direction];
  let r = head.row + dr;
  let c = head.col + dc;
  let step = 1;

  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    const occId = occupancy[r * cols + c];
    if (occId !== -1 && occId !== arrow.id) {
      return {
        blockerId: occId,
        blockCell: { row: r, col: c },
        distanceCells: step,
      };
    }
    r += dr;
    c += dc;
    step++;
  }

  return null;
}

export function getFreeArrowIds(
  arrows: ArrowPiece[],
  rows: number,
  cols: number
): number[] {
  const occupancy = buildOccupancyGrid(arrows, rows, cols);
  const free: number[] = [];
  for (let i = 0; i < arrows.length; i++) {
    if (!findBlocker(arrows[i], occupancy, rows, cols)) {
      free.push(arrows[i].id);
    }
  }
  return free;
}

/**
 * Picks the best currently-free arrow for Hint:
 * prefers arrows that directly unblock the highest number of blocked arrows.
 */
export function getBestHintArrowId(
  arrows: ArrowPiece[],
  rows: number,
  cols: number
): number | null {
  if (arrows.length === 0) return null;
  const occupancy = buildOccupancyGrid(arrows, rows, cols);
  const freeIds: number[] = [];
  const unblockCount = new Map<number, number>();

  for (let i = 0; i < arrows.length; i++) {
    const arrow = arrows[i];
    const blocker = findBlocker(arrow, occupancy, rows, cols);
    if (!blocker) {
      freeIds.push(arrow.id);
    } else {
      unblockCount.set(blocker.blockerId, (unblockCount.get(blocker.blockerId) ?? 0) + 1);
    }
  }

  if (freeIds.length === 0) return null;

  let bestId = freeIds[0];
  let bestScore = -1;
  for (let i = 0; i < freeIds.length; i++) {
    const id = freeIds[i];
    const arrow = arrows.find((a) => a.id === id);
    const lengthBonus = arrow ? arrow.cells.length * 0.05 : 0;
    const score = (unblockCount.get(id) ?? 0) + lengthBonus;
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  return bestId;
}

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Given a polyline of points, returns a sub-polyline covering arc-length [startDist, endDist].
 * Used for buttery-smooth snake-unwinding arrow escape animations.
 */
export function slicePolyline(
  points: Point2D[],
  cumLengths: number[],
  startDist: number,
  endDist: number
): Point2D[] {
  const totalLen = cumLengths[cumLengths.length - 1];
  const s = Math.max(0, Math.min(totalLen, startDist));
  const e = Math.max(s, Math.min(totalLen, endDist));
  if (e - s <= 0.001) return [];

  const interpolate = (idx: number, target: number): Point2D => {
    const l0 = cumLengths[idx];
    const l1 = cumLengths[idx + 1];
    const span = l1 - l0;
    const t = span <= 0.0001 ? 0 : (target - l0) / span;
    const p0 = points[idx];
    const p1 = points[idx + 1];
    return {
      x: p0.x + (p1.x - p0.x) * t,
      y: p0.y + (p1.y - p0.y) * t,
    };
  };

  let i = 0;
  while (i < cumLengths.length - 2 && cumLengths[i + 1] <= s) i++;
  const result: Point2D[] = [interpolate(i, s)];

  while (i < cumLengths.length - 1 && cumLengths[i + 1] < e) {
    i++;
    result.push({ x: points[i].x, y: points[i].y });
  }

  let endIdx = Math.min(i, cumLengths.length - 2);
  while (endIdx < cumLengths.length - 2 && cumLengths[endIdx + 1] < e) endIdx++;
  result.push(interpolate(endIdx, e));

  return result;
}

export function computeCumLengths(points: Point2D[]): number[] {
  const cum: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  return cum;
}

export function pointsToSvgPath(points: Point2D[]): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)}`;
  }
  return d;
}

/**
 * Converts an orthogonal or piecewise-linear polyline into a smooth SVG path
 * with circular quadratic Bezier arcs at every bend — zero sharp/boxy corners.
 */
export function pointsToRoundedSvgPath(points: Point2D[], cornerRadius: number): string {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  if (n === 2) return pointsToSvgPath(points);

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  for (let i = 1; i < n - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 0.001 || len2 < 0.001) {
      d += ` L ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`;
      continue;
    }

    const r = Math.min(cornerRadius, len1 * 0.48, len2 * 0.48);
    const entryX = curr.x - (v1x / len1) * r;
    const entryY = curr.y - (v1y / len1) * r;
    const exitX = curr.x + (v2x / len2) * r;
    const exitY = curr.y + (v2y / len2) * r;

    d += ` L ${entryX.toFixed(2)} ${entryY.toFixed(2)} Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${exitX.toFixed(2)} ${exitY.toFixed(2)}`;
  }

  const last = points[n - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

export function getHeadTransformFromPoints(points: Point2D[]): {
  x: number;
  y: number;
  angleDeg: number;
} {
  const n = points.length;
  const tip = points[n - 1];
  const prev = n >= 2 ? points[n - 2] : { x: tip.x, y: tip.y - 1 };
  const angleDeg = (Math.atan2(tip.y - prev.y, tip.x - prev.x) * 180) / Math.PI;
  return { x: tip.x, y: tip.y, angleDeg };
}
