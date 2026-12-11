import { AIMessage, AIMessageChunk, HumanMessage, ToolMessage, type BaseMessage } from '@langchain/core/messages';
import type { A2uiMessage, ChatEvent, ChatTurn } from '@shared/contract';
import type { ModelId } from '@shared/models';
import { getGraph } from './graph';
import { isUiShown, RENDER_UI } from './renderUi';
import { TOOL_STATUS } from './tools';

// Показанный интерфейс модель видит в истории как свой вызов render_ui.
function toMessages(turn: ChatTurn, index: number): BaseMessage[] {
  if (turn.role === 'user') return [new HumanMessage(turn.content)];
  if (!turn.components) return [new AIMessage(turn.content)];

  const id = `history_${index}`;
  return [
    new AIMessage({
      content: turn.content,
      tool_calls: [{ id, name: RENDER_UI, args: { components: turn.components } }],
    }),
    new ToolMessage({
      tool_call_id: id,
      name: RENDER_UI,
      content: 'Показано пользователю.',
    }),
  ];
}

export async function* runAgent(turns: ChatTurn[], model: ModelId, signal: AbortSignal): AsyncGenerator<ChatEvent> {
  yield { type: 'status', text: 'Думаю…' };

  const stream = await getGraph(model).stream(
    { messages: turns.flatMap(toMessages) },
    { streamMode: ['messages', 'updates'], recursionLimit: 20, signal }
  );

  let hasOutput = false;
  let startsNewMessage = false;

  for await (const [mode, payload] of stream) {
    if (mode === 'messages') {
      const [chunk] = payload;
      if (!AIMessageChunk.isInstance(chunk) || !chunk.text) continue;
      // Текст до и после вызова инструмента — разные абзацы.
      const separator = hasOutput && startsNewMessage ? '\n\n' : '';
      yield { type: 'markdown', delta: separator + chunk.text };
      hasOutput = true;
      startsNewMessage = false;
      continue;
    }

    const call = payload.agent?.messages?.at(-1);
    if (AIMessage.isInstance(call) && call.tool_calls?.length) {
      startsNewMessage = true;
      for (const { name, args } of call.tool_calls) {
        console.info('[agent]', name, JSON.stringify(args).slice(0, 500));
      }
      const { name } = call.tool_calls[0];
      yield { type: 'status', text: TOOL_STATUS[name] ?? 'Ищу данные…' };
    }

    const results = (payload.tools?.messages ?? []) as BaseMessage[];
    for (const result of results) {
      if (!ToolMessage.isInstance(result) || result.name !== RENDER_UI) continue;
      if (isUiShown(result)) {
        yield { type: 'a2ui', messages: result.artifact as A2uiMessage[] };
        hasOutput = true;
      } else {
        console.warn('[render_ui] отклонено:', result.content);
      }
    }
  }

  if (!hasOutput) {
    yield { type: 'error', message: 'Модель вернула пустой ответ.' };
  }
}
