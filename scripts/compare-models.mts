// Задаёт одинаковые вопросы запущенному приложению и сохраняет ответы.
// Запуск: ACCESS_CODE=<личный код> npm run compare -- <имя-прогона> [модель]
import { mkdir, writeFile } from 'node:fs/promises';
import { isModelId, MODELS } from '../src/shared/models.ts';

const URL = process.env.CHAT_URL ?? 'http://localhost:3000/api/chat';
const run = process.argv[2];
if (!run || !/^[\w.-]+$/.test(run)) {
  console.error('Укажите имя прогона: npm run compare -- flash');
  process.exit(1);
}

const model = process.argv[3] ?? MODELS[0].id;
if (!isModelId(model)) {
  console.error(`Модели «${model}» нет в src/shared/models.ts. Доступны: ${MODELS.map(({ id }) => id).join(', ')}`);
  process.exit(1);
}

const login = await fetch(new globalThis.URL('/api/login', URL), {
  method: 'POST',
  body: JSON.stringify({ code: process.env.ACCESS_CODE ?? '' }),
});
if (!login.ok) {
  console.error('Не удалось войти. Укажите личный код в переменной ACCESS_CODE.');
  process.exit(1);
}
const cookie = login.headers.getSetCookie()[0].split(';')[0];

type Case = {
  id: string;
  ask: string[]; // несколько реплик — один диалог, проверяется последняя
  expect: string; // "markdown" или главный компонент A2UI
  contains?: RegExp; // что должно быть в ответе
};

const CASES: Case[] = [
  { id: 'факт', ask: ['Сколько сезонов в «Тьме»?'], expect: 'markdown', contains: /3|три/i },
  {
    id: 'история',
    ask: ['Сколько сезонов в «Тьме»?', 'А кто там играет?'],
    expect: 'markdown',
    contains: /Hofmann|Хофман/i,
  },
  { id: 'шерлок', ask: ['Сколько серий в «Шерлоке» с Камбербэтчем?'], expect: 'markdown', contains: /12/ },
  { id: 'фильм', ask: ['Расскажи о фильме «Начало»'], expect: 'markdown', contains: /фильм/i },
  { id: 'не по теме', ask: ['Напиши рецепт борща'], expect: 'markdown', contains: /сериал/i },
  {
    id: 'нет такого',
    ask: ['Сколько сезонов в сериале «Зюзюка Кракозябровна»?'],
    expect: 'markdown',
    contains: /не наш|не найд|нет/i,
  },
  { id: 'динамика', ask: ['Как менялся рейтинг «Игры престолов»?'], expect: 'LineChart', contains: /ratings_82"/ },
  {
    id: 'две линии',
    ask: ['Сравни рейтинги «Тьмы» и «Во все тяжкие» по сезонам'],
    expect: 'LineChart',
    contains: /ratings_17861"[^]*ratings_169"|ratings_169"[^]*ratings_17861"/,
  },
  {
    id: 'столбцы',
    ask: ['Где больше серий: в «Тьме», «Шерлоке» или «Во все тяжкие»?'],
    expect: 'BarChart',
    contains: /totalEpisodes/,
  },
  { id: 'подборка', ask: ['Посоветуй 5 детективов с рейтингом выше 8'], expect: 'ShowCard', contains: /show_335"/ },
  { id: 'подборка-годы', ask: ['Лучшие фантастические сериалы с 2020 года'], expect: 'ShowCard' },
  { id: 'о сериале', ask: ['Расскажи о сериале «Во все тяжкие»'], expect: 'ShowCard', contains: /StatCard/ },
];

type Component = { id: string; component: string };
type Turn = { role: 'user' | 'assistant'; content: string; components?: Component[] };

async function ask(messages: Turn[]) {
  const started = Date.now();
  const response = await fetch(URL, { method: 'POST', headers: { cookie }, body: JSON.stringify({ messages, model }) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const answer: Turn = { role: 'assistant', content: '' };
  let renders = 0; // сколько раз модель вызвала render_ui
  let error: string | undefined;

  for (const block of (await response.text()).split('\n\n').filter(Boolean)) {
    const event = JSON.parse(block.slice('data: '.length));
    if (event.type === 'markdown') answer.content += event.delta;
    if (event.type === 'a2ui') answer.components = event.messages[0].createSurface.components;
    if (event.type === 'status' && event.text === 'Собираю ответ…') renders++;
    if (event.type === 'error') error = event.message;
  }
  return { answer, error, renders, seconds: (Date.now() - started) / 1000 };
}

const results = [];

for (const { id, ask: questions, expect, contains } of CASES) {
  const messages: Turn[] = [];
  let last: Awaited<ReturnType<typeof ask>> | undefined;
  let failure: string | undefined;

  try {
    for (const question of questions) {
      messages.push({ role: 'user', content: question });
      last = await ask(messages);
      if (last.error) throw new Error(last.error);
      messages.push(last.answer);
    }
  } catch (error) {
    failure = String(error);
  }

  const components = last?.answer.components;
  const names = [...new Set(components?.map((item) => item.component))];
  const text = (last?.answer.content ?? '') + JSON.stringify(components ?? '');

  results.push({
    id,
    format: !failure && (expect === 'markdown' ? !components : names.includes(expect)),
    content: !failure && (contains?.test(text) ?? true),
    retries: Math.max(0, (last?.renders ?? 0) - 1),
    seconds: Number((last?.seconds ?? 0).toFixed(1)),
    question: questions.at(-1),
    expect,
    shown: names.join(', ') || 'markdown',
    answer: last?.answer,
    failure,
  });
  console.log(`${id}: ${failure ?? 'готово'}`);
}

console.table(
  results.map(({ id, format, content, retries, seconds }) => ({
    вопрос: id,
    формат: format ? 'да' : 'НЕТ',
    содержание: content ? 'да' : 'НЕТ',
    повторы: retries,
    секунды: seconds,
  }))
);
const passed = results.filter((result) => result.format && result.content).length;
const time = results.reduce((sum, result) => sum + result.seconds, 0) / results.length;
console.log(`Верно ${passed} из ${results.length}, в среднем ${time.toFixed(1)} с на ответ`);

await mkdir('results', { recursive: true });
await writeFile(`results/${run}.json`, JSON.stringify(results, null, 2));
console.log(`Ответы сохранены в results/${run}.json`);
