'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { requestAiBestMove, requestAiSuggestions } from '@/ai/ai-client';
import type { AiDifficulty } from '@/ai';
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
  moveToUcci,
  toFen,
  validateUcciMove,
  type GameState,
  type GameVariant,
  type Move,
} from '@/engine';
import { VI } from '@/i18n/vi';
import { playSound } from '@/lib/sound';
import {
  BOARD_THEMES,
  PIECE_THEMES,
  type BoardThemeId,
  type PieceThemeId,
} from '@/styles/themes';
import { AdaptiveNavigation, type ActiveDestination } from './AdaptiveNavigation';
import { Board } from './Board';
import { CapturedTray } from './CapturedTray';
import { ChatPanel } from './ChatPanel';
import { AppIcon, ExpressiveLoader, ScallopedCookieBadge } from './ExpressiveShapes';
import { HiddenPoolTracker } from './HiddenPoolTracker';
import { M3Button } from './M3Button';
import { MoveHistory } from './MoveHistory';
import { RulesModal } from './RulesModal';
import { M3Switch, SegmentedPillGroup } from './SegmentedPillGroup';
import { ThemeSelectorModal } from './ThemeSelectorModal';

type PlayMode = 'ai' | 'local';
type SupportingTab = 'match' | 'assistant';

const PREFS_STORAGE_KEY = 'cotuongup:prefs:v1';

interface StoredPreferences {
  readonly boardTheme?: BoardThemeId;
  readonly pieceTheme?: PieceThemeId;
  readonly isDark?: boolean;
  readonly showRiverHanzi?: boolean;
  readonly soundEnabled?: boolean;
  readonly difficulty?: AiDifficulty;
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

  // Lưu đầy đủ chuỗi trạng thái [state0, state1, ...] để hỗ trợ cả Đi lại lẫn Xem lại (Replay) mượt mà
  const [snapshots, setSnapshots] = useState<readonly GameState[]>(() => [
    createInitialByVariant('mystery'),
  ]);
  const [moves, setMoves] = useState<readonly Move[]>([]);
  const [viewingStep, setViewingStep] = useState<number | null>(null);

  const liveState = snapshots[snapshots.length - 1]!;
  const isReplaying = viewingStep !== null && viewingStep < moves.length;
  const displayedState = isReplaying ? (snapshots[viewingStep] ?? liveState) : liveState;

  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [hintMove, setHintMove] = useState<{
    readonly from: number;
    readonly to: number;
    readonly ucci: string;
    readonly score: number;
  } | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [lastRevealedSquare, setLastRevealedSquare] = useState<number | null>(null);
  const [captureBurst, setCaptureBurst] = useState<{
    readonly square: number;
    readonly seq: number;
  } | null>(null);
  const [shakeFeedback, setShakeFeedback] = useState<{
    readonly square: number;
    readonly seq: number;
  } | null>(null);
  const [illegalReasonToast, setIllegalReasonToast] = useState<string | null>(null);
  const [revealToast, setRevealToast] = useState<string | null>(null);
  const [aiThinking, setAiThinking] = useState(false);

