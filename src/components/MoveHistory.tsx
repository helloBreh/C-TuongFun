'use client';

import React, { useEffect, useRef } from 'react';
import { PIECE_HANZI, PIECE_NAME_VI, type Move } from '@/engine';
import { VI } from '@/i18n/vi';
import { AppIcon } from './ExpressiveShapes';
import { M3Button } from './M3Button';

export interface MoveHistoryProps {
  readonly moves: readonly Move[];
  /** Chỉ số bước đang xem lại (0..moves.length), null nghĩa là đang xem trực tiếp bước cuối */
  readonly viewingStep: number | null;
  readonly onSelectStep: (step: number | null) => void;
}

/**
 * Biên bản nước đi tương tác chuẩn Material 3 Expressive:
 * - Bấm trực tiếp từng nước đi hoặc thanh điều hướng ⏮ ◀ ▶ ⏭ để xem lại (replay) mượt mà!
 */
export function MoveHistory({ moves, viewingStep, onSelectStep }: MoveHistoryProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const currentStep = viewingStep ?? moves.length;
  const isReplaying = viewingStep !== null && viewingStep < moves.length;

  useEffect(() => {
    if (!isReplaying) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [moves.length, isReplaying]);

  const pairs: Array<{
    readonly turnNumber: number;
    readonly red?: { readonly move: Move; readonly step: number };
    readonly black?: { readonly move: Move; readonly step: number };
  }> = [];

  for (let i = 0; i < moves.length; i += 2) {
    const redMove = moves[i];
    const blackMove = moves[i + 1];
    pairs.push({
      turnNumber: Math.floor(i / 2) + 1,
      red: redMove ? { move: redMove, step: i + 1 } : undefined,
      black: blackMove ? { move: blackMove, step: i + 2 } : undefined,
    });
  }

  const jumpTo = (step: number) => {
    const clamped = Math.max(0, Math.min(moves.length, step));
    onSelectStep(clamped === moves.length ? null : clamped);
  };

  const renderMoveChip = (entry: { readonly move: Move; readonly step: number }) => {
    const { move, step } = entry;
    const active = currentStep === step;
    const typeToShow =
      move.revealed && move.revealedType ? move.revealedType : move.piece.actualType;
    const name = PIECE_NAME_VI[typeToShow];
    const hanzi = PIECE_HANZI[move.piece.color][typeToShow];

    return (
      <M3Button
        variant="ghost"
        onClick={() => jumpTo(step)}
        aria-pressed={active}
        data-testid={`history-step-${step}`}
        className={`w-full justify-start gap-1.5 rounded-xl px-2 py-1 text-left ${
          active
            ? '!bg-primary-container !text-on-primary-container font-bold'
            : 'hover:!bg-surface-container-highest'
        }`}
      >
        <span
          className={`font-piece text-sm font-bold ${
            active
              ? 'text-on-primary-container'
              : move.piece.color === 'red'
                ? 'text-primary'
                : 'text-secondary'
          }`}
        >
          {hanzi}
        </span>
        <span className="font-mono text-xs font-semibold tabular-nums">
          {move.ucci}
        </span>
        {move.revealed && (
          <span
            className="ml-auto rounded-full bg-tertiary-container px-1.5 py-0.5 text-[10px] font-bold text-on-tertiary-container"
            title={`Vừa lật ra ${name}`}
          >
            {VI.panels.revealedTag}: {name}
          </span>
        )}
      </M3Button>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-[24px] bg-surface-container p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container">
            <AppIcon name="match" className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-bold text-on-surface">{VI.panels.moveHistory}</h3>
        </div>

        {/* Bộ nút điều hướng xem lại nước đi (Replay Controls) */}
        <div className="flex items-center gap-0.5 rounded-full bg-surface-container-high p-0.5">
          <M3Button
            variant="ghost"
            onClick={() => jumpTo(0)}
            disabled={moves.length === 0 || currentStep === 0}
            aria-label={VI.controls.replayStart}
            title={VI.controls.replayStart}
            data-testid="replay-start-btn"
            className="h-7 w-7 rounded-full"
          >
            <AppIcon name="skipStart" className="h-3.5 w-3.5" />
          </M3Button>
          <M3Button
            variant="ghost"
            onClick={() => jumpTo(currentStep - 1)}
            disabled={moves.length === 0 || currentStep === 0}
            aria-label={VI.controls.replayPrev}
            title={VI.controls.replayPrev}
            data-testid="replay-prev-btn"
            className="h-7 w-7 rounded-full"
          >
            <AppIcon name="stepBack" className="h-3.5 w-3.5" />
          </M3Button>
          <span className="px-1.5 text-[11px] font-bold tabular-nums text-on-surface-variant">
            {currentStep}/{moves.length}
          </span>
          <M3Button
            variant="ghost"
            onClick={() => jumpTo(currentStep + 1)}
            disabled={moves.length === 0 || currentStep >= moves.length}
            aria-label={VI.controls.replayNext}
            title={VI.controls.replayNext}
            data-testid="replay-next-btn"
            className="h-7 w-7 rounded-full"
          >
            <AppIcon name="stepForward" className="h-3.5 w-3.5" />
          </M3Button>
          <M3Button
            variant="ghost"
            onClick={() => onSelectStep(null)}
            disabled={!isReplaying}
            aria-label={VI.controls.replayLive}
            title={VI.controls.replayLive}
            data-testid="replay-live-btn"
            className="h-7 w-7 rounded-full"
          >
            <AppIcon name="skipEnd" className="h-3.5 w-3.5" />
          </M3Button>
        </div>
      </div>

      {moves.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-low px-4 py-5 text-center text-xs leading-relaxed text-muted">
          {VI.panels.noMoves}
        </div>
      ) : (
        <div className="m3-scroll min-h-[120px] flex-1 space-y-1 overflow-y-auto pr-1 text-xs">
          {pairs.map((pair) => (
            <div
              key={pair.turnNumber}
              className="grid grid-cols-[26px_1fr_1fr] items-center gap-1 rounded-2xl bg-surface-container-low px-2 py-1 odd:bg-surface-container-high/55"
            >
              <span className="font-mono text-[11px] font-bold tabular-nums text-muted">
                {pair.turnNumber}.
              </span>
              <div className="min-w-0">{pair.red ? renderMoveChip(pair.red) : null}</div>
              <div className="min-w-0">{pair.black ? renderMoveChip(pair.black) : null}</div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
