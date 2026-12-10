'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getBestMove, suggestTopMoves, type AiDifficulty } from '@/ai';
import {
  PIECE_HANZI,
  PIECE_NAME_VI,
  applyMove,
  createMysteryGameState,
  createStandardGameState,
  findKingIndex,
  getGameStatus,
  getLegalMoves,
  getWinner,
  isKingInCheck,
  toFen,
  type GameState,
  type GameVariant,
  type Move,
} from '@/engine';
import { VI } from '@/i18n/vi';
import type { BoardThemeId, PieceThemeId } from '@/styles/themes';
import { AdaptiveNavigation, type ActiveDestination } from './AdaptiveNavigation';
import { Board } from './Board';
import { CapturedTray } from './CapturedTray';
import { ChatPanel } from './ChatPanel';
import { AppIcon, ExpressiveLoader, ScallopedCookieBadge } from './ExpressiveShapes';
import { HiddenPoolTracker } from './HiddenPoolTracker';
import { MoveHistory } from './MoveHistory';
import { RulesModal } from './RulesModal';
import { ThemeSelectorModal } from './ThemeSelectorModal';

type PlayMode = 'ai' | 'local';

interface GameSnapshot {
  readonly state: GameState;
  readonly moves: readonly Move[];
}

function createInitialByVariant(variant: GameVariant): GameState {
  return variant === 'mystery'
    ? createMysteryGameState()
    : createStandardGameState();
}

