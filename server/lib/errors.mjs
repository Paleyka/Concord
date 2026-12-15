// Ошибки, которые безопасно показывать клиенту. Текст — заранее заданный, без внутренних деталей.
export class HttpError extends Error {
  constructor(status, code, message, { field, headers } = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.publicMessage = message;
    this.field = field;
    this.headers = headers;
  }
}

export const E = {
  badRequest: (code, message = 'Проверьте данные формы.', field) => new HttpError(400, code, message, { field }),
  forbidden: (code = 'forbidden', message = 'Запрос отклонен.') => new HttpError(403, code, message),
  csrf: () => new HttpError(403, 'csrf', 'Сессия устарела. Повторите отправку.'),
  notFound: () => new HttpError(404, 'not_found', 'Не найдено.'),
  method: (allow) => new HttpError(405, 'method_not_allowed', 'Метод не поддерживается.', { headers: { Allow: allow } }),
  conflict: (code, message) => new HttpError(409, code, message),
  tooLarge: (message = 'Слишком большой запрос.') => new HttpError(413, 'too_large', message),
  unsupported: (message = 'Неподдерживаемый формат.') => new HttpError(415, 'unsupported_media_type', message),
  tooEarly: (sec) => new HttpError(425, 'too_early', 'Повторите отправку через пару секунд.', { headers: { 'Retry-After': String(sec) } }),
  rateLimited: (sec) => new HttpError(429, 'rate_limited', 'Слишком много запросов. Попробуйте позже.', { headers: { 'Retry-After': String(Math.max(1, Math.ceil(sec))) } }),
  insufficientStorage: () => new HttpError(507, 'storage_full', 'Сервис временно не принимает файлы. Отправьте файл в WhatsApp.'),
  unavailable: () => new HttpError(503, 'unavailable', 'Сервис временно недоступен.'),
};
