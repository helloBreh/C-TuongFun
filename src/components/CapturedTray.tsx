'use client';

import React from 'react';
import { PIECE_NAME_VI, type Color, type Piece } from '@/engine';
import { VI } from '@/i18n/vi';
import type { PieceThemeId } from '@/styles/themes';
import { PieceSvg } from './Piece';

export interface CapturedTrayProps {
  readonly capturerColor: Color;
  readonly pieces: readonly Piece[];
  readonly pieceTheme: PieceThemeId;
  /** Có hiển thị mặt thật của quân bị ăn lúc đang úp hay giữ ẩn (?) */
  readonly canSeeHiddenCaptures: boolean;
  readonly remainingHiddenOnBoard: number;
  readonly isActiveTurn: boolean;
  readonly playerLabel: string;
}

export function CapturedTray({
  capturerColor,
  pieces,
  pieceTheme,
  canSeeHiddenCaptures,
  remainingHiddenOnBoard,
  isActiveTurn,
  playerLabel,
}: CapturedTrayProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 transition ${
        isActiveTurn
          ? 'border-accent bg-surface-alt shadow-sm'
          : 'border-border bg-surface-alt/60'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`h-3 w-3 rounded-full ring-2 ring-border ${
            capturerColor === 'red' ? 'bg-primary' : 'bg-secondary'
          }`}
          aria-hidden="true"
        />
        <span className="text-sm font-semibold text-on-surface">{playerLabel}</span>
        {isActiveTurn && (
          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-semibold text-accent">
            Đang đi
          </span>
        )}
        <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-muted">
          {VI.panels.hiddenCount(remainingHiddenOnBoard)}
        </span>
      </div>

      {/* Các quân đối phương đã ăn được */}
      <div className="flex flex-wrap items-center gap-1" aria-label={capturerColor === 'red' ? VI.panels.capturedByRed : VI.panels.capturedByBlack}>
        {pieces.length === 0 ? (
          <span className="text-xs text-muted">—</span>
        ) : (
          pieces.map((p) => {
            const showFace = p.isRevealed || canSeeHiddenCaptures;
            return (
              <div
                key={p.id}
                className="h-7 w-7 shrink-0"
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
