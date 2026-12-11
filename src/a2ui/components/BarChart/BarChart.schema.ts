import { CommonSchemas } from '@a2ui/web_core/v1_0';
import { z } from 'zod';
import { describeRef } from '../../describeRef';

export const BarChartApi = {
  name: 'BarChart',
  schema: z
    .object({
      title: CommonSchemas.DynamicString.describe(describeRef('DynamicString', 'Заголовок: что показано на графике.')),
      valueLabel: CommonSchemas.DynamicString.describe(
        describeRef('DynamicString', 'Название показателя, например «Число серий».')
      ),
      bars: z
        .array(
          z
            .object({
              label: CommonSchemas.DynamicString.describe(describeRef('DynamicString', 'Подпись столбца.')),
              value: CommonSchemas.DataBinding.describe(
                describeRef('DataBinding', 'Ссылка на одно число. Само число сюда не писать.')
              ),
            })
            .strict()
        )
        .min(2)
        .max(15),
    })
    .strict()
    .describe('Столбцы: сравнение одного показателя у разных сериалов или сезонов.'),
};
