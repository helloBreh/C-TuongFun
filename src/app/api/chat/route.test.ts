import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import {
  SlidingWindowRateLimiter,
  handleChatPost,
  type ClaudeStreamClient,
} from '@/chatbot';

type StreamEvent = Anthropic.Messages.RawMessageStreamEvent;

function makeRequest(body: unknown, ip = '192.168.1.10'): Request {
  return new Request('http://127.0.0.1:3000/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  });
}

describe('POST /api/chat route handler', () => {
  it('chặn quá 10 yêu cầu/phút với mã 429', async () => {
    const limiter = new SlidingWindowRateLimiter(2, 60_000);
    const getClient = () => null;

    const r1 = await handleChatPost(
      makeRequest({ messages: [{ role: 'user', content: 'Chào bạn' }] }),
      { rateLimiter: limiter, getClient },
    );
    const r2 = await handleChatPost(
      makeRequest({ messages: [{ role: 'user', content: 'Luật cờ úp?' }] }),
      { rateLimiter: limiter, getClient },
    );
    const r3 = await handleChatPost(
      makeRequest({ messages: [{ role: 'user', content: 'Spam' }] }),
      { rateLimiter: limiter, getClient },
    );

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
  });

  it('trả 400 nếu tin nhắn vượt 1000 ký tự hoặc rỗng', async () => {
    const limiter = new SlidingWindowRateLimiter(10, 60_000);
    const res = await handleChatPost(
      makeRequest({ messages: [{ role: 'user', content: 'a'.repeat(1001) }] }),
      { rateLimiter: limiter, getClient: () => null },
    );
    expect(res.status).toBe(400);
  });

  it('tự động dùng trợ lý cục bộ thông minh kèm ghi chú ANTHROPIC_API_KEY khi chưa có key', async () => {
    const limiter = new SlidingWindowRateLimiter(10, 60_000);
    const res = await handleChatPost(
      makeRequest({ messages: [{ role: 'user', content: 'Luật Cờ Tướng Úp khác gì Cờ Thường?' }] }),
      { rateLimiter: limiter, getClient: () => null },
    );

    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('ANTHROPIC_API_KEY');
    expect(text).toContain('15 quân');
  });

  it('stream SSE chuẩn xác từ mock Claude client', async () => {
    const limiter = new SlidingWindowRateLimiter(10, 60_000);
    const mockClient: ClaudeStreamClient = {
      async createMessageStream() {
        return {
          async *[Symbol.asyncIterator]() {
            yield {
              type: 'message_start',
              message: {
                id: 'm1',
                type: 'message',
                role: 'assistant',
                content: [],
                model: 'claude-sonnet-4-5',
                stop_reason: null,
                stop_sequence: null,
                usage: {
                  input_tokens: 50,
                  output_tokens: 0,
                  cache_creation_input_tokens: 0,
                  cache_read_input_tokens: 40,
                },
              },
            } as StreamEvent;
            yield {
              type: 'content_block_start',
              index: 0,
              content_block: { type: 'text', text: '', citations: null },
            } as StreamEvent;
            yield {
              type: 'content_block_delta',
              index: 0,
              delta: { type: 'text_delta', text: 'Quân Sĩ sau khi lật được ra khỏi cung!' },
            } as StreamEvent;
            yield { type: 'content_block_stop', index: 0 } as StreamEvent;
            yield {
              type: 'message_delta',
              delta: { stop_reason: 'end_turn', stop_sequence: null },
              usage: { output_tokens: 12 },
            } as StreamEvent;
          },
        };
      },
    };

    const res = await handleChatPost(
      makeRequest({ messages: [{ role: 'user', content: 'Sĩ đi sao?' }] }),
      { rateLimiter: limiter, getClient: () => mockClient },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const body = await res.text();
    expect(body).toContain('Quân Sĩ sau khi lật được ra khỏi cung!');
    expect(body).toContain('"type":"done"');
  });
});
