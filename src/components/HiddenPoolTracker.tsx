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
import { SegmentedPillGroup } from './SegmentedPillGroup';

const POOL_ORDER: readonly Exclude<PieceType, 'K'>[] = ['R', 'C', 'N', 'B', 'A', 'P'];

export interface HiddenPoolTrackerProps {
  readonly state: GameState;
  readonly viewerColor?: Color;
}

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
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-tertiary-container text-on-tertiary-container">
            <AppIcon name="mystery" className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold leading-tight text-on-surface">
              {VI.panels.hiddenPoolTitle}
            </h3>
            <p className="truncate text-[11px] text-muted">{VI.panels.hiddenPoolSubtitle}</p>
          </div>
        </div>

        <div className="w-[108px] shrink-0">
          <SegmentedPillGroup<Color>
            ariaLabel="Chọn phe xem xác suất quân úp"
            size="sm"
            tone={inspectColor === 'red' ? 'primary' : 'secondary'}
            value={inspectColor}
            onChange={setInspectColor}
            options={[
              { value: 'black', label: VI.colors.black },
              { value: 'red', label: VI.colors.red },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {POOL_ORDER.map((type) => {
          const count = pool[type];
          const pct = totalRemaining > 0 ? Math.round((count / totalRemaining) * 100) : 0;
          const depleted = count === 0;
          return (
            <div
              key={type}
              className={`relative overflow-hidden rounded-2xl px-2.5 py-2 transition-opacity duration-300 ${
                depleted
                  ? 'bg-surface-container-low opacity-45'
                  : 'bg-surface-container-high'
              }`}
            >
              {/* Thanh nền tỷ lệ co giãn mượt theo spring */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 opacity-15 transition-[width] duration-500 ease-spring-default ${
                  inspectColor === 'red' ? 'bg-primary' : 'bg-secondary'
                }`}
                style={{ width: `${pct}%` }}
              />
              <div className="relative z-10 flex items-center justify-between">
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
