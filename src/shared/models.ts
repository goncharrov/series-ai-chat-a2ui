// Модели, доступные в чате. Первая выбрана по умолчанию.
// id — имя модели у провайдера, name — название в списке.
export const MODELS = [
  { id: 'qwen/qwen3.8-flash', name: 'QWEN 3.8 Flash' },
  { id: 'qwen/qwen3.7-plus', name: 'QWEN 3.7 Plus' },
] as const;

export type ModelId = (typeof MODELS)[number]['id'];

export const isModelId = (id: string): id is ModelId => MODELS.some((model) => model.id === id);
