import type { A2uiMessage } from '@shared/contract';

export type Part =
  { type: 'markdown'; text: string } | { type: 'a2ui'; messages: A2uiMessage[] } | { type: 'error'; message: string };

export type ChatMessage = { role: 'user'; text: string } | { role: 'assistant'; parts: Part[]; status: string | null };

export type AssistantMessage = Extract<ChatMessage, { role: 'assistant' }>;
