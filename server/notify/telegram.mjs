// Доставка заявок менеджеру в Telegram. Внешний сервис считается недоверенным:
// фиксированный хост, таймаут, запрет редиректов, ограничение размера ответа, проверка формата ответа.
// Текст отправляется без parse_mode — разметка/HTML из заявки не интерпретируется.
const API_HOST = 'https://api.telegram.org';
const MAX_RESPONSE = 64 * 1024;

async function readLimited(res) {
  const reader = res.body?.getReader();
  if (!reader) return '';
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_RESPONSE) { await reader.cancel(); throw new Error('response too large'); }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export function createTelegramNotifier({ token, chatId, fetchImpl = fetch, timeoutMs = 10_000, baseUrl = API_HOST }) {
  const call = async (method, init) => {
    const res = await fetchImpl(`${baseUrl}/bot${token}/${method}`, { ...init, redirect: 'error', signal: AbortSignal.timeout(timeoutMs) });
    const body = await readLimited(res);
    let json;
    try { json = JSON.parse(body); } catch { throw new Error(`telegram ${method}: bad response ${res.status}`); }
    if (!res.ok || !json || json.ok !== true) throw new Error(`telegram ${method}: status ${res.status}`); // токен в сообщение не попадает
  };
  return {
    async send({ text, file }) {
      await call('sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      });
      if (file) {
        const form = new FormData();
        form.set('chat_id', chatId);
        form.set('caption', file.caption);
        form.set('document', new Blob([file.data], { type: 'application/octet-stream' }), file.name);
        await call('sendDocument', { method: 'POST', body: form });
      }
    },
  };
}
