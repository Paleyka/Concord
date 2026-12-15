// HTTP-приложение: маршрутизация, проверки безопасности и обработка ошибок.
// Порядок для изменяющих запросов: Host → лимит IP → Origin → сессия + CSRF → лимиты сессии → тип/размер → схема.
import crypto from 'node:crypto';
import { HttpError, E } from './lib/errors.mjs';
import { setSecurityHeaders, sendJson } from './http/headers.mjs';
import { readBody, parseJsonObject } from './http/body.mjs';
import { createStatic } from './http/static.mjs';
import { createClientIp } from './http/client-ip.mjs';
import { createLimiters } from './security/ratelimit.mjs';
import { createSessions, assertSameOrigin } from './security/session.mjs';
import { validateQuote } from './domain/quote.mjs';
import { sniff, ALLOWED_MIME } from './domain/filetype.mjs';

const IDEM_RE = /^[A-Za-z0-9-]{16,64}$/;
const QUOTE_BODY_LIMIT = 16 * 1024;
const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const newRef = () => {
  const bytes = crypto.randomBytes(8);
  return `Q-${Array.from(bytes, (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join('')}`;
};
const canonicalHash = (obj) => crypto.createHash('sha256').update(JSON.stringify(obj, Object.keys(obj).sort())).digest('base64url');

