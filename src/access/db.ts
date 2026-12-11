import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Время в sessions и login_attempts — миллисекунды, как в Date.now().
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    code_hash TEXT NOT NULL UNIQUE,
    daily_limit INTEGER NOT NULL DEFAULT 50 CHECK (daily_limit > 0),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS usage (
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    requests INTEGER NOT NULL,
    PRIMARY KEY (user_id, day)
  );
  CREATE TABLE IF NOT EXISTS login_attempts (
    ip TEXT PRIMARY KEY,
    failures INTEGER NOT NULL,
    reset_at INTEGER NOT NULL
  );
`;

let db: DatabaseSync | undefined;

// База открывается при первом обращении: во время сборки она не нужна.
export function getDb() {
  if (db) return db;

  const file = process.env.DATABASE_PATH;
  if (!file) throw new Error('В .env не задана переменная DATABASE_PATH');

  mkdirSync(path.dirname(file), { recursive: true });
  const opened = new DatabaseSync(file);
  // Ждать, если базу в этот момент меняет скрипт, и не блокировать чтение записью.
  opened.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  opened.exec(SCHEMA);
  db = opened;
  return db;
}
