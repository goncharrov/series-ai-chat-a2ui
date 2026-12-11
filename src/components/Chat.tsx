'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { A2uiMessage, ChatEvent, ChatTurn } from '@/shared/contract';
import { MarkdownMessage } from './MarkdownMessage';
import { streamChat } from './streamChat';

const A2uiMessageView = dynamic(() => import('./A2uiMessage'), {
  ssr: false,
  loading: () => <p className="status">Загружаю карточку…</p>,
});

type Part =
  { type: 'markdown'; text: string } | { type: 'a2ui'; messages: A2uiMessage[] } | { type: 'error'; message: string };

type ChatMessage = { role: 'user'; text: string } | { role: 'assistant'; parts: Part[]; status: string | null };

type AssistantMessage = Extract<ChatMessage, { role: 'assistant' }>;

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

function applyToLast(messages: ChatMessage[], event: ChatEvent): ChatMessage[] {
  const last = messages.at(-1);
  if (last?.role !== 'assistant') return messages;
  return [...messages.slice(0, -1), applyEvent(last, event)];
}

function toTurns(messages: ChatMessage[]): ChatTurn[] {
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
        content: texts.join('\n\n').trim(),
        components,
      };
    })
    .filter((turn) => turn.content !== '' || turn.components)
    .slice(-20);
}

export function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question || busy) return;

    const history: ChatMessage[] = [...messages, { role: 'user', text: question }];

    setInput('');
    setBusy(true);
    setMessages([...history, { role: 'assistant', parts: [], status: null }]);

    try {
      for await (const chatEvent of streamChat(toTurns(history))) {
        setMessages((prev) => applyToLast(prev, chatEvent));
      }
    } catch {
      setMessages((prev) =>
        applyToLast(prev, {
          type: 'error',
          message: 'Связь с сервером прервалась. Попробуйте ещё раз.',
        })
      );
    }

    setBusy(false);
  }

  return (
    <main className="chat">
      <h1>Ассистент по сериалам</h1>

      <div className="messages" aria-live="polite">
        {messages.length === 0 && (
          <p className="status">
            Например: «Сколько сезонов в „Тьме“?» или «Посоветуй 5 детективов с рейтингом выше 8».
          </p>
        )}
        {messages.map((message, index) =>
          message.role === 'user' ? (
            <div key={index} className="message user">
              {message.text}
            </div>
          ) : (
            <div key={index} className="message assistant">
              {message.parts.map((part, partIndex) => {
                switch (part.type) {
                  case 'markdown':
                    return <MarkdownMessage key={partIndex} markdown={part.text} />;
                  case 'a2ui':
                    return <A2uiMessageView key={partIndex} messages={part.messages} />;
                  case 'error':
                    return (
                      <p key={partIndex} className="error">
                        {part.message}
                      </p>
                    );
                }
              })}
              {message.status && <p className="status">{message.status}</p>}
            </div>
          )
        )}
        <div ref={endRef} />
      </div>

      <form className="composer" onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Спросите о сериале"
          maxLength={4000}
          aria-label="Сообщение"
        />
        <button type="submit" disabled={busy || !input.trim()}>
          Отправить
        </button>
      </form>

      <p className="attribution">
        Данные:{' '}
        <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">
          TVmaze
        </a>
        , лицензия{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
          CC BY-SA
        </a>
      </p>
    </main>
  );
}
