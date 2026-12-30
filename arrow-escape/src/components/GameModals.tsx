import React from 'react';
import { ArrowRight, Heart, Lightbulb, Play, RotateCcw, Star, X } from 'lucide-react';
import { ADMOB_CONFIG } from '../ads/admobConfig';
import { TOTAL_LEVELS } from '../game/storage';
import { ThemePalette } from '../game/themes';
import { LevelMeta } from '../game/types';

interface LevelCompleteModalProps {
  open: boolean;
  meta: LevelMeta;
  stars: number;
  mistakes: number;
  totalArrows: number;
  theme: ThemePalette;
  onReplay: () => void;
  onNext: () => void;
}

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  open,
  meta,
  stars,
  mistakes,
  totalArrows,
  theme,
  onReplay,
  onNext,
}) => {
  if (!open) return null;
  const isFinal = meta.level >= TOTAL_LEVELS;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div
        className="animate-modal-in w-full max-w-sm rounded-2xl border p-6 text-center shadow-2xl"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
          color: theme.text,
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Level completed"
      >
        <p className="text-xs font-semibold" style={{ color: theme.success }}>
          Level {meta.level} Cleared{meta.isHard ? ' · Hard' : ''}
        </p>
        <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight">
          {isFinal ? 'All 500 Solved!' : 'Well Solved'}
        </h2>

        {/* Star rating */}
        <div className="mt-4 flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className="h-9 w-9 transition-transform duration-300"
              style={{
                transform: s <= stars ? 'scale(1.08)' : 'scale(0.92)',
              }}
              fill={s <= stars ? '#F59E0B' : 'none'}
              stroke={s <= stars ? '#F59E0B' : theme.border}
              strokeWidth={1.8}
            />
          ))}
        </div>

        {/* Summary stats */}
        <div
          className="mt-5 grid grid-cols-2 divide-x rounded-xl border py-3"
          style={{
            backgroundColor: theme.surface2,
            borderColor: theme.border,
          }}
        >
          <div style={{ borderColor: theme.border }}>
            <p className="font-display text-lg font-bold tabular-nums">{totalArrows}</p>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Arrows Cleared
            </p>
          </div>
          <div style={{ borderColor: theme.border }}>
            <p className="font-display text-lg font-bold tabular-nums">{mistakes}</p>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Mistakes
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-sm font-semibold transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: theme.surface2,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Replay
          </button>
          <button
            type="button"
            onClick={onNext}
            className="flex flex-[1.5] items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: theme.accent,
              color: theme.accentText,
            }}
          >
            {isFinal ? 'Play Again' : 'Next Level'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  open: boolean;
  meta: LevelMeta;
  progressPct: number;
  reviveUsed: boolean;
  theme: ThemePalette;
  onRevive: () => void;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  open,
  meta,
  progressPct,
  reviveUsed,
  theme,
  onRevive,
  onRestart,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div
        className="animate-modal-in w-full max-w-sm rounded-2xl border p-6 text-center shadow-2xl"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
          color: theme.text,
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Out of hearts"
      >
        <div
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ backgroundColor: theme.dangerSoft }}
        >
          <Heart className="h-6 w-6" style={{ color: theme.danger }} />
        </div>

        <h2 className="font-display mt-4 text-2xl font-extrabold tracking-tight">Out of Hearts</h2>
        <p className="mt-1.5 text-sm" style={{ color: theme.textMuted }}>
          You cleared <span className="font-semibold tabular-nums" style={{ color: theme.text }}>{progressPct}%</span> of Level {meta.level}.
        </p>

        <div className="mt-5 space-y-2.5">
          {!reviveUsed && (
            <button
              type="button"
              onClick={onRevive}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: theme.accent,
                color: theme.accentText,
              }}
            >
              <Play className="h-4 w-4" fill="currentColor" />
              Watch Ad to Revive (+3 Hearts)
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: theme.surface2,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Restart Level
          </button>
        </div>
      </div>
    </div>
  );
};

interface GetHintsModalProps {
  open: boolean;
  theme: ThemePalette;
  onWatchAd: () => void;
  onClose: () => void;
}

export const GetHintsModal: React.FC<GetHintsModalProps> = ({
  open,
  theme,
  onWatchAd,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative w-full max-w-sm rounded-2xl border p-6 text-center shadow-2xl"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
          color: theme.text,
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Get more hints"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-xl"
          style={{ backgroundColor: theme.surface2, color: theme.text }}
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ backgroundColor: theme.hintSoft }}
        >
          <Lightbulb className="h-6 w-6" style={{ color: theme.hint }} />
        </div>

        <h2 className="font-display mt-4 text-xl font-bold tracking-tight">Need a Hint?</h2>
        <p className="mt-1.5 text-sm" style={{ color: theme.textMuted }}>
          Watch a short ad to receive{' '}
          <span className="font-semibold" style={{ color: theme.text }}>
            +{ADMOB_CONFIG.rules.hintsPerReward} free hints
          </span>
          .
        </p>

        <button
          type="button"
          onClick={onWatchAd}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm transition-transform active:scale-[0.98]"
          style={{
            backgroundColor: theme.accent,
            color: theme.accentText,
          }}
        >
          <Play className="h-4 w-4" fill="currentColor" />
          Watch Ad (+{ADMOB_CONFIG.rules.hintsPerReward} Hints)
        </button>
      </div>
    </div>
  );
};
