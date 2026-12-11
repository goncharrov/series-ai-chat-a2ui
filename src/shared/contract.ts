import type { AgentToRendererMessage } from '@a2ui/web_core/v1_0';
import { z } from 'zod';
import { isModelId } from './models';

export const CATALOG_ID = 'urn:series-a2ui:catalog:v1';

export type A2uiMessage = AgentToRendererMessage;

// Ответ сервера: поток событий SSE.
export type ChatEvent =
  | { type: 'status'; text: string }
  | { type: 'markdown'; delta: string }
  | { type: 'a2ui'; messages: A2uiMessage[] }
  | { type: 'error'; message: string }
  | { type: 'done' };

export const A2uiComponentSchema = z.object({ id: z.string().min(1), component: z.string().min(1) }).passthrough();

export type A2uiComponent = z.infer<typeof A2uiComponentSchema>;

// Запрос клиента: история диалога, последняя реплика — вопрос.
// components — интерфейс, который ассистент показал в этой реплике.
export const ChatRequestSchema = z.object({
  // Только модели из списка: другую сервер не вызовет.
  model: z.string().refine(isModelId),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(10_000),
        components: z.array(A2uiComponentSchema).max(200).optional(),
      })
    )
    .min(1)
    .max(20)
    .refine((messages) => messages.at(-1)?.role === 'user'),
});

export type ChatTurn = z.infer<typeof ChatRequestSchema>['messages'][number];
