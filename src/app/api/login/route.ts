import { z } from 'zod';
import { addLoginFailure, isLoginBlocked } from '@access/limits';
import { createSession } from '@access/session';

const LoginSchema = z.object({ code: z.string().min(1).max(100) });

export async function POST(request: Request) {
  const parsed = LoginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: 'Введите код.' }, { status: 400 });
  }

  // Заголовок ставит nginx или Caddy. Без него все попытки считаются вместе.
  const ip = request.headers.get('x-real-ip') ?? 'unknown';
  if (isLoginBlocked(ip)) {
    return Response.json({ error: 'Слишком много попыток. Попробуйте через 15 минут.' }, { status: 429 });
  }

  if (!(await createSession(parsed.data.code))) {
    addLoginFailure(ip);
    return Response.json({ error: 'Код не подошёл.' }, { status: 401 });
  }
  return Response.json({ ok: true });
}
