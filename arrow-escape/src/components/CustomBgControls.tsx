import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { compressImageFile } from '../game/bgStorage';
import { ThemePalette } from '../game/themes';
import { CustomBackgroundConfig } from '../game/types';

interface CustomBgControlsProps {
  theme: ThemePalette;
  bgImage: string | null;
  config: CustomBackgroundConfig;
  onUploadImage: (dataUrl: string) => Promise<void>;
  onRemoveImage: () => Promise<void>;
  onChangeConfig: (next: CustomBackgroundConfig) => void;
}

export const CustomBgControls: React.FC<CustomBgControlsProps> = ({
  theme,
  bgImage,
  config,
  onUploadImage,
  onRemoveImage,
  onChangeConfig,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      const dataUrl = await compressImageFile(file, 1280, 0.82);
      await onUploadImage(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="space-y-3 rounded-xl border p-3.5"
      style={{ backgroundColor: theme.surface2, borderColor: theme.border }}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold" style={{ color: theme.text }}>
            Custom Background
          </p>
          <p className="text-[11px]" style={{ color: theme.textMuted }}>
            Upload a photo from your device
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex items-center gap-1.5">
          {bgImage && (
            <button
              type="button"
              onClick={() => void onRemoveImage()}
              className="flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.danger,
              }}
              aria-label="Remove background image"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Image
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition-opacity disabled:opacity-50"
            style={{
              backgroundColor: theme.accent,
              color: theme.accentText,
            }}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {busy ? 'Loading...' : bgImage ? 'Change' : 'Upload'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="text-[11px] font-medium" style={{ color: theme.danger }}>
          {errorMsg}
        </p>
      )}

      {bgImage && (
        <div className="space-y-3 border-t pt-3" style={{ borderColor: theme.border }}>
          {/* Compact preview thumbnail */}
          <div
            className="relative h-16 w-full overflow-hidden rounded-lg border"
            style={{ borderColor: theme.border, backgroundColor: theme.bg }}
          >
            <img
              src={bgImage}
              alt="Custom background preview"
              className="h-full w-full object-cover"
              style={{
                opacity: config.opacity,
                filter: `blur(${config.blur}px)`,
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span
                className="rounded-md px-2 py-0.5 text-[10px] font-semibold shadow-xs"
                style={{
                  backgroundColor: theme.surface,
                  color: theme.text,
                }}
              >
                Preview
              </span>
            </div>
          </div>

          {/* Opacity slider */}
          <label className="block space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span style={{ color: theme.textMuted }}>Opacity</span>
              <span className="font-semibold tabular-nums" style={{ color: theme.text }}>
                {Math.round(config.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={config.opacity}
              onChange={(e) =>
                onChangeConfig({ ...config, opacity: parseFloat(e.target.value) })
              }
              className="h-1.5 w-full cursor-pointer accent-blue-600"
            />
          </label>

          {/* Blur slider */}
          <label className="block space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span style={{ color: theme.textMuted }}>Blur</span>
              <span className="font-semibold tabular-nums" style={{ color: theme.text }}>
                {config.blur}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={config.blur}
              onChange={(e) =>
                onChangeConfig({ ...config, blur: parseInt(e.target.value, 10) })
              }
              className="h-1.5 w-full cursor-pointer accent-blue-600"
            />
          </label>
        </div>
      )}
    </div>
  );
};
