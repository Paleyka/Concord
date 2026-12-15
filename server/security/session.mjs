// Анонимная сессия для форм: HttpOnly/Secure/SameSite=Strict cookie с префиксом __Host-.
// Идентификатор генерирует только сервер (защита от session fixation); в БД хранится лишь его SHA-256.
// CSRF-токен = HMAC(секрет, sid): привязан к сессии, сравнивается за постоянное время.
import crypto from 'node:crypto';
import { E } from '../lib/errors.mjs';

export const COOKIE = '__Host-cg_sid';
const SID_RE = /^[A-Za-z0-9_-]{43}$/;

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('base64url');

function readCookie(req, name) {
  const raw = req.headers.cookie;
  if (typeof raw !== 'string' || raw.length > 4096) return null;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export function createSessions({ db, key, ttlMs, now = () => Date.now() }) {
  const csrfFor = (sid) => crypto.createHmac('sha256', key).update(`csrf:${sid}`).digest('base64url');

  const getSid = (req) => {
    const sid = readCookie(req, COOKIE);
    return sid && SID_RE.test(sid) ? sid : null;
  };

  const lookup = (sid) => {
    const row = db.getSession(sha256(sid));
    return row && row.expires_at > now() ? row : null;
  };

  return {
    // GET /api/session: продлевать существующую сессию не нужно — выдаем токен для действующей или создаем новую.
    issue(req, res) {
      let sid = getSid(req);
      let row = sid ? lookup(sid) : null;
      if (!row) {
        sid = crypto.randomBytes(32).toString('base64url');
        const t = now();
        db.createSession(sha256(sid), t, t + ttlMs);
        row = { id_hash: sha256(sid), created_at: t, expires_at: t + ttlMs };
        res.setHeader('Set-Cookie', `${COOKIE}=${sid}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.floor(ttlMs / 1000)}`);
      }
      return { csrf: csrfFor(sid), expiresAt: row.expires_at };
    },

    // Для изменяющих запросов: действующая сессия + верный CSRF-токен, иначе 403 (fail closed).
    require(req) {
      const sid = getSid(req);
      const row = sid ? lookup(sid) : null;
      if (!row) throw E.csrf();
      const token = req.headers['x-csrf-token'];
      if (typeof token !== 'string' || token.length > 200) throw E.csrf();
      const a = Buffer.from(token);
      const b = Buffer.from(csrfFor(sid));
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw E.csrf();
      return { hash: row.id_hash, createdAt: row.created_at };
    },
  };
}

// Проверка происхождения для изменяющих запросов: Origin обязателен и должен совпадать с сайтом.
export function assertSameOrigin(req, publicOrigin) {
  const origin = req.headers.origin;
  if (origin !== publicOrigin) throw E.forbidden('bad_origin');
  const site = req.headers['sec-fetch-site'];
  if (site !== undefined && site !== 'same-origin') throw E.forbidden('bad_origin');
}
