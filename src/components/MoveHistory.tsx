'use client';

import React, { useEffect, useRef } from 'react';
import { PIECE_HANZI, PIECE_NAME_VI, type Move } from '@/engine';
import { VI } from '@/i18n/vi';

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
    const typeToShow = move.revealed && move.revealedType ? move.revealedType : move.piece.actualType;
    const name = PIECE_NAME_VI[typeToShow];
    const hanzi = PIECE_HANZI[move.piece.color][typeToShow];
    return (
      <div className="flex items-center gap-1.5 truncate">
        <span className="font-piece text-sm font-bold text-on-surface">{hanzi}</span>
        <span className="text-xs font-medium text-on-surface">{move.ucci}</span>
        {move.revealed && (
          <span
            className="rounded bg-accent/20 px-1 py-0.5 text-[10px] font-semibold text-accent"
            title={`Vừa lật ra ${name}`}
          >
            {VI.panels.revealedTag}: {name}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col rounded-lg border border-border bg-surface-alt p-3 shadow-panel">
      <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
        <h3 className="text-sm font-semibold text-on-surface">{VI.panels.moveHistory}</h3>
        <span className="text-xs text-muted">{moves.length} nửa nước</span>
      </div>

      {moves.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted">{VI.panels.noMoves}</p>
      ) : (
        <div className="max-h-52 space-y-1 overflow-y-auto pr-1 text-xs">
          {pairs.map((pair) => (
            <div
              key={pair.turnNumber}
              className="grid grid-cols-[28px_1fr_1fr] items-center gap-1.5 rounded px-1.5 py-1 odd:bg-surface/50"
            >
              <span className="font-mono text-[11px] text-muted">{pair.turnNumber}.</span>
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
