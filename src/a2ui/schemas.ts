import { z } from 'zod';
import { CommonSchemas } from '@a2ui/web_core/v1_0';

// Форма данных, которые лежат в dataModel по адресу из data["@path"].
export const ChartPointsSchema = z.array(z.object({ label: z.string(), value: z.number() })).min(1);

export type ChartPoint = z.infer<typeof ChartPointsSchema>[number];

// Метка "REF:" обязательна: по ней A2UI узнаёт, что поле нужно
// заменить данными. Обычный .describe("текст") её стирает.
const describeRef = (name: string, text: string) => `REF:#/$defs/${name}|${text}`;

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

// Данные о сериале, которые инструменты кладут по адресу cardPath.
export const ShowSchema = z.object({
  name: z.string(),
  year: z.number().nullable(),
  rating: z.number().nullable(),
  genres: z.array(z.string()),
  image: z.string().nullable(),
  url: z.string(),
});

export type ShowData = z.infer<typeof ShowSchema>;

export const ShowCardApi = {
  name: 'ShowCard',
  schema: z
    .object({
      show: CommonSchemas.DataBinding.describe(
        describeRef('DataBinding', 'Ссылка на сериал: cardPath. Постер, рейтинг и жанры подставятся сами.')
      ),
      note: CommonSchemas.DynamicString.describe(
        describeRef('DynamicString', 'О чём сериал: одно-два предложения на языке пользователя.')
      ),
    })
    .strict()
    .describe('Карточка сериала с постером, рейтингом и жанрами.'),
};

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

export const BASIC_COMPONENTS = ['Text', 'Row', 'Column', 'Card', 'Divider'];

export const CUSTOM_APIS = [LineChartApi, BarChartApi, ShowCardApi, StatCardApi];

// Какие данные должны лежать по "@path" в конкретном поле компонента.
export const DATA_SCHEMAS: Record<string, z.ZodTypeAny | undefined> = {
  'LineChart.series.data': ChartPointsSchema,
  'BarChart.bars.value': z.number(),
  'ShowCard.show': ShowSchema,
};
