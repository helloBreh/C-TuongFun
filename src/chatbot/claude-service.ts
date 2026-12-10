import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { parseFen, type GameState } from '@/engine';
import { VI } from '@/i18n/vi';
import { CHATBOT_SYSTEM_PROMPT } from './system-prompt';
import { CHATBOT_TOOLS, executeChatTool } from './tools';

export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_HISTORY_MESSAGES = 20;
export const MAX_TOOL_ROUNDS = 5;

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
});

export const ChatRequestSchema = z.object({
  messages: z.array(ChatMessageSchema).min(1).max(MAX_HISTORY_MESSAGES),
  fen: z.string().max(400).optional(),
  moveHistory: z.array(z.string().max(12)).max(400).optional(),
  ranked: z.boolean().optional(),
});

export type ChatRequestPayload = z.infer<typeof ChatRequestSchema>;

export interface ChatUsageSummary {
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cacheReadInputTokens: number;
  readonly cacheCreationInputTokens: number;
}

export type ChatStreamChunk =
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'tool'; readonly name: string }
  | { readonly type: 'error'; readonly message: string }
  | { readonly type: 'done'; readonly usage: ChatUsageSummary };

export interface ClaudeStreamClient {
  createMessageStream(
    params: Anthropic.Messages.MessageCreateParamsStreaming,
  ): Promise<AsyncIterable<Anthropic.Messages.RawMessageStreamEvent>>;
}

export function createAnthropicStreamClient(apiKey: string): ClaudeStreamClient {
  const sdk = new Anthropic({ apiKey, maxRetries: 2 });
  return {
    async createMessageStream(params) {
      return sdk.messages.create(params);
    },
  };
}

interface AccumulatedToolUse {
  readonly id: string;
  readonly name: string;
  inputJson: string;
}

/**
 * Kiểm tra FEN từ client một cách an toàn; FEN lỗi -> bỏ qua phần ván cờ (không tin client mù quáng).
 */
export function resolveSafeGameState(fen?: string): GameState | null {
  if (!fen) return null;
  const parsed = parseFen(fen);
  return parsed.ok ? parsed.state : null;
}

/**
 * Gọi Claude với streaming + vòng lặp tool_use tối đa 5 lượt, prompt caching và xử lý stop_reason.
 */
export async function* streamChatCompletion(
  payload: ChatRequestPayload,
  client: ClaudeStreamClient,
  options?: { readonly model?: string },
): AsyncGenerator<ChatStreamChunk> {
  const model = options?.model ?? process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-5';
  const gameState = resolveSafeGameState(payload.fen);
  const ranked = payload.ranked ?? false;

  const conversation: Anthropic.Messages.MessageParam[] = payload.messages
    .slice(-MAX_HISTORY_MESSAGES)
    .map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalCacheReadTokens = 0;
  let totalCacheCreateTokens = 0;

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
      const stream = await client.createMessageStream({
        model,
        max_tokens: 4096,
        stream: true,
        system: [
          {
            type: 'text',
            text: CHATBOT_SYSTEM_PROMPT,
            cache_control: { type: 'ephemeral' },
          },
        ],
        tools: CHATBOT_TOOLS,
        messages: conversation,
      });

      const assistantBlocks: Anthropic.Messages.ContentBlockParam[] = [];
      const activeToolBlocks = new Map<number, AccumulatedToolUse>();
      let currentTextBuffer = '';
      let stopReason: string | null = null;

      for await (const event of stream) {
        if (event.type === 'message_start') {
          const usage = event.message.usage;
          totalInputTokens += usage.input_tokens ?? 0;
          totalCacheReadTokens += usage.cache_read_input_tokens ?? 0;
          totalCacheCreateTokens += usage.cache_creation_input_tokens ?? 0;
        } else if (event.type === 'content_block_start') {
          if (event.content_block.type === 'tool_use') {
            activeToolBlocks.set(event.index, {
              id: event.content_block.id,
              name: event.content_block.name,
              inputJson: '',
            });
          } else if (event.content_block.type === 'text') {
            currentTextBuffer = event.content_block.text ?? '';
            if (currentTextBuffer) {
              yield { type: 'text', text: currentTextBuffer };
            }
          }
        } else if (event.type === 'content_block_delta') {
          if (event.delta.type === 'text_delta') {
            currentTextBuffer += event.delta.text;
            yield { type: 'text', text: event.delta.text };
          } else if (event.delta.type === 'input_json_delta') {
            const toolBlock = activeToolBlocks.get(event.index);
            if (toolBlock) {
              toolBlock.inputJson += event.delta.partial_json;
            }
          }
        } else if (event.type === 'content_block_stop') {
          const toolBlock = activeToolBlocks.get(event.index);
          if (toolBlock) {
            let parsedInput: unknown = {};
            if (toolBlock.inputJson.trim()) {
              try {
                parsedInput = JSON.parse(toolBlock.inputJson) as unknown;
              } catch {
                parsedInput = {};
              }
            }
            assistantBlocks.push({
              type: 'tool_use',
              id: toolBlock.id,
              name: toolBlock.name,
              input: parsedInput,
            });
          } else if (currentTextBuffer) {
            assistantBlocks.push({
              type: 'text',
              text: currentTextBuffer,
            });
            currentTextBuffer = '';
          }
        } else if (event.type === 'message_delta') {
          stopReason = event.delta.stop_reason ?? null;
          totalOutputTokens += event.usage.output_tokens ?? 0;
        }
      }

      if (stopReason === 'refusal') {
        yield { type: 'text', text: VI.chat.refusalMessage };
        break;
      }

      if (stopReason === 'max_tokens') {
        yield { type: 'text', text: VI.chat.truncatedSuffix };
        break;
      }

      const toolCalls = assistantBlocks.filter(
        (b): b is Anthropic.Messages.ToolUseBlockParam => b.type === 'tool_use',
      );

      if (stopReason === 'tool_use' && toolCalls.length > 0 && round < MAX_TOOL_ROUNDS - 1) {
        conversation.push({
          role: 'assistant',
          content: assistantBlocks,
        });

        const toolResults: Anthropic.Messages.ToolResultBlockParam[] = [];
        for (const call of toolCalls) {
          yield { type: 'tool', name: call.name };
          const result = executeChatTool(call.name, call.input, {
            state: gameState,
            ranked,
          });
          toolResults.push({
            type: 'tool_result',
            tool_use_id: call.id,
            content: JSON.stringify(result),
          });
        }

        conversation.push({
          role: 'user',
          content: toolResults,
        });
        continue;
      }

      break;
    }

    yield {
      type: 'done',
      usage: {
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        cacheReadInputTokens: totalCacheReadTokens,
        cacheCreationInputTokens: totalCacheCreateTokens,
      },
    };
  } catch {
    yield {
      type: 'error',
      message: VI.chat.busyError,
    };
  }
}
