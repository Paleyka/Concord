// Чтение тела запроса с жестким лимитом размера и времени. Ничего не буферизуется сверх лимита.
import { E } from '../lib/errors.mjs';

export function readBody(req, { limit, timeoutMs = 30_000 }) {
  const declared = req.headers['content-length'];
  if (declared !== undefined) {
    if (!/^\d{1,12}$/.test(declared)) return Promise.reject(E.badRequest('bad_length', 'Некорректный запрос.'));
    if (Number(declared) > limit) return Promise.reject(E.tooLarge());
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    const finish = (err, value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      req.off('data', onData);
      if (err) {
        req.resume(); // дочитываем «в никуда», чтобы корректно ответить, но не храним данные
        reject(err);
      } else resolve(value);
    };
    const timer = setTimeout(() => finish(E.badRequest('timeout', 'Превышено время ожидания запроса.')), timeoutMs);
    const onData = (c) => {
      size += c.length;
      if (size > limit) return finish(E.tooLarge());
      chunks.push(c);
    };
    req.on('data', onData);
    req.once('end', () => finish(null, Buffer.concat(chunks, size)));
    req.once('error', () => finish(E.badRequest('aborted', 'Запрос прерван.')));
    req.once('aborted', () => finish(E.badRequest('aborted', 'Запрос прерван.')));
  });
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const utf8 = new TextDecoder('utf-8', { fatal: true });

// Строгий JSON: валидный UTF-8, без опасных ключей, только объект верхнего уровня, ограниченная вложенность.
export function parseJsonObject(buf, { maxDepth = 2 } = {}) {
  let text;
  try { text = utf8.decode(buf); } catch { throw E.badRequest('bad_encoding', 'Некорректная кодировка запроса.'); }
  let value;
  try {
    value = JSON.parse(text, (key, v) => {
      if (FORBIDDEN_KEYS.has(key)) throw new Error('forbidden key');
      return v;
    });
  } catch {
    throw E.badRequest('bad_json', 'Некорректный формат запроса.');
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw E.badRequest('bad_json', 'Некорректный формат запроса.');
  const depth = (v, d) => {
    if (d > maxDepth) throw E.badRequest('too_deep', 'Некорректный формат запроса.');
    if (v && typeof v === 'object') for (const x of Object.values(v)) depth(x, d + 1);
  };
  depth(value, 1);
  return value;
}
