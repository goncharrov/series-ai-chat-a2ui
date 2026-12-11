import type { ChatEvent, ChatTurn } from '@shared/contract';
import type { AssistantMessage, ChatMessage, Part } from './Chat.types';

// Предел для content из ChatRequestSchema: реплику длиннее сервер отклонит.
const MAX_CONTENT_LENGTH = 10_000;

function applyEvent(message: AssistantMessage, event: ChatEvent): AssistantMessage {
  const { parts } = message;

  switch (event.type) {
    case 'status':
      return { ...message, status: event.text };
    case 'markdown': {
      const last = parts.at(-1);
      const nextParts: Part[] =
        last?.type === 'markdown'
          ? [...parts.slice(0, -1), { type: 'markdown', text: last.text + event.delta }]
          : [...parts, { type: 'markdown', text: event.delta }];
      return { ...message, status: null, parts: nextParts };
    }
    case 'a2ui':
      return {
        ...message,
        status: null,
        parts: [...parts, { type: 'a2ui', messages: event.messages }],
      };
    case 'error':
      return {
        ...message,
        status: null,
        parts: [...parts, { type: 'error', message: event.message }],
      };
    case 'done':
      return { ...message, status: null };
  }
}

export function applyToLast(messages: ChatMessage[], event: ChatEvent): ChatMessage[] {
  const last = messages.at(-1);
  if (last?.role !== 'assistant') return messages;
  return [...messages.slice(0, -1), applyEvent(last, event)];
}

export function toTurns(messages: ChatMessage[]): ChatTurn[] {
  return messages
    .map((message): ChatTurn => {
      if (message.role === 'user') {
        return { role: 'user', content: message.text };
      }

      const texts: string[] = [];
      let components: ChatTurn['components'];
      for (const part of message.parts) {
        if (part.type === 'markdown') texts.push(part.text);
        if (part.type === 'a2ui') {
          for (const item of part.messages) {
            if ('createSurface' in item) {
              components = item.createSurface.components;
            }
          }
        }
      }
      return {
        role: 'assistant',
        content: texts.join('\n\n').trim().slice(0, MAX_CONTENT_LENGTH),
        components,
      };
    })
    .filter((turn) => turn.content !== '' || turn.components)
    .slice(-20);
}
