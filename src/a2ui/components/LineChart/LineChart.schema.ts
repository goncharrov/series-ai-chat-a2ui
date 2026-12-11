import { CommonSchemas } from '@a2ui/web_core/v1_0';
import { z } from 'zod';
import { describeRef } from '../../describeRef';

// Форма данных, которые лежат в dataModel по адресу из data["@path"].
export const ChartPointsSchema = z.array(z.object({ label: z.string(), value: z.number() })).min(1);

export type ChartPoint = z.infer<typeof ChartPointsSchema>[number];

export const LineChartApi = {
  name: 'LineChart',
  schema: z
    .object({
      title: CommonSchemas.DynamicString.describe(describeRef('DynamicString', 'Заголовок: что показано на графике.')),
      valueLabel: CommonSchemas.DynamicString.describe(
        describeRef('DynamicString', 'Название показателя, например «Средний рейтинг».')
      ),
      labelTitle: CommonSchemas.DynamicString.describe(
        describeRef('DynamicString', 'Что отложено по горизонтали, в единственном числе: «Сезон».')
      ),
      series: z
        .array(
          z
            .object({
              name: CommonSchemas.DynamicString.describe(describeRef('DynamicString', 'Название линии: имя сериала.')),
              data: CommonSchemas.DataBinding.describe(
                describeRef('DataBinding', 'Ссылка на массив точек {label, value} в данных. Сами числа сюда не писать.')
              ),
            })
            .strict()
        )
        .min(1)
        .max(3)
        .describe('Линии на одном графике, каждая своего цвета.'),
    })
    .strict()
    .describe('Линейный график: как показатель меняется по порядку. Несколько линий — для сравнения.'),
};
