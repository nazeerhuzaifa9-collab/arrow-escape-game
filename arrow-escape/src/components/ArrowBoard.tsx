import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  DIR_VECTORS,
  Point2D,
  computeCumLengths,
  getHeadTransformFromPoints,
  pointsToRoundedSvgPath,
  slicePolyline,
} from '../game/mazeLogic';
import { getArrowColor, ThemePalette } from '../game/themes';
import { ArrowColorMode, ArrowPiece, Cell, Direction } from '../game/types';

export interface ExitingArrowAnim {
  arrow: ArrowPiece;
  startedAt: number;
  durationMs: number;
}

export interface BlockedFeedback {
  arrowId: number;
  blockerId: number;
  direction: Direction;
  headCell: Cell;
  blockCell: Cell;
  token: number;
}

interface ArrowBoardProps {
  rows: number;
  cols: number;
  mask: boolean[][];
  arrows: ArrowPiece[];
  exitingArrows: ExitingArrowAnim[];
  blockedFeedback: BlockedFeedback | null;
  hintArrowId: number | null;
  theme: ThemePalette;
  colorMode: ArrowColorMode;
  hasCustomBg: boolean;
  disabled: boolean;
  levelKey: number;
  onArrowTap: (arrowId: number) => void;
}

const CELL_SIZE = 56;
const BOARD_PADDING = 44;
const CORNER_RADIUS = CELL_SIZE * 0.42;

function cellCenter(cell: Cell): Point2D {
  return {
    x: BOARD_PADDING + cell.col * CELL_SIZE + CELL_SIZE / 2,
    y: BOARD_PADDING + cell.row * CELL_SIZE + CELL_SIZE / 2,
  };
}

/**
 * Smooth, soft circular/pill chevron arrowhead (curved wings, rounded tip, zero sharp corners).
 */
function buildRoundedArrowHeadPath(size: number): string {
  const bx = -size * 0.88;
  const wy = size * 0.72;
  const tipX = size * 0.14;
  return `M ${bx.toFixed(2)} ${(-wy).toFixed(2)} Q ${(bx * 0.25).toFixed(2)} ${(-wy * 0.52).toFixed(2)} ${tipX.toFixed(2)} 0 Q ${(bx * 0.25).toFixed(2)} ${(wy * 0.52).toFixed(2)} ${bx.toFixed(2)} ${wy.toFixed(2)}`;
}

