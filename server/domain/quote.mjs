// Строгая схема заявки на расчет. Неизвестные поля отклоняются (price, total, discount, status, role …),
// объект заявки собирается заново из явно разрешенных полей — никакого mass assignment.
import { E } from '../lib/errors.mjs';
import { parseQuantity } from './quantity.mjs';
import { MAX_QUANTITY } from './catalog.mjs';

const FIELDS = new Set(['source', 'product', 'quantity', 'method', 'name', 'company', 'phone', 'whatsapp', 'request', 'uploadId', 'website']);
const SOURCES = new Set(['modal', 'cta', 'product']);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UPLOAD_ID = /^[A-Za-z0-9_-]{24}$/;
// Управляющие символы (кроме \n и \t в многострочных полях) и символы направления текста (Trojan Source / подмена текста).
const BAD_SINGLE = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮\u2028\u2029⁦-⁩﻿]/;
const BAD_MULTI = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f​-‏‪-‮\u2028\u2029⁦-⁩﻿]/;

const MSG = {
  name: 'Укажите имя (до 100 символов).',
  company: 'Название компании — до 150 символов.',
  phone: 'Укажите телефон: 10–15 цифр.',
  whatsapp: 'Номер WhatsApp: 10–15 цифр.',
  request: 'Описание задачи — до 2000 символов.',
  product: 'Товар не найден или недоступен.',
  method: 'Выберите способ нанесения из списка.',
  source: 'Некорректный запрос.',
  uploadId: 'Файл не найден. Загрузите его заново.',
};

function text(value, field, { max, required = false, multiline = false }) {
  if (value === undefined || value === '') {
    if (required) throw E.badRequest('invalid_field', MSG[field], field);
    return null;
  }
  if (typeof value !== 'string') throw E.badRequest('invalid_field', MSG[field], field);
  const v = value.normalize('NFC').trim();
  if ((required && !v) || v.length > max || (multiline ? BAD_MULTI : BAD_SINGLE).test(v)) {
    throw E.badRequest('invalid_field', MSG[field], field);
  }
  return v || null;
}

function phone(value, field, required) {
  if (value === undefined || value === '') {
    if (required) throw E.badRequest('invalid_field', MSG[field], field);
    return null;
  }
  if (typeof value !== 'string' || value.length > 32 || !/^[+\d\s()\-.]+$/.test(value)) throw E.badRequest('invalid_field', MSG[field], field);
  const digits = value.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) throw E.badRequest('invalid_field', MSG[field], field);
  return `+${digits}`;
}

function quantity(value, min, max, required) {
  if (value === undefined) {
    if (required) throw E.badRequest('invalid_field', `Укажите количество: от ${min} шт.`, 'quantity');
    return null;
  }
  const q = parseQuantity(value, { min, max });
  if (!q.ok) {
    const msg = q.reason === 'min' ? `Минимальный тираж — ${min} шт.` : q.reason === 'max' ? `Максимум ${max} шт. в одной заявке.` : 'Количество — целое число штук.';
    throw E.badRequest('invalid_field', msg, 'quantity');
  }
  return q.value;
}

/**
 * Проверяет тело заявки. Возвращает { quote, honeypot }.
 * quote — новый объект только с проверенными и нормализованными полями.
 */
export function validateQuote(body, catalog) {
  if (body === null || typeof body !== 'object' || Array.isArray(body) || Object.getPrototypeOf(body) !== Object.prototype) {
    throw E.badRequest('bad_json', 'Некорректный формат запроса.');
  }
  for (const key of Object.keys(body)) {
    if (!FIELDS.has(key)) throw E.badRequest('unknown_field', 'Запрос содержит недопустимые поля.');
  }

  // Honeypot: скрытое поле, которое заполняют только боты.
  if (body.website !== undefined && typeof body.website !== 'string') throw E.badRequest('bad_json', 'Некорректный формат запроса.');
  const honeypot = typeof body.website === 'string' && body.website.length > 0;

  if (typeof body.source !== 'string' || !SOURCES.has(body.source)) throw E.badRequest('invalid_field', MSG.source, 'source');
  const source = body.source;

  let product = null;
  let method = null;
  let qty = null;
  if (source === 'product') {
    if (typeof body.product !== 'string' || body.product.length > 80 || !SLUG.test(body.product)) throw E.badRequest('invalid_field', MSG.product, 'product');
    product = catalog.get(body.product);
    if (!product || !product.active) throw E.badRequest('invalid_field', MSG.product, 'product');
    if (typeof body.method !== 'string' || !(body.method === 'consult' || product.methods.includes(body.method))) {
      throw E.badRequest('invalid_field', MSG.method, 'method');
    }
    method = body.method;
    qty = quantity(body.quantity, product.min, product.max, true);
  } else {
    // Общие формы не выбирают товар и способ — такие поля здесь недопустимы (нет «скрытых» параметров).
    if (body.product !== undefined || body.method !== undefined) throw E.badRequest('unknown_field', 'Запрос содержит недопустимые поля.');
    qty = quantity(body.quantity, 1, MAX_QUANTITY, false);
  }

  let uploadId = null;
  if (body.uploadId !== undefined) {
    if (typeof body.uploadId !== 'string' || !UPLOAD_ID.test(body.uploadId)) throw E.badRequest('invalid_field', MSG.uploadId, 'uploadId');
    uploadId = body.uploadId;
  }

  const quote = {
    source,
    product: product ? product.slug : null,
    productName: product ? product.name : null, // название берется из каталога, а не из запроса
    method,
    methodName: method ? catalog.methodName(method) : null,
    quantity: qty,
    name: text(body.name, 'name', { max: 100, required: true }),
    company: text(body.company, 'company', { max: 150 }),
    phone: phone(body.phone, 'phone', true),
    whatsapp: phone(body.whatsapp, 'whatsapp', false),
    request: text(body.request, 'request', { max: 2000, multiline: true }),
    uploadId,
  };
  return { quote, honeypot };
}
