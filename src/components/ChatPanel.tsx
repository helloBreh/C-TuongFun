'use client';

import React, { useEffect, useRef, useState } from 'react';
import { VI } from '@/i18n/vi';
import { AppIcon, ExpressiveLoader, ScallopedCookieBadge } from './ExpressiveShapes';

interface ChatMessageItem {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface ChatPanelProps {
  /** FEN đã ẩn mặt quân úp gửi kèm để trợ lý phân tích công bằng */
  readonly redactedFen: string;
  readonly moveHistoryUcci: readonly string[];
  readonly ranked?: boolean;
  /** Chế độ nhúng toàn chiều cao trong Supporting Pane hoặc Pane thứ 3 trên màn hình lớn */
  readonly fullHeight?: boolean;
  readonly onCloseSheet?: () => void;
}

const TOOL_LABELS_VI: Readonly<Record<string, string>> = {
  get_board_state: 'Đang đọc thế cờ…',
  check_move: 'Đang kiểm tra luật nước đi…',
  list_legal_moves: 'Đang tìm nước hợp lệ…',
  suggest_moves: 'Đang tính nước gợi ý…',
};

/**
 * Trợ lý AI Cờ Tướng Úp theo phong cách Material 3 Expressive:
 * - Bo góc Pane 28px chuẩn Google Large Screen
 * - Bong bóng tin nhắn hữu cơ (asymmetric expressive corners) + tonal containers
 * - Shape-morphing ExpressiveLoader khi đang gọi tool / stream SSE
 * - Ô nhập liệu dạng Floating Pill Composer
 */
export function ChatPanel({
  redactedFen,
  moveHistoryUcci,
  ranked = false,
  fullHeight = false,
  onCloseSheet,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    { id: 'welcome', role: 'assistant', content: VI.chat.welcome },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeTool, setActiveTool] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, activeTool]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isStreaming) return;

    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed.slice(0, 1000),
    };
    const botId = `a-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    setMessages([...nextHistory, { id: botId, role: 'assistant', content: '' }]);
    setInput('');
    setIsStreaming(true);
    setActiveTool(null);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .slice(-20)
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          fen: redactedFen,
          moveHistory: moveHistoryUcci,
          ranked,
        }),
      });

      if (!response.ok || !response.body) {
        let errorText: string = VI.chat.busyError;
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) errorText = data.error;
        } catch {
          // giữ nguyên thông báo mặc định
        }
        setMessages((prev) =>
          prev.map((m) => (m.id === botId ? { ...m, content: errorText } : m)),
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const chunkLine of lines) {
          const trimmedLine = chunkLine.trim();
          if (!trimmedLine.startsWith('data:')) continue;
          const jsonStr = trimmedLine.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const parsed = JSON.parse(jsonStr) as
              | { type: 'text'; text: string }
              | { type: 'tool'; name: string }
              | { type: 'error'; message: string }
              | { type: 'done' };

            if (parsed.type === 'text') {
              setActiveTool(null);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === botId ? { ...m, content: m.content + parsed.text } : m,
                ),
              );
            } else if (parsed.type === 'tool') {
              setActiveTool(parsed.name);
            } else if (parsed.type === 'error') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === botId
                    ? { ...m, content: m.content || parsed.message }
                    : m,
                ),
              );
            }
          } catch {
            // bỏ qua dòng SSE không hoàn chỉnh
          }
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId ? { ...m, content: VI.chat.busyError } : m,
        ),
      );
    } finally {
      setIsStreaming(false);
      setActiveTool(null);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[28px] bg-surface-container ${
        fullHeight ? 'h-full' : ''
      }`}
      data-testid="chat-panel"
    >
      {/* Tiêu đề Trợ lý AI với Scalloped Cookie Emblem */}
      <div className="flex items-center justify-between gap-3 bg-surface-container-high/70 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <ScallopedCookieBadge
            className="h-9 w-9 shrink-0"
            fillClass="fill-tertiary-container"
          >
            <AppIcon name="hint" className="h-4 w-4 text-on-tertiary-container" />
          </ScallopedCookieBadge>
          <div>
            <h3 className="font-display text-sm font-bold text-on-surface">
              {VI.chat.title}
            </h3>
            <p className="text-[11px] text-muted">{VI.chat.subtitle}</p>
          </div>
        </div>

        {onCloseSheet && (
          <button
            type="button"
            onClick={onCloseSheet}
            aria-label={VI.themes.close}
            className="m3-press-morph flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant hover:text-on-surface"
          >
            <AppIcon name="close" className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Luồng tin nhắn */}
      <div
        className={`m3-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3.5 ${
          fullHeight ? 'min-h-[260px]' : 'max-h-[340px] min-h-[220px]'
        }`}
        data-testid="chat-messages"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] whitespace-pre-wrap px-3.5 py-2.5 text-[13px] leading-relaxed ${
                msg.role === 'user'
                  ? 'rounded-[22px] rounded-br-[6px] bg-primary-container font-medium text-on-primary-container'
                  : 'rounded-[22px] rounded-bl-[6px] bg-surface-container-high text-on-surface'
              }`}
            >
              {msg.content ||
                (isStreaming ? (
                  <span className="inline-flex items-center gap-2 text-xs text-muted">
                    <ExpressiveLoader className="h-4 w-4" label={VI.chat.thinking} />
                    {VI.chat.thinking}
                  </span>
                ) : (
                  ''
                ))}
            </div>
          </div>
        ))}

        {isStreaming && activeTool && (
          <div className="inline-flex items-center gap-2 rounded-full bg-tertiary-container/80 px-3 py-1 text-[11px] font-semibold text-on-tertiary-container">
            <ExpressiveLoader className="h-3.5 w-3.5" label={VI.chat.thinking} />
            {TOOL_LABELS_VI[activeTool] ?? VI.chat.thinking}
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Chip gợi ý hỏi nhanh dạng pill */}
      <div className="flex flex-wrap gap-1.5 px-3.5 pb-2 pt-1">
        {VI.chat.quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isStreaming}
            onClick={() => void sendMessage(prompt)}
            className="m3-press-morph rounded-full bg-surface-container-high px-3 py-1.5 text-[11px] font-medium text-on-surface-variant hover:bg-secondary-container hover:text-on-secondary-container disabled:opacity-45"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* M3 Expressive Floating Pill Composer */}
      <form onSubmit={handleSubmit} className="p-3 pt-1.5">
        <div className="flex items-center gap-2 rounded-full bg-surface-container-lowest p-1.5 pl-4 ring-1 ring-outline-variant/60 focus-within:ring-2 focus-within:ring-primary">
          <input
            type="text"
            value={input}
            maxLength={1000}
            disabled={isStreaming}
            onChange={(e) => setInput(e.target.value)}
            placeholder={VI.chat.placeholder}
            aria-label={VI.chat.placeholder}
            data-testid="chat-input"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-xs text-on-surface placeholder:text-muted focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            data-testid="chat-send-btn"
            aria-label={isStreaming ? VI.chat.thinking : VI.chat.send}
            className="m3-press-morph flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-on-primary shadow-sm hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-tertiary disabled:cursor-not-allowed disabled:opacity-45"
          >
            <AppIcon name="send" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {isStreaming ? VI.chat.thinking : VI.chat.send}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
