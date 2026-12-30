import { generateLevel } from '../game/generator';
import { hashSeed } from '../game/prng';
import { SHAPE_LABELS } from '../game/shapes';
import { TOTAL_LEVELS } from '../game/storage';
import { DifficultyTier, LevelData, LevelMeta, ShapeId } from '../game/types';

export const BASE_ARROWS_LEVEL_1 = 10;
export const ARROWS_STEP_PER_LEVEL = 5;
/** Sensible cap so SVG hit-targets remain crisp, smooth, and playable on mobile screens */
export const MAX_ARROWS_CAP = 160;

const SHAPE_ROTATION: ShapeId[] = [
  'rect',
  'leaf',
  'blocks',
  'diamond',
  'bear',
  'cross',
  'heart',
  'pillars',
  'hexagon',
  'crown',
  'shield',
  'butterfly',
  'frame',
  'arrow',
];

const CURATED_INTRO: Array<{
  shape: ShapeId;
  isHard?: boolean;
  title: string;
}> = [
  { shape: 'rect', title: 'First Exit' },
  { shape: 'rect', title: 'Turn & Slip' },
  { shape: 'cross', title: 'Four Ways' },
  { shape: 'leaf', title: 'Botanical Curve' },
  { shape: 'diamond', title: 'Sharp Angles' },
  { shape: 'bear', title: 'Bear Silhouette' },
  { shape: 'blocks', title: 'Stepped Corners' },
  { shape: 'rect', isHard: true, title: 'First Knot' },
  { shape: 'heart', isHard: true, title: 'Heartline' },
  { shape: 'pillars', title: 'Twin Pillars' },
  { shape: 'frame', title: 'Inner Courtyard' },
  { shape: 'leaf', isHard: true, title: 'Deep Canopy' },
];

/**
 * Estimates starting grid dimensions generous enough for `targetArrowCount`
 * arrows inside the chosen shape silhouette. The generator auto-expands
 * further if needed to guarantee the exact target count.
 */
function computeInitialGridSize(shape: ShapeId, targetArrowCount: number): {
  rows: number;
  cols: number;
} {
  // Approximate fraction of bounding box filled by each silhouette
  const fillFactor: Record<ShapeId, number> = {
    rect: 1.0,
    blocks: 0.78,
    hexagon: 0.76,
    frame: 0.84,
    bear: 0.66,
    shield: 0.68,
    crown: 0.62,
    heart: 0.62,
    butterfly: 0.62,
    pillars: 0.64,
    cross: 0.66,
    diamond: 0.62,
    leaf: 0.56,
    arrow: 0.56,
  };

  // Average ~3.05 cells per arrow with ~10% breathing room for solvability
  const neededCells = targetArrowCount * 3.35;
  const rawCells = neededCells / (fillFactor[shape] ?? 0.75);
  const side = Math.max(6, Math.min(26, Math.ceil(Math.sqrt(rawCells))));
  return { rows: side, cols: side };
}

export function getTargetArrowCount(level: number): number {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  return Math.min(MAX_ARROWS_CAP, BASE_ARROWS_LEVEL_1 + (clamped - 1) * ARROWS_STEP_PER_LEVEL);
}

export function getLevelMeta(level: number): LevelMeta {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  const progress = (clamped - 1) / (TOTAL_LEVELS - 1);
  const targetArrowCount = getTargetArrowCount(clamped);

  let shape: ShapeId;
  let isHard: boolean;
  let title: string;

  if (clamped <= CURATED_INTRO.length) {
    const preset = CURATED_INTRO[clamped - 1];
    shape = preset.shape;
    isHard = Boolean(preset.isHard);
    title = preset.title;
  } else {
    isHard =
      clamped % 4 === 0 && clamped >= 16
        ? true
        : clamped % 7 === 0 && clamped > 35
        ? true
        : clamped === 100 || clamped === 200 || clamped === 300 || clamped === 400 || clamped === 500;

    const pick = hashSeed(clamped, 31) % 10;
    if (pick < 3) {
      shape = 'rect';
    } else {
      const idx = hashSeed(clamped, 97) % SHAPE_ROTATION.length;
      shape = SHAPE_ROTATION[idx];
    }

    title = isHard ? `${SHAPE_LABELS[shape]} Gauntlet` : SHAPE_LABELS[shape];
  }

  const { rows, cols } = computeInitialGridSize(shape, targetArrowCount);
  const difficulty: DifficultyTier = isHard ? 'hard' : clamped <= 4 ? 'easy' : 'medium';

  const minLength = 2;
  const maxLength = targetArrowCount >= 90 ? 4 : isHard ? 5 : 4;
  const turnBias = isHard ? 0.8 : 0.65 + progress * 0.14;
  const blockerBias = isHard ? 0.96 : Math.min(0.92, 0.72 + progress * 0.2);
  const targetDensity = 0.98;

  return {
    level: clamped,
    title,
    shape,
    shapeLabel: SHAPE_LABELS[shape],
    rows,
    cols,
    difficulty,
    isHard,
    minLength,
    maxLength,
    turnBias,
    blockerBias,
    targetDensity,
    targetArrowCount,
    seed: hashSeed(clamped, 20261232, isHard ? 13 : 7),
  };
}

const levelCache = new Map<number, LevelData>();

export function getLevel(level: number): LevelData {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  const cached = levelCache.get(clamped);
  if (cached) return cached;

  const meta = getLevelMeta(clamped);
  const data = generateLevel(meta);
  if (levelCache.size > 20) {
    const oldestKey = levelCache.keys().next().value;
    if (oldestKey !== undefined) levelCache.delete(oldestKey);
  }
  levelCache.set(clamped, data);
  return data;
}

let allMetaCache: LevelMeta[] | null = null;

export function getAllLevelMetas(): LevelMeta[] {
  if (!allMetaCache) {
    allMetaCache = Array.from({ length: TOTAL_LEVELS }, (_, i) => getLevelMeta(i + 1));
  }
  return allMetaCache;
}
