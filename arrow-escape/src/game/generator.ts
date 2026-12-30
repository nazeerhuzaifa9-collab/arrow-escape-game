import { DIR_VECTORS, directionFromCells, findBlocker } from './mazeLogic';
import { mulberry32, shuffleInPlace } from './prng';
import { buildShapeMask, countMaskCells } from './shapes';
import { ArrowPiece, Cell, Direction, LevelData, LevelMeta } from './types';

const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];

function isRayClearOfSet(
  head: Cell,
  dir: Direction,
  rows: number,
  cols: number,
  occupied: Int32Array
): boolean {
  const { dr, dc } = DIR_VECTORS[dir];
  let r = head.row + dr;
  let c = head.col + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    if (occupied[r * cols + c] !== -1) return false;
    r += dr;
    c += dc;
  }
  return true;
}

function isRayClearOfSelf(head: Cell, dir: Direction, bodyCells: Cell[]): boolean {
  const { dr, dc } = DIR_VECTORS[dir];
  for (let i = 0; i < bodyCells.length - 1; i++) {
    const cell = bodyCells[i];
    const diffR = cell.row - head.row;
    const diffC = cell.col - head.col;
    if (dr !== 0 && diffC === 0 && Math.sign(diffR) === dr) return false;
    if (dc !== 0 && diffR === 0 && Math.sign(diffC) === dc) return false;
  }
  return true;
}

function addArrowRays(
  arrow: ArrowPiece,
  rows: number,
  cols: number,
  rayHitCounts: Int16Array,
  delta: 1 | -1
): void {
  const head = arrow.cells[arrow.cells.length - 1];
  const { dr, dc } = DIR_VECTORS[arrow.direction];
  let r = head.row + dr;
  let c = head.col + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    rayHitCounts[r * cols + c] += delta;
    r += dr;
    c += dc;
  }
}

/**
 * Generates a guaranteed-solvable Arrow Escape puzzle with EXACT targetArrowCount
 * using reverse-peeling insertion:
 * Every arrow placed into `occupied` MUST have a clear forward ray against all
 * previously placed arrows AND against itself.
 *
 * Reversing the insertion order produces a mathematically guaranteed solution sequence.
 */
