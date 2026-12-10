'use client';

import React, { useEffect, useRef, useState } from 'react';
import { VI } from '@/i18n/vi';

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
}

const TOOL_LABELS_VI: Readonly<Record<string, string>> = {
  get_board_state: 'Đang đọc thế cờ…',
  check_move: 'Đang kiểm tra luật nước đi…',
  list_legal_moves: 'Đang tìm nước hợp lệ…',
  suggest_moves: 'Đang tính nước gợi ý…',
};

export function ChatPanel({
  redactedFen,
  moveHistoryUcci,
  ranked = false,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    { id: 'welcome', role: 'assistant', content: VI.chat.welcome },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const panelBody = (
    <div
      className="flex h-full flex-col rounded-lg border border-border bg-surface-alt shadow-panel"
      data-testid="chat-panel"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h3 className="text-sm font-bold text-on-surface">{VI.chat.title}</h3>
          <p className="text-[11px] text-muted">{VI.chat.subtitle}</p>
        </div>
        {mobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md bg-surface px-2.5 py-1 text-xs font-medium text-on-surface lg:hidden"
          >
            {VI.themes.close}
          </button>
        )}
      </div>

      {/* Tin nhắn */}
      <div
        className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3 text-sm"
        style={{ maxHeight: '320px', minHeight: '220px' }}
        data-testid="chat-messages"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] whitespace-pre-wrap rounded-lg px-3 py-2 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-secondary text-on-secondary'
                  : 'border border-border bg-surface text-on-surface'
              }`}
            >
              {msg.content || (isStreaming ? VI.chat.thinking : '')}
            </div>
          </div>
        ))}

        {isStreaming && activeTool && (
          <div className="text-[11px] italic text-accent">
            {TOOL_LABELS_VI[activeTool] ?? VI.chat.thinking}
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Gợi ý hỏi nhanh */}
      <div className="flex flex-wrap gap-1.5 border-t border-border/60 px-3 py-2">
        {VI.chat.quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isStreaming}
            onClick={() => void sendMessage(prompt)}
            className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] text-muted transition hover:border-accent hover:text-on-surface disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Ô nhập liệu */}
      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-border p-3">
        <input
          type="text"
          value={input}
          maxLength={1000}
          disabled={isStreaming}
          onChange={(e) => setInput(e.target.value)}
          placeholder={VI.chat.placeholder}
          aria-label={VI.chat.placeholder}
          data-testid="chat-input"
          className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-xs text-on-surface placeholder:text-muted focus:border-accent focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          data-testid="chat-send-btn"
          className="rounded-md bg-secondary px-3.5 py-2 text-xs font-semibold text-on-secondary transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isStreaming ? VI.chat.thinking : VI.chat.send}
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* Desktop: panel cố định cột phải */}
      <div className="hidden lg:block">{panelBody}</div>

      {/* Mobile: nút tròn nổi góc dưới phải theo DESIGN.md */}
      <div className="lg:hidden">
        {!mobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            data-testid="mobile-chat-fab"
            className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-secondary px-4 py-3 text-xs font-semibold text-on-secondary shadow-lg ring-1 ring-border transition hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d="M4 4h16v12H7.5L4 19.5V4zm3 4v2h10V8H7zm0 4v2h7v-2H7z" />
            </svg>
            {VI.chat.openButton}
          </button>
        )}

        {mobileOpen && (
          <div className="fixed inset-x-3 bottom-3 z-50 max-h-[80vh]">
            {panelBody}
          </div>
        )}
      </div>
    </>
  );
}
