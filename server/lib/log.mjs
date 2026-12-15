// Структурированные логи (JSON lines в stdout → централизованный сбор).
// Только разрешенные поля примитивных типов: ПДн, токены, cookie, тела запросов в лог не попадают.
import crypto from 'node:crypto';

const ALLOWED_FIELDS = new Set([
  'requestId', 'method', 'path', 'status', 'ms', 'code', 'ip', 'reason', 'route', 'mime', 'size',
  'quoteRef', 'attempts', 'count', 'port', 'env', 'error', 'stack', 'limit', 'kind', 'deleted',
]);
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g; // защита от подделки строк лога

const clean = (v) => {
  if (typeof v === 'number' || typeof v === 'boolean' || v === null) return v;
  return String(v).replace(CONTROL, ' ').slice(0, 2000);
};

export function createLogger({ secret, sink = (line) => process.stdout.write(line + '\n'), level = 'info' } = {}) {
  const order = { debug: 10, info: 20, warn: 30, error: 40, alert: 50 };
  const min = order[level] ?? 20;
  // IP — персональные данные: в логах храним только HMAC (сопоставимо для расследований, но не раскрывает адрес).
  const ipHash = (ip) => (ip ? crypto.createHmac('sha256', secret).update(String(ip)).digest('base64url').slice(0, 16) : undefined);
  const write = (lvl, event, fields = {}) => {
    if ((order[lvl] ?? 0) < min) return;
    const out = { t: new Date().toISOString(), level: lvl, event: clean(event) };
    for (const [k, v] of Object.entries(fields)) {
      if (!ALLOWED_FIELDS.has(k) || v === undefined) continue;
      out[k] = k === 'ip' ? ipHash(v) : clean(v);
    }
    sink(JSON.stringify(out));
  };
  return {
    ipHash,
    debug: (e, f) => write('debug', e, f),
    info: (e, f) => write('info', e, f),
    warn: (e, f) => write('warn', e, f),
    error: (e, f) => write('error', e, f),
    // alert — события, на которые настраиваются оповещения (см. SECURITY.md, раздел «Мониторинг»)
    alert: (e, f) => write('alert', e, f),
  };
}
