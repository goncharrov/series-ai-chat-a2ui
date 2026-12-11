import { getDb } from './db';

const MAX_LOGIN_FAILURES = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/** Засчитывает запрос. Возвращает false, если дневной лимит исчерпан. */
export function countRequest(userId: number, dailyLimit: number) {
  const day = new Date().toISOString().slice(0, 10); // сутки по UTC
  // Проверка и увеличение одной командой: параллельные запросы лимит не обойдут.
  const { changes } = getDb()
    .prepare(
      `INSERT INTO usage (user_id, day, requests) VALUES (?, ?, 1)
       ON CONFLICT DO UPDATE SET requests = requests + 1 WHERE requests < ?`
    )
    .run(userId, day, dailyLimit);
  return changes === 1;
}

export function isLoginBlocked(ip: string) {
  const row = getDb()
    .prepare('SELECT 1 FROM login_attempts WHERE ip = ? AND failures >= ? AND reset_at > ?')
    .get(ip, MAX_LOGIN_FAILURES, Date.now());
  return row !== undefined;
}

export function addLoginFailure(ip: string) {
  const now = Date.now();
  const db = getDb();
  db.prepare('DELETE FROM login_attempts WHERE reset_at <= ?').run(now);
  db.prepare(
    `INSERT INTO login_attempts (ip, failures, reset_at) VALUES (?, 1, ?)
     ON CONFLICT DO UPDATE SET failures = failures + 1`
  ).run(ip, now + LOGIN_WINDOW_MS);
}
