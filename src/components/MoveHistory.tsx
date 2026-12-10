'use client';

import React, { useEffect, useRef } from 'react';
import { PIECE_HANZI, PIECE_NAME_VI, type Move } from '@/engine';
import { VI } from '@/i18n/vi';
import { AppIcon } from './ExpressiveShapes';

export interface MoveHistoryProps {
  readonly moves: readonly Move[];
}

export function MoveHistory({ moves }: MoveHistoryProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [moves.length]);

  const pairs: Array<{
    readonly turnNumber: number;
    readonly red?: Move;
    readonly black?: Move;
  }> = [];

  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      turnNumber: Math.floor(i / 2) + 1,
      red: moves[i],
      black: moves[i + 1],
    });
  }

  const formatEntry = (move: Move) => {
    const typeToShow =
      move.revealed && move.revealedType ? move.revealedType : move.piece.actualType;
    const name = PIECE_NAME_VI[typeToShow];
    const hanzi = PIECE_HANZI[move.piece.color][typeToShow];
    return (
      <div className="flex items-center gap-1.5 truncate">
        <span
          className={`font-piece text-sm font-bold ${
            move.piece.color === 'red' ? 'text-primary' : 'text-secondary'
          }`}
        >
          {hanzi}
        </span>
        <span className="font-mono text-xs font-semibold tabular-nums text-on-surface">
          {move.ucci}
        </span>
        {move.revealed && (
          <span
            className="rounded-full bg-tertiary-container px-1.5 py-0.5 text-[10px] font-bold text-on-tertiary-container"
            title={`Vừa lật ra ${name}`}
          >
            {VI.panels.revealedTag}: {name}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col rounded-[24px] bg-surface-container p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container">
            <AppIcon name="match" className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-bold text-on-surface">{VI.panels.moveHistory}</h3>
        </div>
        <span className="rounded-full bg-surface-container-highest px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-on-surface-variant">
          {moves.length} nước
        </span>
      </div>

      {moves.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-low px-4 py-6 text-center text-xs leading-relaxed text-muted">
          {VI.panels.noMoves}
        </div>
      ) : (
        <div className="m3-scroll max-h-60 space-y-1.5 overflow-y-auto pr-1 text-xs">
          {pairs.map((pair) => (
            <div
              key={pair.turnNumber}
              className="grid grid-cols-[32px_1fr_1fr] items-center gap-2 rounded-2xl bg-surface-container-low px-2.5 py-2 odd:bg-surface-container-high/70"
            >
              <span className="font-mono text-[11px] font-bold tabular-nums text-muted">
                {pair.turnNumber}.
              </span>
              <div>{pair.red ? formatEntry(pair.red) : null}</div>
              <div>{pair.black ? formatEntry(pair.black) : null}</div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