export function createApp({ config, db, files, catalog, log, now = () => Date.now() }) {
  const limiters = createLimiters(now);
  const clientIp = createClientIp({ trustedProxies: config.trustedProxies, header: config.clientIpHeader });
  const sessions = createSessions({ db, key: config.sessionKey, ttlMs: config.sessionTtlMs, now });
  const serveStatic = createStatic(config.staticDir);

  const limit = (limiter, key, ip, route) => {
    const r = limiter.take(key);
    if (!r.ok) {
      log.warn('security.rate_limited', { ip, route });
      throw E.rateLimited(r.retryAfter);
    }
  };

  const requireJson = (req) => {
    const ct = String(req.headers['content-type'] || '').toLowerCase().replace(/\s+/g, '');
    if (ct !== 'application/json' && ct !== 'application/json;charset=utf-8') throw E.unsupported();
  };

  // --- обработчики API ---
  const routes = {
    'GET /api/health': (req, res) => sendJson(res, 200, { ok: true }),

    'GET /api/session': (req, res, ctx) => {
      limit(limiters.sessionIp, `s:${ctx.ip}`, ctx.ip, 'session');
      const s = sessions.issue(req, res);
      sendJson(res, 200, { csrf: s.csrf, expiresAt: s.expiresAt });
    },

    'POST /api/uploads': async (req, res, ctx) => {
      assertSameOrigin(req, config.publicOrigin);
      const session = sessions.require(req);
      limit(limiters.uploadIp, `u:${ctx.ip}`, ctx.ip, 'uploads');
      limit(limiters.uploadSession, `u:${session.hash}`, ctx.ip, 'uploads');
      const declared = String(req.headers['content-type'] || '').toLowerCase().split(';')[0].trim();
      if (!ALLOWED_MIME.includes(declared)) {
        log.warn('upload.blocked', { ip: ctx.ip, reason: 'declared_type', mime: declared.slice(0, 60) });
        throw E.unsupported('Подходят PNG, JPG, WebP или PDF.');
      }
      if (db.countOpenUploads(session.hash) >= config.upload.perSession) throw E.rateLimited(600);
      if (db.totalUploadBytes() >= config.upload.quotaBytes) {
        log.alert('upload.quota_exhausted', {});
        throw E.insufficientStorage();
      }
      const buf = await readBody(req, { limit: config.upload.maxBytes, timeoutMs: 60_000 });
      const kind = sniff(buf);
      // Реальный формат должен совпасть с заявленным; иначе — отказ (fail closed), «починки» нет.
      if (!kind.ok || kind.mime !== declared) {
        log.warn('upload.blocked', { ip: ctx.ip, reason: kind.ok ? 'type_mismatch' : kind.reason, size: buf.length });
        throw E.unsupported(kind.reason === 'too_many_pixels' ? 'Изображение слишком большое по размеру в пикселях.' : 'Файл не прошел проверку. Подходят PNG, JPG, WebP или PDF без активного содержимого.');
      }
      const id = files.newId();
      files.write(id, buf);
      try {
        db.insertUpload(id, session.hash, kind.mime, buf.length, crypto.createHash('sha256').update(buf).digest('hex'), kind.width ?? null, kind.height ?? null, now());
      } catch (e) {
        files.remove(id);
        throw e;
      }
      log.info('upload.accepted', { ip: ctx.ip, mime: kind.mime, size: buf.length });
      sendJson(res, 201, { uploadId: id });
    },

    'POST /api/quotes': async (req, res, ctx) => {
      assertSameOrigin(req, config.publicOrigin);
      const session = sessions.require(req);
      limit(limiters.quoteIp, `q:${ctx.ip}`, ctx.ip, 'quotes');
      limit(limiters.quoteSession, `q:${session.hash}`, ctx.ip, 'quotes');
      const idem = req.headers['idempotency-key'];
      if (typeof idem !== 'string' || !IDEM_RE.test(idem)) throw E.badRequest('idempotency_key', 'Некорректный запрос.');
      requireJson(req);
      const body = parseJsonObject(await readBody(req, { limit: QUOTE_BODY_LIMIT, timeoutMs: 15_000 }));
      const { quote, honeypot } = validateQuote(body, catalog);

      if (honeypot) {
        // Боту отвечаем как обычно, но ничего не сохраняем и не отправляем.
        log.warn('security.honeypot', { ip: ctx.ip });
        return sendJson(res, 201, { ref: newRef() });
      }
      if (now() - session.createdAt < config.minFillMs) throw E.tooEarly(2); // форма заполнена «нечеловечески» быстро

      const payloadHash = canonicalHash(quote);
      const result = db.tx(() => {
        const existing = db.findQuote(session.hash, idem);
        if (existing) {
          if (existing.payload_hash !== payloadHash) throw E.conflict('idempotency_conflict', 'Повторный запрос с другими данными. Обновите страницу.');
          return { ref: existing.ref, replay: true };
        }
        const ref = newRef();
        const t = now();
        const data = { ...quote };
        delete data.uploadId;
        const quoteId = db.insertQuote(ref, session.hash, idem, payloadHash, JSON.stringify(data), t);
        if (quote.uploadId) {
          // Файл должен принадлежать этой же сессии, быть свежим и еще не привязанным (BOLA/IDOR, повторное использование).
          const attached = db.attachUpload(quoteId, quote.uploadId, session.hash, t - config.upload.unattachedTtlMs);
          if (attached !== 1) throw E.badRequest('invalid_field', 'Файл не найден. Загрузите его заново.', 'uploadId');
        }
        db.insertOutbox(quoteId, t);
        return { ref, replay: false };
      });
      if (!result.replay) log.info('quote.created', { quoteRef: result.ref, ip: ctx.ip });
      sendJson(res, result.replay ? 200 : 201, { ref: result.ref });
    },
  };
  const knownPaths = new Map();
  for (const key of Object.keys(routes)) {
    const [m, p] = key.split(' ');
    knownPaths.set(p, [...(knownPaths.get(p) || []), m]);
  }

  async function handle(req, res) {
    const requestId = crypto.randomUUID();
    const started = now();
    const ctx = { ip: clientIp(req), requestId };
    res.setHeader('X-Request-Id', requestId);
    setSecurityHeaders(res, { isProd: config.isProd });
    let pathname = '';
    try {
      // Host-заголовок из allowlist: защита от DNS rebinding и отравления кэша через Host.
      if (!config.allowedHosts.includes(String(req.headers.host || '').toLowerCase())) throw new HttpError(421, 'bad_host', 'Неверный адрес.');
      const url = req.url || '';
      if (url.length > 2048 || !url.startsWith('/') || url.startsWith('//')) throw E.badRequest('bad_url', 'Некорректный адрес.');
      pathname = url.split('?')[0];

      if (pathname === '/api' || pathname.startsWith('/api/')) {
        limit(limiters.apiIp, `a:${ctx.ip}`, ctx.ip, 'api');
        const handler = routes[`${req.method} ${pathname}`];
        if (!handler) {
          const allowed = knownPaths.get(pathname);
          throw allowed ? E.method(allowed.join(', ')) : E.notFound();
        }
        await handler(req, res, ctx);
      } else {
        limit(limiters.staticIp, `st:${ctx.ip}`, ctx.ip, 'static');
        serveStatic(req, res, pathname);
      }
    } catch (err) {
      const known = err instanceof HttpError;
      const status = known ? err.status : 500;
      if (!known) log.error('http.unhandled', { requestId, path: pathname.slice(0, 200), error: err?.message, stack: err?.stack });
      else if (status === 403 || status === 421) log.warn('security.denied', { requestId, ip: ctx.ip, code: err.code, path: pathname.slice(0, 200) });
      if (res.headersSent) return res.destroy();
      res.removeHeader('Set-Cookie');
      const body = { error: { code: known ? err.code : 'internal', message: known ? err.publicMessage : 'Внутренняя ошибка. Повторите позже.' }, requestId };
      if (known && err.field) body.error.field = err.field;
      sendJson(res, status, body, known && err.headers ? err.headers : {});
    } finally {
      res.once('finish', () => {
        if (pathname.startsWith('/api')) log.info('http.request', { requestId, method: req.method, path: pathname.slice(0, 200), status: res.statusCode, ms: now() - started, ip: ctx.ip });
      });
    }
  }

  return { handle };
}
