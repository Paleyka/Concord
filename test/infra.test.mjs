// Конфигурация (fail closed), IP за прокси, лимитер, логгер, доставка во внешний сервис, сроки хранения.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig } from '../server/config.mjs';
import { createClientIp } from '../server/http/client-ip.mjs';
import { createLimiter } from '../server/security/ratelimit.mjs';
import { createLogger } from '../server/lib/log.mjs';
import { createTelegramNotifier } from '../server/notify/telegram.mjs';
import { createOutbox, formatQuote } from '../server/jobs/outbox.mjs';
import { createRetention } from '../server/jobs/retention.mjs';
import { openDb } from '../server/store/db.mjs';
import { createFileStore } from '../server/store/files.mjs';

const PROD = {
  NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://concord.kz', TELEGRAM_BOT_TOKEN: '123456789:' + 'A'.repeat(35), TELEGRAM_CHAT_ID: '-1001234567890',
  LOG_HMAC_KEY: 'l'.repeat(40), SESSION_SECRET: 's'.repeat(40),
};

test('config: валидная production-конфигурация', () => {
  const c = loadConfig(PROD);
  assert.equal(c.isProd, true);
  assert.deepEqual(c.allowedHosts, ['concord.kz']);
  assert.ok(Object.isFrozen(c));
});

test('config: production не стартует при неоднозначностях (fail closed)', () => {
  const bad = [
    { PUBLIC_ORIGIN: undefined }, { PUBLIC_ORIGIN: 'http://concord.kz' }, { PUBLIC_ORIGIN: 'https://concord.kz/path' },
    { TELEGRAM_BOT_TOKEN: '' }, { TELEGRAM_BOT_TOKEN: 'not-a-token' }, { TELEGRAM_CHAT_ID: 'x; drop' },
    { LOG_HMAC_KEY: 'short' }, { SESSION_SECRET: 'short' }, { SESSION_SECRET: 'l'.repeat(40) },
    { PORT: '80abc' }, { PORT: '99999' }, { CLIENT_IP_HEADER: 'x-forwarded-for' }, { CLIENT_IP_HEADER: 'x-evil', TRUSTED_PROXIES: '10.0.0.1' },
    { TRUSTED_PROXIES: 'not-an-ip' }, { UPLOAD_MAX_BYTES: '-1' },
  ];
  for (const over of bad) assert.throws(() => loadConfig({ ...PROD, ...over }), JSON.stringify(over));
});

test('config: секрет не может задаваться одновременно напрямую и файлом', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cfg-'));
  const f = path.join(dir, 's');
  fs.writeFileSync(f, 'x'.repeat(40));
  assert.throws(() => loadConfig({ ...PROD, SESSION_SECRET_FILE: f }));
  const env = { ...PROD, SESSION_SECRET: undefined, SESSION_SECRET_FILE: f };
  assert.equal(loadConfig(env).sessionKey, 'x'.repeat(40));
});

test('client ip: заголовок прокси учитывается только от доверенного прокси', () => {
  const ip = createClientIp({ trustedProxies: ['10.0.0.0/8'], header: 'x-forwarded-for' });
  const req = (remote, xff) => ({ socket: { remoteAddress: remote }, headers: xff ? { 'x-forwarded-for': xff } : {} });
  assert.equal(ip(req('203.0.113.9', '1.2.3.4')), '203.0.113.9', 'подделка XFF напрямую игнорируется');
  assert.equal(ip(req('10.0.0.5', '1.2.3.4')), '1.2.3.4');
  assert.equal(ip(req('10.0.0.5', '6.6.6.6, 1.2.3.4, 10.0.0.7')), '1.2.3.4', 'берется первый недоверенный справа');
  assert.equal(ip(req('10.0.0.5', 'garbage')), '10.0.0.5');
  assert.equal(ip(req('::ffff:10.0.0.5', '1.2.3.4')), '1.2.3.4');
});

test('rate limiter: token bucket и ограничение числа ключей', () => {
  let t = 0;
  const l = createLimiter({ capacity: 3, perSec: 1, maxKeys: 100, now: () => t });
  assert.deepEqual([1, 2, 3, 4].map(() => l.take('k').ok), [true, true, true, false]);
  t += 1000;
  assert.equal(l.take('k').ok, true);
  for (let i = 0; i < 1000; i++) l.take(`flood-${i}`);
  assert.ok(l.size() <= 100, 'память лимитера ограничена');
});

test('логгер: только разрешенные поля, IP хешируется, управляющие символы вычищаются', () => {
  const lines = [];
  const log = createLogger({ secret: 'k', sink: (l) => lines.push(JSON.parse(l)) });
  log.info('evt\nforged', { ip: '1.2.3.4', phone: '+77001234567', password: 'p', cookie: 'c', csrf: 't', path: '/a\r\nb' });
  const e = lines[0];
  assert.equal(e.event, 'evt forged');
  assert.notEqual(e.ip, '1.2.3.4');
  assert.equal(e.phone, undefined); assert.equal(e.password, undefined); assert.equal(e.cookie, undefined); assert.equal(e.csrf, undefined);
  assert.equal(e.path, '/a  b');
});

