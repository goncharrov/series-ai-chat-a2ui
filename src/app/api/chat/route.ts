import { checkAccess } from '@access/checkAccess';
import { runAgent } from '@agent/run';
import { ChatRequestSchema, type ChatEvent } from '@shared/contract';

export async function POST(request: Request) {
  const denied = await checkAccess();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const parsed = ChatRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: 'Неверный формат запроса' }, { status: 400 });
  }

  const abort = new AbortController();
  request.signal.addEventListener('abort', () => abort.abort());

  const encoder = new TextEncoder();
  const encode = (event: ChatEvent) => encoder.encode(`data: ${JSON.stringify(event)}\n\n`);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of runAgent(parsed.data.messages, parsed.data.model, abort.signal)) {
          controller.enqueue(encode(event));
        }
        controller.enqueue(encode({ type: 'done' }));
        controller.close();
      } catch (error) {
        if (abort.signal.aborted) return; // пользователь закрыл страницу
        console.error('[api/chat]', error);
        controller.enqueue(
          encode({
            type: 'error',
            message: 'Не удалось получить ответ. Попробуйте ещё раз.',
          })
        );
        controller.enqueue(encode({ type: 'done' }));
        controller.close();
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
    },
  });
}