function buildExactCountCandidate(
  meta: LevelMeta,
  rows: number,
  cols: number,
  mask: boolean[][],
  targetCount: number,
  attemptSeed: number
): LevelData {
  const { minLength, maxLength, turnBias, blockerBias } = meta;
  const rand = mulberry32(attemptSeed);

  const occupancy = new Int32Array(rows * cols);
  occupancy.fill(-1);
  const rayHitCounts = new Int16Array(rows * cols);
  const maskCellCount = countMaskCells(mask);

  const activeCells: Cell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (mask[r][c]) activeCells.push({ row: r, col: c });
    }
  }

  const inserted: ArrowPiece[] = [];
  let filledCount = 0;
  let nextId = 1;

  const tryPlaceArrow = (head: Cell, targetLen: number, allowShort: boolean): ArrowPiece | null => {
    const hIdx = head.row * cols + head.col;
    if (!mask[head.row][head.col] || occupancy[hIdx] !== -1) return null;

    const validDirs: Direction[] = [];
    for (let i = 0; i < DIRECTIONS.length; i++) {
      const dir = DIRECTIONS[i];
      if (!isRayClearOfSet(head, dir, rows, cols, occupancy)) continue;
      const { dr, dc } = DIR_VECTORS[dir];
      const nr = head.row - dr;
      const nc = head.col - dc;
      if (
        nr >= 0 &&
        nr < rows &&
        nc >= 0 &&
        nc < cols &&
        mask[nr][nc] &&
        occupancy[nr * cols + nc] === -1
      ) {
        validDirs.push(dir);
      }
    }

    if (validDirs.length === 0) return null;
    shuffleInPlace(validDirs, rand);

    for (const dir of validDirs) {
      const { dr, dc } = DIR_VECTORS[dir];
      const neck: Cell = { row: head.row - dr, col: head.col - dc };
      const revCells: Cell[] = [head, neck];
      const localSet = new Set<number>([
        head.row * cols + head.col,
        neck.row * cols + neck.col,
      ]);

      let prevMoveDr = -dr;
      let prevMoveDc = -dc;

      for (let step = 2; step < targetLen; step++) {
        const cur = revCells[revCells.length - 1];
        const neighbors: Array<{ cell: Cell; dr: number; dc: number; score: number }> = [];

        for (const d of DIRECTIONS) {
          const v = DIR_VECTORS[d];
          const nr = cur.row + v.dr;
          const nc = cur.col + v.dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          if (!mask[nr][nc]) continue;
          const key = nr * cols + nc;
          if (occupancy[key] !== -1 || localSet.has(key)) continue;

          // Never place a body cell on our own forward exit ray
          const diffR = nr - head.row;
          const diffC = nc - head.col;
          if (dr !== 0 && diffC === 0 && Math.sign(diffR) === dr) continue;
          if (dc !== 0 && diffR === 0 && Math.sign(diffC) === dc) continue;

          const isTurn = v.dr !== prevMoveDr || v.dc !== prevMoveDc;
          let score = rand() * 0.65;
          score += isTurn ? turnBias * 1.15 : (1 - turnBias) * 0.85;

          const hits = rayHitCounts[key];
          if (hits > 0) score += blockerBias * (0.75 + Math.min(hits, 3) * 0.35);

          let adjOccupied = 0;
          for (const nd of DIRECTIONS) {
            const nv = DIR_VECTORS[nd];
            const ar = nr + nv.dr;
            const ac = nc + nv.dc;
            if (ar < 0 || ar >= rows || ac < 0 || ac >= cols || !mask[ar][ac]) {
              adjOccupied += 0.35;
            } else if (occupancy[ar * cols + ac] !== -1) {
              adjOccupied += 0.9;
            }
          }
          score += adjOccupied * 0.25;

          neighbors.push({ cell: { row: nr, col: nc }, dr: v.dr, dc: v.dc, score });
        }

        if (neighbors.length === 0) break;
        neighbors.sort((a, b) => b.score - a.score);
        const pickIdx = neighbors.length > 1 && rand() < 0.25 ? 1 : 0;
        const chosen = neighbors[pickIdx];
        revCells.push(chosen.cell);
        localSet.add(chosen.cell.row * cols + chosen.cell.col);
        prevMoveDr = chosen.dr;
        prevMoveDc = chosen.dc;
      }

      const requiredMin = allowShort ? 2 : minLength;
      if (revCells.length < requiredMin) continue;

      const cells = revCells.reverse();
      const headCell = cells[cells.length - 1];
      const computedDir = directionFromCells(cells[cells.length - 2], headCell);

      if (!isRayClearOfSelf(headCell, computedDir, cells)) continue;
      if (!isRayClearOfSet(headCell, computedDir, rows, cols, occupancy)) continue;

      return {
        id: nextId++,
        cells,
        direction: computedDir,
        colorIndex: 0,
      };
    }

    return null;
  };

  const commitArrow = (arrow: ArrowPiece) => {
    inserted.push(arrow);
    for (const cell of arrow.cells) {
      occupancy[cell.row * cols + cell.col] = arrow.id;
    }
    filledCount += arrow.cells.length;
    addArrowRays(arrow, rows, cols, rayHitCounts, 1);
  };

  // Phase 1: Strategic insertion paced to hit EXACT targetCount cleanly
  let stalls = 0;
  const maxStallAttempts = Math.min(280, Math.max(100, activeCells.length * 2));

  while (inserted.length < targetCount && stalls < maxStallAttempts) {
    const remainingSlots = targetCount - inserted.length;
    const remainingEmpty = activeCells.length - filledCount;
    if (remainingEmpty < 2) break;

    const avgBudget = remainingEmpty / remainingSlots;
    const dynamicMaxLen =
      avgBudget < 2.55 ? 2 : Math.max(2, Math.min(maxLength, Math.floor(avgBudget * 0.92)));

    let bestHead: Cell | null = null;
    if (inserted.length > 0 && rand() < blockerBias) {
      const sampleCount = Math.min(meta.isHard ? 28 : 16, activeCells.length);
      let bestScore = -1;
      for (let s = 0; s < sampleCount; s++) {
        const candidate = activeCells[Math.floor(rand() * activeCells.length)];
        if (occupancy[candidate.row * cols + candidate.col] !== -1) continue;
        const rayScore = rayHitCounts[candidate.row * cols + candidate.col];
        const score = rayScore * 3.0 + rand() * 0.9;
        if (score > bestScore) {
          bestScore = score;
          bestHead = candidate;
        }
      }
    }

    if (!bestHead) {
      const candidate = activeCells[Math.floor(rand() * activeCells.length)];
      if (occupancy[candidate.row * cols + candidate.col] === -1) {
        bestHead = candidate;
      } else {
        stalls++;
        continue;
      }
    }

    const span = Math.max(0, dynamicMaxLen - 2);
    const targetLen = 2 + Math.floor(rand() * (span + 1));
    const placed = tryPlaceArrow(bestHead, targetLen, true);
    if (placed) {
      commitArrow(placed);
      stalls = 0;
    } else {
      stalls++;
    }
  }

  // Phase 2: Deterministic full-board sweep with compact 2-cell arrows until EXACT targetCount
  if (inserted.length < targetCount) {
    const remaining = shuffleInPlace(
      activeCells.filter((cell) => occupancy[cell.row * cols + cell.col] === -1),
      rand
    );
    for (let i = 0; i < remaining.length && inserted.length < targetCount; i++) {
      const cell = remaining[i];
      if (occupancy[cell.row * cols + cell.col] !== -1) continue;
      const placed = tryPlaceArrow(cell, 2, true);
      if (placed) {
        commitArrow(placed);
      }
    }
  }

  const solutionOrder = inserted.map((a) => a.id).reverse();
  const arrows = inserted.slice().reverse();

  // Assign neighbor-aware colors across our 8 vibrant hues
  const colorMap = new Map<number, number>();
  for (let i = 0; i < arrows.length; i++) {
    const a = arrows[i];
    const usedAdj = new Set<number>();
    for (const cell of a.cells) {
      for (const d of DIRECTIONS) {
        const v = DIR_VECTORS[d];
        const nr = cell.row + v.dr;
        const nc = cell.col + v.dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const neighborId = occupancy[nr * cols + nc];
        if (neighborId !== -1 && neighborId !== a.id && colorMap.has(neighborId)) {
          usedAdj.add(colorMap.get(neighborId)!);
        }
      }
    }
    const startIdx = (i * 3) % 8;
    let picked = startIdx;
    for (let k = 0; k < 8; k++) {
      const candidateColor = (startIdx + k) % 8;
      if (!usedAdj.has(candidateColor)) {
        picked = candidateColor;
        break;
      }
    }
    a.colorIndex = picked;
    colorMap.set(a.id, picked);
  }

  let initialFreeCount = 0;
  for (let i = 0; i < arrows.length; i++) {
    if (!findBlocker(arrows[i], occupancy, rows, cols)) {
      initialFreeCount++;
    }
  }

  return {
    meta: { ...meta, rows, cols },
    mask,
    maskCellCount,
    arrows,
    solutionOrder,
    initialFreeCount,
  };
}

