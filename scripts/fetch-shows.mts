import { mkdir, writeFile } from 'node:fs/promises';

const MIN_WEIGHT = 90; // популярность по версии TVmaze, от 0 до 100
const OUTPUT = 'src/data/shows.json';

type TvmazeShow = {
  id: number;
  url: string;
  name: string;
  language: string | null;
  genres: string[];
  premiered: string | null;
  ended: string | null;
  rating: { average: number | null };
  weight: number;
  image: { medium: string } | null;
  summary: string | null;
};

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchPage(page: number): Promise<TvmazeShow[] | null> {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const response = await fetch(`https://api.tvmaze.com/shows?page=${page}`, {
        signal: AbortSignal.timeout(20_000),
      });
      if (response.status === 404) return null; // страницы закончились
      if (response.ok) return (await response.json()) as TvmazeShow[];
      console.warn(`Страница ${page}: HTTP ${response.status}, повторяю`);
    } catch (error) {
      console.warn(`Страница ${page}: ${String(error)}, повторяю`);
    }
    await pause(attempt * 3000);
  }
  throw new Error(`Не удалось загрузить страницу ${page}`);
}

const shows = [];

for (let page = 0; ; page++) {
  const items = await fetchPage(page);
  if (!items) break;

  for (const show of items) {
    if (show.rating.average === null || show.weight < MIN_WEIGHT) continue;
    shows.push({
      id: show.id,
      url: show.url,
      name: show.name,
      language: show.language,
      genres: show.genres,
      premiered: show.premiered,
      ended: show.ended,
      rating: show.rating.average,
      weight: show.weight,
      image: show.image?.medium ?? null,
      summary: show.summary,
    });
  }

  if (page % 20 === 0) console.log(`Страница ${page}, отобрано ${shows.length}`);
  await pause(500); // лимит TVmaze: 20 запросов за 10 секунд
}

shows.sort((a, b) => b.rating - a.rating || b.weight - a.weight);

await mkdir('src/data', { recursive: true });
await writeFile(OUTPUT, JSON.stringify(shows, null, 1));
console.log(`Готово: ${shows.length} сериалов в ${OUTPUT}`);
