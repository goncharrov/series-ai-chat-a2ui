import { countRequest } from './limits';
import { isAccessRequired } from './mode';
import { getUser } from './session';

/** Проверяет сессию и засчитывает запрос. Возвращает ответ с отказом или null, если доступ есть. */
export async function checkAccess() {
  if (!isAccessRequired()) return null;

  const user = await getUser();
  if (!user) {
    return Response.json({ error: 'Войдите по личному коду.' }, { status: 401 });
  }
  if (!countRequest(user.id, user.dailyLimit)) {
    return Response.json({ error: 'Дневной лимит запросов исчерпан. Попробуйте завтра.' }, { status: 429 });
  }
  return null;
}
