// Раздача статики: path traversal, dot-файлы, бэкапы, symlink, методы, заголовки.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers.mjs';

let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.close(); });

test('главная страница отдается с заголовками безопасности', async () => {
  const res = await srv.request({ path: '/' });
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /^text\/html/);
  const csp = res.headers['content-security-policy'];
  assert.ok(csp.includes("frame-ancestors 'none'") && csp.includes("default-src 'none'") && !csp.includes('unsafe-inline') && !csp.includes('unsafe-eval'));
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-frame-options'], 'DENY');
  assert.equal(res.headers['cache-control'], 'no-cache');
});

test('секреты, служебные файлы и бэкапы не отдаются', async () => {
  for (const p of ['/.env', '/.git/config', '/.git/', '/backup.sql', '/index.html.bak', '/link.html', '/outside.html', '/assets/', '/db.sqlite', '/uploads/', '/package.json', '/server/app.mjs']) {
    const res = await srv.request({ path: p });
    assert.equal(res.status, 404, p);
    assert.ok(!res.text.includes('SECRET=leak') && !res.text.includes('[core]') && !res.text.includes('outside') && !res.text.includes('dump'), p);
  }
});

test('path traversal (в т.ч. кодированный) не выходит за пределы dist', async () => {
  for (const p of ['/../outside.html', '/%2e%2e/outside.html', '/%2e%2e%2foutside.html', '/assets/..%2f..%2foutside.html', '/assets/%2e%2e/%2e%2e/etc/passwd', '/..%5c..%5coutside.html']) {
    const res = await srv.request({ path: p });
    assert.ok([400, 404].includes(res.status), `${p} → ${res.status}`);
    assert.ok(!res.text.includes('outside') || res.text.includes('404'), p);
  }
  assert.equal((await srv.request({ path: '/index.html%00.png' })).status, 400);
  assert.equal((await srv.request({ path: '/%E0%A4%A' })).status, 400);
});

test('разрешены только GET и HEAD', async () => {
  assert.equal((await srv.request({ method: 'HEAD', path: '/' })).status, 200);
  for (const m of ['POST', 'PUT', 'DELETE', 'TRACE', 'PATCH']) assert.equal((await srv.request({ method: m, path: '/index.html' })).status, 405, m);
});

test('404 — с теми же заголовками безопасности и без деталей сервера', async () => {
  const res = await srv.request({ path: '/net-takoy-stranicy.html' });
  assert.equal(res.status, 404);
  assert.ok(res.headers['content-security-policy']);
  assert.ok(!/\/tmp\/|node|stack/i.test(res.text));
});
