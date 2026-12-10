import {
  ChatRequestSchema,
  createAnthropicStreamClient,
  streamChatCompletion,
  type ClaudeStreamClient,
} from './claude-service';
import { buildLocalAssistantReply } from './local-fallback';
import { defaultChatRateLimiter, type SlidingWindowRateLimiter } from './rate-limit';
import { VI } from '@/i18n/vi';

export interface ChatRouteDeps {
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly getClient?: () => ClaudeStreamClient | null;
}

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip') ?? 'local';
}

function encodeSseEvent(data: unknown): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(data)}\n\n`);
}

export async function handleChatPost(
  request: Request,
  deps?: ChatRouteDeps,
): Promise<Response> {
  const rateLimiter = deps?.rateLimiter ?? defaultChatRateLimiter;
  const ip = extractClientIp(request);
  const limit = rateLimiter.check(ip);

  if (!limit.allowed) {
    return Response.json(
      { error: VI.chat.rateLimitError },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(limit.retryAfterMs / 1000)),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Dữ liệu JSON không hợp lệ.' }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: 'Nội dung tin nhắn không hợp lệ (tối đa 1000 ký tự, tối đa 20 tin lịch sử).',
      },
      { status: 400 },
    );
  }

  const client =
    deps?.getClient !== undefined
      ? deps.getClient()
      : process.env.ANTHROPIC_API_KEY
        ? createAnthropicStreamClient(process.env.ANTHROPIC_API_KEY)
        : null;

  if (!client) {
    const localReply = buildLocalAssistantReply(parsed.data);
    const localStream = new ReadableStream<Uint8Array>({
      async start(controller) {
        if (localReply.toolUsed) {
          controller.enqueue(encodeSseEvent({ type: 'tool', name: localReply.toolUsed }));
        }
        // Tách thành từng cụm nhỏ để giao diện hiện chữ mượt kiểu streaming
        const words = localReply.text.match(/\S+\s*/g) ?? [localReply.text];
        const chunkSize = 4;
        for (let i = 0; i < words.length; i += chunkSize) {
          const slice = words.slice(i, i + chunkSize).join('');
          controller.enqueue(encodeSseEvent({ type: 'text', text: slice }));
        }
        controller.enqueue(
          encodeSseEvent({
            type: 'done',
            usage: {
              inputTokens: 0,
              outputTokens: 0,
              cacheReadInputTokens: 0,
              cacheCreationInputTokens: 0,
            },
          }),
        );
        controller.close();
      },
    });

    return new Response(localStream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  const payload = parsed.data;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of streamChatCompletion(payload, client)) {
          controller.enqueue(encodeSseEvent(chunk));
        }
      } catch {
        controller.enqueue(
          encodeSseEvent({ type: 'error', message: VI.chat.busyError }),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
