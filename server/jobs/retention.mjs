// Сроки хранения: персональные данные не хранятся дольше необходимого.
const DAY = 24 * 60 * 60 * 1000;

export function createRetention({ db, files, config, log, now = () => Date.now() }) {
  function runOnce() {
    const t = now();
    const sessions = db.deleteExpiredSessions(t);
    const uploadIds = db.expiredUploads(t - config.retention.uploadsDays * DAY, t - config.upload.unattachedTtlMs);
    for (const id of uploadIds) {
      files.remove(id); // сначала файл, потом запись: при сбое останется запись без файла, а не файл без учета
      db.deleteUpload(id);
    }
    // Заявки удаляются после срока хранения; связанные outbox удаляются каскадно, uploads — отвязываются.
    const quotes = db.deleteOldQuotes(t - config.retention.quotesDays * DAY);
    const strays = files.removeStrays(db.allUploadIds());
    log.info('retention.run', { deleted: sessions + uploadIds.length + quotes + strays });
    return { sessions, uploads: uploadIds.length, quotes, strays };
  }
  let timer = null;
  return {
    runOnce,
    start(intervalMs = 60 * 60 * 1000) {
      timer = setInterval(() => { try { runOnce(); } catch (e) { log.error('retention.error', { error: e.message }); } }, intervalMs);
      timer.unref();
    },
    stop: () => clearInterval(timer),
  };
}
