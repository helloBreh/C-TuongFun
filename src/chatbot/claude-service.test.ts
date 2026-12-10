import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { VI } from '@/i18n/vi';
import {
  resolveSafeGameState,
  streamChatCompletion,
  type ChatStreamChunk,
  type ClaudeStreamClient,
} from './claude-service';

type StreamEvent = Anthropic.Messages.RawMessageStreamEvent;

function makeAsyncStream(events: StreamEvent[]): AsyncIterable<StreamEvent> {
  return {
    async *[Symbol.asyncIterator]() {
      for (const e of events) {
        yield e;
      }
    },
  };
}

function makeMessageStart(inputTokens = 100, cacheRead = 80): StreamEvent {
  return {
    type: 'message_start',
    message: {
      id: 'msg_test',
      type: 'message',
      role: 'assistant',
      content: [],
      model: 'claude-sonnet-4-5',
      stop_reason: null,
      stop_sequence: null,
      usage: {
        input_tokens: inputTokens,
        output_tokens: 0,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: cacheRead,
      },
    },
  } as StreamEvent;
}

describe('claude-service (mocked Claude API)', () => {
  it('thực thi vòng lặp tool_use (check_move) rồi stream câu trả lời văn bản', async () => {
    let callCount = 0;
    const mockClient: ClaudeStreamClient = {
      async createMessageStream() {
        callCount += 1;
        if (callCount === 1) {
          return makeAsyncStream([
            makeMessageStart(120, 100),
            {
              type: 'content_block_start',
              index: 0,
              content_block: {
                type: 'tool_use',
                id: 'tool_1',
                name: 'check_move',
                input: {},
              },
            },
            {
              type: 'content_block_delta',
              index: 0,
              delta: {
                type: 'input_json_delta',
                partial_json: '{"move":"e4d6"}',
              },
            },
            { type: 'content_block_stop', index: 0 },
            {
              type: 'message_delta',
              delta: { stop_reason: 'tool_use', stop_sequence: null },
              usage: { output_tokens: 20 },
            },
          ] as StreamEvent[]);
        }

        return makeAsyncStream([
          makeMessageStart(180, 100),
          {
            type: 'content_block_start',
            index: 0,
            content_block: { type: 'text', text: '', citations: null },
          },
          {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'text_delta', text: 'Nước e4d6 bị cản chân Mã!' },
          },
          { type: 'content_block_stop', index: 0 },
          {
            type: 'message_delta',
            delta: { stop_reason: 'end_turn', stop_sequence: null },
            usage: { output_tokens: 15 },
          },
        ] as StreamEvent[]);
      },
    };

    const chunks: ChatStreamChunk[] = [];
    for await (const c of streamChatCompletion(
      {
        messages: [{ role: 'user', content: 'Sao tôi không đi Mã e4d6 được?' }],
        fen: '4k4/9/9/9/4P4/4N4/9/9/9/3K5 w - - 0 1',
      },
      mockClient,
    )) {
      chunks.push(c);
    }

    expect(callCount).toBe(2);
    expect(chunks.some((c) => c.type === 'tool' && c.name === 'check_move')).toBe(true);
    expect(
      chunks.some((c) => c.type === 'text' && c.text.includes('cản chân Mã')),
    ).toBe(true);
    const done = chunks.find((c) => c.type === 'done');
    expect(done?.type).toBe('done');
    if (done?.type === 'done') {
      expect(done.usage.cacheReadInputTokens).toBe(200);
    }
  });

  it('xử lý stop_reason refusal và max_tokens đúng đặc tả', async () => {
    const refusalClient: ClaudeStreamClient = {
      async createMessageStream() {
        return makeAsyncStream([
          makeMessageStart(),
          {
            type: 'message_delta',
            delta: { stop_reason: 'refusal' as unknown as 'end_turn', stop_sequence: null },
            usage: { output_tokens: 5 },
          },
        ] as StreamEvent[]);
      },
    };

    const refusalChunks: ChatStreamChunk[] = [];
    for await (const c of streamChatCompletion(
      { messages: [{ role: 'user', content: 'Hỏi ngoài lề' }] },
      refusalClient,
    )) {
      refusalChunks.push(c);
    }
    expect(
      refusalChunks.some((c) => c.type === 'text' && c.text === VI.chat.refusalMessage),
    ).toBe(true);

    const maxTokenClient: ClaudeStreamClient = {
      async createMessageStream() {
        return makeAsyncStream([
          makeMessageStart(),
          {
            type: 'content_block_start',
            index: 0,
            content_block: { type: 'text', text: '', citations: null },
          },
          {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'text_delta', text: 'Nội dung dài' },
          },
          { type: 'content_block_stop', index: 0 },
          {
            type: 'message_delta',
            delta: { stop_reason: 'max_tokens', stop_sequence: null },
            usage: { output_tokens: 4096 },
          },
        ] as StreamEvent[]);
      },
    };

    const truncated: ChatStreamChunk[] = [];
    for await (const c of streamChatCompletion(
      { messages: [{ role: 'user', content: 'Giải thích dài' }] },
      maxTokenClient,
    )) {
      truncated.push(c);
    }
    expect(
      truncated.some((c) => c.type === 'text' && c.text === VI.chat.truncatedSuffix),
    ).toBe(true);
  });

  it('resolveSafeGameState bỏ qua FEN lỗi thay vì crash', () => {
    expect(resolveSafeGameState('not-a-valid-fen')).toBeNull();
    expect(resolveSafeGameState(undefined)).toBeNull();
  });
});
