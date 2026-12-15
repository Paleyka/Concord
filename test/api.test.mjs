// Интеграционные тесты API: CSRF, схема, количество, идемпотентность, гонки, загрузки, лимиты, ошибки, логи.
import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, Client, ORIGIN, newIdem, validProductQuote, validGeneralQuote, makePng, makeJpeg, makePdf, INACTIVE_SLUG } from './helpers.mjs';

let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.close(); });
// Лимиты частоты проверяются отдельными тестами; в остальных «перематываем» время, чтобы они не мешали.
beforeEach(() => { srv.clock.t += 24 * 60 * 60 * 1000; });

const fresh = async (tick = true) => { srv.clock.t += 10 * 60 * 1000; const c = new Client(srv); await c.session(); c.tick = tick; return c; };
const count = (table) => srv.db.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;

describe('сессия и cookie', () => {
  test('cookie: __Host-, HttpOnly, Secure, SameSite=Strict, Path=/', async () => {
    const res = await new Client(srv).session();
    assert.equal(res.status, 200);
    const cookie = res.headers['set-cookie'][0];
    assert.match(cookie, /^__Host-cg_sid=[A-Za-z0-9_-]{43}; /);
    for (const attr of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Strict']) assert.ok(cookie.includes(attr), attr);
    assert.ok(!/Domain=/i.test(cookie));
    assert.equal(res.headers['cache-control'], 'no-store');
  });

  test('session fixation: навязанный клиентом sid не принимается', async () => {
    const forged = 'A'.repeat(43);
    const res = await srv.request({ path: '/api/session', headers: { Cookie: `__Host-cg_sid=${forged}` } });
    const set = res.headers['set-cookie'][0];
    assert.ok(!set.includes(forged), 'сервер выдал собственный идентификатор');
  });
});

describe('CSRF и происхождение запроса', () => {
  test('без CSRF-токена, с чужим токеном, без cookie — 403', async () => {
    const a = await fresh();
    const b = await fresh();
    assert.equal((await a.quote(validGeneralQuote(), { headers: { 'X-CSRF-Token': '' } })).status, 403);
    assert.equal((await a.quote(validGeneralQuote(), { headers: { 'X-CSRF-Token': b.csrf } })).status, 403);
    assert.equal((await a.quote(validGeneralQuote(), { headers: { Cookie: '' } })).status, 403);
    assert.equal(count('quotes'), 0);
  });

  test('чужой или отсутствующий Origin, cross-site Sec-Fetch-Site — 403', async () => {
    const c = await fresh();
    assert.equal((await c.quote(validGeneralQuote(), { headers: { Origin: 'https://evil.example' } })).status, 403);
    assert.equal((await c.quote(validGeneralQuote(), { headers: { Origin: 'null' } })).status, 403);
    assert.equal((await c.quote(validGeneralQuote(), { headers: { Origin: `${ORIGIN}.evil.example` } })).status, 403);
    assert.equal((await c.quote(validGeneralQuote(), { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
    const noOrigin = await srv.request({ method: 'POST', path: '/api/quotes', headers: { Cookie: c.cookie, 'X-CSRF-Token': c.csrf, 'Content-Type': 'application/json', 'Idempotency-Key': newIdem() }, body: JSON.stringify(validGeneralQuote()) });
    assert.equal(noOrigin.status, 403);
  });

  test('«простая» форма (text/plain, form-urlencoded) не проходит — 415', async () => {
    const c = await fresh();
    for (const ct of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x']) {
      assert.equal((await c.quote(validGeneralQuote(), { headers: { 'Content-Type': ct } })).status, 415, ct);
    }
  });

  test('изменение данных через GET невозможно; CORS не включен', async () => {
    const res = await srv.request({ path: '/api/quotes', headers: { Origin: 'https://evil.example' } });
    assert.equal(res.status, 405);
    assert.equal(res.headers['access-control-allow-origin'], undefined);
    const pre = await srv.request({ method: 'OPTIONS', path: '/api/quotes', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' } });
    assert.equal(pre.status, 405);
    assert.equal(pre.headers['access-control-allow-origin'], undefined);
  });
});

describe('бизнес-логика: количество, товар, цена, статус', () => {
  test('quantity через API: -1, 0, 1.5, огромные, строки, массивы, объекты, null', async () => {
    const c = await fresh();
    const raws = ['-1', '0', '1', '1.5', '19', '1e21', '9007199254740993', '1000001', 'null', '"50"', '[50]', '{"n":50}', 'true', '-0', '1e400', '-1e400'];
    for (const raw of raws) {
      const body = JSON.stringify(validProductQuote()).replace('"quantity":50', `"quantity":${raw}`);
      const res = await c.quote(null, { raw: body });
      assert.equal(res.status, 400, `quantity=${raw}`);
      // массив/объект отсекаются еще раньше — на проверке вложенности JSON
      if (!raw.startsWith('[') && !raw.startsWith('{')) assert.equal(res.json.error.field, 'quantity', `quantity=${raw}`);
    }
    for (const raw of ['NaN', 'Infinity', '-Infinity', 'undefined']) {
      const body = JSON.stringify(validProductQuote()).replace('"quantity":50', `"quantity":${raw}`);
      assert.equal((await c.quote(null, { raw: body })).status, 400, `quantity=${raw}`);
    }
    const missing = validProductQuote(); delete missing.quantity;
    assert.equal((await c.quote(missing)).status, 400);
    assert.equal(count('quotes'), 0);
    assert.equal((await c.quote(validProductQuote({ quantity: 20 }))).status, 201, 'MOQ принимается');
  });

  test('подмена цены/скидки/доставки/статуса через payload отклоняется', async () => {
    const c = await fresh();
    for (const extra of [{ price: 1 }, { price: -100 }, { total: 0 }, { discount: 100 }, { delivery: -500 }, { status: 'PAID' }, { role: 'admin' }]) {
      const res = await c.quote(validProductQuote(extra));
      assert.equal(res.status, 400, JSON.stringify(extra));
      assert.equal(res.json.error.code, 'unknown_field');
    }
  });

  test('подмена товара и снятый с продажи товар — 400', async () => {
    const c = await fresh();
    assert.equal((await c.quote(validProductQuote({ product: 'fake-sku' }))).status, 400);
    assert.equal((await c.quote(validProductQuote({ product: INACTIVE_SLUG, method: 'laser', quantity: 100 }))).status, 400);
  });

  test('вложенность и размер тела ограничены', async () => {
    const c = await fresh();
    assert.equal((await c.quote(validGeneralQuote({ request: { a: { b: { c: 1 } } } }))).status, 400);
    const huge = await c.quote(validGeneralQuote({ request: 'x'.repeat(20_000) }));
    assert.equal(huge.status, 413);
    assert.equal((await c.quote(null, { raw: '{"source":' })).status, 400);
    assert.equal((await c.quote(null, { raw: Buffer.from([0x7b, 0xff, 0xfe, 0x7d]) })).status, 400);
  });
});

describe('идемпотентность и гонки', () => {
  test('повтор того же запроса не создает вторую заявку', async () => {
    const c = await fresh();
    const idem = newIdem();
    const before = count('quotes');
    const r1 = await c.quote(validGeneralQuote(), { idem });
    const r2 = await c.quote(validGeneralQuote(), { idem });
    assert.equal(r1.status, 201);
    assert.equal(r2.status, 200);
    assert.equal(r1.json.ref, r2.json.ref);
    assert.equal(count('quotes'), before + 1);
    assert.equal(count('outbox'), count('quotes'));
  });

  test('тот же ключ с другими данными — 409', async () => {
    const c = await fresh();
    const idem = newIdem();
    assert.equal((await c.quote(validGeneralQuote(), { idem })).status, 201);
    assert.equal((await c.quote(validGeneralQuote({ quantity: 999 }), { idem })).status, 409);
  });

  test('10 параллельных запросов с одним ключом → ровно одна заявка', async () => {
    const c = await fresh();
    const idem = newIdem();
    const before = count('quotes');
    const results = await Promise.all(Array.from({ length: 10 }, () => c.quote(validGeneralQuote(), { idem })));
    const refs = new Set(results.filter((r) => r.status === 200 || r.status === 201).map((r) => r.json.ref));
    assert.equal(refs.size, 1);
    assert.equal(count('quotes'), before + 1);
  });

  test('ключ идемпотентности обязателен и проверяется', async () => {
    const c = await fresh();
    for (const idem of ['', 'short', 'x'.repeat(65), 'bad key with spaces!!']) {
      const res = await srv.request({ method: 'POST', path: '/api/quotes', headers: c.headers({ 'Content-Type': 'application/json', 'Idempotency-Key': idem }), body: JSON.stringify(validGeneralQuote()) });
      assert.equal(res.status, 400, idem);
    }
  });
});

describe('загрузка файлов', () => {
  test('валидный PNG принимается и хранится вне публичного каталога', async () => {
    const c = await fresh();
    const res = await c.upload(makePng(), 'image/png');
    assert.equal(res.status, 201);
    assert.match(res.json.uploadId, /^[A-Za-z0-9_-]{24}$/);
    const file = path.join(srv.dir, 'uploads', res.json.uploadId);
    assert.ok(fs.existsSync(file));
    assert.equal(fs.statSync(file).mode & 0o777, 0o600);
    assert.ok(!file.startsWith(srv.config.staticDir));
    // ни через статику, ни через API файл не скачать
    assert.equal((await srv.request({ path: `/uploads/${res.json.uploadId}` })).status, 404);
    assert.equal((await srv.request({ path: `/api/uploads/${res.json.uploadId}` })).status, 404);
    assert.equal((await srv.request({ path: '/api/uploads' })).status, 405);
  });

  test('SVG, исполняемые, подмена типа, полиглот — 415', async () => {
    const c = await fresh();
    const cases = [
      [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'image/svg+xml'],
      [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'image/png'],
      [Buffer.from('MZ\x90\x00PE\x00\x00', 'latin1'), 'image/png'],
      [makeJpeg(), 'image/png'],
      [Buffer.concat([makePng(), Buffer.from('<?php system($_GET[1]);')]), 'image/png'],
      [makePdf('1 0 obj<</JS(app.alert(1))>>endobj\n'), 'application/pdf'],
      [makePng(), 'application/octet-stream'],
      [makePng(), 'text/html'],
    ];
    for (const [buf, type] of cases) assert.equal((await c.upload(buf, type)).status, 415, type);
    assert.ok(srv.logs.some((l) => l.event === 'upload.blocked'), 'блокировки загрузок логируются');
  });

  test('слишком большой файл — 413', async () => {
    const c = await fresh();
    const big = Buffer.concat([makePng(), Buffer.alloc(srv.config.upload.maxBytes)]);
    assert.equal((await c.upload(big, 'image/png')).status, 413);
  });

  test('загрузка без CSRF/Origin — 403', async () => {
    const c = await fresh();
    assert.equal((await c.upload(makePng(), 'image/png', { 'X-CSRF-Token': 'x' })).status, 403);
    assert.equal((await c.upload(makePng(), 'image/png', { Origin: 'https://evil.example' })).status, 403);
  });

  test('чужой файл (другая сессия) нельзя привязать к заявке (BOLA/IDOR)', async () => {
    const owner = await fresh();
    const attacker = await fresh();
    const { json } = await owner.upload(makePng(), 'image/png');
    const res = await attacker.quote(validGeneralQuote({ uploadId: json.uploadId }));
    assert.equal(res.status, 400);
    assert.equal(res.json.error.field, 'uploadId');
    const row = srv.db.raw.prepare('SELECT quote_id FROM uploads WHERE id = ?').get(json.uploadId);
    assert.equal(row.quote_id, null, 'файл остался непривязанным');
    assert.equal((await owner.quote(validGeneralQuote({ uploadId: json.uploadId }))).status, 201);
  });

  test('один файл нельзя привязать к двум заявкам', async () => {
    const c = await fresh();
    const { json } = await c.upload(makePng(), 'image/png');
    assert.equal((await c.quote(validGeneralQuote({ uploadId: json.uploadId }))).status, 201);
    assert.equal((await c.quote(validGeneralQuote({ uploadId: json.uploadId, quantity: 7 }))).status, 400);
  });

  test('откат транзакции: заявка с неверным файлом не сохраняется частично', async () => {
    const c = await fresh();
    const before = count('quotes');
    assert.equal((await c.quote(validGeneralQuote({ uploadId: 'A'.repeat(24) }))).status, 400);
    assert.equal(count('quotes'), before);
  });
});

describe('лимиты и защита от ботов', () => {
  test('лимит заявок на сессию → 429 с Retry-After', async () => {
    const c = await fresh(false);
    const statuses = [];
    for (let i = 0; i < 7; i++) statuses.push((await c.quote(validGeneralQuote({ quantity: 100 + i }))).status);
    assert.deepEqual(statuses.slice(0, 5), [201, 201, 201, 201, 201]);
    const last = await c.quote(validGeneralQuote({ quantity: 999 }));
    assert.equal(last.status, 429);
    assert.ok(Number(last.headers['retry-after']) >= 1);
    srv.clock.t += 60 * 60 * 1000; // лимит восстанавливается со временем
  });

  test('honeypot: ответ как обычно, но ничего не сохраняется', async () => {
    const c = await fresh();
    const before = count('quotes');
    const res = await c.quote(validGeneralQuote({ website: 'https://spam.example' }));
    assert.equal(res.status, 201);
    assert.equal(count('quotes'), before);
  });

  test('слишком быстрая отправка после открытия формы → 425', async () => {
    const s2 = await startServer({ minFillMs: 1500 });
    try {
      const c = new Client(s2); await c.session();
      const res = await c.quote(validGeneralQuote());
      assert.equal(res.status, 425);
      s2.clock.t += 2000;
      assert.equal((await c.quote(validGeneralQuote())).status, 201);
    } finally { await s2.close(); }
  });

  test('лимит выдачи сессий на IP', async () => {
    const s2 = await startServer();
    try {
      const st = [];
      for (let i = 0; i < 25; i++) st.push((await s2.request({ path: '/api/session' })).status);
      assert.ok(st.includes(429));
    } finally { await s2.close(); }
  });
});

describe('ошибки и утечки', () => {
  test('ответы об ошибках не раскрывают внутренности', async () => {
    const c = await fresh();
    const res = await c.quote(null, { raw: '{bad json' });
    assert.equal(res.status, 400);
    assert.ok(res.json.requestId);
    assert.ok(!/at \w|\.mjs|\/home\/|node:|SyntaxError|sqlite/i.test(res.text));
  });

  test('внутренняя ошибка → 500 с requestId, без stack trace (stack — только в логе)', async () => {
    const c = await fresh();
    const original = srv.db.tx;
    srv.db.tx = () => { throw new Error('SQLITE_CORRUPT: /var/data/secret/path'); };
    try {
      const res = await c.quote(validGeneralQuote({ quantity: 4242 }));
      assert.equal(res.status, 500);
      assert.equal(res.json.error.code, 'internal');
      assert.ok(!res.text.includes('SQLITE') && !res.text.includes('/var/data'));
      const entry = srv.logs.find((l) => l.event === 'http.unhandled' && l.requestId === res.json.requestId);
      assert.ok(entry && entry.stack, 'подробности в защищенном логе');
    } finally { srv.db.tx = original; }
  });

  test('неизвестный Host → 421, некорректный URL → 400, неизвестный API → 404', async () => {
    assert.equal((await srv.request({ path: '/', headers: { Host: 'evil.example' } })).status, 421);
    assert.equal((await srv.request({ path: '//evil.example/x' })).status, 400);
    assert.equal((await srv.request({ path: '/api/admin' })).status, 404);
    assert.equal((await srv.request({ path: '/api/orders/101' })).status, 404);
  });

  test('логи не содержат ПДн, токенов и cookie', async () => {
    const c = await fresh();
    await c.quote(validProductQuote({ name: 'Уникальноеимя', phone: '+7 777 111 22 33', company: 'СекретнаяКомпания' }));
    const dump = JSON.stringify(srv.logs);
    for (const s of ['Уникальноеимя', '77771112233', 'СекретнаяКомпания', c.csrf, c.cookie.split('=')[1], '127.0.0.1']) {
      assert.ok(!dump.includes(s), `в логах найдено: ${s}`);
    }
  });

  test('заголовки безопасности и no-store на ответах API', async () => {
    const res = await srv.request({ path: '/api/health' });
    for (const h of ['content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'cross-origin-opener-policy', 'x-request-id']) assert.ok(res.headers[h], h);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(res.headers['x-powered-by'], undefined);
  });
});
