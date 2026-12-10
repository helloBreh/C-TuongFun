'use client';

import React, { useMemo, useState } from 'react';
import {
  PIECE_HANZI,
  PIECE_NAME_VI,
  getRemainingHiddenPool,
  type Color,
  type GameState,
  type PieceType,
} from '@/engine';
import { VI } from '@/i18n/vi';
import { AppIcon } from './ExpressiveShapes';

const POOL_ORDER: readonly Exclude<PieceType, 'K'>[] = ['R', 'C', 'N', 'B', 'A', 'P'];

export interface HiddenPoolTrackerProps {
  readonly state: GameState;
  readonly viewerColor?: Color;
}

/**
 * Thẻ thống kê công khai tập quân úp còn lại — cực hữu ích khi chơi Cờ Tướng Úp,
 * thiết kế theo ngôn ngữ Material 3 Expressive (Surface Container + Connected Toggle + Tabular Chips).
 */
export function HiddenPoolTracker({ state, viewerColor }: HiddenPoolTrackerProps) {
  const [inspectColor, setInspectColor] = useState<Color>('black');

  const pool = useMemo(
    () => getRemainingHiddenPool(state, inspectColor, viewerColor),
    [state, inspectColor, viewerColor],
  );

  const totalRemaining = useMemo(
    () => POOL_ORDER.reduce((acc, type) => acc + pool[type], 0),
    [pool],
  );

  if (state.variant !== 'mystery') return null;

  return (
    <div className="rounded-[24px] bg-surface-container p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-tertiary-container text-on-tertiary-container">
            <AppIcon name="mystery" className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold leading-tight text-on-surface">
              {VI.panels.hiddenPoolTitle}
            </h3>
            <p className="text-[11px] text-muted">{VI.panels.hiddenPoolSubtitle}</p>
          </div>
        </div>

        {/* M3 Expressive Connected Button Group nhỏ chọn phe xem thống kê */}
        <div className="flex items-center gap-0.5 rounded-full bg-surface-container-highest p-0.5">
          {(['black', 'red'] as const).map((c) => {
            const active = inspectColor === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setInspectColor(c)}
                className={`m3-press-morph rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  active
                    ? c === 'red'
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-secondary-container text-on-secondary-container'
                    : 'text-muted hover:text-on-surface'
                }`}
              >
                {VI.colors[c]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lưới chip số lượng + tỷ lệ % xuất hiện */}
      <div className="grid grid-cols-3 gap-2">
        {POOL_ORDER.map((type) => {
          const count = pool[type];
          const pct = totalRemaining > 0 ? Math.round((count / totalRemaining) * 100) : 0;
          const depleted = count === 0;
          return (
            <div
              key={type}
              className={`flex items-center justify-between rounded-2xl px-2.5 py-2 transition-colors ${
                depleted
                  ? 'bg-surface-container-low opacity-45'
                  : 'bg-surface-container-high'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`font-piece text-base font-bold ${
                    inspectColor === 'red' ? 'text-primary' : 'text-secondary'
                  }`}
                >
                  {PIECE_HANZI[inspectColor][type]}
                </span>
                <span className="text-xs font-medium text-on-surface-variant">
                  {PIECE_NAME_VI[type]}
                </span>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-xs font-bold text-on-surface">×{count}</div>
                <div className="text-[10px] text-muted">{pct}%</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
