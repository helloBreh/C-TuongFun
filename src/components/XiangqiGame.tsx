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
import { Board } from './Board';
import { CapturedTray } from './CapturedTray';
import { ChatPanel } from './ChatPanel';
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

  // Giao diện mặc định khớp bộ ảnh mẫu: Bàn Gỗ sơn mài (Ảnh 2) + Quân Cổ điển Hồi văn (Ảnh 1 & 3) + Nền tối studio (Ảnh 4)
  const [boardTheme, setBoardTheme] = useState<BoardThemeId>('lacquerWood');
  const [pieceTheme, setPieceTheme] = useState<PieceThemeId>('classicChinese');
  const [flipped, setFlipped] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [showRiverHanzi, setShowRiverHanzi] = useState(false);
  const [revealCapturedHidden, setRevealCapturedHidden] = useState(false);

  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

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

      // Nếu đã chọn 1 quân và bấm vào ô đích hợp lệ -> thực hiện nước đi
      if (selectedSquare !== null) {
        const matched = legalMovesForSelected.find((m) => m.to === sqIdx);
        if (matched) {
          commitMove(matched);
          return;
        }
      }

      // Chọn quân thuộc bên đang tới lượt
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
    },
    [variant],
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || aiThinking) return;
    // Ở chế độ Đấu với Máy, nếu đang đến lượt Đỏ và đã qua ít nhất 2 nửa nước thì lùi cả nước Máy lẫn nước Đỏ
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

  // Xác định người chơi hiển thị ở trên / dưới theo trạng thái xoay bàn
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
    // Trong Cờ Úp đấu Máy: người chơi Đỏ luôn biết quân úp Đen mình vừa ăn được
    if (playMode === 'ai') return capturer === 'red';
    // Trong chế độ 2 người cùng máy: ẩn để tránh nhìn trộm trừ khi bật tùy chọn
    return false;
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Header tối giản, giữ bàn cờ là trung tâm */}
      <header className="border-b border-border bg-surface-alt/70 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm">
              <span className="font-piece text-lg font-bold">帥</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-tight text-on-surface sm:text-xl">
                  {VI.app.title}
                </h1>
                <span className="rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                  {variant === 'mystery' ? VI.app.badgeMystery : VI.app.badgeStandard}
                </span>
              </div>
              <p className="hidden text-xs text-muted sm:block">{VI.app.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setThemeModalOpen(true)}
              data-testid="open-theme-modal-btn"
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-on-surface transition hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {VI.controls.customize}
            </button>
            <button
              type="button"
              onClick={() => setRulesModalOpen(true)}
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-on-surface transition hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {VI.controls.rules}
            </button>
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              data-testid="toggle-color-mode-btn"
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {isDark ? VI.controls.lightMode : VI.controls.darkMode}
            </button>
          </div>
        </div>
      </header>

      {/* Bố cục chính: Bàn cờ ở trung tâm/trái, bảng điều khiển & Trợ lý AI ở phải trên desktop */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-3 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Cột trái: Thanh trạng thái + Khay quân trên + Bàn cờ + Khay quân dưới */}
        <section className="flex flex-col items-center gap-3">
          {/* Dải trạng thái ván cờ & thông báo lật quân */}
          <div className="flex w-full max-w-[540px] flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-alt px-3.5 py-2 text-xs">
            <div className="flex items-center gap-2" data-testid="game-status-banner">
              {isGameOver ? (
                <span className="font-bold text-accent">
                  {VI.status[status]}
                  {winner ? ` ${VI.controls.winnerPrefix} ${VI.colors[winner]}` : ''}
                </span>
              ) : aiThinking ? (
                <span className="font-semibold text-accent">{VI.controls.aiThinking}</span>
              ) : (
                <span className="font-semibold text-on-surface">
                  {VI.controls.turnPrefix}{' '}
                  <strong className={state.turn === 'red' ? 'text-primary' : 'text-on-surface'}>
                    {VI.colors[state.turn]}
                  </strong>
                  {status === 'check' && (
                    <span className="ml-2 rounded bg-check/20 px-1.5 py-0.5 font-bold text-check">
                      {VI.status.check}
                    </span>
                  )}
                </span>
              )}
            </div>

            {/* Gợi ý vai trò ô xuất phát khi bấm vào quân đang úp */}
            {selectedPiece && !selectedPiece.isRevealed ? (
              <span
                className="rounded-full bg-accent/20 px-2.5 py-0.5 font-medium text-accent"
                data-testid="hidden-piece-slot-hint"
              >
                {VI.controls.hiddenPieceHint(PIECE_NAME_VI[selectedPiece.initialSlotType])}
              </span>
            ) : hintMove ? (
              <span className="font-medium text-accent" data-testid="hint-move-label">
                {VI.controls.hintLabel(hintMove.ucci, hintMove.score)}
              </span>
            ) : revealToast ? (
              <span className="font-medium text-accent" data-testid="reveal-toast">
                {revealToast}
              </span>
            ) : null}
          </div>

          {/* Khay người chơi phía trên bàn */}
          <div className="w-full max-w-[540px]">
            <CapturedTray
              capturerColor={topColor}
              pieces={topColor === 'red' ? state.capturedByRed : state.capturedByBlack}
              pieceTheme={pieceTheme}
              canSeeHiddenCaptures={canSeeCapturedHiddenFor(topColor)}
              remainingHiddenOnBoard={
                topColor === 'red' ? redHiddenRemaining : blackHiddenRemaining
              }
              isActiveTurn={!isGameOver && state.turn === topColor}
              playerLabel={getPlayerLabel(topColor)}
            />
          </div>

          {/* Bàn cờ trung tâm */}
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

          {/* Khay người chơi phía dưới bàn */}
          <div className="w-full max-w-[540px]">
            <CapturedTray
              capturerColor={bottomColor}
              pieces={bottomColor === 'red' ? state.capturedByRed : state.capturedByBlack}
              pieceTheme={pieceTheme}
              canSeeHiddenCaptures={canSeeCapturedHiddenFor(bottomColor)}
              remainingHiddenOnBoard={
                bottomColor === 'red' ? redHiddenRemaining : blackHiddenRemaining
              }
              isActiveTurn={!isGameOver && state.turn === bottomColor}
              playerLabel={getPlayerLabel(bottomColor)}
            />
          </div>
        </section>

        {/* Cột phải: Điều khiển + Biên bản + Trợ lý AI */}
        <aside className="flex flex-col gap-4">
          {/* Card điều khiển ván chơi */}
          <div className="rounded-lg border border-border bg-surface-alt p-4 shadow-panel">
            {/* Chọn biến thể: Cờ Tướng Úp / Cờ Tướng Thường */}
            <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-md bg-surface p-1">
              {(['mystery', 'standard'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  data-testid={`variant-${v}`}
                  onClick={() => handleNewGame(v)}
                  className={`rounded-sm py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    variant === v
                      ? 'bg-secondary text-on-secondary shadow-sm'
                      : 'text-muted hover:text-on-surface'
                  }`}
                >
                  {VI.variants[v]}
                </button>
              ))}
            </div>

            {/* Chế độ chơi & Độ khó */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="grid flex-1 grid-cols-2 gap-1 rounded-md border border-border bg-surface p-1">
                {(['ai', 'local'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    data-testid={`mode-${mode}`}
                    onClick={() => setPlayMode(mode)}
                    className={`rounded-sm py-1 text-xs font-medium transition ${
                      playMode === mode
                        ? 'bg-surface-alt font-semibold text-on-surface ring-1 ring-border'
                        : 'text-muted hover:text-on-surface'
                    }`}
                  >
                    {VI.modes[mode]}
                  </button>
                ))}
              </div>

              {playMode === 'ai' && (
                <select
                  aria-label="Độ khó AI"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as AiDifficulty)}
                  className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-on-surface focus:border-accent focus:outline-none"
                >
                  <option value="easy">{VI.difficulty.easy}</option>
                  <option value="medium">{VI.difficulty.medium}</option>
                  <option value="hard">{VI.difficulty.hard}</option>
                </select>
              )}
            </div>

            {/* Hành động chính (1 nút primary duy nhất trên màn hình theo DESIGN.md) + các nút phụ */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleNewGame(variant)}
                data-testid="new-game-btn"
                className="col-span-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {VI.controls.newGame}
              </button>

              <button
                type="button"
                onClick={handleRequestHint}
                disabled={isGameOver || aiThinking}
                data-testid="hint-btn"
                className="rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-on-surface transition hover:border-accent disabled:opacity-45"
              >
                {VI.controls.hint}
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0 || aiThinking}
                data-testid="undo-btn"
                className="rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-on-surface transition hover:border-accent disabled:opacity-45"
              >
                {VI.controls.undo}
              </button>

              <button
                type="button"
                onClick={() => setFlipped((prev) => !prev)}
                data-testid="flip-board-btn"
                className="rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-on-surface transition hover:border-accent"
              >
                {VI.controls.flipBoard}
              </button>

              <button
                type="button"
                onClick={() => setThemeModalOpen(true)}
                className="rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold text-on-surface transition hover:border-accent"
              >
                {VI.controls.customize}
              </button>
            </div>

            {variant === 'mystery' && (
              <label className="mt-3 flex cursor-pointer items-center gap-2 border-t border-border/70 pt-3 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={revealCapturedHidden}
                  onChange={(e) => setRevealCapturedHidden(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border accent-primary"
                />
                {VI.controls.revealCapturedHidden}
              </label>
            )}
          </div>

          {/* Biên bản nước đi */}
          <MoveHistory moves={moves} />

          {/* Khung Trợ lý AI Claude */}
          <ChatPanel
            redactedFen={redactedFen}
            moveHistoryUcci={moveHistoryUcci}
            ranked={false}
          />
        </aside>
      </main>

      {/* Modal chọn giao diện Bàn cờ & Bộ quân cờ (mô phỏng trực tiếp 4 ảnh tham chiếu) */}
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
