// Приватное файловое хранилище загрузок: отдельный каталог вне dist/ (не раздается веб-сервером),
// имя файла — только серверный случайный ID (имя от клиента нигде не используется), права 0600.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ID_RE = /^[A-Za-z0-9_-]{24}$/;

export function createFileStore(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const root = fs.realpathSync(dir);
  const pathFor = (id) => {
    if (!ID_RE.test(id)) throw new Error('bad upload id'); // путь формируется только из проверенного внутреннего ID
    return path.join(root, id);
  };
  return {
    newId: () => crypto.randomBytes(18).toString('base64url'), // 24 символа, 144 бита случайности
    write(id, buf) {
      const file = pathFor(id);
      const tmp = `${file}.tmp`;
      fs.writeFileSync(tmp, buf, { flag: 'wx', mode: 0o600 });
      fs.renameSync(tmp, file);
    },
    read: (id) => fs.readFileSync(pathFor(id)),
    remove(id) {
      try { fs.unlinkSync(pathFor(id)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    },
    list: () => fs.readdirSync(root).filter((n) => ID_RE.test(n)),
    removeStrays(known) {
      // Файлы без записи в БД (например, после сбоя между записью файла и транзакцией) удаляются.
      const set = new Set(known);
      let n = 0;
      for (const name of fs.readdirSync(root)) {
        if (name.endsWith('.tmp') || (ID_RE.test(name) && !set.has(name))) { fs.rmSync(path.join(root, name), { force: true }); n++; }
      }
      return n;
    },
  };
}
