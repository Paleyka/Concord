// Схема заявки: строгий allowlist полей, типы, длины, каталог как источник правды.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateQuote } from '../server/domain/quote.mjs';
import { testCatalog, validProductQuote, validGeneralQuote, INACTIVE_SLUG } from './helpers.mjs';

const catalog = testCatalog();
const rejects = (body, code, field) => {
  assert.throws(() => validateQuote(body, catalog), (e) => {
    assert.equal(e.status, 400);
    if (code) assert.equal(e.code, code);
    if (field) assert.equal(e.field, field);
    return true;
  });
};

test('валидная заявка с карточки товара нормализуется', () => {
  const { quote, honeypot } = validateQuote(validProductQuote(), catalog);
  assert.equal(honeypot, false);
  assert.equal(quote.productName, 'Поло корпоративное'); // название — из каталога
  assert.equal(quote.phone, '+77001234567');
  assert.equal(quote.quantity, 50);
});

test('финансовые и служебные поля из браузера отклоняются (price/total/discount/status/role …)', () => {
  for (const key of ['price', 'total', 'discount', 'promo', 'delivery', 'tax', 'status', 'role', 'isAdmin', 'productName', 'min', 'id', 'createdAt']) {
    rejects(validProductQuote({ [key]: key === 'status' ? 'PAID' : 1 }), 'unknown_field');
  }
});

test('прототипные ключи и не-объекты отклоняются', () => {
  const polluted = JSON.parse('{"source":"cta","name":"A","phone":"+77001234567","__proto__":{"isAdmin":true}}');
  rejects(polluted, 'unknown_field');
  rejects(Object.assign(validGeneralQuote(), { constructor: 'x' }), 'unknown_field');
  for (const v of [null, [], 'x', 1, true]) rejects(v, 'bad_json');
  rejects(Object.create(null), 'bad_json');
});

test('подмена товара: неизвестный, снятый с продажи, некорректный slug', () => {
  rejects(validProductQuote({ product: 'net-takogo' }), 'invalid_field', 'product');
  rejects(validProductQuote({ product: INACTIVE_SLUG, method: 'laser', quantity: 100 }), 'invalid_field', 'product');
  for (const slug of ['../etc/passwd', 'POLO', 'polo corporate', '', 'a'.repeat(81), 123, ['polo-corporate']]) {
    rejects(validProductQuote({ product: slug }), 'invalid_field', 'product');
  }
});

test('способ нанесения — только из списка допустимых для товара', () => {
  rejects(validProductQuote({ method: 'laser' }), 'invalid_field', 'method'); // поло не гравируют
  rejects(validProductQuote({ method: undefined }), 'invalid_field', 'method');
  assert.equal(validateQuote(validProductQuote({ method: 'consult' }), catalog).quote.method, 'consult');
});

test('MOQ товара: меньше минимального тиража — отказ', () => {
  rejects(validProductQuote({ quantity: 19 }), 'invalid_field', 'quantity');
  rejects(validProductQuote({ quantity: undefined }), 'invalid_field', 'quantity');
  assert.equal(validateQuote(validProductQuote({ quantity: 20 }), catalog).quote.quantity, 20);
});

test('общие формы не принимают product/method', () => {
  rejects(validGeneralQuote({ product: 'polo-corporate' }), 'unknown_field');
  rejects(validGeneralQuote({ method: 'embroidery' }), 'unknown_field');
  rejects(validGeneralQuote({ source: 'admin' }), 'invalid_field', 'source');
  assert.equal(validateQuote(validGeneralQuote({ quantity: undefined }), catalog).quote.quantity, null);
});

test('строки: длина, типы, управляющие и bidi-символы', () => {
  rejects(validGeneralQuote({ name: '' }), 'invalid_field', 'name');
  rejects(validGeneralQuote({ name: 'a'.repeat(101) }), 'invalid_field', 'name');
  rejects(validGeneralQuote({ name: ['Анна'] }), 'invalid_field', 'name');
  rejects(validGeneralQuote({ name: 'Анна‮товарищ' }), 'invalid_field', 'name');
  rejects(validGeneralQuote({ name: 'Анна\nПетрова' }), 'invalid_field', 'name');
  rejects(validGeneralQuote({ request: 'x'.repeat(2001) }), 'invalid_field', 'request');
  rejects(validGeneralQuote({ request: 'ok\u0000' }), 'invalid_field', 'request');
  assert.equal(validateQuote(validGeneralQuote({ request: 'строка 1\nстрока 2' }), catalog).quote.request, 'строка 1\nстрока 2');
  // HTML/скрипт в тексте не «чинится» и не исполняется: сохраняется как текст, выводится без parse_mode.
  assert.equal(validateQuote(validGeneralQuote({ request: '<script>alert(1)</script>' }), catalog).quote.request, '<script>alert(1)</script>');
});

test('телефон: только цифры и разделители, 10–15 цифр', () => {
  for (const p of ['123', '+7 700', 'abc', '+7700123456789012', '<b>77001234567</b>', 77001234567]) {
    rejects(validGeneralQuote({ phone: p }), 'invalid_field', 'phone');
  }
  assert.equal(validateQuote(validGeneralQuote({ phone: '8 (700) 123-45-67' }), catalog).quote.phone, '+87001234567');
});

test('uploadId: строгий формат, никаких путей', () => {
  for (const id of ['../../etc/passwd', 'short', 'a'.repeat(25), 'a/b'.padEnd(24, 'x'), 42]) {
    rejects(validGeneralQuote({ uploadId: id }), 'invalid_field', 'uploadId');
  }
});

test('honeypot помечает заявку как ботовую', () => {
  assert.equal(validateQuote(validGeneralQuote({ website: 'http://spam' }), catalog).honeypot, true);
  assert.equal(validateQuote(validGeneralQuote({ website: '' }), catalog).honeypot, false);
  rejects(validGeneralQuote({ website: 1 }), 'bad_json');
});

test('property: любое лишнее поле приводит к отказу', () => {
  const allowed = new Set(['source', 'product', 'quantity', 'method', 'name', 'company', 'phone', 'whatsapp', 'request', 'uploadId', 'website']);
  const alphabet = 'abcdefghijklmnopqrstuvwxyz_$ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  for (let i = 0; i < 3000; i++) {
    let key = '';
    const len = 1 + Math.floor(rnd() * 12);
    for (let j = 0; j < len; j++) key += alphabet[Math.floor(rnd() * alphabet.length)];
    if (allowed.has(key)) continue;
    rejects({ ...validProductQuote(), [key]: rnd() }, 'unknown_field');
  }
});
