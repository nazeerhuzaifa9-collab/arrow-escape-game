export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Cell {
  row: number;
  col: number;
}

export interface ArrowPiece {
  id: number;
  /** Ordered from tail (index 0) to head (last index). Minimum length 2. */
  cells: Cell[];
  /** Exit direction from second-to-last cell to head cell. */
  direction: Direction;
  /** Deterministic color index for Chromatic Paths mode. */
  colorIndex: number;
}

export type ShapeId =
  | 'rect'
  | 'leaf'
  | 'bear'
  | 'heart'
  | 'blocks'
  | 'diamond'
  | 'cross'
  | 'pillars'
  | 'crown'
  | 'shield'
  | 'butterfly'
  | 'frame'
  | 'hexagon'
  | 'arrow';

export type DifficultyTier = 'easy' | 'medium' | 'hard';

export interface LevelMeta {
  level: number;
  title: string;
  shape: ShapeId;
  shapeLabel: string;
  rows: number;
  cols: number;
  difficulty: DifficultyTier;
  isHard: boolean;
  minLength: number;
  maxLength: number;
  turnBias: number;
  blockerBias: number;
  targetDensity: number;
  targetArrowCount: number;
  seed: number;
}

export interface LevelData {
  meta: LevelMeta;
  mask: boolean[][];
  maskCellCount: number;
  arrows: ArrowPiece[];
  solutionOrder: number[];
  initialFreeCount: number;
}

export interface BlockerInfo {
  blockerId: number;
  blockCell: Cell;
  distanceCells: number;
}

export interface LevelProgress {
  stars: number;
  bestMistakes: number;
  completedAt: number;
}

export type ThemeId =
  | 'ink-paper'
  | 'azure-blueprint'
  | 'botanical-sage'
  | 'sunset-coral'
  | 'nordic-slate'
  | 'midnight-ink';

export type ArrowColorMode = 'classic' | 'chromatic';

export interface CustomBackgroundConfig {
  opacity: number; // 0 to 1
  blur: number; // px, 0 to 20
}

export interface SaveState {
  currentLevel: number;
  highestUnlocked: number;
  completed: Record<number, LevelProgress>;
  hints: number;
  theme: ThemeId;
  colorMode: ArrowColorMode;
  muted: boolean;
  customBg: CustomBackgroundConfig;
  visualDefaultsV2?: boolean;
}

export type GameScreenState = 'PLAYING' | 'LEVEL_COMPLETE' | 'GAME_OVER';
