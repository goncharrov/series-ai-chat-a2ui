/** Код и лимиты нужны только при APP_ENV=production. Без переменной доступ открыт. */
export function isAccessRequired() {
  return process.env.APP_ENV === 'production';
}
