'use client';

import React from 'react';
import { PIECE_HANZI, PIECE_NAME_VI, type Color, type Piece } from '@/engine';
import { VI } from '@/i18n/vi';
import type { PieceThemeId } from '@/styles/themes';
import { ExpressiveLoader } from './ExpressiveShapes';
import { PieceSvg } from './Piece';

export interface CapturedTrayProps {
  readonly capturerColor: Color;
  readonly pieces: readonly Piece[];
  readonly pieceTheme: PieceThemeId;
  /** Có hiển thị mặt thật của quân bị ăn lúc đang úp hay giữ ẩn (?) */
  readonly canSeeHiddenCaptures: boolean;
  readonly remainingHiddenOnBoard: number;
  readonly isActiveTurn: boolean;
  readonly isThinking?: boolean;
  readonly playerLabel: string;
}

/**
 * Thẻ trạng thái người chơi theo phong cách Material 3 Expressive:
 * - Bề mặt Surface Container phân cấp tông (không dùng viền cứng dày)
 * - Avatar hình squircle đổi màu container khi tới lượt
 * - Số quân úp dùng tabular-nums căn thẳng hàng
 */
export function CapturedTray({
  capturerColor,
  pieces,
  pieceTheme,
  canSeeHiddenCaptures,
  remainingHiddenOnBoard,
  isActiveTurn,
  isThinking = false,
  playerLabel,
}: CapturedTrayProps) {
  const isRed = capturerColor === 'red';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 rounded-[22px] px-3.5 py-2.5 transition-all duration-300 ease-spring-fast ${
        isActiveTurn
          ? 'bg-surface-container-high shadow-panel ring-2 ring-tertiary/65'
          : 'bg-surface-container/85'
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Squircle Avatar chuẩn M3 Expressive */}
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] font-piece text-base font-bold transition-transform duration-300 ease-spring-fast ${
            isActiveTurn ? 'scale-105' : ''
          } ${
            isRed
              ? 'bg-primary-container text-on-primary-container'
              : 'bg-secondary-container text-on-secondary-container'
          }`}
          aria-hidden="true"
        >
          {PIECE_HANZI[capturerColor].K}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-on-surface">
            {playerLabel}
          </span>

          {isThinking ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-container px-2.5 py-0.5 text-[11px] font-bold text-on-tertiary-container">
              <ExpressiveLoader className="h-3.5 w-3.5" label={VI.controls.aiThinking} />
              Đang tính…
            </span>
          ) : isActiveTurn ? (
            <span className="rounded-full bg-tertiary-container px-2.5 py-0.5 text-[11px] font-bold text-on-tertiary-container">
              Đang đi
            </span>
          ) : null}

          <span className="rounded-full bg-surface-container-lowest/80 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-on-surface-variant">
            {VI.panels.hiddenCount(remainingHiddenOnBoard)}
          </span>
        </div>
      </div>

      {/* Khay quân đã ăn được */}
      <div
        className="flex flex-wrap items-center gap-1"
        aria-label={isRed ? VI.panels.capturedByRed : VI.panels.capturedByBlack}
      >
        {pieces.length === 0 ? (
          <span className="px-1.5 text-xs text-muted">—</span>
        ) : (
          pieces.map((p) => {
            const showFace = p.isRevealed || canSeeHiddenCaptures;
            return (
              <div
                key={p.id}
                className="h-7 w-7 shrink-0 animate-expressive-pop transition-transform duration-200 ease-spring-fast hover:scale-110"
                title={
                  showFace
                    ? `${PIECE_NAME_VI[p.actualType]} (${p.isRevealed ? 'ăn ngửa' : 'ăn úp'})`
                    : 'Quân úp bị ăn (chưa lộ)'
                }
              >
                <PieceSvg
                  color={p.color}
                  pieceType={p.actualType}
                  isRevealed={showFace}
                  themeId={pieceTheme}
                  className="h-full w-full"
                />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
