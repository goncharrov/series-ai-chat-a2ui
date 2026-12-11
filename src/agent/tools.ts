import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import type { ShowData } from '@ui/components/ShowCard/ShowCard.schema';
import type { UiData } from '@ui/validate';
import { cleanSummary, tvmaze } from './tvmaze';

// Жанры TVmaze и их названия для карточек.
const GENRE_NAMES: Record<string, string> = {
  Action: 'Боевик',
  Adult: 'Для взрослых',
  Adventure: 'Приключения',
  Anime: 'Аниме',
  Children: 'Детский',
  Comedy: 'Комедия',
  Crime: 'Криминал',
  DIY: 'Своими руками',
  Drama: 'Драма',
  Espionage: 'Шпионский',
  Family: 'Семейный',
  Fantasy: 'Фэнтези',
  Food: 'Кулинария',
  History: 'История',
  Horror: 'Ужасы',
  Legal: 'Юридический',
  Medical: 'Медицина',
  Music: 'Музыка',
  Mystery: 'Детектив',
  Nature: 'Природа',
  Romance: 'Мелодрама',
  'Science-Fiction': 'Фантастика',
  Sports: 'Спорт',
  Supernatural: 'Мистика',
  Thriller: 'Триллер',
  Travel: 'Путешествия',
  War: 'Военный',
  Western: 'Вестерн',
};

const GENRES = Object.keys(GENRE_NAMES) as [string, ...string[]];

type LocalShow = {
  id: number;
  url: string;
  name: string;
  language: string | null;
  genres: string[];
  premiered: string | null;
  ended: string | null;
  rating: number;
  weight: number;
  image: string | null;
  summary: string | null;
};

type FoundShow = {
  id: number;
  url: string;
  name: string;
  premiered: string | null;
};

type ShowDetails = FoundShow & {
  language: string | null;
  genres: string[];
  status: string;
  ended: string | null;
  rating: { average: number | null };
  image: { medium: string } | null;
  summary: string | null;
  _embedded: {
    seasons: {
      number: number;
      episodeOrder: number | null;
      premiereDate: string | null;
    }[];
    cast: { person: { name: string }; character: { name: string } }[];
    episodes: Episode[];
  };
};

type Episode = {
  season: number;
  number: number | null;
  name: string;
  airdate: string;
  rating: { average: number | null };
};

const yearOf = (date: string | null) => (date ? Number(date.slice(0, 4)) : null);

/** «2008–2013» для завершённого сериала, «с 2022» для идущего. */
function formatYears(premiered: string | null, ended: string | null) {
  const from = yearOf(premiered);
  const to = yearOf(ended);
  if (from === null) return null;
  if (to === null) return `с ${from}`;
  return from === to ? String(from) : `${from}–${to}`;
}

const brief = (show: FoundShow) => ({
  name: show.name,
  year: yearOf(show.premiered),
});

const showKey = (id: number) => `show_${id}`;

/** Данные для ShowCard: модель видит только их адрес, cardPath. */
const toCard = (show: FoundShow & { genres: string[] }, rating: number | null, image: string | null): ShowData => ({
  ...brief(show),
  rating,
  genres: show.genres.map((genre) => GENRE_NAMES[genre] ?? genre),
  image,
  url: show.url,
});

let localShows: Promise<LocalShow[]> | undefined;

function loadLocalShows() {
  localShows ??= readFile(path.join(process.cwd(), 'src/data/shows.json'), 'utf8').then(
    (json) => JSON.parse(json) as LocalShow[]
  );
  return localShows;
}

async function findShow(query: string) {
  const results = await tvmaze<{ show: FoundShow }[]>('/search/shows', [['q', query]]);
  const [best, ...others] = results.map((result) => result.show);
  return { best, otherMatches: others.slice(0, 4).map(brief) };
}

const notFound = (query: string) => JSON.stringify({ error: `Сериал «${query}» в TVmaze не найден.` });

const queryField = z.string().min(1).describe('Название одного сериала, лучше оригинальное: «Sherlock».');

const discoverShows = tool(
  async ({ genres, yearFrom, yearTo, minRating, limit }) => {
    const shows = await loadLocalShows();
    const found = shows.filter((show) => {
      const year = yearOf(show.premiered);
      return (
        (!genres?.length || genres.every((genre) => show.genres.includes(genre))) &&
        (yearFrom === undefined || (year !== null && year >= yearFrom)) &&
        (yearTo === undefined || (year !== null && year <= yearTo)) &&
        (minRating === undefined || show.rating >= minRating)
      );
    });

    const selected = found.slice(0, limit);
    const forModel = JSON.stringify({
      totalFound: found.length,
      shows: selected.map((show) => ({
        cardPath: `/${showKey(show.id)}`,
        name: show.name,
        year: yearOf(show.premiered),
        rating: show.rating,
        genres: show.genres,
        language: show.language,
        url: show.url,
        summary: cleanSummary(show.summary, 200),
      })),
    });
    const forUi: UiData = Object.fromEntries(
      selected.map((show) => [showKey(show.id), toCard(show, show.rating, show.image)])
    );

    return [forModel, forUi];
  },
  {
    name: 'discover_shows',
    description:
      'Подбирает популярные сериалы по жанру, году премьеры и рейтингу. ' +
      'Результат отсортирован по рейтингу. Используй для просьб «посоветуй», «лучшие».',
    schema: z.object({
      genres: z
        .array(z.enum(GENRES))
        .optional()
        .describe('Один или два жанра; у сериала должны быть все указанные. Детектив: Mystery и Crime.'),
      yearFrom: z.number().int().optional().describe('Премьера не раньше года'),
      yearTo: z.number().int().optional().describe('Премьера не позже года'),
      minRating: z.number().min(0).max(10).optional(),
      limit: z.number().int().min(1).max(15).default(10),
    }),
    responseFormat: 'content_and_artifact',
  }
);