export function generateLevel(meta: LevelMeta): LevelData {
  const targetCount = meta.targetArrowCount;
  let rows = meta.rows;
  let cols = meta.cols;
  let shape = meta.shape;

  // Auto-expand grid size if needed so targetCount ALWAYS fits cleanly & remains 100% solvable
  let best: LevelData | null = null;
  let bestQuality = -Infinity;

  for (let expandStep = 0; expandStep < 8; expandStep++) {
    const mask = buildShapeMask(shape, rows, cols);
    const activeCount = countMaskCells(mask);

    // Ensure enough cells exist to comfortably hold targetCount 2–3 cell arrows
    if (activeCount < targetCount * 2.35 && expandStep < 7) {
      rows += 1;
      cols += 1;
      if (expandStep >= 4) shape = 'rect';
      continue;
    }

    const attempts = meta.isHard ? 3 : 2;
    for (let i = 0; i < attempts; i++) {
      const candidate = buildExactCountCandidate(
        meta,
        rows,
        cols,
        mask,
        targetCount,
        meta.seed + expandStep * 31337 + i * 9973
      );

      const hitsExact = candidate.arrows.length === targetCount;
      const freeRatio =
        candidate.arrows.length > 0 ? candidate.initialFreeCount / candidate.arrows.length : 1;
      const scarcityBonus = meta.isHard ? (1 - freeRatio) * 2.5 : (1 - freeRatio) * 1.1;
      const quality = (hitsExact ? 1000 : candidate.arrows.length) + scarcityBonus;

      if (quality > bestQuality) {
        bestQuality = quality;
        best = candidate;
      }

      if (hitsExact && (!meta.isHard || i >= 1)) {
        return best!;
      }
    }

    if (best && best.arrows.length === targetCount) {
      return best;
    }

    // Couldn't pack exact targetCount cleanly yet — expand grid and retry!
    rows += 1;
    cols += 1;
    if (expandStep >= 3) shape = 'rect';
  }

  return best!;
}
