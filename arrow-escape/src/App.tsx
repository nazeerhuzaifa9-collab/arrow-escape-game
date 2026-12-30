import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Grid3X3,
  Heart,
  Lightbulb,
  Palette,
  RotateCcw,
  Settings,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ADMOB_CONFIG } from './ads/admobConfig';
import { adManager } from './ads/AdManager';
import { ArrowBoard, BlockedFeedback, ExitingArrowAnim } from './components/ArrowBoard';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { GameOverModal, GetHintsModal, LevelCompleteModal } from './components/GameModals';
import { LevelSelectModal } from './components/LevelSelectModal';
import { PreviewAdOverlay } from './components/PreviewAdOverlay';
import { SettingsModal } from './components/SettingsModal';
import { ThemeModal } from './components/ThemeModal';
import {
  loadCustomBgImage,
  removeCustomBgImage,
  saveCustomBgImage,
} from './game/bgStorage';
import { buildOccupancyGrid, findBlocker, getBestHintArrowId } from './game/mazeLogic';
import { soundEngine } from './game/sound';
import {
  MAX_HEARTS,
  TOTAL_LEVELS,
  clearSaveState,
  loadSaveState,
  persistSaveState,
} from './game/storage';
import { getTheme } from './game/themes';
import {
  ArrowColorMode,
  ArrowPiece,
  CustomBackgroundConfig,
  GameScreenState,
  SaveState,
  ThemeId,
} from './game/types';
import { getLevel } from './levels/levelCatalog';

function computeStars(mistakes: number, reviveUsed: boolean): number {
  if (reviveUsed) return 1;
  if (mistakes === 0) return 3;
  if (mistakes === 1) return 2;
  return 1;
}

