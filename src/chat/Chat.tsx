'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MODELS, type ModelId } from '@shared/models';
import type { ChatMessage } from './Chat.types';
import { applyToLast, toTurns } from './chatState';
import { MarkdownMessage } from './MarkdownMessage';
import { streamChat } from './streamChat';

const A2uiMessageView = dynamic(() => import('./A2uiMessage'), {
  ssr: false,
  loading: () => <p className="status">Загружаю карточку…</p>,
});

export function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState<ModelId>(MODELS[0].id);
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
      for await (const chatEvent of streamChat(toTurns(history), model)) {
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
        <div className="field">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Спросите о сериале"
            maxLength={4000}
            aria-label="Сообщение"
          />
          <select
            value={model}
            onChange={(event) => setModel(event.target.value as ModelId)}
            disabled={busy}
            aria-label="Модель"
          >
            {MODELS.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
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
