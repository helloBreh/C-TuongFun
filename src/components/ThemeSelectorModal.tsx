'use client';

import React, { useEffect, useState } from 'react';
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
import { AppIcon, ScallopedCookieBadge } from './ExpressiveShapes';
import { M3Button, useM3Ripple } from './M3Button';
import { PieceSvg } from './Piece';
import { M3Switch } from './SegmentedPillGroup';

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

function ThemeCardButton({
  active,
  testId,
  onClick,
  children,
}: {
  readonly active: boolean;
  readonly testId: string;
  readonly onClick: () => void;
  readonly children: React.ReactNode;
}) {
  const { triggerRipple, rippleLayer } = useM3Ripple();
  return (
    <button
      type="button"
      data-testid={testId}
      onPointerDown={triggerRipple}
      onClick={onClick}
      className={`m3-press-morph group flex flex-col p-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${
        active
          ? 'rounded-[26px] bg-primary-container/35 ring-2 ring-primary'
          : 'rounded-[20px] bg-surface-container hover:bg-surface-container-highest'
      }`}
    >
      {rippleLayer}
      <div className="relative z-10 flex w-full flex-col">{children}</div>
    </button>
  );
}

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
  const [rendered, setRendered] = useState(open);

  useEffect(() => {
    if (open) {
      setRendered(true);
      return;
    }
    const timer = window.setTimeout(() => setRendered(false), 190);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!rendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md m3-medium:p-6 ${
        open ? 'animate-backdrop-in' : 'animate-backdrop-out pointer-events-none'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
      data-testid="theme-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`m3-scroll max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[28px] bg-surface-container-high p-5 shadow-m3-toolbar m3-medium:p-7 ${
          open ? 'animate-expressive-pop' : 'animate-expressive-pop-out'
        }`}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ScallopedCookieBadge
              className="h-12 w-12 shrink-0"
              fillClass="fill-primary-container"
            >
              <AppIcon name="palette" className="h-5 w-5 text-on-primary-container" />
            </ScallopedCookieBadge>
            <div>
              <h2
                id="theme-modal-title"
                className="font-display text-2xl font-bold tracking-tight text-on-surface"
              >
                {VI.themes.modalTitle}
              </h2>
              <p className="mt-0.5 text-sm text-on-surface-variant">
                {VI.themes.modalSubtitle}
              </p>
            </div>
          </div>

          <M3Button
            variant="surface"
            onClick={onClose}
            className="gap-1.5 rounded-full bg-surface-container-highest px-4 py-2 text-xs font-bold"
          >
            <AppIcon name="close" className="h-4 w-4" />
            {VI.themes.close}
          </M3Button>
        </div>

        <section className="mb-7">
          <h3 className="mb-3.5 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
            {VI.themes.pieceSection}
          </h3>
          <div className="grid grid-cols-1 gap-4 m3-medium:grid-cols-2">
            {PIECE_THEME_ORDER.map((id) => {
              const info = VI.themes.pieces[id];
              const active = pieceTheme === id;
              return (
                <ThemeCardButton
                  key={id}
                  active={active}
                  testId={`piece-theme-${id}`}
                  onClick={() => onSelectPieceTheme(id)}
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-on-surface">
                      {info.name}
                    </span>
                    {active && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-on-primary">
                        <AppIcon name="check" className="h-3.5 w-3.5" />
                        Đang dùng
                      </span>
                    )}
                  </div>

                  <div
                    className="relative overflow-hidden rounded-[18px] p-3"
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

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-xs leading-relaxed text-on-surface-variant">
                      {info.description}
                    </p>
                    <div
                      className="flex shrink-0 items-center gap-1 rounded-full bg-surface-container-low px-2 py-1"
                      title="Mẫu mặt sau Quân Úp"
                    >
                      <div className="h-6 w-6">
                        <PieceSvg
                          color="red"
                          pieceType="R"
                          isRevealed={false}
                          themeId={id}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="h-6 w-6">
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
                </ThemeCardButton>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              {VI.themes.boardSection}
            </h3>
            <div className="w-60">
              <M3Switch
                checked={showRiverHanzi}
                onChange={onToggleRiverHanzi}
                label={VI.controls.showRiverText}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 m3-medium:grid-cols-3">
            {BOARD_THEME_ORDER.map((id) => {
              const info = VI.themes.boards[id];
              const active = boardTheme === id;
              return (
                <ThemeCardButton
                  key={id}
                  active={active}
                  testId={`board-theme-${id}`}
                  onClick={() => onSelectBoardTheme(id)}
                >
                  <div className="mb-2.5 flex items-center justify-between gap-1">
                    <span className="font-display text-sm font-bold text-on-surface">
                      {info.name}
                    </span>
                    {active && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-on-primary">
                        <AppIcon name="check" className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="w-full overflow-hidden rounded-[16px] shadow-sm">
                    <svg viewBox="0 0 752 832" className="block h-auto w-full" aria-hidden="true">
                      <BoardSurfaceSvg
                        themeId={id}
                        showRiverHanzi={showRiverHanzi}
                        idSuffix={`preview-${id}`}
                      />
                    </svg>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-on-surface-variant">
                    {info.description}
                  </p>
                </ThemeCardButton>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
