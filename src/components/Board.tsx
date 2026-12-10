'use client';

import React, { useId, useMemo } from 'react';
import {
  BOARD_COLS,
  BOARD_ROWS,
  PIECE_NAME_VI,
  fromIndex,
  indexToUcci,
  toIndex,
  type GameState,
  type Move,
  type Piece,
} from '@/engine';
import { VI } from '@/i18n/vi';
import { BOARD_THEMES, type BoardThemeId, type PieceThemeId } from '@/styles/themes';
import { FlippingPiece } from './Piece';

export interface BoardProps {
  readonly state: GameState;
  readonly boardTheme: BoardThemeId;
  readonly pieceTheme: PieceThemeId;
  readonly selectedSquare: number | null;
  readonly legalTargets: readonly number[];
  readonly hintMove: { readonly from: number; readonly to: number } | null;
  readonly checkedKingSquare: number | null;
  readonly flipped: boolean;
  readonly showRiverHanzi: boolean;
  readonly lastRevealedSquare: number | null;
  readonly captureBurst: { readonly square: number; readonly seq: number } | null;
  readonly shakeFeedback?: { readonly square: number; readonly seq: number } | null;
  readonly zenMode?: boolean;
  readonly onSquareClick: (squareIndex: number) => void;
}

const CELL = 80;
const PAD_X = 56;
const PAD_Y = 56;
const GRID_W = (BOARD_COLS - 1) * CELL; // 640
const GRID_H = (BOARD_ROWS - 1) * CELL; // 720
const SVG_W = GRID_W + PAD_X * 2; // 752
const SVG_H = GRID_H + PAD_Y * 2; // 832
const PIECE_SIZE = CELL * 0.94; // 75.2

const MARKER_POINTS: readonly (readonly [number, number])[] = [
  [2, 1],
  [2, 7],
  [7, 1],
  [7, 7],
  [3, 0],
  [3, 2],
  [3, 4],
  [3, 6],
  [3, 8],
  [6, 0],
  [6, 2],
  [6, 4],
  [6, 6],
  [6, 8],
];

function coordX(visualCol: number): number {
  return PAD_X + visualCol * CELL;
}

function coordY(visualRow: number): number {
  return PAD_Y + visualRow * CELL;
}

function toVisualCoords(
  index: number,
  flipped: boolean,
): { readonly vRow: number; readonly vCol: number } {
  const { row, col } = fromIndex(index);
  return flipped
    ? { vRow: BOARD_ROWS - 1 - row, vCol: BOARD_COLS - 1 - col }
    : { vRow: row, vCol: col };
}

function renderRegistrationMark(row: number, col: number, stroke: string) {
  const x = coordX(col);
  const y = coordY(row);
  const gap = 6;
  const len = 11;
  const paths: string[] = [];

  if (col > 0) {
    paths.push(`M ${x - gap - len} ${y - gap} H ${x - gap} V ${y - gap - len}`);
    paths.push(`M ${x - gap - len} ${y + gap} H ${x - gap} V ${y + gap + len}`);
  }
  if (col < BOARD_COLS - 1) {
    paths.push(`M ${x + gap + len} ${y - gap} H ${x + gap} V ${y - gap - len}`);
    paths.push(`M ${x + gap + len} ${y + gap} H ${x + gap} V ${y + gap + len}`);
  }

  return (
    <path
      key={`mk-${row}-${col}`}
      d={paths.join(' ')}
      fill="none"
      stroke={stroke}
      strokeWidth="1.5"
      strokeLinecap="square"
    />
  );
}