export function XiangqiGame() {
  const [variant, setVariant] = useState<GameVariant>('mystery');
  const [playMode, setPlayMode] = useState<PlayMode>('ai');
  const [difficulty, setDifficulty] = useState<AiDifficulty>('medium');

  const [state, setState] = useState<GameState>(() => createInitialByVariant('mystery'));
  const [history, setHistory] = useState<GameSnapshot[]>([]);
  const [moves, setMoves] = useState<Move[]>([]);

  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [hintMove, setHintMove] = useState<{
    readonly from: number;
    readonly to: number;
    readonly ucci: string;
    readonly score: number;
  } | null>(null);
  const [lastRevealedSquare, setLastRevealedSquare] = useState<number | null>(null);
  const [revealToast, setRevealToast] = useState<string | null>(null);
  const [aiThinking, setAiThinking] = useState(false);

  // Giao diện mặc định khớp 4 ảnh mẫu: Gỗ sơn mài (Ảnh 2) + Quân Hồi văn Cổ điển (Ảnh 1 & 3) + Studio tối (Ảnh 4)
  const [boardTheme, setBoardTheme] = useState<BoardThemeId>('lacquerWood');
  const [pieceTheme, setPieceTheme] = useState<PieceThemeId>('classicChinese');
  const [flipped, setFlipped] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [showRiverHanzi, setShowRiverHanzi] = useState(false);
  const [revealCapturedHidden, setRevealCapturedHidden] = useState(false);

  // Trạng thái bố cục thích ứng chuẩn Google Material 3 Large Screen
  const [activeDestination, setActiveDestination] = useState<ActiveDestination>('play');
  const [railExpanded, setRailExpanded] = useState(false);
  const [splitMenuOpen, setSplitMenuOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  // Tự động mở rộng Navigation Rail trên màn hình Extra-Large (>= 1600px) theo chuẩn Google M3
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1600px)');
    const sync = () => setRailExpanded(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Đồng bộ chế độ sáng/tối trên <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const status = useMemo(() => getGameStatus(state), [state]);
  const winner = useMemo(() => getWinner(state, status), [state, status]);
  const isGameOver =
    status === 'checkmate' ||
    status === 'stalemate' ||
    status === 'draw_sixty_move' ||
    status === 'draw_repetition';

  const checkedKingSquare = useMemo(() => {
    if (isKingInCheck(state.board, state.turn, state.variant)) {
      const idx = findKingIndex(state.board, state.turn);
      return idx >= 0 ? idx : null;
    }
    return null;
  }, [state]);

  const legalMovesForSelected = useMemo(() => {
    if (selectedSquare === null || isGameOver) return [];
    return getLegalMoves(state, selectedSquare);
  }, [state, selectedSquare, isGameOver]);

  const legalTargetIndices = useMemo(
    () => legalMovesForSelected.map((m) => m.to),
    [legalMovesForSelected],
  );

  const selectedPiece =
    selectedSquare !== null ? (state.board[selectedSquare] ?? null) : null;

  const redHiddenRemaining = useMemo(
    () => state.board.filter((p) => p && p.color === 'red' && !p.isRevealed).length,
    [state.board],
  );

  const blackHiddenRemaining = useMemo(
    () => state.board.filter((p) => p && p.color === 'black' && !p.isRevealed).length,
    [state.board],
  );

  const commitMove = useCallback(
    (move: Move) => {
      setHistory((prev) => [...prev, { state, moves }]);
      const nextState = applyMove(state, move);
      setState(nextState);
      setMoves((prev) => [...prev, move]);
      setSelectedSquare(null);
      setHintMove(null);

      if (move.revealed && move.revealedType) {
        setLastRevealedSquare(move.to);
        setRevealToast(
          VI.controls.revealedToast(
            VI.colors[move.piece.color],
            PIECE_NAME_VI[move.revealedType],
            PIECE_HANZI[move.piece.color][move.revealedType],
          ),
        );
      } else {
        setLastRevealedSquare(null);
      }
    },
    [state, moves],
  );

  // Tự động chạy AI cho bên Đen khi ở chế độ Đấu với Máy
  useEffect(() => {
    if (playMode !== 'ai' || isGameOver || state.turn !== 'black') {
      setAiThinking(false);
      return;
    }

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const best = getBestMove(state, {
        difficulty,
        viewerColor: 'black',
      });
      setAiThinking(false);
      if (best) {
        commitMove(best.move);
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
    };
  }, [playMode, isGameOver, state, difficulty, commitMove]);

  const handleSquareClick = useCallback(
    (sqIdx: number) => {
      if (isGameOver || aiThinking) return;
      if (playMode === 'ai' && state.turn === 'black') return;

      const clickedPiece = state.board[sqIdx] ?? null;

      if (selectedSquare !== null) {
        const matched = legalMovesForSelected.find((m) => m.to === sqIdx);
        if (matched) {
          commitMove(matched);
          return;
        }
      }

      if (clickedPiece && clickedPiece.color === state.turn) {
        setSelectedSquare((prev) => (prev === sqIdx ? null : sqIdx));
        return;
      }

      setSelectedSquare(null);
    },
    [
      isGameOver,
      aiThinking,
      playMode,
      state.board,
      state.turn,
      selectedSquare,
      legalMovesForSelected,
      commitMove,
    ],
  );

  const handleNewGame = useCallback(
    (nextVariant: GameVariant = variant) => {
      setVariant(nextVariant);
      setState(createInitialByVariant(nextVariant));
      setHistory([]);
      setMoves([]);
      setSelectedSquare(null);
      setHintMove(null);
      setLastRevealedSquare(null);
      setRevealToast(null);
      setAiThinking(false);
      setSplitMenuOpen(false);
    },
    [variant],
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || aiThinking) return;
    const stepsBack =
      playMode === 'ai' && state.turn === 'red' && history.length >= 2 ? 2 : 1;
    const targetIdx = Math.max(0, history.length - stepsBack);
    const snapshot = history[targetIdx];
    if (!snapshot) return;

    setState(snapshot.state);
    setMoves([...snapshot.moves]);
    setHistory((prev) => prev.slice(0, targetIdx));
    setSelectedSquare(null);
    setHintMove(null);
    setLastRevealedSquare(null);
    setRevealToast(null);
  }, [history, aiThinking, playMode, state.turn]);

  const handleRequestHint = useCallback(() => {
    if (isGameOver || aiThinking) return;
    const top = suggestTopMoves(state, 1, {
      maxDepth: 3,
      timeLimitMs: 700,
      viewerColor: state.turn,
    });
    const best = top[0];
    if (best) {
      setHintMove({
        from: best.move.from,
        to: best.move.to,
        ucci: best.ucci,
        score: best.score,
      });
    }
  }, [state, isGameOver, aiThinking]);

  const redactedFen = useMemo(() => toFen(state, { redactHidden: true }), [state]);
  const moveHistoryUcci = useMemo(() => moves.map((m) => m.ucci), [moves]);

  const topColor = flipped ? 'red' : 'black';
  const bottomColor = flipped ? 'black' : 'red';

  const getPlayerLabel = (color: 'red' | 'black'): string => {
    if (playMode === 'ai') {
      return color === 'black'
        ? `Máy (${VI.difficulty[difficulty]})`
        : 'Bạn (Quân Đỏ)';
    }
    return color === 'red' ? 'Người chơi 1 (Đỏ)' : 'Người chơi 2 (Đen)';
  };

  const canSeeCapturedHiddenFor = (capturer: 'red' | 'black'): boolean => {
    if (isGameOver || revealCapturedHidden || variant === 'standard') return true;
    if (playMode === 'ai') return capturer === 'red';
    return false;
  };

  return (
    <div className="flex min-h-screen w-full bg-surface text-on-surface">
      {/* === CỘT 0: ĐIỀU HƯỚNG THÍCH ỨNG CHUẨN GOOGLE M3 (Rail >=600px, Bottom Bar <600px) === */}
      <AdaptiveNavigation
        activeDestination={activeDestination}
        railExpanded={railExpanded}
        isDark={isDark}
        moveCount={moves.length}
        onSelectDestination={setActiveDestination}
        onToggleRailExpanded={() => setRailExpanded((prev) => !prev)}
        onNewGame={() => handleNewGame(variant)}
        onOpenThemes={() => setThemeModalOpen(true)}
        onOpenRules={() => setRulesModalOpen(true)}
        onToggleDark={() => setIsDark((prev) => !prev)}
      />

      {/* === VÙNG NỘI DUNG CHÍNH: 5-CLASS ADAPTIVE SUPPORTING PANE SCAFFOLD === */}
      <div className="flex min-w-0 flex-1 flex-col pb-[76px] m3-medium:pb-0">
        {/* Top App Bar gọn chỉ hiện trên Compact (< 600px); trên Medium+ đã có Navigation Rail */}
        <header className="flex items-center justify-between gap-2 bg-surface-container-low px-4 py-2.5 m3-medium:hidden">
          <div className="flex items-center gap-2.5">
            <ScallopedCookieBadge className="h-9 w-9 shrink-0" fillClass="fill-primary">
              <span className="font-piece text-sm font-bold text-on-primary">帥</span>
            </ScallopedCookieBadge>
            <div>
              <h1 className="font-display text-base font-bold leading-tight text-on-surface">
                {VI.app.title}
              </h1>
              <span className="text-[11px] font-semibold text-tertiary">
                {variant === 'mystery' ? VI.app.badgeMystery : VI.app.badgeStandard}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRulesModalOpen(true)}
              aria-label={VI.controls.rules}
              className="m3-press-morph flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant"
            >
              <AppIcon name="rules" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? VI.controls.lightMode : VI.controls.darkMode}
              className="m3-press-morph flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high text-tertiary"
            >
              <AppIcon name={isDark ? 'sun' : 'moon'} className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/*
         * CANONICAL ADAPTIVE MULTI-PANE WORKSPACE:
         * - Margin chuẩn Google Large Screen: 12px (Compact), 24px (Medium / Expanded / Large / Extra-Large)
         * - Pane Spacer chuẩn Google: 24px (gap-6)
         * - Expanded (840-1199px): Primary Focus Pane (1fr) + Supporting Pane (360px)
         * - Large (1200-1599px): Primary Focus Pane (1fr) + Supporting Pane (412px)
         * - Extra-Large (>=1600px): 3-Pane Command Center (1fr Hero Board + 360px Match Inspector + 380px Dedicated AI Pane)
         */}
        <main className="mx-auto grid w-full max-w-[1920px] flex-1 grid-cols-1 gap-4 p-3 m3-medium:p-6 m3-expanded:grid-cols-[minmax(0,1fr)_360px] m3-expanded:gap-6 m3-large:grid-cols-[minmax(0,1fr)_412px] m3-xlarge:grid-cols-[minmax(0,1fr)_360px_380px]">
          {/* === PANE 1: PRIMARY FOCUS PANE (Bàn cờ trung tâm + Player Capsules + Floating Expressive Toolbar) === */}
          <section
            aria-label="Khu vực bàn cờ chính"
            className={`flex min-w-0 flex-col items-center justify-between gap-3.5 rounded-[28px] bg-surface-container-low p-3.5 m3-medium:p-5 m3-large:p-6 m3-expanded:row-span-2 m3-xlarge:row-span-1 ${
              activeDestination === 'play' ? 'flex' : 'hidden m3-expanded:flex'
            }`}
          >
            {/* Dải tiêu đề & trạng thái ván cờ theo Editorial Typography M3 Expressive */}
            <div className="flex w-full max-w-[min(100%,640px)] flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5" data-testid="game-status-banner">
                <span className="rounded-full bg-primary-container px-3 py-1 text-xs font-bold text-on-primary-container">
                  {variant === 'mystery' ? VI.app.badgeMystery : VI.app.badgeStandard}
                </span>

                {isGameOver ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-container px-3 py-1 font-display text-xs font-bold text-on-tertiary-container">
                    {VI.status[status]}
                    {winner ? ` • ${VI.controls.winnerPrefix} ${VI.colors[winner]}` : ''}
                  </span>
                ) : aiThinking ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-tertiary">
                    <ExpressiveLoader className="h-4 w-4" label={VI.controls.aiThinking} />
                    {VI.controls.aiThinking}
                  </span>
                ) : (
                  <span className="text-sm font-bold text-on-surface">
                    {VI.controls.turnPrefix}{' '}
                    <strong className={state.turn === 'red' ? 'text-primary' : 'text-secondary'}>
                      {VI.colors[state.turn]}
                    </strong>
                    {status === 'check' && (
                      <span className="ml-2 rounded-full bg-error-container px-2.5 py-0.5 text-xs font-bold text-on-error-container">
                        {VI.status.check}
                      </span>
                    )}
                  </span>
                )}
              </div>

              {/* Pill thông báo ngữ cảnh (Vai trò quân úp / Gợi ý / Vừa lật quân) */}
              <div className="min-h-[26px]">
                {selectedPiece && !selectedPiece.isRevealed ? (
                  <span
                    className="inline-flex animate-expressive-pop items-center gap-1.5 rounded-full bg-tertiary-container px-3 py-1 text-xs font-bold text-on-tertiary-container"
                    data-testid="hidden-piece-slot-hint"
                  >
                    <AppIcon name="mystery" className="h-3.5 w-3.5" />
                    {VI.controls.hiddenPieceHint(PIECE_NAME_VI[selectedPiece.initialSlotType])}
                  </span>
                ) : hintMove ? (
                  <span
                    className="inline-flex animate-expressive-pop items-center gap-1.5 rounded-full bg-tertiary-container px-3 py-1 text-xs font-bold tabular-nums text-on-tertiary-container"
                    data-testid="hint-move-label"
                  >
                    <AppIcon name="hint" className="h-3.5 w-3.5" />
                    {VI.controls.hintLabel(hintMove.ucci, hintMove.score)}
                  </span>
                ) : revealToast ? (
                  <span
                    className="inline-flex animate-expressive-pop items-center gap-1.5 rounded-full bg-secondary-container px-3 py-1 text-xs font-bold text-on-secondary-container"
                    data-testid="reveal-toast"
                  >
                    {revealToast}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Khay người chơi phía trên + Bàn cờ + Khay người chơi phía dưới */}
            <div className="flex w-full flex-col items-center gap-2.5">
              <div className="w-full max-w-[min(100%,540px)] m3-large:max-w-[min(100%,580px,65vh)] m3-xlarge:max-w-[min(100%,640px,70vh)]">
                <CapturedTray
                  capturerColor={topColor}
                  pieces={topColor === 'red' ? state.capturedByRed : state.capturedByBlack}
                  pieceTheme={pieceTheme}
                  canSeeHiddenCaptures={canSeeCapturedHiddenFor(topColor)}
                  remainingHiddenOnBoard={
                    topColor === 'red' ? redHiddenRemaining : blackHiddenRemaining
                  }
                  isActiveTurn={!isGameOver && state.turn === topColor}
                  isThinking={aiThinking && topColor === 'black'}
                  playerLabel={getPlayerLabel(topColor)}
                />
              </div>

              <Board
                state={state}
                boardTheme={boardTheme}
                pieceTheme={pieceTheme}
                selectedSquare={selectedSquare}
                legalTargets={legalTargetIndices}
                hintMove={hintMove}
                checkedKingSquare={checkedKingSquare}
                flipped={flipped}
                showRiverHanzi={showRiverHanzi}
                lastRevealedSquare={lastRevealedSquare}
                onSquareClick={handleSquareClick}
              />

              <div className="w-full max-w-[min(100%,540px)] m3-large:max-w-[min(100%,580px,65vh)] m3-xlarge:max-w-[min(100%,640px,70vh)]">
                <CapturedTray
                  capturerColor={bottomColor}
                  pieces={bottomColor === 'red' ? state.capturedByRed : state.capturedByBlack}
                  pieceTheme={pieceTheme}
                  canSeeHiddenCaptures={canSeeCapturedHiddenFor(bottomColor)}
                  remainingHiddenOnBoard={
                    bottomColor === 'red' ? redHiddenRemaining : blackHiddenRemaining
                  }
                  isActiveTurn={!isGameOver && state.turn === bottomColor}
                  isThinking={aiThinking && bottomColor === 'black'}
                  playerLabel={getPlayerLabel(bottomColor)}
                />
              </div>
            </div>

            {/* === M3 EXPRESSIVE FLOATING TOOLBAR (Nổi ngay dưới bàn cờ, tiện bấm bằng 1 chạm) === */}
            <div
              role="toolbar"
              aria-label="Thanh công cụ bàn cờ"
              className="flex flex-wrap items-center justify-center gap-1.5 rounded-full bg-surface-container-high p-1.5 shadow-m3-toolbar ring-1 ring-outline-variant/40"
            >
              <button
                type="button"
                onClick={handleRequestHint}
                disabled={isGameOver || aiThinking}
                data-testid="hint-btn"
                className="m3-press-morph inline-flex h-10 items-center gap-2 rounded-full bg-tertiary-container px-4 text-xs font-bold text-on-tertiary-container hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary disabled:opacity-40"
              >
                <AppIcon name="hint" className="h-4 w-4" />
                <span>{VI.controls.hint}</span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0 || aiThinking}
                data-testid="undo-btn"
                className="m3-press-morph inline-flex h-10 items-center gap-1.5 rounded-full bg-surface-container px-3.5 text-xs font-semibold text-on-surface hover:bg-surface-container-highest focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary disabled:opacity-40"
              >
                <AppIcon name="undo" className="h-4 w-4" />
                <span>{VI.controls.undo}</span>
              </button>

              <button
                type="button"
                onClick={() => setFlipped((prev) => !prev)}
                data-testid="flip-board-btn"
                className="m3-press-morph inline-flex h-10 items-center gap-1.5 rounded-full bg-surface-container px-3.5 text-xs font-semibold text-on-surface hover:bg-surface-container-highest focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
              >
                <AppIcon name="flip" className="h-4 w-4" />
                <span>{VI.controls.flipBoard}</span>
              </button>

              <button
                type="button"
                onClick={() => setThemeModalOpen(true)}
                data-testid="open-theme-modal-btn"
                className="m3-press-morph inline-flex h-10 items-center gap-1.5 rounded-full bg-surface-container px-3.5 text-xs font-semibold text-on-surface hover:bg-surface-container-highest focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
              >
                <AppIcon name="palette" className="h-4 w-4 text-primary" />
                <span>{VI.controls.customize}</span>
              </button>
            </div>
          </section>

          {/* === PANE 2: MATCH INSPECTOR SUPPORTING PANE (Thiết lập + Split Button + Xác suất Quân Úp + Biên bản) === */}
          <aside
            aria-label="Điều khiển trận đấu và biên bản"
            className={`flex min-w-0 flex-col gap-4 rounded-[28px] bg-surface-container-low p-4 ${
              activeDestination === 'match' ? 'flex' : 'hidden m3-expanded:flex'
            }`}
          >
            {/* Card Thiết lập ván đấu chuẩn M3 Expressive */}
            <div className="rounded-[24px] bg-surface-container p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-on-surface">
                  {VI.panels.controlsSection}
                </h2>
                <button
                  type="button"
                  onClick={() => setRulesModalOpen(true)}
                  className="m3-press-morph inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] font-semibold text-on-surface-variant hover:text-on-surface"
                >
                  <AppIcon name="rules" className="h-3.5 w-3.5" />
                  {VI.controls.rules}
                </button>
              </div>

              {/* M3 EXPRESSIVE SPLIT BUTTON: Hành động chính duy nhất (Ván mới ▾) */}
              <div className="relative mb-4">
                <div className="flex items-stretch gap-0.5">
                  <button
                    type="button"
                    onClick={() => handleNewGame(variant)}
                    data-testid="new-game-btn"
                    className="m3-press-morph flex h-12 flex-1 items-center justify-center gap-2 rounded-l-full rounded-r-[10px] bg-primary px-5 text-sm font-bold text-on-primary shadow-m3-fab hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
                  >
                    <AppIcon name="plus" className="h-4 w-4" />
                    <span>{VI.controls.newGame}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMenuOpen((prev) => !prev)}
                    aria-expanded={splitMenuOpen}
                    aria-label="Chọn nhanh chế độ ván mới"
                    className="m3-press-morph flex h-12 w-12 items-center justify-center rounded-l-[10px] rounded-r-full bg-primary text-on-primary shadow-m3-fab hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
                  >
                    <AppIcon
                      name="chevronDown"
                      className={`h-4 w-4 transition-transform duration-200 ease-spring-fast ${
                        splitMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {splitMenuOpen && (
                  <div className="absolute inset-x-0 top-14 z-30 animate-expressive-pop rounded-[22px] bg-surface-container-highest p-1.5 shadow-m3-toolbar ring-1 ring-outline-variant/60">
                    <button
                      type="button"
                      onClick={() => handleNewGame('mystery')}
                      className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold text-on-surface hover:bg-primary-container hover:text-on-primary-container"
                    >
                      <span>{VI.controls.newGameMystery}</span>
                      {variant === 'mystery' && <AppIcon name="check" className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNewGame('standard')}
                      className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold text-on-surface hover:bg-primary-container hover:text-on-primary-container"
                    >
                      <span>{VI.controls.newGameStandard}</span>
                      {variant === 'standard' && <AppIcon name="check" className="h-4 w-4" />}
                    </button>
                  </div>
                )}
              </div>

              {/* M3 EXPRESSIVE CONNECTED BUTTON GROUP 1: Biến thể Cờ Úp / Cờ Thường */}
              <div className="mb-3 flex gap-1">
                {(['mystery', 'standard'] as const).map((v, idx) => {
                  const active = variant === v;
                  const cornerClass = active
                    ? 'rounded-full'
                    : idx === 0
                      ? 'rounded-l-full rounded-r-[10px]'
                      : 'rounded-r-full rounded-l-[10px]';
                  return (
                    <button
                      key={v}
                      type="button"
                      data-testid={`variant-${v}`}
                      onClick={() => handleNewGame(v)}
                      className={`m3-press-morph flex-1 py-2 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${cornerClass} ${
                        active
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
                      }`}
                    >
                      {VI.variants[v]}
                    </button>
                  );
                })}
              </div>

              {/* M3 EXPRESSIVE CONNECTED BUTTON GROUP 2: Đấu Máy / 2 Người */}
              <div className="mb-3 flex gap-1">
                {(['ai', 'local'] as const).map((mode, idx) => {
                  const active = playMode === mode;
                  const cornerClass = active
                    ? 'rounded-full'
                    : idx === 0
                      ? 'rounded-l-full rounded-r-[10px]'
                      : 'rounded-r-full rounded-l-[10px]';
                  return (
                    <button
                      key={mode}
                      type="button"
                      data-testid={`mode-${mode}`}
                      onClick={() => setPlayMode(mode)}
                      className={`m3-press-morph flex-1 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${cornerClass} ${
                        active
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
                      }`}
                    >
                      {VI.modes[mode]}
                    </button>
                  );
                })}
              </div>

              {/* M3 EXPRESSIVE CONNECTED BUTTON GROUP 3: Độ khó AI (thay thế thẻ select cũ) */}
              {playMode === 'ai' && (
                <div className="mb-3">
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    {VI.panels.difficultyLabel}
                  </div>
                  <div className="flex gap-1" role="group" aria-label={VI.panels.difficultyLabel}>
                    {(['easy', 'medium', 'hard'] as const).map((level, idx) => {
                      const active = difficulty === level;
                      const cornerClass = active
                        ? 'rounded-full'
                        : idx === 0
                          ? 'rounded-l-full rounded-r-[10px]'
                          : idx === 2
                            ? 'rounded-r-full rounded-l-[10px]'
                            : 'rounded-[10px]';
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setDifficulty(level)}
                          className={`m3-press-morph flex-1 py-1.5 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary ${cornerClass} ${
                            active
                              ? 'bg-tertiary-container text-on-tertiary-container'
                              : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
                          }`}
                        >
                          {VI.difficulty[level]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tùy chọn mở quân úp bị ăn */}
              {variant === 'mystery' && (
                <label className="mt-2 flex cursor-pointer items-center justify-between gap-2 rounded-2xl bg-surface-container-low px-3 py-2 text-xs font-medium text-on-surface-variant">
                  <span>{VI.controls.revealCapturedHidden}</span>
                  <input
                    type="checkbox"
                    checked={revealCapturedHidden}
                    onChange={(e) => setRevealCapturedHidden(e.target.checked)}
                    className="h-4 w-4 rounded accent-primary"
                  />
                </label>
              )}
            </div>

            {/* Thẻ xác suất quân úp còn lại (độc quyền cho Cờ Tướng Úp) */}
            <HiddenPoolTracker
              state={state}
              viewerColor={playMode === 'ai' ? 'red' : undefined}
            />

            {/* Biên bản nước đi */}
            <MoveHistory moves={moves} />
          </aside>

          {/* === PANE 3: DEDICATED AI ASSISTANT PANE (Trợ lý AI Claude — cột 3 riêng biệt trên Extra-Large >=1600px, nằm dưới Pane 2 trên 840-1599px, tab riêng trên <840px) === */}
          <aside
            aria-label="Trợ lý AI Cờ Tướng Úp"
            className={`min-w-0 flex-col ${
              activeDestination === 'assistant' ? 'flex' : 'hidden m3-expanded:flex'
            }`}
          >
            <ChatPanel
              redactedFen={redactedFen}
              moveHistoryUcci={moveHistoryUcci}
              ranked={false}
              fullHeight
            />
          </aside>
        </main>
      </div>

      {/* Modal chọn giao diện 4 ảnh mẫu theo M3 Expressive Dialog */}
      <ThemeSelectorModal
        open={themeModalOpen}
        boardTheme={boardTheme}
        pieceTheme={pieceTheme}
        showRiverHanzi={showRiverHanzi}
        onSelectBoardTheme={setBoardTheme}
        onSelectPieceTheme={setPieceTheme}
        onToggleRiverHanzi={() => setShowRiverHanzi((prev) => !prev)}
        onClose={() => setThemeModalOpen(false)}
      />

      {/* Modal luật chơi Cờ Tướng Úp */}
      <RulesModal open={rulesModalOpen} onClose={() => setRulesModalOpen(false)} />
    </div>
  );
}
