'use client';

import React from 'react';
import type { Color, PieceType } from '@/engine';
import { VI } from '@/i18n/vi';
import {
  BOARD_THEMES,
  BOARD_THEME_ORDER,
  PIECE_THEME_ORDER,
  type BoardThemeId,
  type PieceThemeId,
} from '@/styles/themes';
import { BoardSurfaceSvg } from './Board';
import { PieceSvg } from './Piece';

export interface ThemeSelectorModalProps {
  readonly open: boolean;
  readonly boardTheme: BoardThemeId;
  readonly pieceTheme: PieceThemeId;
  readonly showRiverHanzi: boolean;
  readonly onSelectBoardTheme: (theme: BoardThemeId) => void;
  readonly onSelectPieceTheme: (theme: PieceThemeId) => void;
  readonly onToggleRiverHanzi: () => void;
  readonly onClose: () => void;
}

/** 6 quân mẫu y hệt lưới xem trước trong Ảnh 1, 3 và 5: 相 車 炮 / 馬 帥 卒 */
const PREVIEW_PIECES: readonly {
  readonly color: Color;
  readonly type: PieceType;
  readonly revealed: boolean;
}[] = [
  { color: 'red', type: 'B', revealed: true },
  { color: 'black', type: 'R', revealed: true },
  { color: 'red', type: 'C', revealed: true },
  { color: 'black', type: 'N', revealed: true },
  { color: 'red', type: 'K', revealed: true },
  { color: 'black', type: 'P', revealed: true },
];

export function ThemeSelectorModal({
  open,
  boardTheme,
  pieceTheme,
  showRiverHanzi,
  onSelectBoardTheme,
  onSelectPieceTheme,
  onToggleRiverHanzi,
  onClose,
}: ThemeSelectorModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
      data-testid="theme-modal"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-border bg-surface p-5 shadow-2xl sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 id="theme-modal-title" className="font-display text-xl font-bold text-on-surface">
              {VI.themes.modalTitle}
            </h2>
            <p className="mt-1 text-sm text-muted">{VI.themes.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-surface-alt px-3 py-1.5 text-sm font-medium text-on-surface transition hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {VI.themes.close}
          </button>
        </div>

        {/* Mục 1: Chọn Bộ quân cờ — thẻ xem trước theo phong cách Ảnh 1, 3, 5 */}
        <section className="mb-6">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
            {VI.themes.pieceSection}
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PIECE_THEME_ORDER.map((id) => {
              const info = VI.themes.pieces[id];
              const active = pieceTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`piece-theme-${id}`}
                  onClick={() => onSelectPieceTheme(id)}
                  className={`group flex flex-col rounded-lg border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active
                      ? 'border-accent bg-surface-alt ring-2 ring-accent/70'
                      : 'border-border bg-surface-alt/60 hover:border-muted'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-on-surface">{info.name}</span>
                    {active && (
                      <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent">
                        Đang dùng
                      </span>
                    )}
                  </div>

                  {/* Thẻ xem trước 2x3 trên nền lưới giấy kem y hệt Ảnh 1 & 5 */}
                  <div
                    className="relative overflow-hidden rounded-md p-3"
                    style={{ backgroundColor: BOARD_THEMES.classicPaper.bg }}
                  >
                    <svg
                      viewBox="0 0 300 185"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      aria-hidden="true"
                    >
                      <g stroke={BOARD_THEMES.classicPaper.lineStroke} strokeWidth="2.2">
                        <line x1="0" y1="48" x2="300" y2="48" />
                        <line x1="0" y1="138" x2="300" y2="138" />
                        <line x1="52" y1="0" x2="52" y2="185" />
                        <line x1="150" y1="0" x2="150" y2="185" />
                        <line x1="248" y1="0" x2="248" y2="185" />
                        <line x1="52" y1="138" x2="150" y2="48" />
                        <line x1="0" y1="90" x2="100" y2="185" />
                      </g>
                    </svg>
                    <div className="relative grid grid-cols-3 place-items-center gap-2">
                      {PREVIEW_PIECES.map((sample, idx) => (
                        <div key={idx} className="h-14 w-14 sm:h-16 sm:w-16">
                          <PieceSvg
                            color={sample.color}
                            pieceType={sample.type}
                            isRevealed={sample.revealed}
                            themeId={id}
                            className="h-full w-full"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Xem nhanh mặt sau quân úp + mô tả */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <p className="text-xs text-muted">{info.description}</p>
                    <div className="flex shrink-0 items-center gap-1" title="Mẫu quân úp">
                      <div className="h-7 w-7">
                        <PieceSvg
                          color="red"
                          pieceType="R"
                          isRevealed={false}
                          themeId={id}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="h-7 w-7">
                        <PieceSvg
                          color="black"
                          pieceType="R"
                          isRevealed={false}
                          themeId={id}
                          className="h-full w-full"
                        />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Mục 2: Chọn Bàn cờ — thẻ xem trước theo phong cách Ảnh 2 */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">
              {VI.themes.boardSection}
            </h3>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-on-surface">
              <input
                type="checkbox"
                checked={showRiverHanzi}
                onChange={onToggleRiverHanzi}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              {VI.controls.showRiverText}
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {BOARD_THEME_ORDER.map((id) => {
              const info = VI.themes.boards[id];
              const active = boardTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`board-theme-${id}`}
                  onClick={() => onSelectBoardTheme(id)}
                  className={`flex flex-col rounded-lg border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active
                      ? 'border-accent bg-surface-alt ring-2 ring-accent/70'
                      : 'border-border bg-surface-alt/60 hover:border-muted'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-1">
                    <span className="text-sm font-bold text-on-surface">{info.name}</span>
                    {active && (
                      <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
                    )}
                  </div>
                  <div className="w-full overflow-hidden rounded-md shadow-sm">
                    <svg viewBox="0 0 752 832" className="block h-auto w-full" aria-hidden="true">
                      <BoardSurfaceSvg
                        themeId={id}
                        showRiverHanzi={showRiverHanzi}
                        idSuffix={`preview-${id}`}
                      />
                    </svg>
                  </div>
                  <p className="mt-2 text-xs text-muted">{info.description}</p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
