// Конфигурация из переменных окружения. Fail closed: в production при любой неоднозначности сервер не стартует.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export class ConfigError extends Error {}

const int = (env, name, def, min, max) => {
  const raw = env[name];
  if (raw === undefined || raw === '') return def;
  if (!/^\d{1,10}$/.test(raw)) throw new ConfigError(`${name}: ожидается целое число`);
  const n = Number(raw);
  if (n < min || n > max) throw new ConfigError(`${name}: допустимо ${min}…${max}`);
  return n;
};

// Секрет из переменной NAME или из файла NAME_FILE (Docker/K8s secrets). Оба сразу — ошибка.
const secret = (env, name) => {
  const direct = env[name];
  const file = env[`${name}_FILE`];
  if (direct && file) throw new ConfigError(`${name} и ${name}_FILE заданы одновременно`);
  if (file) return fs.readFileSync(file, 'utf8').trim();
  return direct ? direct.trim() : '';
};

const parseOrigin = (value, isProd) => {
  let u;
  try { u = new URL(value); } catch { throw new ConfigError('PUBLIC_ORIGIN: некорректный URL'); }
  if (u.origin !== value) throw new ConfigError('PUBLIC_ORIGIN: укажите только origin без пути, например https://concord.kz');
  if (isProd && u.protocol !== 'https:') throw new ConfigError('PUBLIC_ORIGIN: в production только https');
  return u;
};

const parseProxies = (raw) => {
  const list = (raw || '').split(',').map((s) => s.trim()).filter(Boolean);
  for (const item of list) {
    const [ip, prefix] = item.split('/');
    if (!net.isIP(ip)) throw new ConfigError(`TRUSTED_PROXIES: некорректный адрес ${item}`);
    if (prefix !== undefined && !/^\d{1,3}$/.test(prefix)) throw new ConfigError(`TRUSTED_PROXIES: некорректная маска ${item}`);
  }
  return list;
};

export function loadConfig(env = process.env) {
  const isProd = env.NODE_ENV === 'production';
  const origin = parseOrigin(env.PUBLIC_ORIGIN || (isProd ? '' : 'http://localhost:8080'), isProd);

  const clientIpHeader = (env.CLIENT_IP_HEADER || '').toLowerCase();
  if (clientIpHeader && !['cf-connecting-ip', 'x-forwarded-for', 'x-real-ip', 'true-client-ip'].includes(clientIpHeader)) {
    throw new ConfigError('CLIENT_IP_HEADER: допустимы cf-connecting-ip, x-forwarded-for, x-real-ip, true-client-ip');
  }
  const trustedProxies = parseProxies(env.TRUSTED_PROXIES);
  if (clientIpHeader && !trustedProxies.length) throw new ConfigError('CLIENT_IP_HEADER требует TRUSTED_PROXIES');

  const telegram = { token: secret(env, 'TELEGRAM_BOT_TOKEN'), chatId: secret(env, 'TELEGRAM_CHAT_ID') };
  if (telegram.token && !/^\d{5,12}:[A-Za-z0-9_-]{30,64}$/.test(telegram.token)) throw new ConfigError('TELEGRAM_BOT_TOKEN: неверный формат');
  if (telegram.chatId && !/^(-?\d{1,20}|@[A-Za-z0-9_]{5,32})$/.test(telegram.chatId)) throw new ConfigError('TELEGRAM_CHAT_ID: неверный формат');

  let logKey = secret(env, 'LOG_HMAC_KEY');
  let sessionKey = secret(env, 'SESSION_SECRET');
  if (isProd) {
    if (!telegram.token || !telegram.chatId) throw new ConfigError('В production обязательны TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID: иначе заявки никто не увидит');
    if (logKey.length < 32) throw new ConfigError('LOG_HMAC_KEY: минимум 32 символа');
    if (sessionKey.length < 32) throw new ConfigError('SESSION_SECRET: минимум 32 символа');
    if (logKey === sessionKey) throw new ConfigError('LOG_HMAC_KEY и SESSION_SECRET должны различаться');
  } else {
    // Для разработки — случайные ключи на время запуска (никогда не берутся из репозитория).
    logKey ||= crypto.randomBytes(32).toString('base64url');
    sessionKey ||= crypto.randomBytes(32).toString('base64url');
  }

  return Object.freeze({
    isProd,
    host: env.HOST || '127.0.0.1',
    port: int(env, 'PORT', 8080, 1, 65535),
    publicOrigin: origin.origin,
    allowedHosts: Object.freeze([origin.host]),
    staticDir: path.resolve(env.STATIC_DIR || path.join(ROOT, 'dist')),
    dataDir: path.resolve(env.DATA_DIR || path.join(ROOT, 'data')),
    trustedProxies: Object.freeze(trustedProxies),
    clientIpHeader,
    telegram: Object.freeze(telegram),
    logKey,
    sessionKey,
    logLevel: env.LOG_LEVEL || 'info',
    sessionTtlMs: 2 * 60 * 60 * 1000,
    minFillMs: int(env, 'MIN_FILL_MS', 1500, 0, 60000),
    upload: Object.freeze({
      maxBytes: int(env, 'UPLOAD_MAX_BYTES', 10 * 1024 * 1024, 1024, 50 * 1024 * 1024),
      quotaBytes: int(env, 'UPLOAD_QUOTA_BYTES', 2 * 1024 * 1024 * 1024, 1024 * 1024, 4_000_000_000),
      perSession: 5,
      unattachedTtlMs: 2 * 60 * 60 * 1000,
    }),
    retention: Object.freeze({
      quotesDays: int(env, 'QUOTE_RETENTION_DAYS', 180, 1, 3650),
      uploadsDays: int(env, 'UPLOAD_RETENTION_DAYS', 30, 1, 365),
    }),
  });
}
