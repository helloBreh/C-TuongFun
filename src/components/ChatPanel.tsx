'use client';

import React, { useEffect, useRef, useState } from 'react';
import { VI } from '@/i18n/vi';
import { AppIcon, ExpressiveLoader, ScallopedCookieBadge } from './ExpressiveShapes';
import { M3Button } from './M3Button';

interface ChatMessageItem {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface ChatPanelProps {
  readonly redactedFen: string;
  readonly moveHistoryUcci: readonly string[];
  readonly ranked?: boolean;
  readonly fullHeight?: boolean;
  readonly focusSignal?: number;
  readonly onCloseSheet?: () => void;
}

const TOOL_LABELS_VI: Readonly<Record<string, string>> = {
  get_board_state: 'Đang đọc thế cờ…',
  check_move: 'Đang kiểm tra luật nước đi…',
  list_legal_moves: 'Đang tìm nước hợp lệ…',
  suggest_moves: 'Đang tính nước gợi ý…',
};

/**
 * Bộ dựng định dạng Markdown nhẹ an toàn tuyệt đối (không dùng dangerouslySetInnerHTML):
 * Hỗ trợ **in đậm**, *in nghiêng*, `mã tọa độ`, danh sách gạch đầu dòng và đánh số.
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md bg-surface-container-highest px-1.5 py-0.5 font-mono text-[12px] font-semibold"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-muted">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderMessageContent(content: string): React.ReactNode {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tertiary" />
              <span className="min-w-0 flex-1">{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }
        const numberedMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numberedMatch?.[1] && numberedMatch[2]) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-tertiary">
                {numberedMatch[1]}
              </span>
              <span className="min-w-0 flex-1">
                {renderInlineMarkdown(numberedMatch[2])}
              </span>
            </div>
          );
        }
        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineMarkdown(line)}
          </p>
        );
      })}
    </div>
  );
}

export function ChatPanel({
  redactedFen,
  moveHistoryUcci,
  ranked = false,
  fullHeight = false,
  focusSignal = 0,
  onCloseSheet,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    { id: 'welcome', role: 'assistant', content: VI.chat.welcome },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeTool, setActiveTool] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, activeTool]);

  useEffect(() => {
    if (focusSignal > 0) {
      inputRef.current?.focus();
    }
  }, [focusSignal]);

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
          // giữ mặc định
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
            // bỏ qua mảnh SSE chưa hoàn chỉnh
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
      className={`flex min-h-0 flex-col overflow-hidden rounded-[28px] bg-surface-container ${
        fullHeight ? 'h-full flex-1' : ''
      }`}
      data-testid="chat-panel"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 bg-surface-container-high/75 px-4 py-3.5">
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
          <M3Button
            variant="surface"
            onClick={onCloseSheet}
            aria-label={VI.themes.close}
            className="h-9 w-9 rounded-full bg-surface-container-highest"
          >
            <AppIcon name="close" className="h-4 w-4" />
          </M3Button>
        )}
      </div>

      <div
        className={`m3-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3.5 ${
          fullHeight ? 'min-h-0' : 'max-h-[340px] min-h-[220px]'
        }`}
        data-testid="chat-messages"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex animate-expressive-pop ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[88%] px-3.5 py-2.5 text-[13px] ${
                msg.role === 'user'
                  ? 'rounded-[22px] rounded-br-[6px] bg-primary-container font-medium text-on-primary-container'
                  : 'rounded-[22px] rounded-bl-[6px] bg-surface-container-high text-on-surface'
              }`}
            >
              {msg.content ? (
                renderMessageContent(msg.content)
              ) : isStreaming ? (
                <span className="inline-flex items-center gap-2 text-xs text-muted">
                  <ExpressiveLoader className="h-4 w-4" label={VI.chat.thinking} />
                  {VI.chat.thinking}
                </span>
              ) : null}
            </div>
          </div>
        ))}

        {isStreaming && activeTool && (
          <div className="inline-flex animate-expressive-pop items-center gap-2 rounded-full bg-tertiary-container/80 px-3 py-1 text-[11px] font-semibold text-on-tertiary-container">
            <ExpressiveLoader className="h-3.5 w-3.5" label={VI.chat.thinking} />
            {TOOL_LABELS_VI[activeTool] ?? VI.chat.thinking}
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      <div className="flex shrink-0 flex-wrap gap-1.5 px-3.5 pb-2 pt-1">
        {VI.chat.quickPrompts.map((prompt) => (
          <M3Button
            key={prompt}
            variant="surface"
            disabled={isStreaming}
            onClick={() => void sendMessage(prompt)}
            className="rounded-full bg-surface-container-high px-3 py-1.5 text-[11px] font-medium text-on-surface-variant hover:!bg-secondary-container hover:!text-on-secondary-container"
          >
            {prompt}
          </M3Button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 p-3 pt-1.5">
        <div className="flex items-center gap-2 rounded-full bg-surface-container-lowest p-1.5 pl-4 ring-1 ring-outline-variant/60 transition-shadow duration-200 focus-within:ring-2 focus-within:ring-primary">
          <input
            ref={inputRef}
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
          <M3Button
            type="submit"
            variant="filled"
            disabled={isStreaming || !input.trim()}
            data-testid="chat-send-btn"
            aria-label={isStreaming ? VI.chat.thinking : VI.chat.send}
            className="h-9 shrink-0 gap-1.5 rounded-full px-3.5 text-xs font-bold"
          >
            <AppIcon name="send" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {isStreaming ? VI.chat.thinking : VI.chat.send}
            </span>
          </M3Button>
        </div>
      </form>
    </div>
  );
}