/** Nền bàn cờ SVG được memo hóa hoàn toàn để không bao giờ re-render thừa */
export const BoardSurfaceSvg = React.memo(function BoardSurfaceSvg({
  themeId,
  showRiverHanzi,
  idSuffix,
}: {
  readonly themeId: BoardThemeId;
  readonly showRiverHanzi: boolean;
  readonly idSuffix: string;
}) {
  const theme = BOARD_THEMES[themeId];
  const grainClipId = `board-clip-${idSuffix}`;

  const topFrameInset = themeId === 'lacquerWood' ? 14 : 7;
  const frameX = PAD_X - topFrameInset;
  const frameY = PAD_Y - topFrameInset;
  const frameW = GRID_W + topFrameInset * 2;
  const frameH = GRID_H + topFrameInset * 2;
  const riverMidY = PAD_Y + 4.5 * CELL;

  return (
    <g>
      <defs>
        <clipPath id={grainClipId}>
          <rect x="0" y="0" width={SVG_W} height={SVG_H} rx="14" />
        </clipPath>
      </defs>

      <rect x="0" y="0" width={SVG_W} height={SVG_H} rx="14" fill={theme.bg} />

      {theme.hasWoodGrain && (
        <g clipPath={`url(#${grainClipId})`} opacity="0.72">
          {Array.from({ length: 24 }, (_, i) => {
            const y = 18 + i * 35;
            const wave = i % 3 === 0 ? 10 : i % 3 === 1 ? -8 : 5;
            return (
              <path
                key={`grain-${i}`}
                d={`M -10 ${y} Q 180 ${y + wave} 376 ${y - wave * 0.6} T 764 ${y + wave * 0.5}`}
                fill="none"
                stroke={i % 2 === 0 ? theme.grainPrimary : theme.grainSecondary}
                strokeWidth={i % 4 === 0 ? 3.2 : 1.7}
                opacity={i % 3 === 0 ? 0.55 : 0.35}
              />
            );
          })}
          <g fill="none" stroke={theme.grainSecondary} opacity="0.45">
            <ellipse cx="105" cy="215" rx="64" ry="18" strokeWidth="2.2" />
            <ellipse cx="105" cy="215" rx="36" ry="9" strokeWidth="1.5" />
            <ellipse cx="515" cy="348" rx="72" ry="20" strokeWidth="2.1" />
            <ellipse cx="515" cy="348" rx="40" ry="10" strokeWidth="1.4" />
            <ellipse cx="265" cy="560" rx="68" ry="19" strokeWidth="2.0" />
            <ellipse cx="265" cy="560" rx="35" ry="9" strokeWidth="1.3" />
            <ellipse cx="592" cy="705" rx="58" ry="16" strokeWidth="1.9" />
            <ellipse cx="592" cy="705" rx="28" ry="8" strokeWidth="1.2" />
          </g>
        </g>
      )}

      <rect
        x={frameX}
        y={frameY}
        width={frameW}
        height={frameH}
        rx={theme.outerFrameRadius}
        fill="none"
        stroke={theme.outerFrameStroke}
        strokeWidth={themeId === 'lacquerWood' ? 3 : 2.6}
      />

      {Array.from({ length: BOARD_ROWS }, (_, row) => (
        <line
          key={`row-${row}`}
          x1={coordX(0)}
          y1={coordY(row)}
          x2={coordX(BOARD_COLS - 1)}
          y2={coordY(row)}
          stroke={theme.lineStroke}
          strokeWidth={theme.lineWidth}
        />
      ))}

      <line
        x1={coordX(0)}
        y1={coordY(0)}
        x2={coordX(0)}
        y2={coordY(BOARD_ROWS - 1)}
        stroke={theme.lineStroke}
        strokeWidth={theme.lineWidth}
      />
      <line
        x1={coordX(BOARD_COLS - 1)}
        y1={coordY(0)}
        x2={coordX(BOARD_COLS - 1)}
        y2={coordY(BOARD_ROWS - 1)}
        stroke={theme.lineStroke}
        strokeWidth={theme.lineWidth}
      />

      {Array.from({ length: BOARD_COLS - 2 }, (_, i) => {
        const col = i + 1;
        return (
          <g key={`col-${col}`}>
            <line
              x1={coordX(col)}
              y1={coordY(0)}
              x2={coordX(col)}
              y2={coordY(4)}
              stroke={theme.lineStroke}
              strokeWidth={theme.lineWidth}
            />
            <line
              x1={coordX(col)}
              y1={coordY(5)}
              x2={coordX(col)}
              y2={coordY(BOARD_ROWS - 1)}
              stroke={theme.lineStroke}
              strokeWidth={theme.lineWidth}
            />
          </g>
        );
      })}

      <g stroke={theme.lineStroke} strokeWidth={theme.lineWidth}>
        <line x1={coordX(3)} y1={coordY(0)} x2={coordX(5)} y2={coordY(2)} />
        <line x1={coordX(5)} y1={coordY(0)} x2={coordX(3)} y2={coordY(2)} />
        <line x1={coordX(3)} y1={coordY(7)} x2={coordX(5)} y2={coordY(9)} />
        <line x1={coordX(5)} y1={coordY(7)} x2={coordX(3)} y2={coordY(9)} />
      </g>

      {MARKER_POINTS.map(([r, c]) => renderRegistrationMark(r, c, theme.markerStroke))}

      {showRiverHanzi ? (
        <g
          fill={theme.riverTextFill}
          opacity="0.72"
          fontSize="36"
          fontWeight="700"
          className="font-piece"
        >
          <text
            x={PAD_X + 2 * CELL}
            y={riverMidY + 2}
            textAnchor="middle"
            dominantBaseline="central"
            letterSpacing="14"
          >
            楚河
          </text>
          <text
            x={PAD_X + 6 * CELL}
            y={riverMidY + 2}
            textAnchor="middle"
            dominantBaseline="central"
            letterSpacing="14"
          >
            漢界
          </text>
        </g>
      ) : (
        <g opacity={themeId === 'lacquerWood' ? 0.58 : 0.82}>
          <g transform={`translate(${SVG_W / 2 - 96}, ${riverMidY - 19})`}>
            <path
              d="M15 4C8.5 4 4 9.5 4 16v14c0 2 1.5 3.5 3.5 3.5h5.5V26h3v7.5h15.5c2 0 3.5-1.5 3.5-3.5V16c0-6.5-5-12-12-12h-8zm-3 11a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7.5 1.5c3.5 0 6.5 2.5 6.5 6.2 0 2.1-1.3 3.8-3.2 4.3-.8.2-1.5-.4-1.5-1.2v-1.2c0-.6.4-1.1 1-1.3.7-.2 1.2-.8 1.2-1.5 0-1.6-1.3-2.8-3.1-2.8h-2.5v-2.5h1.6z"
              fill={theme.riverAccentFill}
            />
          </g>
          <text
            x={SVG_W / 2 - 50}
            y={riverMidY + 1}
            dominantBaseline="central"
            fill={theme.riverWatermarkFill}
            fontSize="24"
            fontWeight="700"
            className="font-sans"
          >
            Cờ Tướng
            <tspan fill={theme.riverAccentFill}> Úp</tspan>
          </text>
        </g>
      )}
    </g>
  );
});