export default function App() {
  const [save, setSave] = useState<SaveState>(() => loadSaveState());
  const [levelNumber, setLevelNumber] = useState<number>(() => save.currentLevel);

  const levelData = useMemo(() => getLevel(levelNumber), [levelNumber]);
  const theme = useMemo(() => getTheme(save.theme), [save.theme]);

  const [arrows, setArrows] = useState<ArrowPiece[]>(() => levelData.arrows);
  const [undoStack, setUndoStack] = useState<ArrowPiece[]>([]);
  const [exitingArrows, setExitingArrows] = useState<ExitingArrowAnim[]>([]);
  const [hearts, setHearts] = useState<number>(MAX_HEARTS);
  const [mistakes, setMistakes] = useState<number>(0);
  const [reviveUsed, setReviveUsed] = useState<boolean>(false);
  const [screen, setScreen] = useState<GameScreenState>('PLAYING');
  const [blockedFeedback, setBlockedFeedback] = useState<BlockedFeedback | null>(null);
  const [hintArrowId, setHintArrowId] = useState<number | null>(null);
  const [heartPopKey, setHeartPopKey] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [boardVersion, setBoardVersion] = useState<number>(0);

  // Modals
  const [showLevels, setShowLevels] = useState(false);
  const [showThemes, setShowThemes] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showGetHints, setShowGetHints] = useState(false);

  // Custom background image (persisted via IndexedDB with localStorage fallback)
  const [bgImage, setBgImage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadCustomBgImage().then((dataUrl) => {
      if (active && dataUrl) setBgImage(dataUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleUploadBg = useCallback(async (dataUrl: string) => {
    await saveCustomBgImage(dataUrl);
    setBgImage(dataUrl);
  }, []);

  const handleRemoveBg = useCallback(async () => {
    await removeCustomBgImage();
    setBgImage(null);
  }, []);

  const handleChangeBgConfig = useCallback((next: CustomBackgroundConfig) => {
    setSave((prev) => ({
      ...prev,
      customBg: next,
    }));
  }, []);

  const cleanupTimersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const clearScheduledTimers = useCallback(() => {
    for (const id of cleanupTimersRef.current) {
      window.clearTimeout(id);
    }
    cleanupTimersRef.current = [];
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 1800);
  }, []);

  // Persist save changes & sync audio
  useEffect(() => {
    persistSaveState(save);
    soundEngine.setMuted(save.muted);
  }, [save]);

  // Sync theme CSS variables & Tailwind dark class cleanly
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme.isDark);
    root.style.setProperty('--bg', theme.bg);
    root.style.setProperty('--surface', theme.surface);
    root.style.setProperty('--surface-2', theme.surface2);
    root.style.setProperty('--border', theme.border);
    root.style.setProperty('--text', theme.text);
    root.style.setProperty('--text-muted', theme.textMuted);
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--accent-text', theme.accentText);
    root.style.setProperty('--accent-soft', theme.accentSoft);
    root.style.setProperty('--danger', theme.danger);
    root.style.setProperty('--danger-soft', theme.dangerSoft);
    root.style.setProperty('--hint', theme.hint);
    root.style.setProperty('--hint-soft', theme.hintSoft);
    root.style.setProperty('--success', theme.success);
    root.style.setProperty('--grid-dot', theme.gridDot);
    root.style.setProperty('--arrow-primary', theme.arrowPrimary);
    root.style.setProperty('--arrow-hover', theme.arrowHover);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme.isDark ? theme.bg : '#141D38');
    }
  }, [theme]);

  // Reset board cleanly whenever levelNumber changes
  const resetBoardForLevel = useCallback(
    (targetLevel: number) => {
      clearScheduledTimers();
      const fresh = getLevel(targetLevel);
      setArrows(fresh.arrows);
      setUndoStack([]);
      setExitingArrows([]);
      setHearts(MAX_HEARTS);
      setMistakes(0);
      setReviveUsed(false);
      setBlockedFeedback(null);
      setHintArrowId(null);
      setScreen('PLAYING');
      setBoardVersion((v) => v + 1);
    },
    [clearScheduledTimers]
  );

  const loadLevel = useCallback(
    (target: number) => {
      const clamped = Math.max(1, Math.min(TOTAL_LEVELS, target));
      setLevelNumber(clamped);
      setSave((prev) => ({
        ...prev,
        currentLevel: clamped,
      }));
      resetBoardForLevel(clamped);
    },
    [resetBoardForLevel]
  );

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, [clearScheduledTimers]);

  const totalArrows = levelData.arrows.length;
  const clearedCount = totalArrows - arrows.length;
  const progressPct = totalArrows > 0 ? Math.round((clearedCount / totalArrows) * 100) : 0;

  const handleCompleteLevel = useCallback(
    (finalMistakes: number, usedRevive: boolean) => {
      const stars = computeStars(finalMistakes, usedRevive);
      soundEngine.playWin();
      setScreen('LEVEL_COMPLETE');
      setHintArrowId(null);

      setSave((prev) => {
        const existing = prev.completed[levelNumber];
        const nextStars = existing ? Math.max(existing.stars, stars) : stars;
        const nextBestMistakes = existing ? Math.min(existing.bestMistakes, finalMistakes) : finalMistakes;
        const nextUnlocked = Math.min(TOTAL_LEVELS, Math.max(prev.highestUnlocked, levelNumber + 1));

        return {
          ...prev,
          highestUnlocked: nextUnlocked,
          completed: {
            ...prev.completed,
            [levelNumber]: {
              stars: nextStars,
              bestMistakes: nextBestMistakes,
              completedAt: Date.now(),
            },
          },
        };
      });
    },
    [levelNumber]
  );

  const handleArrowTap = useCallback(
    (arrowId: number) => {
      if (screen !== 'PLAYING') return;
      const target = arrows.find((a) => a.id === arrowId);
      if (!target) return;

      const occupancy = buildOccupancyGrid(arrows, levelData.meta.rows, levelData.meta.cols);
      const blocker = findBlocker(target, occupancy, levelData.meta.rows, levelData.meta.cols);

      if (blocker) {
        soundEngine.playBlocked();
        const headCell = target.cells[target.cells.length - 1];
        const now = performance.now();
        setBlockedFeedback({
          arrowId: target.id,
          blockerId: blocker.blockerId,
          direction: target.direction,
          headCell,
          blockCell: blocker.blockCell,
          token: now,
        });
        setHeartPopKey((k) => k + 1);

        const clearTimer = window.setTimeout(() => {
          setBlockedFeedback((prev) => (prev?.token === now ? null : prev));
        }, 650);
        cleanupTimersRef.current.push(clearTimer);

        const nextMistakes = mistakes + 1;
        const nextHearts = Math.max(0, hearts - 1);
        setMistakes(nextMistakes);
        setHearts(nextHearts);

        if (nextHearts === 0) {
          const loseTimer = window.setTimeout(() => {
            soundEngine.playLose();
            setScreen('GAME_OVER');
          }, 380);
          cleanupTimersRef.current.push(loseTimer);
        }
        return;
      }

      // Path is clear — smoothly unwind arrow off the board!
      soundEngine.playSlide();
      const durationMs = 460 + Math.min(200, target.cells.length * 16);
      setExitingArrows((prev) => [
        ...prev,
        {
          arrow: target,
          startedAt: performance.now(),
          durationMs,
        },
      ]);

      const nextArrows = arrows.filter((a) => a.id !== target.id);
      setArrows(nextArrows);
      setUndoStack((prev) => [...prev, target]);
      if (hintArrowId === target.id) {
        setHintArrowId(null);
      }

      const exitTimer = window.setTimeout(() => {
        setExitingArrows((prev) => prev.filter((item) => item.arrow.id !== target.id));
      }, durationMs + 60);
      cleanupTimersRef.current.push(exitTimer);

      if (nextArrows.length === 0) {
        const winTimer = window.setTimeout(() => {
          handleCompleteLevel(mistakes, reviveUsed);
        }, 360);
        cleanupTimersRef.current.push(winTimer);
      }
    },
    [
      arrows,
      handleCompleteLevel,
      hearts,
      hintArrowId,
      levelData.meta.cols,
      levelData.meta.rows,
      mistakes,
      reviveUsed,
      screen,
    ]
  );

  const handleUndo = useCallback(() => {
    if (screen !== 'PLAYING' || undoStack.length === 0) return;
    soundEngine.playUndo();
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setExitingArrows((prev) => prev.filter((item) => item.arrow.id !== last.id));
    setArrows((prev) => [...prev, last]);
    setHintArrowId(null);
  }, [screen, undoStack]);

  const handleReset = useCallback(() => {
    soundEngine.playTap();
    resetBoardForLevel(levelNumber);
    showToast('Level reset');
  }, [levelNumber, resetBoardForLevel, showToast]);

  const applyHint = useCallback(() => {
    const bestId = getBestHintArrowId(arrows, levelData.meta.rows, levelData.meta.cols);
    if (bestId === null) return;
    soundEngine.playHint();
    setHintArrowId(bestId);
  }, [arrows, levelData.meta.cols, levelData.meta.rows]);

  const handleHintClick = useCallback(() => {
    if (screen !== 'PLAYING' || arrows.length === 0) return;
    if (hintArrowId !== null && arrows.some((a) => a.id === hintArrowId)) {
      soundEngine.playHint();
      showToast('Tap the highlighted arrow');
      return;
    }
    if (save.hints <= 0) {
      setShowGetHints(true);
      return;
    }
    setSave((prev) => ({
      ...prev,
      hints: Math.max(0, prev.hints - 1),
    }));
    applyHint();
  }, [applyHint, arrows, hintArrowId, save.hints, screen, showToast]);

  const handleNextLevel = useCallback(async () => {
    const isFinal = levelNumber >= TOTAL_LEVELS;
    try {
      await adManager.showInterstitial(isFinal ? 'end_of_run' : 'level_next');
    } catch {
      // Safe fallback so gameplay never freezes
    }
    loadLevel(isFinal ? 1 : levelNumber + 1);
  }, [levelNumber, loadLevel]);

  const handleRevive = useCallback(async () => {
    const result = await adManager.showRewarded('revive', 'Revive (+3 Hearts)');
    if (result.rewarded) {
      setHearts(MAX_HEARTS);
      setReviveUsed(true);
      setScreen('PLAYING');
      soundEngine.playHint();
      showToast('Revived with 3 hearts');
    }
  }, [showToast]);

  const handleWatchHintAd = useCallback(async () => {
    setShowGetHints(false);
    const result = await adManager.showRewarded(
      'free_hints',
      `Claim +${ADMOB_CONFIG.rules.hintsPerReward} Hints`
    );
    if (result.rewarded) {
      setSave((prev) => ({
        ...prev,
        hints: prev.hints + ADMOB_CONFIG.rules.hintsPerReward,
      }));
      soundEngine.playHint();
      showToast(`+${ADMOB_CONFIG.rules.hintsPerReward} hints added`);
    }
  }, [showToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showLevels || showThemes || showSettings || showGetHints) return;
      if (screen !== 'PLAYING') return;
      if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleReset();
      } else if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleHintClick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleHintClick,
    handleReset,
    handleUndo,
    screen,
    showGetHints,
    showLevels,
    showSettings,
    showThemes,
  ]);

  const starsEarned = computeStars(mistakes, reviveUsed);
  const canGoNextUnlocked = levelNumber < save.highestUnlocked && levelNumber < TOTAL_LEVELS;

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      {/* Custom uploaded background image layer — crisp and sharp by default */}
      {bgImage && (
        <div
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <img
            src={bgImage}
            alt=""
            className="h-full w-full object-cover transition-opacity duration-200"
            style={{
              opacity: save.customBg.opacity,
              filter: save.customBg.blur > 0 ? `blur(${save.customBg.blur}px)` : undefined,
              transform: save.customBg.blur > 0 ? 'scale(1.04)' : undefined,
            }}
          />
        </div>
      )}

      {/* Clean, sharp, zero-blur single-row top header */}
      <header
        className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-6"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
        }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/icon.svg"
            alt="Arrow Escape logo"
            className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
          />
          <div className="min-w-0">
            <h1 className="font-display truncate text-base font-extrabold leading-tight tracking-tight sm:text-lg">
              Arrow Escape
            </h1>
            <p
              className="font-urdu truncate text-[11px] font-semibold leading-tight"
              style={{ color: theme.textMuted }}
              dir="rtl"
              title="Creator / Owner"
            >
              حذیفہ نذیر
            </p>
          </div>
        </div>

        {/* Utility controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setShowLevels(true);
            }}
            className="flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: theme.surface2,
              borderColor: theme.border,
              color: theme.text,
            }}
            aria-label="Open level select"
          >
            <Grid3X3 className="h-4 w-4" />
            <span className="hidden sm:inline">Levels</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setShowThemes(true);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition-colors"
            style={{
              backgroundColor: theme.surface2,
              borderColor: theme.border,
              color: theme.text,
            }}
            aria-label="Change color theme"
            title="Themes & Colors"
          >
            <Palette className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSave((prev) => ({ ...prev, muted: !prev.muted }));
            }}
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition-colors"
            style={{
              backgroundColor: theme.surface2,
              borderColor: theme.border,
              color: save.muted ? theme.textMuted : theme.text,
            }}
            aria-label={save.muted ? 'Unmute sound' : 'Mute sound'}
            title={save.muted ? 'Unmute' : 'Mute'}
          >
            {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setShowSettings(true);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition-colors"
            style={{
              backgroundColor: theme.surface2,
              borderColor: theme.border,
              color: theme.text,
            }}
            aria-label="Open settings"
            title="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main playable workspace */}
      <main className="relative z-10 mx-auto flex w-full max-w-[920px] flex-1 flex-col overflow-hidden px-3 pt-3 pb-3 sm:px-6 sm:pt-4 sm:pb-4">
        {/* Clean compact level HUD */}
        <div className="mb-2.5 flex shrink-0 items-center justify-between gap-3 sm:mb-3">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLevels(true)}
              className="font-display whitespace-nowrap text-lg font-extrabold tracking-tight tabular-nums hover:opacity-80 sm:text-xl"
            >
              Level {levelNumber}
            </button>

            {levelData.meta.isHard && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: theme.dangerSoft,
                  color: theme.danger,
                }}
              >
                <Flame className="h-3 w-3" />
                Hard
              </span>
            )}

            <span
              className="hidden truncate text-xs font-medium sm:inline"
              style={{ color: theme.textMuted }}
            >
              · {levelData.meta.title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            {/* Hearts */}
            <div
              key={heartPopKey}
              className={`flex items-center gap-1 ${heartPopKey > 0 ? 'animate-heart-pop' : ''}`}
              aria-label={`${hearts} of ${MAX_HEARTS} hearts remaining`}
            >
              {Array.from({ length: MAX_HEARTS }, (_, i) => {
                const filled = i < hearts;
                return (
                  <Heart
                    key={i}
                    className="h-5 w-5 transition-transform duration-150"
                    fill={filled ? theme.danger : 'none'}
                    stroke={filled ? theme.danger : theme.textMuted}
                    strokeWidth={2}
                    opacity={filled ? 1 : 0.4}
                  />
                );
              })}
            </div>

            {/* Progress % */}
            <div className="flex items-center gap-2">
              <div
                className="hidden h-2 w-20 overflow-hidden rounded-full sm:block md:w-28"
                style={{ backgroundColor: theme.surface2 }}
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor: progressPct === 100 ? theme.success : theme.accent,
                  }}
                />
              </div>
              <span
                className="font-display min-w-[38px] text-right text-sm font-bold tabular-nums"
                style={{ color: theme.text }}
              >
                {progressPct}%
              </span>
            </div>
          </div>
        </div>

        {/* Thin progress bar on mobile right above board */}
        <div
          className="mb-2 h-1.5 w-full shrink-0 overflow-hidden rounded-full sm:hidden"
          style={{ backgroundColor: theme.surface2 }}
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: progressPct === 100 ? theme.success : theme.accent,
            }}
          />
        </div>

        {/* Focal puzzle board */}
        <div className="relative min-h-0 flex-1">
          <ArrowBoard
            rows={levelData.meta.rows}
            cols={levelData.meta.cols}
            mask={levelData.mask}
            arrows={arrows}
            exitingArrows={exitingArrows}
            blockedFeedback={blockedFeedback}
            hintArrowId={hintArrowId}
            theme={theme}
            colorMode={save.colorMode}
            hasCustomBg={Boolean(bgImage)}
            disabled={screen !== 'PLAYING'}
            levelKey={levelNumber * 1000 + boardVersion}
            onArrowTap={handleArrowTap}
          />

          {/* Subtle transient toast */}
          {toastMsg && (
            <div
              className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold shadow-sm"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              {toastMsg}
            </div>
          )}
        </div>

        {/* Clean thumb-friendly action dock */}
        <div className="mt-3 flex shrink-0 items-center justify-between gap-2 sm:mt-3.5">
          {/* Quick Prev */}
          <button
            type="button"
            disabled={levelNumber <= 1}
            onClick={() => {
              soundEngine.playTap();
              loadLevel(levelNumber - 1);
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-opacity disabled:opacity-30"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.text,
            }}
            aria-label="Previous level"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Core actions: Undo, Reset, Hint */}
          <div className="flex flex-1 items-center justify-center gap-2 sm:gap-3">
            <button
              type="button"
              disabled={undoStack.length === 0 || screen !== 'PLAYING'}
              onClick={handleUndo}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-40 sm:max-w-[140px]"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <Undo2 className="h-4 w-4 shrink-0" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-all active:scale-[0.98] sm:max-w-[140px]"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              disabled={screen !== 'PLAYING'}
              onClick={handleHintClick}
              className="relative flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold shadow-sm transition-all active:scale-[0.98] disabled:opacity-40 sm:max-w-[160px]"
              style={{
                backgroundColor: theme.accent,
                color: theme.accentText,
              }}
            >
              <Lightbulb className="h-4 w-4 shrink-0" />
              <span>Hint</span>
              <span
                className="inline-flex min-w-[20px] items-center justify-center rounded-md px-1 text-[11px] font-bold tabular-nums"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.22)',
                  color: theme.accentText,
                }}
              >
                {save.hints > 0 ? save.hints : '+'}
              </span>
            </button>
          </div>

          {/* Quick Next (unlocked only) */}
          <button
            type="button"
            disabled={!canGoNextUnlocked}
            onClick={() => {
              soundEngine.playTap();
              loadLevel(levelNumber + 1);
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-opacity disabled:opacity-30"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.text,
            }}
            aria-label="Next unlocked level"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </main>

      {/* Confetti celebration */}
      <ConfettiCanvas active={screen === 'LEVEL_COMPLETE'} colors={theme.chromatic} />

      {/* Modals */}
      <LevelCompleteModal
        open={screen === 'LEVEL_COMPLETE'}
        meta={levelData.meta}
        stars={starsEarned}
        mistakes={mistakes}
        totalArrows={totalArrows}
        theme={theme}
        onReplay={() => resetBoardForLevel(levelNumber)}
        onNext={handleNextLevel}
      />

      <GameOverModal
        open={screen === 'GAME_OVER'}
        meta={levelData.meta}
        progressPct={progressPct}
        reviveUsed={reviveUsed}
        theme={theme}
        onRevive={handleRevive}
        onRestart={() => resetBoardForLevel(levelNumber)}
      />

      <GetHintsModal
        open={showGetHints}
        theme={theme}
        onWatchAd={handleWatchHintAd}
        onClose={() => setShowGetHints(false)}
      />

      <LevelSelectModal
        open={showLevels}
        currentLevel={levelNumber}
        highestUnlocked={save.highestUnlocked}
        completed={save.completed}
        theme={theme}
        onSelect={loadLevel}
        onClose={() => setShowLevels(false)}
      />

      <ThemeModal
        open={showThemes}
        theme={theme}
        colorMode={save.colorMode}
        bgImage={bgImage}
        customBg={save.customBg}
        onSelectTheme={(id: ThemeId) => setSave((prev) => ({ ...prev, theme: id }))}
        onSelectColorMode={(mode: ArrowColorMode) =>
          setSave((prev) => ({ ...prev, colorMode: mode }))
        }
        onUploadBg={handleUploadBg}
        onRemoveBg={handleRemoveBg}
        onChangeBgConfig={handleChangeBgConfig}
        onClose={() => setShowThemes(false)}
      />

      <SettingsModal
        open={showSettings}
        muted={save.muted}
        bgImage={bgImage}
        customBg={save.customBg}
        theme={theme}
        onToggleMute={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
        onUploadBg={handleUploadBg}
        onRemoveBg={handleRemoveBg}
        onChangeBgConfig={handleChangeBgConfig}
        onResetAllProgress={() => {
          const fresh = clearSaveState();
          setSave(fresh);
          setLevelNumber(1);
          resetBoardForLevel(1);
          showToast('Progress cleared');
        }}
        onClose={() => setShowSettings(false)}
      />

      {/* Browser preview AdMob simulator (never shown in native Capacitor/WebView builds) */}
      <PreviewAdOverlay />
    </div>
  );
}
