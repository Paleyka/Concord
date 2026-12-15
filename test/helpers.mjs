// Общие помощники тестов: сервер на случайном порту, клиент с cookie/CSRF, генераторы файлов.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { openDb } from '../server/store/db.mjs';
import { createFileStore } from '../server/store/files.mjs';
import { buildCatalog } from '../server/domain/catalog.mjs';
import { createApp } from '../server/app.mjs';
import { createLogger } from '../server/lib/log.mjs';
import { products, methods } from '../build/data.mjs';

export const ORIGIN = 'https://concord.test';
export const HOST = 'concord.test';
export const INACTIVE_SLUG = 'snyato-s-prodazhi';

export function testCatalog() {
  return buildCatalog([...products, { slug: INACTIVE_SLUG, name: 'Снятая позиция', min: 10, methods: ['laser'], active: false }], methods);
}

export async function startServer(overrides = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'concord-test-'));
  const staticDir = path.join(dir, 'static');
  fs.mkdirSync(path.join(staticDir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(staticDir, 'index.html'), '<!doctype html><title>ok</title>');
  fs.writeFileSync(path.join(staticDir, '404.html'), '<!doctype html><title>404</title>');
  fs.writeFileSync(path.join(staticDir, 'assets', 'app.js'), 'console.log(1)');
  // «Ловушки», которые никогда не должны отдаваться наружу
  fs.writeFileSync(path.join(staticDir, '.env'), 'SECRET=leak');
  fs.mkdirSync(path.join(staticDir, '.git'));
  fs.writeFileSync(path.join(staticDir, '.git', 'config'), '[core]');
  fs.writeFileSync(path.join(staticDir, 'backup.sql'), 'dump');
  fs.writeFileSync(path.join(staticDir, 'index.html.bak'), 'old');
  fs.writeFileSync(path.join(dir, 'outside.html'), 'outside');
  fs.symlinkSync(path.join(dir, 'outside.html'), path.join(staticDir, 'link.html'));

  const clock = { t: 1_800_000_000_000 };
  const now = () => clock.t;
  const config = {
    isProd: false,
    publicOrigin: ORIGIN,
    allowedHosts: [HOST],
    staticDir,
    dataDir: dir,
    trustedProxies: [],
    clientIpHeader: '',
    sessionKey: 'test-session-key-'.padEnd(48, 'x'),
    sessionTtlMs: 365 * 24 * 60 * 60 * 1000, // часы в тестах «прыгают», чтобы восстанавливать лимиты
    minFillMs: 0,
    upload: { maxBytes: 512 * 1024, quotaBytes: 64 * 1024 * 1024, perSession: 5, unattachedTtlMs: 2 * 60 * 60 * 1000 },
    retention: { quotesDays: 180, uploadsDays: 30 },
    ...overrides,
  };
  const db = openDb(path.join(dir, 'db.sqlite'));
  const files = createFileStore(path.join(dir, 'uploads'));
  const logs = [];
  const log = createLogger({ secret: 'log-secret', level: 'debug', sink: (l) => logs.push(JSON.parse(l)) });
  const app = createApp({ config, db, files, catalog: testCatalog(), log, now });
  const server = http.createServer((req, res) => app.handle(req, res));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  const request = ({ method = 'GET', path: p = '/', headers = {}, body } = {}) =>
    new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port, method, path: p, headers: { Host: HOST, ...headers } }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try { json = JSON.parse(text); } catch { /* не JSON */ }
          resolve({ status: res.statusCode, headers: res.headers, text, json });
        });
      });
      req.on('error', reject);
      if (body !== undefined) req.write(body);
      req.end();
    });

  const close = async () => {
    await new Promise((r) => server.close(r));
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  };
  return { port, dir, db, files, logs, clock, config, request, close };
}

let idemCounter = 0;
export const newIdem = () => `test-key-${process.pid}-${++idemCounter}-${Math.random().toString(16).slice(2, 10)}`;

// Клиент «браузера»: получает сессию и CSRF-токен, отправляет заявки и файлы.
export class Client {
  constructor(srv) { this.srv = srv; this.cookie = null; this.csrf = null; }
  async session() {
    const res = await this.srv.request({ path: '/api/session', headers: this.cookie ? { Cookie: this.cookie } : {} });
    const set = res.headers['set-cookie'];
    if (set) this.cookie = set[0].split(';')[0];
    this.csrf = res.json && res.json.csrf;
    return res;
  }
  headers(extra = {}) {
    return { Origin: ORIGIN, 'Sec-Fetch-Site': 'same-origin', Cookie: this.cookie, 'X-CSRF-Token': this.csrf, ...extra };
  }
  quote(body, { idem = newIdem(), headers = {}, raw } = {}) {
    if (this.tick) this.srv.clock.t += 10 * 60 * 1000;
    return this.srv.request({
      method: 'POST', path: '/api/quotes',
      headers: this.headers({ 'Content-Type': 'application/json', 'Idempotency-Key': idem, ...headers }),
      body: raw !== undefined ? raw : JSON.stringify(body),
    });
  }
  upload(buf, type, headers = {}) {
    if (this.tick) this.srv.clock.t += 60 * 60 * 1000;
    return this.srv.request({ method: 'POST', path: '/api/uploads', headers: this.headers({ 'Content-Type': type, ...headers }), body: buf });
  }
}

export const validProductQuote = (over = {}) => ({
  source: 'product', product: 'polo-corporate', method: 'embroidery', quantity: 50,
  name: 'Анна', phone: '+7 (700) 123-45-67', company: 'ТОО Пример', request: 'Вышивка на груди', ...over,
});
export const validGeneralQuote = (over = {}) => ({ source: 'cta', name: 'Анна', phone: '+77001234567', request: 'Нужны худи', quantity: 300, ...over });

/* ---------------- генераторы файлов ---------------- */
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
export function makePng(w = 2, h = 2) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc(Math.min(h, 4) * (1 + Math.min(w, 4) * 3));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
export function makeJpeg(w = 16, h = 8) {
  const sof = Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01]);
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, Buffer.from([0xff, 0xda, 0x00, 0x02, 0x00, 0x00, 0xff, 0xd9])]);
}
export function makeWebp(w = 10, h = 20) {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(22, 4); b.write('WEBP', 8, 'latin1'); b.write('VP8X', 12, 'latin1');
  b.writeUInt32LE(10, 16); b.writeUIntLE(w - 1, 24, 3); b.writeUIntLE(h - 1, 27, 3);
  return b;
}
export const makePdf = (body = '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n') => Buffer.from(`%PDF-1.7\n${body}trailer<</Root 1 0 R>>\n%%EOF\n`, 'latin1');
export const pdfWithStream = (content) => {
  const data = zlib.deflateSync(Buffer.from(content, 'latin1'));
  return Buffer.concat([Buffer.from('%PDF-1.7\n5 0 obj<</Type/ObjStm/Filter/FlateDecode/Length ' + data.length + '>>stream\n', 'latin1'), data, Buffer.from('\nendstream endobj\ntrailer<<>>\n%%EOF\n', 'latin1')]);
};