test('telegram: фиксированный хост, без parse_mode, без редиректов, ограничение ответа', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  const n = createTelegramNotifier({ token: '1:x', chatId: '42', fetchImpl });
  await n.send({ text: '<b>hi</b>' });
  assert.ok(calls[0].url.startsWith('https://api.telegram.org/bot'));
  assert.equal(calls[0].init.redirect, 'error');
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.parse_mode, undefined);
  const huge = createTelegramNotifier({ token: '1:x', chatId: '42', fetchImpl: async () => new Response('x'.repeat(200_000)) });
  await assert.rejects(huge.send({ text: 'a' }));
  const denied = createTelegramNotifier({ token: '1:x', chatId: '42', fetchImpl: async () => new Response(JSON.stringify({ ok: false }), { status: 401 }) });
  await assert.rejects(denied.send({ text: 'a' }), (e) => !e.message.includes('1:x'));
  const slow = createTelegramNotifier({ token: '1:x', chatId: '42', timeoutMs: 50, fetchImpl: (u, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(new Error('timeout')))) });
  const keepAlive = setTimeout(() => {}, 2000); // таймер AbortSignal.timeout не удерживает event loop
  await assert.rejects(slow.send({ text: 'a' }), /timeout/);
  clearTimeout(keepAlive);
});

function outboxFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'outbox-'));
  const db = openDb(path.join(dir, 'db.sqlite'));
  const files = createFileStore(path.join(dir, 'uploads'));
  const clock = { t: 1_800_000_000_000 };
  const logs = [];
  const log = createLogger({ secret: 'k', sink: (l) => logs.push(JSON.parse(l)) });
  const data = { source: 'cta', name: 'Анна', phone: '+77001234567', quantity: 10, request: 'Худи' };
  const qid = db.insertQuote('Q-TEST0001', 'sess', 'idem-key-123456789', 'h', JSON.stringify(data), clock.t);
  db.insertOutbox(qid, clock.t);
  return { dir, db, files, clock, logs, log, close: () => { db.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}

test('outbox: доставка ровно один раз, повторный прогон не дублирует', async () => {
  const f = outboxFixture();
  const sent = [];
  const ob = createOutbox({ db: f.db, files: f.files, log: f.log, now: () => f.clock.t, notifier: { send: async (m) => { sent.push(m); } } });
  assert.equal(await ob.runOnce(), 1);
  assert.equal(await ob.runOnce(), 0);
  assert.equal(sent.length, 1);
  assert.ok(sent[0].text.includes('Q-TEST0001'));
  f.close();
});

test('outbox: повторы с задержкой, затем статус failed и alert; circuit breaker', async () => {
  const f = outboxFixture();
  let attempts = 0;
  const ob = createOutbox({ db: f.db, files: f.files, log: f.log, now: () => f.clock.t, maxAttempts: 3, notifier: { send: async () => { attempts++; throw new Error('down'); } } });
  await ob.runOnce();
  assert.equal(await ob.runOnce(), 0, 'до истечения задержки повтора нет');
  f.clock.t += 24 * 60 * 60 * 1000; await ob.runOnce();
  f.clock.t += 24 * 60 * 60 * 1000; await ob.runOnce();
  assert.equal(attempts, 3);
  assert.equal(f.db.raw.prepare('SELECT status FROM outbox').get().status, 'failed');
  assert.ok(f.logs.some((l) => l.level === 'alert' && l.event === 'notify.failed_permanently'));
  f.close();
});

test('formatQuote: обычный текст, ограничение длины', () => {
  const t = formatQuote('Q-1', { source: 'cta', name: 'A', phone: '+7', request: 'x'.repeat(10_000) }, 0);
  assert.ok(t.length <= 4000);
});

test('retention: просроченные сессии, файлы и заявки удаляются; «осиротевшие» файлы — тоже', () => {
  const f = outboxFixture();
  const cfg = { retention: { quotesDays: 180, uploadsDays: 30 }, upload: { unattachedTtlMs: 2 * 3600_000 } };
  f.db.createSession('old', f.clock.t - 10, f.clock.t - 1);
  const id = f.files.newId();
  f.files.write(id, Buffer.from('x'));
  f.db.insertUpload(id, 'sess', 'image/png', 1, 'h', 1, 1, f.clock.t - 3 * 3600_000);
  fs.writeFileSync(path.join(f.dir, 'uploads', 'B'.repeat(24)), 'stray');
  const r = createRetention({ db: f.db, files: f.files, config: cfg, log: f.log, now: () => f.clock.t }).runOnce();
  assert.equal(r.sessions, 1);
  assert.equal(r.uploads, 1);
  assert.equal(r.strays, 1);
  assert.equal(f.files.list().length, 0);
  f.clock.t += 181 * 24 * 3600_000;
  assert.equal(createRetention({ db: f.db, files: f.files, config: cfg, log: f.log, now: () => f.clock.t }).runOnce().quotes, 1);
  f.close();
});
