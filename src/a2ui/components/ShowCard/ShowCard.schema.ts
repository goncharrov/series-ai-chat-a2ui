import { CommonSchemas } from '@a2ui/web_core/v1_0';
import { z } from 'zod';
import { describeRef } from '../../describeRef';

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
