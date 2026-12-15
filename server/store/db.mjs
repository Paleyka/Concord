// Хранилище на встроенном SQLite (без внешних зависимостей). Все запросы — только параметризованные
// (prepared statements), никакой конкатенации SQL с данными. Целостность — транзакции + UNIQUE + CHECK.
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
PRAGMA secure_delete = ON;
CREATE TABLE IF NOT EXISTS sessions (
  id_hash    TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL CHECK (expires_at > created_at)
);
CREATE TABLE IF NOT EXISTS quotes (
  id           INTEGER PRIMARY KEY,
  ref          TEXT NOT NULL UNIQUE,
  session_hash TEXT NOT NULL,
  idem_key     TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  data         TEXT NOT NULL,
  created_at   INTEGER NOT NULL,
  UNIQUE (session_hash, idem_key)
);
CREATE TABLE IF NOT EXISTS uploads (
  id           TEXT PRIMARY KEY CHECK (length(id) = 24),
  session_hash TEXT NOT NULL,
  mime         TEXT NOT NULL CHECK (mime IN ('image/png','image/jpeg','image/webp','application/pdf')),
  size         INTEGER NOT NULL CHECK (size > 0),
  sha256       TEXT NOT NULL,
  width        INTEGER,
  height       INTEGER,
  created_at   INTEGER NOT NULL,
  quote_id     INTEGER UNIQUE REFERENCES quotes(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS uploads_session ON uploads(session_hash, quote_id);
CREATE TABLE IF NOT EXISTS outbox (
  id         INTEGER PRIMARY KEY,
  quote_id   INTEGER NOT NULL UNIQUE REFERENCES quotes(id) ON DELETE CASCADE,
  status     TEXT NOT NULL CHECK (status IN ('pending','sent','failed')),
  attempts   INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  next_at    INTEGER NOT NULL,
  sent_at    INTEGER
);
CREATE INDEX IF NOT EXISTS outbox_due ON outbox(status, next_at);
`;

export function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  const q = (sql) => db.prepare(sql);
  const st = {
    getSession: q('SELECT id_hash, created_at, expires_at FROM sessions WHERE id_hash = ?'),
    createSession: q('INSERT INTO sessions (id_hash, created_at, expires_at) VALUES (?, ?, ?)'),
    findQuote: q('SELECT id, ref, payload_hash FROM quotes WHERE session_hash = ? AND idem_key = ?'),
    insertQuote: q('INSERT INTO quotes (ref, session_hash, idem_key, payload_hash, data, created_at) VALUES (?, ?, ?, ?, ?, ?)'),
    attachUpload: q('UPDATE uploads SET quote_id = ? WHERE id = ? AND session_hash = ? AND quote_id IS NULL AND created_at > ?'),
    insertOutbox: q("INSERT INTO outbox (quote_id, status, attempts, next_at) VALUES (?, 'pending', 0, ?)"),
    countOpenUploads: q('SELECT COUNT(*) AS n FROM uploads WHERE session_hash = ? AND quote_id IS NULL'),
    totalUploadBytes: q('SELECT COALESCE(SUM(size), 0) AS n FROM uploads'),
    insertUpload: q('INSERT INTO uploads (id, session_hash, mime, size, sha256, width, height, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    dueOutbox: q(`SELECT o.id, o.attempts, q.ref, q.data, q.created_at, u.id AS upload_id, u.mime AS upload_mime
                  FROM outbox o JOIN quotes q ON q.id = o.quote_id LEFT JOIN uploads u ON u.quote_id = q.id
                  WHERE o.status = 'pending' AND o.next_at <= ? ORDER BY o.next_at LIMIT ?`),
    markSent: q("UPDATE outbox SET status = 'sent', sent_at = ?, attempts = attempts + 1 WHERE id = ? AND status = 'pending'"),
    markRetry: q("UPDATE outbox SET attempts = attempts + 1, next_at = ? WHERE id = ? AND status = 'pending'"),
    markFailed: q("UPDATE outbox SET status = 'failed', attempts = attempts + 1 WHERE id = ? AND status = 'pending'"),
    deleteExpiredSessions: q('DELETE FROM sessions WHERE expires_at <= ?'),
    expiredUploads: q('SELECT id FROM uploads WHERE created_at <= ? OR (quote_id IS NULL AND created_at <= ?)'),
    deleteUpload: q('DELETE FROM uploads WHERE id = ?'),
    deleteOldQuotes: q('DELETE FROM quotes WHERE created_at <= ?'),
    allUploadIds: q('SELECT id FROM uploads'),
  };

  // Транзакция BEGIN IMMEDIATE: запись сериализуется на уровне БД — нет гонок между параллельными запросами.
  const tx = (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const r = fn();
      db.exec('COMMIT');
      return r;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };

  return {
    raw: db,
    tx,
    close: () => db.close(),
    getSession: (h) => st.getSession.get(h),
    createSession: (h, c, e) => st.createSession.run(h, c, e),
    findQuote: (s, k) => st.findQuote.get(s, k),
    insertQuote: (...a) => Number(st.insertQuote.run(...a).lastInsertRowid),
    attachUpload: (quoteId, uploadId, s, since) => Number(st.attachUpload.run(quoteId, uploadId, s, since).changes),
    insertOutbox: (quoteId, at) => st.insertOutbox.run(quoteId, at),
    countOpenUploads: (s) => Number(st.countOpenUploads.get(s).n),
    totalUploadBytes: () => Number(st.totalUploadBytes.get().n),
    insertUpload: (...a) => st.insertUpload.run(...a),
    dueOutbox: (now, limit) => st.dueOutbox.all(now, limit),
    markSent: (id, at) => Number(st.markSent.run(at, id).changes),
    markRetry: (id, at) => st.markRetry.run(at, id),
    markFailed: (id) => st.markFailed.run(id),
    deleteExpiredSessions: (now) => Number(st.deleteExpiredSessions.run(now).changes),
    expiredUploads: (olderThan, orphanBefore) => st.expiredUploads.all(olderThan, orphanBefore).map((r) => r.id),
    deleteUpload: (id) => st.deleteUpload.run(id),
    deleteOldQuotes: (before) => Number(st.deleteOldQuotes.run(before).changes),
    allUploadIds: () => st.allUploadIds.all().map((r) => r.id),
  };
}
