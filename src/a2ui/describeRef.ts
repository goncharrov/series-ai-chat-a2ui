// Метка "REF:" обязательна: по ней A2UI узнаёт, что поле нужно
// заменить данными. Обычный .describe("текст") её стирает.
export const describeRef = (name: string, text: string) => `REF:#/$defs/${name}|${text}`;
