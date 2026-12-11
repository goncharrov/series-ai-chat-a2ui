import type { ChatEvent, ChatTurn } from '@/shared/contract';

export async function* streamChat(messages: ChatTurn[]): AsyncGenerator<ChatEvent> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`Сервер ответил HTTP ${response.status}`);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) return;

    // Событие может прийти по частям: последний кусок ждёт продолжения.
    buffer += value;
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';

    for (const block of blocks) {
      yield JSON.parse(block.slice('data: '.length)) as ChatEvent;
    }
  }
}
