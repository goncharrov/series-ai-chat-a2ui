import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { hashCode, sha256 } from './codes';
import { getDb } from './db';

const COOKIE_NAME = 'session';
const SESSION_DAYS = 30;

export type User = { id: number; dailyLimit: number };

/** Создаёт сессию по личному коду. Возвращает false, если код не подошёл. */
export async function createSession(code: string) {
  const db = getDb();
  const user = db.prepare('SELECT id FROM users WHERE code_hash = ? AND active = 1').get(hashCode(code));
  if (!user) return false;

  const token = randomBytes(32).toString('base64url');
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const now = Date.now();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    sha256(token),
    user.id,
    now + maxAge * 1000
  );

  (await cookies()).set(COOKIE_NAME, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge });
  return true;
}

/** Пользователь текущей сессии. База читается каждый раз, поэтому отключение действует сразу. */
export async function getUser() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  const user = getDb()
    .prepare(
      `SELECT users.id, users.daily_limit AS dailyLimit
       FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.active = 1`
    )
    .get(sha256(token), Date.now());
  return (user as User | undefined) ?? null;
}