const getShow = tool(
  async ({ query }) => {
    const { best, otherMatches } = await findShow(query);
    if (!best) return [notFound(query), {}];

    const show = await tvmaze<ShowDetails>(`/shows/${best.id}`, [
      ['embed[]', 'seasons'],
      ['embed[]', 'cast'],
      ['embed[]', 'episodes'],
    ]);
    const today = new Date().toISOString().slice(0, 10);
    const isReleased = (date: string | null) => date !== null && date <= today;
    const { seasons, cast, episodes } = show._embedded;
    const released = seasons.filter((s) => isReleased(s.premiereDate));
    // show.ended учитывает спецвыпуски и фильмы, поэтому берём дату последней обычной серии
    const lastAired = episodes.findLast(({ airdate }) => airdate !== '' && isReleased(airdate));
    const ended = show.status === 'Ended' ? (lastAired?.airdate ?? show.ended) : null;

    const facts = {
      years: formatYears(show.premiered, ended),
      releasedSeasons: released.length,
      // null, если TVmaze не знает число серий хотя бы в одном сезоне
      totalEpisodes: released.some((s) => s.episodeOrder === null)
        ? null
        : released.reduce((sum, s) => sum + (s.episodeOrder ?? 0), 0),
      seasons: seasons.map((season) => ({
        number: season.number,
        premiered: season.premiereDate,
        episodes: season.episodeOrder,
      })),
    };

    const forModel = JSON.stringify({
      requested: query,
      cardPath: `/${showKey(show.id)}`,
      name: show.name,
      url: show.url,
      language: show.language,
      genres: show.genres,
      status: show.status,
      premiered: show.premiered,
      ended,
      rating: show.rating.average,
      ...facts,
      cast: cast.slice(0, 8).map(({ person, character }) => ({
        actor: person.name,
        character: character.name,
      })),
      summary: cleanSummary(show.summary, 800),
      otherMatches,
    });
    const forUi: UiData = {
      [showKey(show.id)]: { ...toCard(show, show.rating.average, show.image?.medium ?? null), ...facts },
    };

    return [forModel, forUi];
  },
  {
    name: 'get_show',
    description:
      'Сведения об одном сериале: сезоны, даты, рейтинг, актёры, описание. ' +
      'Поиск нечёткий: сверь name с запросом пользователя.',
    schema: z.object({ query: queryField }),
    responseFormat: 'content_and_artifact',
  }
);

const getEpisodeRatings = tool(
  async ({ query }) => {
    const { best, otherMatches } = await findShow(query);
    if (!best) return [notFound(query), {}];

    const episodes = await tvmaze<Episode[]>(`/shows/${best.id}/episodes`);
    const rated = episodes.flatMap(({ season, number, name, rating }) =>
      rating.average === null ? [] : [{ season, episode: number, name, rating: rating.average }]
    );

    const bySeason = new Map<number, number[]>();
    for (const { season, rating } of rated) {
      bySeason.set(season, [...(bySeason.get(season) ?? []), rating]);
    }
    const sorted = rated.toSorted((a, b) => b.rating - a.rating);
    const seasons = [...bySeason].map(([season, ratings]) => ({
      season,
      averageRating: Number((ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(2)),
      ratedEpisodes: ratings.length,
    }));
    const dataKey = `ratings_${best.id}`;

    const forModel = JSON.stringify({
      requested: query,
      name: best.name,
      year: yearOf(best.premiered),
      url: best.url,
      seasons,
      // лучших серий может быть несколько с одинаковым рейтингом
      bestEpisodes: sorted.filter(({ rating }) => rating === sorted[0].rating).slice(0, 3),
      worstEpisode: sorted.at(-1) ?? null,
      chartDataPath: seasons.length ? `/${dataKey}` : null,
      otherMatches,
    });
    const forUi: UiData = {
      [dataKey]: seasons.map(({ season, averageRating }) => ({
        label: `S${season}`,
        value: averageRating,
      })),
    };

    return [forModel, forUi];
  },
  {
    name: 'get_episode_ratings',
    description:
      'Средний рейтинг серий по сезонам, лучшая и худшая серия одного сериала. ' +
      'chartDataPath — путь к точкам для графика LineChart. ' +
      'Поиск нечёткий: сверь name с запросом пользователя.',
    schema: z.object({ query: queryField }),
    responseFormat: 'content_and_artifact',
  }
);

export const dataTools = [discoverShows, getShow, getEpisodeRatings];

export const TOOL_STATUS: Record<string, string> = {
  discover_shows: 'Подбираю сериалы…',
  get_show: 'Ищу сведения о сериале…',
  get_episode_ratings: 'Считаю рейтинги по сезонам…',
  render_ui: 'Собираю ответ…',
};
