import type { ChatEvent, ChatTurn } from '@shared/contract';
import type { ModelId } from '@shared/models';

export async function* streamChat(messages: ChatTurn[], model: ModelId): AsyncGenerator<ChatEvent> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, model }),
  });

  // Сессия закончилась или доступ отключён: страница сама перейдёт на вход.
  if (response.status === 401) {
    window.location.reload();
    return;
  }

  // Дневной лимит: текст для пользователя присылает сервер.
  if (response.status === 429) {
    const { error }: { error: string } = await response.json();
    yield { type: 'error', message: error };
    return;
  }

  if (!response.ok || !response.body) {
    throw new Error(`Сервер ответил HTTP ${response.status}`);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    // Сервер всегда завершает ответ событием done. Без него соединение оборвалось.
    if (done) throw new Error('Ответ сервера оборвался');

    // Событие может прийти по частям: последний кусок ждёт продолжения.
    buffer += value;
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';

    for (const block of blocks) {
      const event = JSON.parse(block.slice('data: '.length)) as ChatEvent;
      yield event;
      if (event.type === 'done') return;
    }
  }
}
