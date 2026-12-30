import React, { useMemo, useState } from 'react';
import { Check, Flame, Lock, Star, X } from 'lucide-react';
import { TOTAL_LEVELS } from '../game/storage';
import { ThemePalette } from '../game/themes';
import { LevelProgress } from '../game/types';
import { getAllLevelMetas } from '../levels/levelCatalog';

interface LevelSelectModalProps {
  open: boolean;
  currentLevel: number;
  highestUnlocked: number;
  completed: Record<number, LevelProgress>;
  theme: ThemePalette;
  onSelect: (level: number) => void;
  onClose: () => void;
}

const PACK_SIZE = 50;
const PACK_COUNT = TOTAL_LEVELS / PACK_SIZE;

type FilterMode = 'all' | 'hard' | 'done';

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  open,
  currentLevel,
  highestUnlocked,
  completed,
  theme,
  onSelect,
  onClose,
}) => {
  const [packIndex, setPackIndex] = useState(() => Math.floor((currentLevel - 1) / PACK_SIZE));
  const [filter, setFilter] = useState<FilterMode>('all');

  const allMetas = useMemo(() => getAllLevelMetas(), []);

  const visibleLevels = useMemo(() => {
    const start = packIndex * PACK_SIZE + 1;
    const end = Math.min(TOTAL_LEVELS, start + PACK_SIZE - 1);
    return allMetas.filter((m) => {
      if (filter === 'all') return m.level >= start && m.level <= end;
      if (filter === 'hard') return m.isHard;
      return Boolean(completed[m.level]);
    });
  }, [allMetas, completed, filter, packIndex]);

  const completedCount = Object.keys(completed).length;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        className="animate-modal-in flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
          color: theme.text,
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Level select"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 border-b px-5 py-4"
          style={{ borderColor: theme.border }}
        >
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">Levels</h2>
            <p className="text-xs tabular-nums" style={{ color: theme.textMuted }}>
              {completedCount} of {TOTAL_LEVELS} completed · Unlocked up to {highestUnlocked}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
            style={{ backgroundColor: theme.surface2, color: theme.text }}
            aria-label="Close levels"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
          style={{ borderColor: theme.border }}
        >
          <div
            className="inline-flex items-center gap-1 rounded-xl p-1"
            style={{ backgroundColor: theme.surface2 }}
          >
            {([
              ['all', 'All (500)'],
              ['hard', 'Hard'],
              ['done', `Done (${completedCount})`],
            ] as Array<[FilterMode, string]>).map(([id, label]) => {
              const active = filter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
                  style={{
                    backgroundColor: active ? theme.surface : 'transparent',
                    color: active ? theme.text : theme.textMuted,
                    boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : undefined,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {filter === 'all' && (
            <div className="flex max-w-full items-center gap-1 overflow-x-auto pb-0.5">
              {Array.from({ length: PACK_COUNT }, (_, idx) => {
                const start = idx * PACK_SIZE + 1;
                const end = start + PACK_SIZE - 1;
                const active = packIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPackIndex(idx)}
                    className="whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums transition-colors"
                    style={{
                      backgroundColor: active ? theme.accent : theme.surface2,
                      color: active ? theme.accentText : theme.textMuted,
                    }}
                  >
                    {start}–{end}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {visibleLevels.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: theme.textMuted }}>
              No completed levels yet. Clear your first puzzle to see it here.
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 sm:gap-2.5 md:grid-cols-8">
              {visibleLevels.map((meta) => {
                const progress = completed[meta.level];
                const isUnlocked = meta.level <= highestUnlocked || Boolean(progress) || meta.level === currentLevel;
                const isCurrent = meta.level === currentLevel;

                return (
                  <button
                    key={meta.level}
                    type="button"
                    onClick={() => {
                      if (isUnlocked) {
                        onSelect(meta.level);
                        onClose();
                      }
                    }}
                    disabled={!isUnlocked}
                    title={`Level ${meta.level}: ${meta.title}`}
                    className="group relative flex min-h-[62px] flex-col items-center justify-center gap-1 rounded-xl border p-1.5 transition-all hover:scale-[1.03] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100"
                    style={{
                      backgroundColor: isCurrent
                        ? theme.accentSoft
                        : progress
                        ? theme.surface
                        : theme.surface2,
                      borderColor: isCurrent
                        ? theme.accent
                        : meta.isHard && isUnlocked
                        ? theme.danger
                        : theme.border,
                    }}
                  >
                    {/* Tiny corner Hard flame indicator */}
                    {meta.isHard && (
                      <Flame
                        className="absolute top-1 right-1 h-3 w-3"
                        style={{ color: theme.danger }}
                        aria-label="Hard level"
                      />
                    )}
                    {progress && !meta.isHard && (
                      <Check
                        className="absolute top-1 right-1 h-3 w-3"
                        style={{ color: theme.success }}
                        aria-label="Completed"
                      />
                    )}

                    <span
                      className="font-display text-sm font-bold leading-none tabular-nums"
                      style={{ color: isCurrent ? theme.accent : theme.text }}
                    >
                      {meta.level}
                    </span>

                    {!isUnlocked ? (
                      <Lock className="h-3 w-3" style={{ color: theme.textMuted }} />
                    ) : progress ? (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className="h-2.5 w-2.5"
                            fill={s <= progress.stars ? '#F59E0B' : 'none'}
                            stroke={s <= progress.stars ? '#F59E0B' : theme.textMuted}
                          />
                        ))}
                      </div>
                    ) : (
                      <span
                        className="max-w-full truncate text-[9px] font-medium leading-none"
                        style={{ color: theme.textMuted }}
                      >
                        {meta.shapeLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
