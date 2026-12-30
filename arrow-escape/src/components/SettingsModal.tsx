import React, { useState } from 'react';
import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { ThemePalette } from '../game/themes';
import { CustomBackgroundConfig } from '../game/types';
import { CustomBgControls } from './CustomBgControls';

interface SettingsModalProps {
  open: boolean;
  muted: boolean;
  bgImage: string | null;
  customBg: CustomBackgroundConfig;
  theme: ThemePalette;
  onToggleMute: () => void;
  onUploadBg: (dataUrl: string) => Promise<void>;
  onRemoveBg: () => Promise<void>;
  onChangeBgConfig: (next: CustomBackgroundConfig) => void;
  onResetAllProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  muted,
  bgImage,
  customBg,
  theme,
  onToggleMute,
  onUploadBg,
  onRemoveBg,
  onChangeBgConfig,
  onResetAllProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={() => {
        setConfirmReset(false);
        onClose();
      }}
    >
      <div
        className="animate-modal-in flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
          color: theme.text,
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Settings and about"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: theme.border }}
        >
          <h2 className="font-display text-lg font-bold tracking-tight">Settings</h2>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{ backgroundColor: theme.surface2, color: theme.text }}
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {/* Creator attribution */}
          <div
            className="flex items-center justify-between rounded-xl border px-4 py-3"
            style={{ backgroundColor: theme.surface2, borderColor: theme.border }}
          >
            <div>
              <p className="text-xs font-medium" style={{ color: theme.textMuted }}>
                Game Creator
              </p>
              <p className="font-urdu text-lg font-semibold leading-snug" dir="rtl">
                حذیفہ نذیر
              </p>
            </div>
            <img
              src="/icon.svg"
              alt="Arrow Escape icon"
              className="h-10 w-10 rounded-xl shadow-sm"
            />
          </div>

          {/* Sound toggle */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl"
                style={{ backgroundColor: theme.surface2 }}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </div>
              <div>
                <p className="text-sm font-semibold">Sound Effects</p>
                <p className="text-xs" style={{ color: theme.textMuted }}>
                  Tap, slide, blocked, and win chimes
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: muted ? theme.surface2 : theme.accent,
                color: muted ? theme.textMuted : theme.accentText,
              }}
            >
              {muted ? 'Muted' : 'On'}
            </button>
          </div>

          {/* Custom background upload */}
          <CustomBgControls
            theme={theme}
            bgImage={bgImage}
            config={customBg}
            onUploadImage={onUploadBg}
            onRemoveImage={onRemoveBg}
            onChangeConfig={onChangeBgConfig}
          />

          {/* Reset save */}
          <div className="border-t pt-4" style={{ borderColor: theme.border }}>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.danger,
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Saved Progress
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 rounded-xl border px-3 py-2.5 text-xs font-semibold"
                  style={{
                    backgroundColor: theme.surface2,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAllProgress();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="flex-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: theme.danger }}
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
