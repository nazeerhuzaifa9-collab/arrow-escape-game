import { CustomBackgroundConfig, SaveState, ThemeId } from './types';

const STORAGE_KEY = 'arrow_escape_save_v1';
export const TOTAL_LEVELS = 500;
export const DEFAULT_HINTS = 5;
export const MAX_HEARTS = 3;

export const DEFAULT_CUSTOM_BG: CustomBackgroundConfig = {
  opacity: 0.45,
  blur: 0,
};

const VALID_THEMES: ThemeId[] = [
  'ink-paper',
  'azure-blueprint',
  'botanical-sage',
  'sunset-coral',
  'nordic-slate',
  'midnight-ink',
];

export function createDefaultSave(): SaveState {
  return {
    currentLevel: 1,
    highestUnlocked: 1,
    completed: {},
    hints: DEFAULT_HINTS,
    theme: 'ink-paper',
    colorMode: 'chromatic', // Colorful arrows ON by default!
    muted: false,
    customBg: { ...DEFAULT_CUSTOM_BG },
    visualDefaultsV2: true,
  };
}

export function loadSaveState(): SaveState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const defaults = createDefaultSave();

    const currentLevel =
      typeof parsed.currentLevel === 'number'
        ? Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(parsed.currentLevel)))
        : defaults.currentLevel;

    const highestUnlocked =
      typeof parsed.highestUnlocked === 'number'
        ? Math.max(currentLevel, Math.min(TOTAL_LEVELS, Math.floor(parsed.highestUnlocked)))
        : defaults.highestUnlocked;

    const theme = VALID_THEMES.includes(parsed.theme as ThemeId)
      ? (parsed.theme as ThemeId)
      : defaults.theme;

    // One-time upgrade so returning users from v1 immediately see the new vibrant colorful arrows
    // while preserving their progress, stars, hints, and theme. Subsequent switches persist normally.
    const colorMode = !parsed.visualDefaultsV2
      ? 'chromatic'
      : parsed.colorMode === 'classic'
      ? 'classic'
      : 'chromatic';

    const opacity =
      typeof parsed.customBg?.opacity === 'number'
        ? Math.max(0.05, Math.min(1, parsed.customBg.opacity))
        : DEFAULT_CUSTOM_BG.opacity;

    const blur =
      typeof parsed.customBg?.blur === 'number'
        ? Math.max(0, Math.min(20, parsed.customBg.blur))
        : DEFAULT_CUSTOM_BG.blur;

    return {
      currentLevel,
      highestUnlocked,
      completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
      hints:
        typeof parsed.hints === 'number' ? Math.max(0, Math.floor(parsed.hints)) : defaults.hints,
      theme,
      colorMode,
      muted: Boolean(parsed.muted),
      customBg: { opacity, blur },
      visualDefaultsV2: true,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearSaveState(): SaveState {
  const fresh = createDefaultSave();
  persistSaveState(fresh);
  return fresh;
}
