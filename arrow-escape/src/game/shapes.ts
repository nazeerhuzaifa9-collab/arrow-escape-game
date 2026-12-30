import { ShapeId } from './types';

export const SHAPE_LABELS: Record<ShapeId, string> = {
  rect: 'Classic Grid',
  leaf: 'Leaf',
  bear: 'Bear',
  heart: 'Heart',
  blocks: 'Stepped Blocks',
  diamond: 'Diamond',
  cross: 'Cross',
  pillars: 'Twin Pillars',
  crown: 'Crown',
  shield: 'Shield',
  butterfly: 'Butterfly',
  frame: 'Courtyard',
  hexagon: 'Octagon',
  arrow: 'Beacon',
};

function makeEmpty(rows: number, cols: number): boolean[][] {
  return Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
}

function norm(idx: number, size: number): number {
  if (size <= 1) return 0;
  return (idx / (size - 1)) * 2 - 1;
}

export function buildShapeMask(shape: ShapeId, rows: number, cols: number): boolean[][] {
  const mask = makeEmpty(rows, cols);

  for (let r = 0; r < rows; r++) {
    const y = norm(r, rows); // -1 (top) to +1 (bottom)
    for (let c = 0; c < cols; c++) {
      const x = norm(c, cols); // -1 (left) to +1 (right)
      const ax = Math.abs(x);
      let inside = true;

      switch (shape) {
        case 'rect':
          inside = true;
          break;

        case 'diamond':
          inside = ax + Math.abs(y) <= 1.12;
          break;

        case 'hexagon':
          inside = ax + Math.abs(y) <= 1.38;
          break;

        case 'cross':
          inside = ax <= 0.42 || Math.abs(y) <= 0.42;
          break;

        case 'pillars':
          inside = ax >= 0.28 || (Math.abs(y) <= 0.3 && ax <= 0.6);
          break;

        case 'frame': {
          const inOuter = true;
          const inHole = ax <= 0.28 && Math.abs(y) <= 0.28 && rows >= 8 && cols >= 8;
          inside = inOuter && !inHole;
          break;
        }

        case 'blocks': {
          const topLeftCut = x < -0.35 && y < -0.38;
          const bottomRightCut = x > 0.35 && y > 0.38;
          const topRightNotch = x > 0.62 && y < -0.62;
          const bottomLeftNotch = x < -0.62 && y > 0.62;
          inside = !topLeftCut && !bottomRightCut && !topRightNotch && !bottomLeftNotch;
          break;
        }

        case 'leaf': {
          // Tilted almond/leaf silhouette running bottom-left to top-right
          const cos = Math.SQRT1_2;
          const rx = x * cos - y * cos;
          const ry = x * cos + y * cos;
          const widthAtLen = Math.max(0, 0.72 * (1 - Math.pow(ry / 1.12, 2)));
          inside = Math.abs(ry) <= 1.05 && Math.abs(rx) <= widthAtLen + 0.08;
          break;
        }

        case 'heart': {
          const hx = x * 1.15;
          const hy = -y * 1.15 + 0.14;
          const f = Math.pow(hx * hx + hy * hy - 0.62, 3) - hx * hx * Math.pow(hy, 3) * 1.25;
          inside = f <= 0.05;
          break;
        }

        case 'bear': {
          // Main rounded face + two rounded ears
          const face = Math.hypot(x / 0.86, (y - 0.14) / 0.78) <= 0.96;
          const leftEar = Math.hypot((x + 0.62) / 0.34, (y + 0.62) / 0.34) <= 1.0;
          const rightEar = Math.hypot((x - 0.62) / 0.34, (y + 0.62) / 0.34) <= 1.0;
          const chinSoft = y > 0.88 && ax > 0.45;
          inside = (face || leftEar || rightEar) && !chinSoft;
          break;
        }

        case 'crown': {
          const base = y >= 0.02 && ax <= 0.92;
          const leftPeak = x <= -0.35 && y >= -0.82 + (x + 0.85) * 1.7;
          const rightPeak = x >= 0.35 && y >= -0.82 + (0.85 - x) * 1.7;
          const midPeak = ax <= 0.42 && y >= -0.88 + ax * 2.1;
          const trimTop = y > -0.96;
          inside = trimTop && (base || leftPeak || rightPeak || midPeak);
          break;
        }

        case 'shield': {
          if (y < 0.05) {
            inside = ax <= 0.92 && y >= -0.92;
          } else {
            const taper = 0.92 * (1 - Math.pow((y - 0.05) / 0.98, 1.35));
            inside = ax <= Math.max(0.14, taper);
          }
          break;
        }

        case 'butterfly': {
          const waist = Math.abs(y) < 0.14 && ax < 0.38;
          const upperWing = y <= 0.12 && Math.hypot(ax - 0.48, (y + 0.42) * 1.05) <= 0.56;
          const lowerWing = y >= -0.05 && Math.hypot(ax - 0.4, (y - 0.44) * 1.15) <= 0.48;
          const body = ax <= 0.16 && Math.abs(y) <= 0.82;
          inside = upperWing || lowerWing || body || waist;
          break;
        }

        case 'arrow': {
          const head = y <= 0.1 && ax <= (y + 1.0) * 0.95;
          const shaft = y >= 0.0 && y <= 0.95 && ax <= 0.42;
          inside = head || shaft;
          break;
        }
      }

      mask[r][c] = inside;
    }
  }

  // Ensure every active cell has at least one orthogonal neighbor inside the mask
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!mask[r][c]) continue;
      const hasNeighbor =
        (r > 0 && mask[r - 1][c]) ||
        (r < rows - 1 && mask[r + 1][c]) ||
        (c > 0 && mask[r][c - 1]) ||
        (c < cols - 1 && mask[r][c + 1]);
      if (!hasNeighbor) {
        mask[r][c] = false;
      }
    }
  }

  return mask;
}

export function countMaskCells(mask: boolean[][]): number {
  let count = 0;
  for (let r = 0; r < mask.length; r++) {
    for (let c = 0; c < mask[r].length; c++) {
      if (mask[r][c]) count++;
    }
  }
  return count;
}
