import { CommonSchemas } from '@a2ui/web_core/v1_0';
import { z } from 'zod';
import { describeRef } from '../../describeRef';

export const StatCardApi = {
  name: 'StatCard',
  schema: z
    .object({
      label: CommonSchemas.DynamicString.describe(describeRef('DynamicString', 'Подпись, например «Сезонов».')),
      value: CommonSchemas.DynamicString.describe(
        describeRef(
          'DynamicString',
          'Ссылка на число или строку в данных. Если в данных значения нет — короткая строка.'
        )
      ),
    })
    .strict()
    .describe('Один крупный показатель. Несколько StatCard ставь в Row.'),
};