export const ArrowBoard: React.FC<ArrowBoardProps> = ({
  rows,
  cols,
  mask,
  arrows,
  exitingArrows,
  blockedFeedback,
  hintArrowId,
  theme,
  colorMode,
  hasCustomBg,
  disabled,
  levelKey,
  onArrowTap,
}) => {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [animNow, setAnimNow] = useState(() => performance.now());
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    setZoom(1);
    setHoveredId(null);
  }, [levelKey]);

  const isAnimating = exitingArrows.length > 0 || blockedFeedback !== null;
  useEffect(() => {
    if (!isAnimating) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }
    const tick = (now: number) => {
      setAnimNow(now);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isAnimating]);

  const width = cols * CELL_SIZE + BOARD_PADDING * 2;
  const height = rows * CELL_SIZE + BOARD_PADDING * 2;

  const maxDim = Math.max(rows, cols);
  // Crisp capsule/pill stroke scaling cleanly from 6x6 starters up to 24x24 dense boards
  const strokeWidth = useMemo(() => {
    if (maxDim <= 7) return 19;
    if (maxDim <= 10) return 17;
    if (maxDim <= 14) return 15;
    if (maxDim <= 18) return 13.5;
    if (maxDim <= 22) return 12.2;
    return 11.2;
  }, [maxDim]);

  const highlightWidth = Math.max(2.6, strokeWidth * 0.25);
  const headSize = strokeWidth * 1.15;
  const headPath = useMemo(() => buildRoundedArrowHeadPath(headSize), [headSize]);

  const maskDots = useMemo(() => {
    const dots: Array<{ key: string; x: number; y: number; r: number; c: number }> = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (mask[r]?.[c]) {
          dots.push({
            key: `${r}-${c}`,
            x: BOARD_PADDING + c * CELL_SIZE + CELL_SIZE / 2,
            y: BOARD_PADDING + r * CELL_SIZE + CELL_SIZE / 2,
            r,
            c,
          });
        }
      }
    }
    return dots;
  }, [mask, rows, cols]);

  const isSilhouette = maskDots.length < rows * cols;

  const blockedElapsed = blockedFeedback ? Math.max(0, animNow - blockedFeedback.token) : 9999;
  const showBlockedLine = blockedFeedback !== null && blockedElapsed < 620;
  const getBlockedOffset = (arrow: ArrowPiece): Point2D => {
    if (!blockedFeedback || blockedFeedback.arrowId !== arrow.id || blockedElapsed >= 360) {
      return { x: 0, y: 0 };
    }
    const t = blockedElapsed / 360;
    const { dr, dc } = DIR_VECTORS[arrow.direction];
    const amp = Math.sin(t * Math.PI * 3) * (1 - t) * 10;
    const push = t < 0.25 ? (t / 0.25) * 9 : 0;
    return { x: dc * (amp + push), y: dr * (amp + push) };
  };

  const showZoomBar = maxDim >= 10 || zoom !== 1;

  // Sharp, clean, ZERO-blur card surface so custom backgrounds stay completely crisp behind the board
  const boardBg = hasCustomBg
    ? theme.isDark
      ? 'rgba(18, 26, 44, 0.58)'
      : 'rgba(255, 255, 255, 0.62)'
    : theme.surface;

  const shadowColor = theme.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.16)';

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-auto rounded-3xl border transition-colors duration-200"
      style={{
        backgroundColor: boardBg,
        borderColor: hasCustomBg
          ? theme.isDark
            ? 'rgba(255,255,255,0.14)'
            : 'rgba(20,29,56,0.12)'
          : theme.border,
        boxShadow: theme.isDark
          ? '0 14px 36px -18px rgba(0,0,0,0.62)'
          : '0 14px 36px -22px rgba(20,29,56,0.16)',
      }}
    >
      <div
        className="flex items-center justify-center p-2 transition-transform duration-150 sm:p-4"
        style={{
          width: '100%',
          height: '100%',
          minWidth: zoom > 1 ? `${Math.round(zoom * 100)}%` : undefined,
          minHeight: zoom > 1 ? `${Math.round(zoom * 100)}%` : undefined,
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full max-h-full max-w-full select-none"
          style={{
            overflow: 'hidden',
            shapeRendering: 'geometricPrecision',
            transform: zoom !== 1 ? `scale(${zoom})` : undefined,
            transformOrigin: 'center center',
            transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          role="img"
          aria-label="Arrow Escape puzzle board"
        >
          {/* Soft circular backing pads for non-rectangular silhouettes (no boxy squares!) */}
          {isSilhouette && (
            <g aria-hidden="true">
              {maskDots.map((pt) => (
                <circle
                  key={`bg-${pt.key}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={CELL_SIZE * 0.44}
                  fill={theme.surface2}
                  opacity={hasCustomBg ? 0.55 : theme.isDark ? 0.52 : 0.8}
                />
              ))}
            </g>
          )}

          {/* Crisp reference dot grid inside the active shape mask */}
          <g aria-hidden="true">
            {maskDots.map((pt) => (
              <circle
                key={`dot-${pt.key}`}
                cx={pt.x}
                cy={pt.y}
                r={maxDim >= 18 ? 2 : 2.8}
                fill={theme.gridDot}
              />
            ))}
          </g>

          {/* Dashed blocked sightline pointing to the exact blocking cell */}
          {showBlockedLine && blockedFeedback && (() => {
            const p1 = cellCenter(blockedFeedback.headCell);
            const p2 = cellCenter(blockedFeedback.blockCell);
            const fade = Math.max(0, 1 - blockedElapsed / 620);
            return (
              <g aria-hidden="true" opacity={fade}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={theme.danger}
                  strokeWidth={4.5}
                  strokeDasharray="6 8"
                  strokeLinecap="round"
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={CELL_SIZE * 0.36}
                  fill={theme.dangerSoft}
                  stroke={theme.danger}
                  strokeWidth={3}
                  className="animate-blocker-pulse"
                />
              </g>
            );
          })()}

          {/* Active rounded pill/capsule curved arrows */}
          <g>
            {arrows.map((arrow) => {
              const pts = arrow.cells.map(cellCenter);
              const { dr, dc } = DIR_VECTORS[arrow.direction];
              const tipAdjust = CELL_SIZE * 0.06;
              pts[pts.length - 1] = {
                x: pts[pts.length - 1].x + dc * tipAdjust,
                y: pts[pts.length - 1].y + dr * tipAdjust,
              };
              const d = pointsToRoundedSvgPath(pts, CORNER_RADIUS);
              const head = getHeadTransformFromPoints(pts);

              const isBlockedSelf = showBlockedLine && blockedFeedback?.arrowId === arrow.id;
              const isBlocker = showBlockedLine && blockedFeedback?.blockerId === arrow.id;
              const isHint = hintArrowId === arrow.id;
              const isHovered = hoveredId === arrow.id && !disabled;

              const offset = getBlockedOffset(arrow);
              const baseColor = getArrowColor(theme, colorMode, arrow.colorIndex);
              const strokeColor = isBlockedSelf
                ? theme.danger
                : isBlocker
                ? theme.danger
                : isHint
                ? theme.hint
                : baseColor;

              const headTransform = `translate(${head.x.toFixed(2)}, ${head.y.toFixed(2)}) rotate(${head.angleDeg.toFixed(2)})`;
              const outerRimColor = theme.isDark
                ? 'rgba(255,255,255,0.22)'
                : 'rgba(255,255,255,0.88)';

              return (
                <g
                  key={arrow.id}
                  transform={
                    offset.x !== 0 || offset.y !== 0
                      ? `translate(${offset.x.toFixed(2)}, ${offset.y.toFixed(2)})`
                      : undefined
                  }
                  onMouseEnter={() => setHoveredId(arrow.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === arrow.id ? null : prev))}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!disabled) onArrowTap(arrow.id);
                  }}
                  style={{ cursor: disabled ? 'default' : 'pointer' }}
                  role="button"
                  tabIndex={disabled ? -1 : 0}
                  aria-label={`Arrow pointing ${arrow.direction}`}
                  onKeyDown={(e) => {
                    if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onArrowTap(arrow.id);
                    }
                  }}
                >
                  {/* Soft rounded halo for Hint / Blocked / Hover */}
                  {(isHint || isBlockedSelf || isBlocker) && (
                    <g
                      opacity={isHint ? 0.36 : 0.25}
                      className={isHint ? 'animate-hint-glow' : undefined}
                    >
                      <path
                        d={d}
                        fill="none"
                        stroke={isHint ? theme.hint : theme.danger}
                        strokeWidth={strokeWidth + 13}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <g transform={headTransform}>
                        <path
                          d={headPath}
                          fill="none"
                          stroke={isHint ? theme.hint : theme.danger}
                          strokeWidth={strokeWidth + 10}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    </g>
                  )}

                  {isHovered && !isHint && !isBlockedSelf && (
                    <g opacity={0.2}>
                      <path
                        d={d}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={strokeWidth + 10}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <g transform={headTransform}>
                        <path
                          d={headPath}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={strokeWidth + 8}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    </g>
                  )}

                  {/* Grounded subtle circular shadow offset */}
                  <g transform="translate(0, 2.4)">
                    <path
                      d={d}
                      fill="none"
                      stroke={shadowColor}
                      strokeWidth={strokeWidth + 0.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <g transform={headTransform}>
                      <path
                        d={headPath}
                        fill="none"
                        stroke={shadowColor}
                        strokeWidth={strokeWidth + 0.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>

                  {/* Crisp rounded outer halo rim for strong contrast over dense grids & custom photos */}
                  <path
                    d={d}
                    fill="none"
                    stroke={outerRimColor}
                    strokeWidth={strokeWidth + 3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={hasCustomBg ? 0.92 : 0.65}
                  />

                  {/* Main full-rounded pill/capsule curved arrow body */}
                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Soft inner highlight sheen running along the curved ribbon */}
                  <path
                    d={d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={highlightWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={theme.isDark ? 0.28 : 0.24}
                  />

                  {/* Circular tail bead accent */}
                  <circle
                    cx={pts[0].x}
                    cy={pts[0].y}
                    r={strokeWidth * 0.22}
                    fill="#FFFFFF"
                    opacity={0.48}
                  />

                  {/* Soft circular/pill directional arrowhead */}
                  <g transform={headTransform}>
                    <path
                      d={headPath}
                      fill="none"
                      stroke={outerRimColor}
                      strokeWidth={strokeWidth + 2.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={hasCustomBg ? 0.92 : 0.65}
                    />
                    <path
                      d={headPath}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth * 0.94}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={headPath}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={highlightWidth * 0.85}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={theme.isDark ? 0.24 : 0.2}
                    />
                    {/* Soft circular tip dot for unmistakable rounded pill tip */}
                    <circle
                      cx={headSize * 0.14}
                      cy={0}
                      r={strokeWidth * 0.22}
                      fill="#FFFFFF"
                      opacity={0.32}
                    />
                  </g>

                  {/* Generous invisible hit target so mobile taps never miss */}
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={Math.max(36, strokeWidth + 20)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={head.x}
                    cy={head.y}
                    r={Math.max(22, headSize * 1.45)}
                    fill="transparent"
                  />
                </g>
              );
            })}
          </g>

          {/* Smooth curved unwinding exit animations */}
          <g aria-hidden="true" pointerEvents="none">
            {exitingArrows.map((entry) => {
              const rawT = Math.min(1, Math.max(0, (animNow - entry.startedAt) / entry.durationMs));
              const eased = rawT < 0.2 ? rawT * rawT * 2.5 : Math.pow(rawT, 1.55);

              const basePts = entry.arrow.cells.map(cellCenter);
              const { dr, dc } = DIR_VECTORS[entry.arrow.direction];
              const tipAdjust = CELL_SIZE * 0.06;
              basePts[basePts.length - 1] = {
                x: basePts[basePts.length - 1].x + dc * tipAdjust,
                y: basePts[basePts.length - 1].y + dr * tipAdjust,
              };

              const baseCum = computeCumLengths(basePts);
              const bodyLength = baseCum[baseCum.length - 1];

              const exitDist = Math.max(width, height) + bodyLength + CELL_SIZE * 2;
              const last = basePts[basePts.length - 1];
              const extPts = [...basePts, { x: last.x + dc * exitDist, y: last.y + dr * exitDist }];
              const extCum = computeCumLengths(extPts);

              const headTravel = eased * (exitDist + bodyLength * 0.35);
              const endDist = bodyLength + headTravel;
              const startDist = endDist - bodyLength;
              const sliced = slicePolyline(extPts, extCum, startDist, endDist);
              if (sliced.length < 2) return null;

              const d = pointsToRoundedSvgPath(sliced, CORNER_RADIUS);
              const head = getHeadTransformFromPoints(sliced);
              const color = getArrowColor(theme, colorMode, entry.arrow.colorIndex);
              const fade = rawT > 0.72 ? Math.max(0, 1 - (rawT - 0.72) / 0.28) : 1;

              return (
                <g key={`exit-${entry.arrow.id}`} opacity={fade}>
                  <path
                    d={d}
                    fill="none"
                    stroke={color}
                    strokeWidth={strokeWidth + 7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.2}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={color}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={highlightWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.34}
                  />
                  <g transform={`translate(${head.x.toFixed(2)}, ${head.y.toFixed(2)}) rotate(${head.angleDeg.toFixed(2)})`}>
                    <path
                      d={headPath}
                      fill="none"
                      stroke={color}
                      strokeWidth={strokeWidth * 0.94}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Compact zoom controls for larger boards */}
      {showZoomBar && (
        <div
          className="absolute right-3 bottom-3 flex items-center gap-1 rounded-full border p-1 shadow-sm"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
            disabled={zoom <= 1}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-opacity disabled:opacity-35"
            style={{ color: theme.text }}
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="flex h-8 items-center justify-center rounded-full px-1.5 text-xs font-medium tabular-nums"
            style={{ color: theme.textMuted }}
            aria-label="Reset zoom"
          >
            {zoom === 1 ? <Maximize2 className="h-3.5 w-3.5" /> : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.25).toFixed(2))))}
            disabled={zoom >= 2.6}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-opacity disabled:opacity-35"
            style={{ color: theme.text }}
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
