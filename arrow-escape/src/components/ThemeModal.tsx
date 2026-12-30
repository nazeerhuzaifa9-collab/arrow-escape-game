import React from 'react';
import { Check, X } from 'lucide-react';
import { THEMES, ThemePalette } from '../game/themes';
import { ArrowColorMode, CustomBackgroundConfig, ThemeId } from '../game/types';
import { CustomBgControls } from './CustomBgControls';

interface ThemeModalProps {
  open: boolean;
  theme: ThemePalette;
  colorMode: ArrowColorMode;
  bgImage: string | null;
  customBg: CustomBackgroundConfig;
  onSelectTheme: (id: ThemeId) => void;
  onSelectColorMode: (mode: ArrowColorMode) => void;
  onUploadBg: (dataUrl: string) => Promise<void>;
  onRemoveBg: () => Promise<void>;
  onChangeBgConfig: (next: CustomBackgroundConfig) => void;
  onClose: () => void;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({
  open,
  theme,
  colorMode,
  bgImage,
  customBg,
  onSelectTheme,
  onSelectColorMode,
  onUploadBg,
  onRemoveBg,
  onChangeBgConfig,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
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
        aria-label="Appearance and colors"
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: theme.border }}
        >
          <h2 className="font-display text-lg font-bold tracking-tight">Themes & Background</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl"
            style={{ backgroundColor: theme.surface2, color: theme.text }}
            aria-label="Close themes"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {/* Arrow color mode */}
          <div>
            <p className="mb-2 text-xs font-semibold" style={{ color: theme.textMuted }}>
              Arrow Style
            </p>
            <div
              className="grid grid-cols-2 gap-1 rounded-xl p-1"
              style={{ backgroundColor: theme.surface2 }}
            >
              {([
                ['chromatic', 'Colorful Arrows'],
                ['classic', 'Classic Ink'],
              ] as Array<[ArrowColorMode, string]>).map(([mode, label]) => {
                const active = colorMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSelectColorMode(mode)}
                    className="rounded-lg px-3 py-2 text-xs font-semibold transition-all"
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
          </div>

          {/* Theme swatches */}
          <div>
            <p className="mb-2 text-xs font-semibold" style={{ color: theme.textMuted }}>
              Board Palette
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {THEMES.map((item) => {
                const active = item.id === theme.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTheme(item.id)}
                    className="flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition-all hover:scale-[1.01]"
                    style={{
                      backgroundColor: active ? theme.accentSoft : theme.surface2,
                      borderColor: active ? theme.accent : theme.border,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 overflow-hidden rounded-lg border"
                        style={{ borderColor: theme.border }}
                        aria-hidden="true"
                      >
                        <span className="h-full w-1/3" style={{ backgroundColor: item.swatch[0] }} />
                        <span className="h-full w-1/3" style={{ backgroundColor: item.swatch[1] }} />
                        <span className="h-full w-1/3" style={{ backgroundColor: item.swatch[2] }} />
                      </span>
                      <span className="text-xs font-semibold" style={{ color: theme.text }}>
                        {item.name}
                      </span>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0" style={{ color: theme.accent }} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Background Image Upload */}
          <CustomBgControls
            theme={theme}
            bgImage={bgImage}
            config={customBg}
            onUploadImage={onUploadBg}
            onRemoveImage={onRemoveBg}
            onChangeConfig={onChangeBgConfig}
          />
        </div>
      </div>
    </div>
  );
};
