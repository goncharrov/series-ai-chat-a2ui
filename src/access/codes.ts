import { createHash, randomBytes } from 'node:crypto';

// 32 символа без похожих друг на друга I, L, O и U.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 16; // 80 случайных бит

/** Новый код вида "7K2M-9QXA-04TB-ZC5E". */
export function generateCode() {
  const symbols = Array.from(randomBytes(CODE_LENGTH), (byte) => ALPHABET[byte % ALPHABET.length]);
  return symbols.join('').replace(/.{4}(?=.)/g, '$&-');
}

// Код и токен случайные и длинные, перебрать их нельзя даже по быстрому хешу.
// Для паролей, которые придумывает человек, SHA-256 не подошёл бы.
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

/** Регистр, пробелы и дефисы при вводе не важны, O читается как 0, I и L как 1. */
export function hashCode(code: string) {
  const normalized = code
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  return sha256(normalized);
}
