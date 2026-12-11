import type { BaseMessage } from '@langchain/core/messages';
import { ToolMessage } from '@langchain/core/messages';
import { tool, type ToolRuntime } from '@langchain/core/tools';
import { z } from 'zod';
import { buildA2ui, type UiData } from '@/a2ui/validate';
import { A2uiComponentSchema } from '@/shared/contract';

export const RENDER_UI = 'render_ui';
const MAX_ATTEMPTS = 3; // первая попытка и два повтора

/** Данные для графиков, которые уже вернули инструменты. */
function collectUiData(messages: BaseMessage[]): UiData {
  const data: UiData = {};
  for (const message of messages) {
    if (ToolMessage.isInstance(message) && message.name !== RENDER_UI) {
      Object.assign(data, message.artifact);
    }
  }
  return data;
}

export const renderUi = tool(
  ({ components }, runtime: ToolRuntime<{ messages: BaseMessage[] }>) => [
    'Показано пользователю.',
    buildA2ui(components, collectUiData(runtime.state.messages)),
  ],
  {
    name: RENDER_UI,
    description: 'Показывает пользователю интерфейс: карточки, графики. Это финальный ответ.',
    schema: z.object({
      components: z
        .array(A2uiComponentSchema)
        .min(1)
        .max(200)
        .describe('Плоский список компонентов A2UI, корневой имеет id root.'),
    }),
    responseFormat: 'content_and_artifact',
  }
);

/** Осталась ли у модели попытка показать интерфейс. */
export function canRenderUi(messages: BaseMessage[]) {
  const failures = messages.filter(
    (message) => ToolMessage.isInstance(message) && message.name === RENDER_UI && message.status === 'error'
  );
  return failures.length < MAX_ATTEMPTS;
}

/** Это успешный результат render_ui: интерфейс показан. */
export function isUiShown(message: BaseMessage) {
  return ToolMessage.isInstance(message) && message.name === RENDER_UI && message.status !== 'error';
}
