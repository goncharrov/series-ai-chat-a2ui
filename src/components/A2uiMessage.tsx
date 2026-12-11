'use client';

import { useMemo } from 'react';
import { A2uiSurface, MarkdownComponentContext } from '@a2ui/react';
import { MessageProcessor, STRICT_VALIDATION } from '@a2ui/web_core';
import { seriesCatalog } from '@/a2ui/catalog';
import type { A2uiMessage } from '@/shared/contract';
import { MarkdownMessage } from './MarkdownMessage';

function buildSurfaces(messages: A2uiMessage[]) {
  try {
    const processor = new MessageProcessor([seriesCatalog], undefined, {
      validationConfig: STRICT_VALIDATION,
    });
    processor.processMessages(messages);
    return {
      surfaces: Array.from(processor.model.surfacesMap.values()),
      error: null,
    };
  } catch (error) {
    return {
      surfaces: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export default function A2uiMessageView({ messages }: { messages: A2uiMessage[] }) {
  const { surfaces, error } = useMemo(() => buildSurfaces(messages), [messages]);

  if (error) {
    return <p className="error">Не удалось показать карточку: {error}</p>;
  }

  return (
    <MarkdownComponentContext.Provider value={MarkdownMessage}>
      {surfaces.map((surface) => (
        <A2uiSurface key={surface.id} surface={surface} />
      ))}
    </MarkdownComponentContext.Provider>
  );
}