  // Tùy chọn giao diện & âm thanh
  const [boardTheme, setBoardTheme] = useState<BoardThemeId>('lacquerWood');
  const [pieceTheme, setPieceTheme] = useState<PieceThemeId>('classicChinese');
  const [flipped, setFlipped] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [showRiverHanzi, setShowRiverHanzi] = useState(false);
  const [revealCapturedHidden, setRevealCapturedHidden] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Điều hướng thích ứng & các modal/drawer
  const [mobileDestination, setMobileDestination] = useState<ActiveDestination>('play');
  const [desktopNavFocus, setDesktopNavFocus] = useState<ActiveDestination>('play');
  const [supportingTab, setSupportingTab] = useState<SupportingTab>('match');
  const [zenMode, setZenMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [splitMenuOpen, setSplitMenuOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [dismissedVictory, setDismissedVictory] = useState(false);
  const [chatFocusSignal, setChatFocusSignal] = useState(0);
  const [pulsedPane, setPulsedPane] = useState<SupportingTab | null>(null);

  const aiReqIdRef = useRef(0);
  const hintReqIdRef = useRef(0);
  const burstSeqRef = useRef(0);
  const shakeSeqRef = useRef(0);
  const prefsLoadedRef = useRef(false);
  const captureBurstTimerRef = useRef<number | null>(null);
  const revealAnimTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const illegalToastTimerRef = useRef<number | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  // Khôi phục tùy chọn giao diện & âm thanh từ localStorage (sau hydration để tránh mismatch SSR)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredPreferences;
        if (parsed.boardTheme && parsed.boardTheme in BOARD_THEMES) {
          setBoardTheme(parsed.boardTheme);
        }
        if (parsed.pieceTheme && parsed.pieceTheme in PIECE_THEMES) {
          setPieceTheme(parsed.pieceTheme);
        }
        if (typeof parsed.isDark === 'boolean') {
          setIsDark(parsed.isDark);
        }
        if (typeof parsed.showRiverHanzi === 'boolean') {
          setShowRiverHanzi(parsed.showRiverHanzi);
        }
        if (typeof parsed.soundEnabled === 'boolean') {
          setSoundEnabled(parsed.soundEnabled);
        }
        if (
          parsed.difficulty === 'easy' ||
          parsed.difficulty === 'medium' ||
          parsed.difficulty === 'hard'
        ) {
          setDifficulty(parsed.difficulty);
        }
      }
    } catch {
      // Bỏ qua lỗi đọc storage trong chế độ ẩn danh bị chặn
    } finally {
      prefsLoadedRef.current = true;
    }
  }, []);

  // Lưu tự động tùy chọn mỗi khi người dùng thay đổi
  useEffect(() => {
    if (!prefsLoadedRef.current) return;
    try {
      const payload: StoredPreferences = {
        boardTheme,
        pieceTheme,
        isDark,
        showRiverHanzi,
        soundEnabled,
        difficulty,
      };
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Bỏ qua nếu trình duyệt đầy bộ nhớ hoặc chặn localStorage
    }
  }, [boardTheme, pieceTheme, isDark, showRiverHanzi, soundEnabled, difficulty]);

  // Đồng bộ chế độ sáng/tối trên <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  // Dọn dẹp toàn bộ timer animation khi unmount
  useEffect(() => {
    return () => {
      if (captureBurstTimerRef.current !== null) {
        window.clearTimeout(captureBurstTimerRef.current);
      }
      if (revealAnimTimerRef.current !== null) {
        window.clearTimeout(revealAnimTimerRef.current);
      }
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
      if (illegalToastTimerRef.current !== null) {
        window.clearTimeout(illegalToastTimerRef.current);
      }
    };
  }, []);

  // Nhấn Escape để bỏ chọn quân, tắt gợi ý hoặc thoát chế độ xem lại nước đi
  useEffect(() => {
    if (drawerOpen || themeModalOpen || rulesModalOpen || splitMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isReplaying) {
        setViewingStep(null);
        return;
      }
      if (selectedSquare !== null || hintMove !== null || illegalReasonToast !== null) {
        setSelectedSquare(null);
        setHintMove(null);
        setIllegalReasonToast(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    drawerOpen,
    themeModalOpen,
    rulesModalOpen,
    splitMenuOpen,
    isReplaying,
    selectedSquare,
    hintMove,
    illegalReasonToast,
  ]);

  // Tự đóng Split Button menu khi bấm ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!splitMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        splitContainerRef.current &&
        !splitContainerRef.current.contains(e.target as Node)
      ) {
        setSplitMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSplitMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [splitMenuOpen]);

  const status = useMemo(() => getGameStatus(displayedState), [displayedState]);
  const liveStatus = useMemo(() => getGameStatus(liveState), [liveState]);
  const winner = useMemo(() => getWinner(liveState, liveStatus), [liveState, liveStatus]);

  const isGameOver =
    liveStatus === 'checkmate' ||
    liveStatus === 'stalemate' ||
    liveStatus === 'draw_sixty_move' ||
    liveStatus === 'draw_repetition';

  const checkedKingSquare = useMemo(() => {
    if (isKingInCheck(displayedState.board, displayedState.turn, displayedState.variant)) {
      const idx = findKingIndex(displayedState.board, displayedState.turn);
      return idx >= 0 ? idx : null;
    }
    return null;
  }, [displayedState]);

  const legalMovesForSelected = useMemo(() => {
    if (selectedSquare === null || isGameOver || isReplaying) return [];
    return getLegalMoves(liveState, selectedSquare);
  }, [liveState, selectedSquare, isGameOver, isReplaying]);

  const legalTargetIndices = useMemo(
    () => legalMovesForSelected.map((m) => m.to),
    [legalMovesForSelected],
  );

  const selectedPiece =
    selectedSquare !== null ? (displayedState.board[selectedSquare] ?? null) : null;

  const redHiddenRemaining = useMemo(
    () => displayedState.board.filter((p) => p && p.color === 'red' && !p.isRevealed).length,
    [displayedState.board],
  );

  const blackHiddenRemaining = useMemo(
    () => displayedState.board.filter((p) => p && p.color === 'black' && !p.isRevealed).length,
    [displayedState.board],
  );

  const commitMove = useCallback(
    (move: Move) => {
      const nextState = applyMove(liveState, move);
      const nextStatus = getGameStatus(nextState);

      setSnapshots((prev) => [...prev, nextState]);
      setMoves((prev) => [...prev, move]);
      setViewingStep(null);
      setSelectedSquare(null);
      setHintMove(null);
      setIllegalReasonToast(null);
      setShakeFeedback(null);
      setDismissedVictory(false);

      if (captureBurstTimerRef.current !== null) {
        window.clearTimeout(captureBurstTimerRef.current);
      }
      if (revealAnimTimerRef.current !== null) {
        window.clearTimeout(revealAnimTimerRef.current);
      }

      if (move.captured) {
        burstSeqRef.current += 1;
        setCaptureBurst({ square: move.to, seq: burstSeqRef.current });
        captureBurstTimerRef.current = window.setTimeout(() => {
          setCaptureBurst(null);
        }, 520);
      } else {
        setCaptureBurst(null);
      }

      if (move.revealed && move.revealedType) {
        setLastRevealedSquare(move.to);
        revealAnimTimerRef.current = window.setTimeout(() => {
          setLastRevealedSquare(null);
        }, 650);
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

      // Phát âm thanh cờ gỗ phù hợp theo sự kiện
      if (nextStatus === 'checkmate' || nextStatus === 'stalemate') {
        playSound('victory', soundEnabled);
      } else if (nextStatus === 'check') {
        playSound('check', soundEnabled);
      } else if (move.revealed) {
        playSound('flip', soundEnabled);
      } else if (move.captured) {
        playSound('capture', soundEnabled);
      } else {
        playSound('move', soundEnabled);
      }
    },
    [liveState, soundEnabled],
  );

  // Chạy AI Bot bất đồng bộ trên Web Worker -> Main UI Thread luôn mượt 60fps!
  useEffect(() => {
    if (playMode !== 'ai' || isGameOver || liveState.turn !== 'black') {
      setAiThinking(false);
      return;
    }

    aiReqIdRef.current += 1;
    const reqId = aiReqIdRef.current;
    let cancelled = false;
    setAiThinking(true);

    // Chờ nhịp animation nước người chơi vừa trượt xong (220ms) rồi mới gọi AI Worker
    const timer = window.setTimeout(() => {
      void requestAiBestMove(liveState, {
        difficulty,
        viewerColor: 'black',
      }).then((best) => {
        if (cancelled || reqId !== aiReqIdRef.current) return;
        setAiThinking(false);
        if (best) {
          commitMove(best.move);
        }
      });
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [playMode, isGameOver, liveState, difficulty, commitMove]);

  const handleSquareClick = useCallback(
    (sqIdx: number) => {
      if (isReplaying) {
        setViewingStep(null);
        return;
      }
      if (isGameOver || aiThinking) return;
      if (playMode === 'ai' && liveState.turn === 'black') return;

      const clickedPiece = liveState.board[sqIdx] ?? null;

      if (selectedSquare !== null) {
        const matched = legalMovesForSelected.find((m) => m.to === sqIdx);
        if (matched) {
          commitMove(matched);
          return;
        }
      }

      if (clickedPiece && clickedPiece.color === liveState.turn) {
        const nextSel = selectedSquare === sqIdx ? null : sqIdx;
        setSelectedSquare(nextSel);
        setIllegalReasonToast(null);
        if (nextSel !== null) {
          playSound('select', soundEnabled);
        }
        return;
      }

      // Nếu đang chọn quân mà bấm vào ô không hợp lệ -> chẩn đoán lý do, rung nhẹ quân cờ & giữ nguyên lựa chọn
      if (selectedSquare !== null) {
        const diag = validateUcciMove(liveState, moveToUcci(selectedSquare, sqIdx));
        if (!diag.valid) {
          const reason = diag.reason ?? 'INVALID_PATTERN';
          shakeSeqRef.current += 1;
          setShakeFeedback({ square: selectedSquare, seq: shakeSeqRef.current });
          setIllegalReasonToast(VI.illegalReasons[reason]);
          playSound('illegal', soundEnabled);

          if (shakeTimerRef.current !== null) {
            window.clearTimeout(shakeTimerRef.current);
          }
          if (illegalToastTimerRef.current !== null) {
            window.clearTimeout(illegalToastTimerRef.current);
          }
          shakeTimerRef.current = window.setTimeout(() => {
            setShakeFeedback(null);
          }, 420);
          illegalToastTimerRef.current = window.setTimeout(() => {
            setIllegalReasonToast(null);
          }, 3200);
          return;
        }
      }

      setSelectedSquare(null);
      setIllegalReasonToast(null);
    },
    [
      isReplaying,
      isGameOver,
      aiThinking,
      playMode,
      liveState,
      selectedSquare,
      legalMovesForSelected,
      commitMove,
      soundEnabled,
    ],
  );

  const handleNewGame = useCallback(
    (nextVariant: GameVariant = variant) => {
      aiReqIdRef.current += 1;
      hintReqIdRef.current += 1;
      setVariant(nextVariant);
      setSnapshots([createInitialByVariant(nextVariant)]);
      setMoves([]);
      setViewingStep(null);
      setSelectedSquare(null);
      setHintMove(null);
      setHintLoading(false);
      setLastRevealedSquare(null);
      setCaptureBurst(null);
      setShakeFeedback(null);
      setIllegalReasonToast(null);
      setRevealToast(null);
      setAiThinking(false);
      setSplitMenuOpen(false);
      setDismissedVictory(false);
      playSound('select', soundEnabled);
    },
    [variant, soundEnabled],
  );

  const handleUndo = useCallback(() => {
    if (moves.length === 0 || aiThinking) return;
    aiReqIdRef.current += 1;
    const stepsBack =
      playMode === 'ai' && liveState.turn === 'red' && moves.length >= 2 ? 2 : 1;
    const nextMoveCount = Math.max(0, moves.length - stepsBack);

    setSnapshots((prev) => prev.slice(0, nextMoveCount + 1));
    setMoves((prev) => prev.slice(0, nextMoveCount));
    setViewingStep(null);
    setSelectedSquare(null);
    setHintMove(null);
    setLastRevealedSquare(null);
    setCaptureBurst(null);
    setShakeFeedback(null);
    setIllegalReasonToast(null);
    setRevealToast(null);
    setDismissedVictory(false);
    playSound('move', soundEnabled);
  }, [moves.length, aiThinking, playMode, liveState.turn, soundEnabled]);

  const handleRequestHint = useCallback(() => {
    if (isGameOver || aiThinking || hintLoading || isReplaying) return;
    hintReqIdRef.current += 1;
    const reqId = hintReqIdRef.current;
    setHintLoading(true);
    setIllegalReasonToast(null);

    void requestAiSuggestions(liveState, 1, {
      maxDepth: 3,
      timeLimitMs: 650,
      viewerColor: liveState.turn,
    }).then((top) => {
      if (reqId !== hintReqIdRef.current) return;
      setHintLoading(false);
      const best = top[0];
      if (best) {
        setHintMove({
          from: best.move.from,
          to: best.move.to,
          ucci: best.ucci,
          score: best.score,
        });
        playSound('select', soundEnabled);
      }
    });
  }, [liveState, isGameOver, aiThinking, hintLoading, isReplaying, soundEnabled]);

  // Điều hướng Rail / Bottom Bar: rõ ràng, không bất ngờ ẩn bảng phụ khi bấm Bàn cờ
  const handleSelectDestination = useCallback((dest: ActiveDestination) => {
    const isLargeViewport =
      typeof window !== 'undefined' && window.matchMedia('(min-width: 840px)').matches;

    if (!isLargeViewport) {
      setMobileDestination(dest);
      if (dest === 'assistant') {
        setChatFocusSignal((c) => c + 1);
      }
      return;
    }

    setZenMode(false);
    setDesktopNavFocus(dest);
    if (dest === 'play') {
      return;
    }

    setSupportingTab(dest);
    setPulsedPane(dest);
    window.setTimeout(() => setPulsedPane(null), 780);
    if (dest === 'assistant') {
      setChatFocusSignal((c) => c + 1);
    }
  }, []);

  const redactedFen = useMemo(
    () => toFen(displayedState, { redactHidden: true }),
    [displayedState],
  );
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

  const activeNavDestination: ActiveDestination = zenMode
    ? 'play'
    : mobileDestination !== 'play'
      ? mobileDestination
      : desktopNavFocus;

  return (
    <div className="flex min-h-dvh w-full bg-surface text-on-surface m3-expanded:h-dvh m3-expanded:overflow-hidden">
      {/* === CỘT 0: ĐIỀU HƯỚNG THÍCH ỨNG (Rail 84px + Modal Drawer GPU | Expanded Rail 220px >=1600px | Bottom Bar <600px) === */}
      <AdaptiveNavigation
        activeDestination={activeNavDestination}
        drawerOpen={drawerOpen}
        isDark={isDark}
        moveCount={moves.length}
        onSelectDestination={handleSelectDestination}
        onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        onCloseDrawer={() => setDrawerOpen(false)}
        onNewGame={() => handleNewGame(variant)}
        onOpenThemes={() => setThemeModalOpen(true)}
        onOpenRules={() => setRulesModalOpen(true)}
        onToggleDark={() => setIsDark((prev) => !prev)}
      />

      {/* === VÙNG LÀM VIỆC CHÍNH === */}
      <div className="flex min-w-0 flex-1 flex-col pb-[72px] m3-medium:pb-0 m3-expanded:h-dvh m3-expanded:overflow-hidden">
        {/* Top App Bar gọn cho Compact (< 600px) */}
        <header className="flex shrink-0 items-center justify-between gap-2 bg-surface-container-low px-4 py-2.5 m3-medium:hidden">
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
            <M3Button
              variant="surface"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? VI.controls.soundOn : VI.controls.soundOff}
              className="h-9 w-9 rounded-full bg-surface-container-high"
            >
              <AppIcon name={soundEnabled ? 'volumeOn' : 'volumeOff'} className="h-4 w-4" />
            </M3Button>
            <M3Button
              variant="surface"
              onClick={() => setRulesModalOpen(true)}
              aria-label={VI.controls.rules}
              className="h-9 w-9 rounded-full bg-surface-container-high"
            >
              <AppIcon name="rules" className="h-4 w-4" />
            </M3Button>
            <M3Button
              variant="surface"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? VI.controls.lightMode : VI.controls.darkMode}
              className="h-9 w-9 rounded-full bg-surface-container-high text-tertiary"
            >
              <AppIcon name={isDark ? 'sun' : 'moon'} className="h-4 w-4" />
            </M3Button>
          </div>
        </header>

        {/*
         * FULL-VIEWPORT 100dvh CANONICAL LARGE SCREEN GRID (Zero height mismatch!):
         * - Compact/Medium (<840px): 1 cột gọn, chuyển mượt giữa Bàn cờ / Trận đấu / Trợ lý AI
         * - Expanded (840-1199px): [1fr Hero Board] + 24px + [360px Supporting Pane (Tab Trận đấu <-> Trợ lý AI)]
         * - Large (1200-1599px): [1fr Hero Board] + 24px + [412px Supporting Pane (Tab Trận đấu <-> Trợ lý AI)]
         * - Extra-Large (>=1600px): [1fr Hero Board] + 24px + [356px Match Inspector] + 24px + [376px Dedicated AI Pane]
         * - Zen Mode: Thu gọn Supporting Panes -> [1fr Hero Board toàn màn hình]!
         */}
        <main
          className={`mx-auto grid w-full max-w-[1920px] flex-1 min-h-0 grid-cols-1 gap-4 p-3 m3-medium:p-5 m3-expanded:h-full m3-expanded:gap-6 m3-expanded:p-5 ${
            zenMode
              ? 'm3-expanded:grid-cols-1'
              : 'm3-expanded:grid-cols-[minmax(0,1fr)_360px] m3-large:grid-cols-[minmax(0,1fr)_412px] m3-xlarge:grid-cols-[minmax(0,1fr)_356px_376px]'
          }`}
        >
          {/* === PANE 1: PRIMARY BOARD FOCUS PANE === */}
          <section
            aria-label="Khu vực bàn cờ chính"
            className={`m3-scroll relative flex min-h-0 min-w-0 flex-col items-center justify-between gap-2 rounded-[28px] bg-surface-container-low p-3.5 m3-medium:p-4 m3-expanded:overflow-y-auto m3-large:p-5 ${
              mobileDestination === 'play' ? 'flex' : 'hidden m3-expanded:flex'
            }`}
          >
            {/* Dải trạng thái CỐ ĐỊNH CHIỀU CAO 1 DÒNG (Zero Vertical Layout Shift!) */}
            <div className="flex h-10 w-full max-w-[min(100%,680px)] shrink-0 items-center justify-between gap-2 overflow-hidden">
              <div
                className="flex min-w-0 items-center gap-2 truncate"
                data-testid="game-status-banner"
              >
                <span className="shrink-0 rounded-full bg-primary-container px-2.5 py-1 text-[11px] font-bold text-on-primary-container">
                  {variant === 'mystery' ? VI.app.badgeMystery : VI.app.badgeStandard}
                </span>

                {isReplaying ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-tertiary-container px-3 py-1 text-xs font-bold text-on-tertiary-container">
                    {VI.controls.replayBanner(viewingStep!, moves.length)}
                    <button
                      type="button"
                      onClick={() => setViewingStep(null)}
                      className="underline decoration-2 underline-offset-2 hover:opacity-80"
                    >
                      {VI.controls.replayReturnLive}
                    </button>
                  </span>
                ) : isGameOver ? (
                  <span className="truncate rounded-full bg-tertiary-container px-3 py-1 font-display text-xs font-bold text-on-tertiary-container">
                    {VI.status[liveStatus]}
                    {winner ? ` • ${VI.controls.winnerPrefix} ${VI.colors[winner]}` : ''}
                  </span>
                ) : aiThinking ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-tertiary">
                    <ExpressiveLoader className="h-4 w-4" label={VI.controls.aiThinking} />
                    {VI.controls.aiThinking}
                  </span>
                ) : (
                  <span className="truncate text-sm font-bold text-on-surface">
                    {VI.controls.turnPrefix}{' '}
                    <strong
                      className={
                        displayedState.turn === 'red' ? 'text-primary' : 'text-secondary'
                      }
                    >
                      {VI.colors[displayedState.turn]}
                    </strong>
                    {status === 'check' && (
                      <span className="ml-2 rounded-full bg-error-container px-2 py-0.5 text-[11px] font-bold text-on-error-container">
                        {VI.status.check}
                      </span>
                    )}
                  </span>
                )}
              </div>

              {/* Pill ngữ cảnh cố định 1 dòng gọn gàng */}
              <div className="flex min-w-0 shrink-0 items-center gap-2">
                {illegalReasonToast ? (
                  <span
                    key={illegalReasonToast}
                    className="inline-flex max-w-[260px] animate-expressive-pop items-center gap-1.5 truncate rounded-full bg-error-container px-2.5 py-1 text-[11px] font-bold text-on-error-container sm:max-w-[340px]"
                    data-testid="illegal-reason-toast"
                    title={illegalReasonToast}
                  >
                    {illegalReasonToast}
                  </span>
                ) : selectedPiece && !selectedPiece.isRevealed ? (
                  <span
                    key="slot-hint"
                    className="inline-flex animate-expressive-pop items-center gap-1.5 rounded-full bg-tertiary-container px-2.5 py-1 text-[11px] font-bold text-on-tertiary-container"
                    data-testid="hidden-piece-slot-hint"
                  >
                    <AppIcon name="mystery" className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {VI.controls.hiddenPieceHint(PIECE_NAME_VI[selectedPiece.initialSlotType])}
                    </span>
                    <span className="sm:hidden">
                      Đi như {PIECE_NAME_VI[selectedPiece.initialSlotType]}
                    </span>
                  </span>
                ) : hintMove ? (
                  <span
                    key={`hint-${hintMove.ucci}`}
                    className="inline-flex animate-expressive-pop items-center gap-1.5 rounded-full bg-tertiary-container px-2.5 py-1 text-[11px] font-bold tabular-nums text-on-tertiary-container"
                    data-testid="hint-move-label"
                  >
                    <AppIcon name="hint" className="h-3.5 w-3.5" />
                    {VI.controls.hintLabel(hintMove.ucci, hintMove.score)}
                  </span>
                ) : revealToast ? (
                  <span
                    key={revealToast}
                    className="inline-flex animate-expressive-pop items-center gap-1 rounded-full bg-secondary-container px-2.5 py-1 text-[11px] font-bold text-on-secondary-container"
                    data-testid="reveal-toast"
                  >
                    {revealToast}
                  </span>
                ) : null}

                {zenMode && (
                  <M3Button
                    variant="surface"
                    onClick={() => setZenMode(false)}
                    className="hidden h-8 gap-1 rounded-full bg-surface-container-highest px-3 text-[11px] font-bold m3-expanded:inline-flex"
                  >
                    <AppIcon name="focus" className="h-3.5 w-3.5" />
                    {VI.controls.zenFocusOff}
                  </M3Button>
                )}
              </div>
            </div>

            {/* Cụm bàn cờ trung tâm */}
            <div className="flex w-full flex-1 flex-col items-center justify-center gap-1.5">
              <div
                className={`w-full transition-[max-width] duration-300 ease-spring-default ${
                  zenMode
                    ? 'max-w-[min(100%,660px,max(300px,calc((100dvh-260px)*0.9)))]'
                    : 'max-w-[min(100%,510px)] m3-expanded:max-w-[min(100%,580px,max(290px,calc((100dvh-275px)*0.9)))]'
                }`}
              >
                <CapturedTray
                  capturerColor={topColor}
                  pieces={
                    topColor === 'red'
                      ? displayedState.capturedByRed
                      : displayedState.capturedByBlack
                  }
                  pieceTheme={pieceTheme}
                  canSeeHiddenCaptures={canSeeCapturedHiddenFor(topColor)}
                  remainingHiddenOnBoard={
                    topColor === 'red' ? redHiddenRemaining : blackHiddenRemaining
                  }
                  isActiveTurn={!isGameOver && !isReplaying && displayedState.turn === topColor}
                  isThinking={aiThinking && topColor === 'black'}
                  playerLabel={getPlayerLabel(topColor)}
                />
              </div>

              <Board
                state={displayedState}
                boardTheme={boardTheme}
                pieceTheme={pieceTheme}
                selectedSquare={selectedSquare}
                legalTargets={legalTargetIndices}
                hintMove={isReplaying ? null : hintMove}
                checkedKingSquare={checkedKingSquare}
                flipped={flipped}
                showRiverHanzi={showRiverHanzi}
                lastRevealedSquare={isReplaying ? null : lastRevealedSquare}
                captureBurst={isReplaying ? null : captureBurst}
                shakeFeedback={isReplaying ? null : shakeFeedback}
                zenMode={zenMode}
                onSquareClick={handleSquareClick}
              />

              <div
                className={`w-full transition-[max-width] duration-300 ease-spring-default ${
                  zenMode
                    ? 'max-w-[min(100%,660px,max(300px,calc((100dvh-260px)*0.9)))]'
                    : 'max-w-[min(100%,510px)] m3-expanded:max-w-[min(100%,580px,max(290px,calc((100dvh-275px)*0.9)))]'
                }`}
              >
                <CapturedTray
                  capturerColor={bottomColor}
                  pieces={
                    bottomColor === 'red'
                      ? displayedState.capturedByRed
                      : displayedState.capturedByBlack
                  }
                  pieceTheme={pieceTheme}
                  canSeeHiddenCaptures={canSeeCapturedHiddenFor(bottomColor)}
                  remainingHiddenOnBoard={
                    bottomColor === 'red' ? redHiddenRemaining : blackHiddenRemaining
                  }
                  isActiveTurn={
                    !isGameOver && !isReplaying && displayedState.turn === bottomColor
                  }
                  isThinking={aiThinking && bottomColor === 'black'}
                  playerLabel={getPlayerLabel(bottomColor)}
                />
              </div>
            </div>

            {/* === M3 EXPRESSIVE FLOATING TOOLBAR (Mọi nút đều có Ink Ripple + chức năng tức thì) === */}
            <div
              role="toolbar"
              aria-label="Thanh công cụ bàn cờ"
              className="flex shrink-0 flex-wrap items-center justify-center gap-1.5 rounded-full bg-surface-container-high p-1.5 shadow-m3-toolbar ring-1 ring-outline-variant/40"
            >
              <M3Button
                variant="tertiary"
                onClick={handleRequestHint}
                disabled={isGameOver || aiThinking || hintLoading || isReplaying}
                data-testid="hint-btn"
                className="h-10 gap-2 rounded-full px-4 text-xs font-bold"
              >
                {hintLoading ? (
                  <ExpressiveLoader className="h-4 w-4" label="Đang tính gợi ý" />
                ) : (
                  <AppIcon name="hint" className="h-4 w-4" />
                )}
                <span>{VI.controls.hint}</span>
              </M3Button>

              <M3Button
                variant="surface"
                onClick={handleUndo}
                disabled={moves.length === 0 || aiThinking}
                data-testid="undo-btn"
                className="h-10 gap-1.5 rounded-full px-3.5 text-xs font-semibold"
              >
                <AppIcon name="undo" className="h-4 w-4" />
                <span>{VI.controls.undo}</span>
              </M3Button>

              <M3Button
                variant="surface"
                onClick={() => {
                  setFlipped((prev) => !prev);
                  playSound('select', soundEnabled);
                }}
                data-testid="flip-board-btn"
                className="h-10 gap-1.5 rounded-full px-3.5 text-xs font-semibold"
              >
                <AppIcon name="flip" className="h-4 w-4" />
                <span>{VI.controls.flipBoard}</span>
              </M3Button>

              <M3Button
                variant={soundEnabled ? 'surface' : 'ghost'}
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playSound('select', true);
                }}
                data-testid="sound-toggle-btn"
                aria-pressed={soundEnabled}
                title={soundEnabled ? VI.controls.soundOn : VI.controls.soundOff}
                className="h-10 gap-1.5 rounded-full px-3 text-xs font-semibold"
              >
                <AppIcon
                  name={soundEnabled ? 'volumeOn' : 'volumeOff'}
                  className={`h-4 w-4 ${soundEnabled ? 'text-secondary' : 'text-muted'}`}
                />
                <span className="hidden sm:inline">{VI.controls.soundShort}</span>
              </M3Button>

              <M3Button
                variant={zenMode ? 'tonal' : 'surface'}
                onClick={() => setZenMode((prev) => !prev)}
                data-testid="zen-mode-btn"
                aria-pressed={zenMode}
                title={zenMode ? VI.controls.zenFocusOff : VI.controls.zenFocusOn}
                className="hidden h-10 gap-1.5 rounded-full px-3 text-xs font-semibold m3-expanded:inline-flex"
              >
                <AppIcon name="focus" className="h-4 w-4" />
                <span className="hidden m3-large:inline">{VI.controls.zenShort}</span>
              </M3Button>

              <M3Button
                variant="surface"
                onClick={() => setThemeModalOpen(true)}
                data-testid="open-theme-modal-btn"
                className="h-10 gap-1.5 rounded-full px-3.5 text-xs font-semibold"
              >
                <AppIcon name="palette" className="h-4 w-4 text-primary" />
                <span>{VI.controls.customize}</span>
              </M3Button>
            </div>

            {/* === OVERLAY ĂN MỪNG KẾT THÚC VÁN ĐẤU === */}
            {isGameOver && !dismissedVictory && (
              <div
                className="absolute inset-0 z-50 flex items-center justify-center rounded-[28px] bg-black/50 p-4 backdrop-blur-[3px] animate-backdrop-in"
                role="dialog"
                aria-modal="false"
                aria-label="Kết quả ván cờ"
              >
                <div className="flex w-full max-w-xs flex-col items-center rounded-[28px] bg-surface-container-high p-6 text-center shadow-m3-toolbar animate-expressive-pop">
                  <ScallopedCookieBadge
                    className="mb-3 h-16 w-16"
                    fillClass="fill-tertiary-container"
                  >
                    <AppIcon name="trophy" className="h-7 w-7 text-on-tertiary-container" />
                  </ScallopedCookieBadge>
                  <h2 className="font-display text-xl font-bold text-on-surface">
                    {VI.status[liveStatus]}
                  </h2>
                  {winner && (
                    <p className="mt-1 text-sm font-semibold text-primary">
                      {VI.controls.winnerPrefix} Bên {VI.colors[winner]}
                    </p>
                  )}
                  <div className="mt-5 flex w-full flex-col gap-2">
                    <M3Button
                      variant="filled"
                      onClick={() => handleNewGame(variant)}
                      className="h-11 w-full rounded-full text-sm font-bold"
                    >
                      {VI.controls.playAgain}
                    </M3Button>
                    <M3Button
                      variant="surface"
                      onClick={() => setDismissedVictory(true)}
                      className="h-10 w-full rounded-full text-xs font-semibold"
                    >
                      {VI.controls.viewBoardAfterEnd}
                    </M3Button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* === PANE 2 & 3 TRÊN MÀN HÌNH 840–1599px (Supporting Pane có Tab trượt mượt Trận đấu ↔ Trợ lý AI) === */}
          {/* Trên Extra-Large (>=1600px), Pane 2 và Pane 3 tự động tách thành 2 cột riêng biệt qua `m3-xlarge:contents`! */}
          {!zenMode && (
            <div
              className={`min-h-0 min-w-0 flex-col gap-3 m3-xlarge:contents ${
                mobileDestination !== 'play' ? 'flex animate-sheet-up' : 'hidden m3-expanded:flex'
              }`}
            >
              {/* Thanh quay lại Bàn cờ cho màn hình Compact/Medium (<840px) */}
              {mobileDestination !== 'play' && (
                <div className="flex shrink-0 items-center justify-between m3-expanded:hidden">
                  <M3Button
                    variant="surface"
                    onClick={() => setMobileDestination('play')}
                    data-testid="mobile-back-to-board-btn"
                    className="h-9 gap-1.5 rounded-full bg-surface-container-high px-3.5 text-xs font-bold"
                  >
                    <AppIcon name="stepBack" className="h-4 w-4" />
                    <span>{VI.controls.backToBoard}</span>
                  </M3Button>
                  <span className="rounded-full bg-secondary-container px-3 py-1 text-[11px] font-bold text-on-secondary-container">
                    {mobileDestination === 'match' ? VI.nav.match : VI.nav.assistant}
                  </span>
                </div>
              )}

              {/* Thanh chuyển Tab trượt spring cho Expanded/Large (840–1599px) */}
              <div className="hidden shrink-0 m3-expanded:block m3-xlarge:hidden">
                <SegmentedPillGroup<SupportingTab>
                  ariaLabel={VI.nav.supportingPaneLabel}
                  tone="secondary"
                  value={supportingTab}
                  onChange={(tab) => {
                    setSupportingTab(tab);
                    if (tab === 'assistant') setChatFocusSignal((c) => c + 1);
                  }}
                  options={[
                    { value: 'match', label: VI.nav.match, testId: 'supporting-tab-match' },
                    {
                      value: 'assistant',
                      label: VI.nav.assistant,
                      testId: 'supporting-tab-assistant',
                    },
                  ]}
                />
              </div>

              {/* === PANE 2: MATCH INSPECTOR === */}
              <aside
                aria-label="Điều khiển trận đấu và biên bản"
                className={`m3-scroll min-h-0 min-w-0 flex-1 flex-col gap-3.5 overflow-y-auto rounded-[28px] bg-surface-container-low p-4 ${
                  pulsedPane === 'match' ? 'animate-pane-pulse' : ''
                } ${mobileDestination === 'match' ? 'flex' : 'hidden'} ${
                  supportingTab === 'match' ? 'm3-expanded:flex' : 'm3-expanded:hidden'
                } m3-xlarge:flex`}
              >
                {/* Card Thiết lập ván đấu */}
                <div className="shrink-0 rounded-[24px] bg-surface-container p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-on-surface">
                      {VI.panels.controlsSection}
                    </h2>
                    <M3Button
                      variant="ghost"
                      onClick={() => setRulesModalOpen(true)}
                      className="gap-1 rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] font-semibold"
                    >
                      <AppIcon name="rules" className="h-3.5 w-3.5" />
                      {VI.controls.rules}
                    </M3Button>
                  </div>

                  {/* M3 EXPRESSIVE SPLIT BUTTON (Ván mới ▾) có đóng ngoài vùng & Escape */}
                  <div ref={splitContainerRef} className="relative mb-3.5">
                    <div className="flex items-stretch gap-0.5">
                      <M3Button
                        variant="filled"
                        onClick={() => handleNewGame(variant)}
                        data-testid="new-game-btn"
                        className="h-11 flex-1 gap-2 rounded-l-full rounded-r-[10px] px-4 text-sm font-bold"
                      >
                        <AppIcon name="plus" className="h-4 w-4" />
                        <span>{VI.controls.newGame}</span>
                      </M3Button>
                      <M3Button
                        variant="filled"
                        onClick={() => setSplitMenuOpen((prev) => !prev)}
                        aria-expanded={splitMenuOpen}
                        aria-label="Chọn nhanh chế độ ván mới"
                        data-testid="new-game-split-toggle"
                        className="h-11 w-11 rounded-l-[10px] rounded-r-full"
                      >
                        <AppIcon
                          name="chevronDown"
                          className={`h-4 w-4 transition-transform duration-200 ease-spring-fast ${
                            splitMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </M3Button>
                    </div>

                    {splitMenuOpen && (
                      <div className="absolute inset-x-0 top-full z-30 mt-1.5 animate-expressive-pop rounded-[22px] bg-surface-container-highest p-1.5 shadow-m3-toolbar ring-1 ring-outline-variant/60">
                        <M3Button
                          variant="ghost"
                          onClick={() => handleNewGame('mystery')}
                          className="w-full justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold hover:!bg-primary-container hover:!text-on-primary-container"
                        >
                          <span>{VI.controls.newGameMystery}</span>
                          {variant === 'mystery' && <AppIcon name="check" className="h-4 w-4" />}
                        </M3Button>
                        <M3Button
                          variant="ghost"
                          onClick={() => handleNewGame('standard')}
                          className="w-full justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold hover:!bg-primary-container hover:!text-on-primary-container"
                        >
                          <span>{VI.controls.newGameStandard}</span>
                          {variant === 'standard' && <AppIcon name="check" className="h-4 w-4" />}
                        </M3Button>
                      </div>
                    )}
                  </div>

                  {/* Connected Pill Groups trượt vật lý theo spring */}
                  <div className="space-y-2.5">
                    <SegmentedPillGroup<GameVariant>
                      ariaLabel="Chọn biến thể cờ"
                      tone="secondary"
                      value={variant}
                      onChange={(v) => handleNewGame(v)}
                      options={[
                        { value: 'mystery', label: VI.variants.mystery, testId: 'variant-mystery' },
                        {
                          value: 'standard',
                          label: VI.variants.standard,
                          testId: 'variant-standard',
                        },
                      ]}
                    />

                    <SegmentedPillGroup<PlayMode>
                      ariaLabel="Chọn chế độ chơi"
                      tone="primary"
                      value={playMode}
                      onChange={(m) => {
                        setPlayMode(m);
                        playSound('select', soundEnabled);
                      }}
                      options={[
                        { value: 'ai', label: VI.modes.ai, testId: 'mode-ai' },
                        { value: 'local', label: VI.modes.local, testId: 'mode-local' },
                      ]}
                    />

                    {playMode === 'ai' && (
                      <div>
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                          {VI.panels.difficultyLabel}
                        </div>
                        <SegmentedPillGroup<AiDifficulty>
                          ariaLabel={VI.panels.difficultyLabel}
                          tone="tertiary"
                          size="sm"
                          value={difficulty}
                          onChange={(d) => {
                            setDifficulty(d);
                            playSound('select', soundEnabled);
                          }}
                          options={[
                            { value: 'easy', label: VI.difficulty.easy },
                            { value: 'medium', label: VI.difficulty.medium },
                            { value: 'hard', label: VI.difficulty.hard },
                          ]}
                        />
                      </div>
                    )}

                    {variant === 'mystery' && (
                      <div className="pt-0.5">
                        <M3Switch
                          checked={revealCapturedHidden}
                          onChange={setRevealCapturedHidden}
                          label={VI.controls.revealCapturedHidden}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Thống kê xác suất quân úp */}
                <HiddenPoolTracker
                  state={displayedState}
                  viewerColor={playMode === 'ai' ? 'red' : undefined}
                />

                {/* Biên bản nước đi tương tác (bấm xem lại từng nước) */}
                <MoveHistory
                  moves={moves}
                  viewingStep={viewingStep}
                  onSelectStep={(step) => {
                    setViewingStep(step);
                    setSelectedSquare(null);
                    playSound('select', soundEnabled);
                  }}
                />
              </aside>

              {/* === PANE 3: TRỢ LÝ AI CLAUDE === */}
              <aside
                aria-label="Trợ lý AI Cờ Tướng Úp"
                className={`min-h-0 min-w-0 flex-1 flex-col rounded-[28px] ${
                  pulsedPane === 'assistant' ? 'animate-pane-pulse' : ''
                } ${mobileDestination === 'assistant' ? 'flex' : 'hidden'} ${
                  supportingTab === 'assistant' ? 'm3-expanded:flex' : 'm3-expanded:hidden'
                } m3-xlarge:flex`}
              >
                <ChatPanel
                  redactedFen={redactedFen}
                  moveHistoryUcci={moveHistoryUcci}
                  ranked={false}
                  fullHeight
                  focusSignal={chatFocusSignal}
                />
              </aside>
            </div>
          )}
        </main>
      </div>

      {/* Modal chọn giao diện 4 ảnh mẫu */}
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
