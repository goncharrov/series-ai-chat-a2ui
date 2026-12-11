// Управление пользователями чата.
// Запуск: npm run users -- <команда>
import { generateCode, hashCode } from '../src/access/codes.ts';
import { getDb } from '../src/access/db.ts';

const USAGE = `Команды:
  add <имя> [лимит в день]   добавить пользователя и показать его код
  list                       показать пользователей
  disable <имя>              отключить
  enable <имя>               включить снова`;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const [command, name, limit = '50'] = process.argv.slice(2);

if (command === 'list') {
  const users = getDb()
    .prepare(
      `SELECT name, active, daily_limit, COALESCE(requests, 0) AS today, created_at
       FROM users LEFT JOIN usage ON user_id = id AND day = date('now')
       ORDER BY id`
    )
    .all();
  console.table(users.map((user) => ({ ...user })));
} else if (command === 'add' && name) {
  const dailyLimit = Number(limit);
  if (!Number.isInteger(dailyLimit) || dailyLimit < 1) fail('Лимит должен быть целым числом больше нуля.');

  const code = generateCode();
  const { changes } = getDb()
    .prepare('INSERT INTO users (name, code_hash, daily_limit) VALUES (?, ?, ?) ON CONFLICT (name) DO NOTHING')
    .run(name, hashCode(code), dailyLimit);
  if (changes === 0) fail(`Пользователь «${name}» уже есть.`);

  console.log(`Код для «${name}»: ${code}`);
  console.log('Сохраните его сейчас: в базе только хеш, показать код ещё раз нельзя.');
} else if ((command === 'disable' || command === 'enable') && name) {
  const active = command === 'enable' ? 1 : 0;
  const { changes } = getDb().prepare('UPDATE users SET active = ? WHERE name = ?').run(active, name);
  if (changes === 0) fail(`Пользователя «${name}» нет.`);
  console.log(`«${name}»: ${active ? 'включён' : 'отключён'}`);
} else {
  fail(USAGE);
}
