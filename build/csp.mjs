// Единый источник Content-Security-Policy для статической сборки (meta) и сервера (заголовок).
// Никаких 'unsafe-inline' / 'unsafe-eval': разрешен только один встроенный скрипт по sha256-хешу.
import crypto from 'node:crypto';

// Единственный встроенный скрипт: помечает документ классом .js до отрисовки (для анимаций).
export const BOOT_SCRIPT = "document.documentElement.classList.add('js')";
export const bootHash = () => `'sha256-${crypto.createHash('sha256').update(BOOT_SCRIPT, 'utf8').digest('base64')}'`;

// Разрешенные источники для встраиваемой карты (только HTTPS, только эти хосты).
export const MAP_FRAME_ORIGINS = ['https://yandex.kz', 'https://yandex.ru'];

export function cspDirectives({ forMeta = false } = {}) {
  const d = {
    'default-src': ["'none'"],
    'script-src': ["'self'", bootHash()],
    'style-src': ["'self'"],
    'img-src': ["'self'", 'data:'],
    'font-src': ["'self'"],
    'connect-src': ["'self'"],
    'frame-src': MAP_FRAME_ORIGINS,
    'form-action': ["'self'"],
    'base-uri': ["'none'"],
    'object-src': ["'none'"],
    'manifest-src': ["'self'"],
    'require-trusted-types-for': ["'script'"],
    'trusted-types': ["'none'"],
    'upgrade-insecure-requests': [],
  };
  // frame-ancestors/report-to не действуют в <meta>; в заголовке сервера — обязательны.
  if (!forMeta) d['frame-ancestors'] = ["'none'"];
  return d;
}

export const cspString = (opts) =>
  Object.entries(cspDirectives(opts)).map(([k, v]) => (v.length ? `${k} ${v.join(' ')}` : k)).join('; ');
