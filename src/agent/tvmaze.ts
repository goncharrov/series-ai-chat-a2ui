const BASE = 'https://api.tvmaze.com';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function tvmaze<T>(path: string, params: [string, string][] = []): Promise<T> {
  const url = `${BASE}${path}?${new URLSearchParams(params)}`;

  for (let attempt = 1; ; attempt++) {
    // null — сбой сети или таймаут
    const response = await fetch(url, {
      signal: AbortSignal.timeout(6_000),
    }).catch(() => null);

    if (response?.ok) return (await response.json()) as T;

    const canRetry = !response || response.status === 429 || response.status >= 500;
    if (!canRetry || attempt === 3) {
      throw new Error(`TVmaze недоступен (${response?.status ?? 'нет связи'})`);
    }
    if (response) await pause(attempt * 2000);
  }
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
  '&lt;': '<',
  '&gt;': '>',
};

export function cleanSummary(html: string | null, maxLength: number) {
  if (!html) return null;
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:amp|quot|#39|nbsp|lt|gt);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}
