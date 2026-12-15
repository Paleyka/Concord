// Раздача собранного сайта (dist/). Только GET/HEAD, только файлы из allowlist расширений,
// никаких dot-файлов (.env, .git), никакого листинга каталогов, защита от path traversal и symlink-обхода.
import fs from 'node:fs';
import path from 'node:path';
import { E } from '../lib/errors.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};
const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/; // сегмент пути: без точек в начале, без спецсимволов

export function createStatic(rootDir) {
  const root = fs.realpathSync(rootDir);
  const notFoundPage = path.join(root, '404.html');

  // Возвращает абсолютный путь к существующему файлу внутри root или null.
  const resolve = (pathname) => {
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { throw E.badRequest('bad_path', 'Некорректный адрес.'); }
    if (decoded.includes('\0') || decoded.includes('\\')) throw E.badRequest('bad_path', 'Некорректный адрес.');
    let rel = decoded.endsWith('/') ? `${decoded}index.html` : decoded;
    const segments = rel.split('/').filter(Boolean);
    if (!segments.length || !segments.every((s) => SEGMENT.test(s) && s !== '..' && !s.includes('..'))) return null;
    const ext = path.extname(segments[segments.length - 1]).toLowerCase();
    if (!TYPES[ext]) return null;
    const candidate = path.join(root, ...segments);
    if (!candidate.startsWith(root + path.sep)) return null;
    let real;
    try { real = fs.realpathSync(candidate); } catch { return null; }
    if (!real.startsWith(root + path.sep)) return null; // symlink за пределы dist
    const st = fs.statSync(real);
    return st.isFile() ? { file: real, ext, st } : null;
  };

  return function serveStatic(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw E.method('GET, HEAD');
    let hit = resolve(pathname);
    let status = 200;
    if (!hit) {
      status = 404;
      hit = fs.existsSync(notFoundPage) ? { file: notFoundPage, ext: '.html', st: fs.statSync(notFoundPage) } : null;
      if (!hit) throw E.notFound();
    }
    const etag = `W/"${hit.st.size.toString(16)}-${Math.floor(hit.st.mtimeMs).toString(16)}"`;
    res.setHeader('Content-Type', TYPES[hit.ext]);
    res.setHeader('Cache-Control', hit.ext === '.html' ? 'no-cache' : hit.ext === '.woff2' ? 'public, max-age=2592000' : 'public, max-age=86400');
    if (status === 200) {
      res.setHeader('ETag', etag);
      if (req.headers['if-none-match'] === etag) { res.statusCode = 304; return res.end(); }
    }
    res.statusCode = status;
    res.setHeader('Content-Length', hit.st.size);
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(hit.file);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  };
}