function renderSuggestionArrow(
  fromIdx: number,
  toIdx: number,
  flipped: boolean,
) {
  const from = toVisualCoords(fromIdx, flipped);
  const to = toVisualCoords(toIdx, flipped);
  const x1 = coordX(from.vCol);
  const y1 = coordY(from.vRow);
  const x2 = coordX(to.vCol);
  const y2 = coordY(to.vRow);

  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return null;

  const ux = dx / dist;
  const uy = dy / dist;

  const startOffset = 14;
  const headLen = 28;
  const headHalfW = 15;
  const shaftHalfW = 6.5;

  const sx = x1 + ux * startOffset;
  const sy = y1 + uy * startOffset;
  const tipX = x2 - ux * 6;
  const tipY = y2 - uy * 6;
  const baseX = tipX - ux * headLen;
  const baseY = tipY - uy * headLen;

  const px = -uy;
  const py = ux;

  const points = [
    `${sx + px * shaftHalfW},${sy + py * shaftHalfW}`,
    `${baseX + px * shaftHalfW},${baseY + py * shaftHalfW}`,
    `${baseX + px * headHalfW},${baseY + py * headHalfW}`,
    `${tipX},${tipY}`,
    `${baseX - px * headHalfW},${baseY - py * headHalfW}`,
    `${baseX - px * shaftHalfW},${baseY - py * shaftHalfW}`,
    `${sx - px * shaftHalfW},${sy - py * shaftHalfW}`,
  ].join(' ');

  return (
    <polygon
      points={points}
      fill="var(--color-arrow)"
      opacity="0.88"
      stroke="rgba(160, 72, 14, 0.35)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  );
}

interface PositionedPiece {
  readonly piece: Piece;
  readonly sqIdx: number;
}

export function Board({
  state,
  boardTheme,
  pieceTheme,
  selectedSquare,
  legalTargets,
  hintMove,
  checkedKingSquare,
  flipped,
  showRiverHanzi,
  lastRevealedSquare,
  captureBurst,
  shakeFeedback = null,
  zenMode = false,
  onSquareClick,
}: BoardProps) {
  const uid = useId().replace(/:/g, '');
  const legalSet = useMemo(() => new Set(legalTargets), [legalTargets]);
  const lastMove: Move | null = state.lastMove;

  // Thu thập danh sách quân cờ sắp xếp cố định theo piece.id -> React giữ nguyên node DOM để trượt GPU 60fps!
  const activePieces = useMemo(() => {
    const list: PositionedPiece[] = [];
    for (let i = 0; i < state.board.length; i += 1) {
      const piece = state.board[i];
      if (piece) {
        list.push({ piece, sqIdx: i });
      }
    }
    list.sort((a, b) => (a.piece.id < b.piece.id ? -1 : 1));
    return list;
  }, [state.board]);

  const topNumbers = flipped
    ? [9, 8, 7, 6, 5, 4, 3, 2, 1]
    : [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const bottomNumbers = flipped
    ? [1, 2, 3, 4, 5, 6, 7, 8, 9]
    : [9, 8, 7, 6, 5, 4, 3, 2, 1];

  const pieceWPct = (PIECE_SIZE / SVG_W) * 100;
  const pieceHPct = (PIECE_SIZE / SVG_H) * 100;

  return (
    <div
      className={`mx-auto w-full touch-manipulation select-none transition-[max-width] duration-300 ease-spring-default ${
        zenMode
          ? 'max-w-[min(100%,660px,max(300px,calc((100dvh-260px)*0.9)))]'
          : 'max-w-[min(100%,510px)] m3-expanded:max-w-[min(100%,580px,max(290px,calc((100dvh-275px)*0.9)))]'
      }`}
      data-testid="xiangqi-board-container"
    >
      {/* Thước tọa độ cạnh trên */}
      <div
        className="mb-1 grid grid-cols-9 text-center text-[11px] font-semibold tabular-nums text-on-surface-variant/80"
        style={{
          paddingLeft: `${((PAD_X - CELL / 2) / SVG_W) * 100}%`,
          paddingRight: `${((PAD_X - CELL / 2) / SVG_W) * 100}%`,
        }}
        aria-hidden="true"
      >
        {topNumbers.map((num, i) => (
          <span key={`top-${i}`}>{num}</span>
        ))}
      </div>

      {/* Khung bàn cờ chính */}
      <div
        className="relative w-full overflow-hidden rounded-[20px] shadow-m3-toolbar ring-1 ring-outline-variant/60"
        style={{ aspectRatio: `${SVG_W} / ${SVG_H}` }}
      >
        {/* Lớp 1: Mặt bàn cờ SVG + Hào quang nước đi cuối */}
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="block h-full w-full"
          aria-hidden="true"
        >
          <BoardSurfaceSvg
            themeId={boardTheme}
            showRiverHanzi={showRiverHanzi}
            idSuffix={uid}
          />

          {lastMove && (
            <g>
              {[lastMove.from, lastMove.to].map((sqIdx, i) => {
                const { vRow, vCol } = toVisualCoords(sqIdx, flipped);
                return (
                  <circle
                    key={`halo-${i}`}
                    cx={coordX(vCol)}
                    cy={coordY(vRow)}
                    r={CELL * 0.47}
                    fill="var(--color-last-move-halo)"
                    opacity="0.58"
                  />
                );
              })}
            </g>
          )}
        </svg>

        {/* Lớp 2: LỚP QUÂN CỜ BỀN VỮNG (key={piece.id}) — Trượt GPU translate3d 60fps & Lật 3D */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {activePieces.map(({ piece, sqIdx }) => {
            const { vRow, vCol } = toVisualCoords(sqIdx, flipped);
            const txPct = ((coordX(vCol) - PIECE_SIZE / 2) / PIECE_SIZE) * 100;
            const tyPct = ((coordY(vRow) - PIECE_SIZE / 2) / PIECE_SIZE) * 100;

            const isSelected = selectedSquare === sqIdx;
            const isInCheck = checkedKingSquare === sqIdx;
            const justRevealed = lastRevealedSquare === sqIdx;
            const isLastMoved = lastMove?.to === sqIdx;
            const shakeSeq =
              shakeFeedback && shakeFeedback.square === sqIdx ? shakeFeedback.seq : 0;

            return (
              <div
                key={piece.id}
                style={{
                  width: `${pieceWPct}%`,
                  height: `${pieceHPct}%`,
                  transform: `translate3d(${txPct}%, ${tyPct}%, 0)`,
                  zIndex: isSelected ? 30 : isLastMoved ? 24 : 15,
                  transition: 'transform 310ms var(--motion-spring-glide)',
                }}
                className="absolute left-0 top-0 will-change-transform"
              >
                <FlippingPiece
                  color={piece.color}
                  pieceType={piece.actualType}
                  isRevealed={piece.isRevealed}
                  themeId={pieceTheme}
                  isSelected={isSelected}
                  isInCheck={isInCheck}
                  justRevealed={justRevealed}
                  shakeSeq={shakeSeq}
                />
              </div>
            );
          })}
        </div>

        {/* Lớp 3: Sóng xung kích ăn quân (Capture Shockwave Burst) */}
        {captureBurst && (() => {
          const { vRow, vCol } = toVisualCoords(captureBurst.square, flipped);
          const leftPct = (coordX(vCol) / SVG_W) * 100;
          const topPct = (coordY(vRow) / SVG_H) * 100;
          return (
            <span
              key={`burst-${captureBurst.seq}`}
              aria-hidden="true"
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: `${pieceWPct}%`,
                height: `${pieceHPct}%`,
              }}
              className="pointer-events-none absolute z-30 rounded-full border-[4px] border-primary animate-capture-burst"
            />
          );
        })()}

        {/* Lớp 4: 90 giao điểm tương tác & chấm gợi ý nước đi hợp lệ bung theo spring */}
        <div className="pointer-events-none absolute inset-0 z-40">
          {Array.from({ length: BOARD_ROWS }, (_, vRow) =>
            Array.from({ length: BOARD_COLS }, (_, vCol) => {
              const row = flipped ? BOARD_ROWS - 1 - vRow : vRow;
              const col = flipped ? BOARD_COLS - 1 - vCol : vCol;
              const sqIdx = toIndex(row, col);
              const piece = state.board[sqIdx] ?? null;
              const isLegalTarget = legalSet.has(sqIdx);

              const leftPct = (coordX(vCol) / SVG_W) * 100;
              const topPct = (coordY(vRow) / SVG_H) * 100;
              const ucci = indexToUcci(sqIdx);
              const pieceLabel = piece
                ? piece.isRevealed
                  ? `${PIECE_NAME_VI[piece.actualType]} ${VI.colors[piece.color]}`
                  : `Quân úp ${VI.colors[piece.color]} (ô ${PIECE_NAME_VI[piece.initialSlotType]})`
                : 'Ô trống';

              return (
                <button
                  key={sqIdx}
                  type="button"
                  data-square={ucci}
                  data-testid={`square-${ucci}`}
                  aria-label={`Ô ${ucci}: ${pieceLabel}${isLegalTarget ? ' — có thể đi tới' : ''}`}
                  onClick={() => onSquareClick(sqIdx)}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${pieceWPct}%`,
                    height: `${pieceHPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="pointer-events-auto absolute flex cursor-pointer items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
                >
                  {isLegalTarget && !piece && (
                    <span
                      className="pointer-events-none h-[30%] w-[30%] rounded-full bg-hint/90 shadow-sm ring-2 ring-white/85 animate-legal-dot-pop"
                      aria-hidden="true"
                    />
                  )}

                  {isLegalTarget && piece && (
                    <span
                      className="pointer-events-none absolute inset-[-3px] rounded-full bg-hint/15 ring-[3.5px] ring-hint animate-legal-dot-pop"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            }),
          )}
        </div>

        {/* Lớp 5: Mũi tên gợi ý màu cam (Ảnh 4) */}
        {hintMove && (
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="pointer-events-none absolute inset-0 z-50 h-full w-full animate-expressive-pop"
            aria-hidden="true"
          >
            {renderSuggestionArrow(hintMove.from, hintMove.to, flipped)}
          </svg>
        )}
      </div>

      {/* Thước tọa độ cạnh dưới */}
      <div
        className="mt-1 grid grid-cols-9 text-center text-[11px] font-semibold tabular-nums text-on-surface-variant/80"
        style={{
          paddingLeft: `${((PAD_X - CELL / 2) / SVG_W) * 100}%`,
          paddingRight: `${((PAD_X - CELL / 2) / SVG_W) * 100}%`,
        }}
        aria-hidden="true"
      >
        {bottomNumbers.map((num, i) => (
          <span key={`bot-${i}`}>{num}</span>
        ))}
      </div>
    </div>
  );
}
