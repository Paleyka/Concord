// Фоновая доставка заявок (transactional outbox): заявка сохраняется вместе с записью outbox в одной транзакции,
// отправка идет отдельно — медленный/недоступный Telegram не блокирует прием заявок.
// Повторы с экспоненциальной задержкой, ограниченное число попыток, circuit breaker.
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'application/pdf': 'pdf' };
const SOURCES = { modal: 'Окно «Рассчитать заказ»', cta: 'Форма «Есть задача?»', product: 'Карточка товара' };

export function formatQuote(ref, data, createdAt) {
  const lines = [`Заявка ${ref}`, `Источник: ${SOURCES[data.source] || data.source}`];
  if (data.productName) lines.push(`Товар: ${data.productName}`);
  if (data.methodName) lines.push(`Нанесение: ${data.methodName}`);
  if (data.quantity) lines.push(`Тираж: ${data.quantity} шт.`);
  lines.push(`Имя: ${data.name}`, `Телефон: ${data.phone}`);
  if (data.whatsapp) lines.push(`WhatsApp: ${data.whatsapp}`);
  if (data.company) lines.push(`Компания: ${data.company}`);
  if (data.request) lines.push('', `Задача: ${data.request}`);
  lines.push('', `Получена: ${new Date(createdAt).toISOString()}`);
  return lines.join('\n').slice(0, 4000);
}

export function createOutbox({ db, files, notifier, log, now = () => Date.now(), maxAttempts = 10, batch = 5 }) {
  let running = false;
  let failures = 0;
  let openUntil = 0;

  const backoff = (attempts) => Math.min(60 * 60_000, 30_000 * 2 ** attempts);

  async function runOnce() {
    if (running || !notifier) return 0;
    if (now() < openUntil) return 0; // circuit breaker открыт
    running = true;
    let sent = 0;
    try {
      for (const row of db.dueOutbox(now(), batch)) {
        try {
          const data = JSON.parse(row.data);
          const file = row.upload_id
            ? { data: files.read(row.upload_id), name: `${row.ref}-logo.${EXT[row.upload_mime]}`, caption: `Логотип к заявке ${row.ref}` }
            : null;
          await notifier.send({ text: formatQuote(row.ref, data, row.created_at), file });
          db.markSent(row.id, now());
          failures = 0;
          sent++;
        } catch (e) {
          failures++;
          if (row.attempts + 1 >= maxAttempts) {
            db.markFailed(row.id);
            log.alert('notify.failed_permanently', { quoteRef: row.ref, attempts: row.attempts + 1, error: e.message });
          } else {
            db.markRetry(row.id, now() + backoff(row.attempts));
            log.warn('notify.retry', { quoteRef: row.ref, attempts: row.attempts + 1, error: e.message });
          }
          if (failures >= 5) {
            openUntil = now() + 5 * 60_000;
            log.alert('notify.circuit_open', { count: failures });
            break;
          }
        }
      }
    } finally {
      running = false;
    }
    return sent;
  }

  let timer = null;
  return {
    runOnce,
    start(intervalMs = 5000) {
      timer = setInterval(() => { runOnce().catch((e) => log.error('notify.loop', { error: e.message })); }, intervalMs);
      timer.unref();
    },
    stop: () => clearInterval(timer),
  };
}
