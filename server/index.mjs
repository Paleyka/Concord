// Точка входа сервера CONCORD: статический сайт + API заявок за одним origin.
// Запуск: node --disable-warning=ExperimentalWarning server/index.mjs (см. README / Dockerfile)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, ConfigError } from './config.mjs';
import { createLogger } from './lib/log.mjs';
import { openDb } from './store/db.mjs';
import { createFileStore } from './store/files.mjs';
import { buildCatalog } from './domain/catalog.mjs';
import { createApp } from './app.mjs';
import { createTelegramNotifier } from './notify/telegram.mjs';
import { createOutbox } from './jobs/outbox.mjs';
import { createRetention } from './jobs/retention.mjs';

let config;
try {
  config = loadConfig();
} catch (err) {
  // Fail closed: без валидной конфигурации сервер не стартует. Значения секретов в сообщениях не выводятся.
  if (err instanceof ConfigError) {
    process.stderr.write(JSON.stringify({ t: new Date().toISOString(), level: 'alert', event: 'startup.config_invalid', message: err.message }) + '\n');
    process.exit(78);
  }
  throw err;
}
const log = createLogger({ secret: config.logKey, level: config.logLevel });

fs.mkdirSync(config.dataDir, { recursive: true, mode: 0o700 });
if (!fs.existsSync(path.join(config.staticDir, 'index.html'))) {
  log.error('startup.no_static', {});
  process.exit(1);
}
const db = openDb(path.join(config.dataDir, 'concord.sqlite'));
const files = createFileStore(path.join(config.dataDir, 'uploads'));
const catalog = buildCatalog();
const app = createApp({ config, db, files, catalog, log });

const notifier = config.telegram.token ? createTelegramNotifier(config.telegram) : null;
if (!notifier) log.warn('startup.notifier_disabled', {});
const outbox = createOutbox({ db, files, notifier, log });
const retention = createRetention({ db, files, config, log });

const server = http.createServer({
  maxHeaderSize: 16 * 1024,
  requestTimeout: 90_000, // весь запрос, включая загрузку файла (защита от медленных запросов)
  headersTimeout: 15_000, // заголовки (slowloris)
  keepAliveTimeout: 5_000,
  connectionsCheckingInterval: 2_000,
}, (req, res) => { app.handle(req, res); });
server.maxConnections = 2048;
server.maxRequestsPerSocket = 200;

server.listen(config.port, config.host, () => {
  log.info('startup.listening', { port: config.port, env: config.isProd ? 'production' : 'development' });
  outbox.start();
  retention.start();
  retention.runOnce();
});

const shutdown = () => {
  log.info('shutdown', {});
  outbox.stop();
  retention.stop();
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
// Неожиданная ошибка — состояние процесса не гарантировано: логируем и падаем, оркестратор перезапустит (fail closed).
process.on('uncaughtException', (e) => { log.error('process.uncaught', { error: e.message, stack: e.stack }); process.exit(1); });
process.on('unhandledRejection', (e) => { log.error('process.unhandled_rejection', { error: String(e && e.message) }); process.exit(1); });
