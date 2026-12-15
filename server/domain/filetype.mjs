// Определение реального формата файла по сигнатуре и структуре (magic bytes), а не по имени и MIME из запроса.
// Разрешены только PNG, JPEG, WebP и PDF. SVG, HTML, архивы, офисные документы, исполняемые файлы — запрещены.
import zlib from 'node:zlib';

export const ALLOWED_MIME = Object.freeze(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);
export const LIMITS = Object.freeze({ maxSide: 12_000, maxPixels: 50_000_000, pdfInflateBudget: 64 * 1024 * 1024 });

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_IEND = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

const dims = (w, h) => {
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1) return { ok: false, reason: 'bad_dimensions' };
  if (w > LIMITS.maxSide || h > LIMITS.maxSide || w * h > LIMITS.maxPixels) return { ok: false, reason: 'too_many_pixels' };
  return { ok: true, width: w, height: h };
};

function png(b) {
  if (b.length < 8 + 25 + 12 || !b.subarray(0, 8).equals(PNG_SIG)) return null;
  if (b.readUInt32BE(8) !== 13 || b.toString('latin1', 12, 16) !== 'IHDR') return { ok: false, reason: 'bad_structure' };
  // Файл обязан заканчиваться чанком IEND: дописанный «хвост» (полиглоты PNG+HTML/ZIP) отклоняется.
  if (!b.subarray(b.length - 12).equals(PNG_IEND)) return { ok: false, reason: 'trailing_data' };
  return { mime: 'image/png', ext: 'png', ...dims(b.readUInt32BE(16), b.readUInt32BE(20)) };
}

function jpeg(b) {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  if (b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return { ok: false, reason: 'trailing_data' };
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return { ok: false, reason: 'bad_structure' };
    const marker = b[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    const len = b.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > b.length) return { ok: false, reason: 'bad_structure' };
    const isSOF = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSOF) return { mime: 'image/jpeg', ext: 'jpg', ...dims(b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)) };
    if (marker === 0xda) break; // начались данные изображения, а размеров нет
    i += 2 + len;
  }
  return { ok: false, reason: 'bad_structure' };
}

function webp(b) {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  if (b.readUInt32LE(4) + 8 !== b.length) return { ok: false, reason: 'trailing_data' };
  const chunk = b.toString('latin1', 12, 16);
  if (chunk === 'VP8X') return { mime: 'image/webp', ext: 'webp', ...dims(1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)) };
  if (chunk === 'VP8 ') {
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return { ok: false, reason: 'bad_structure' };
    return { mime: 'image/webp', ext: 'webp', ...dims(b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff) };
  }
  if (chunk === 'VP8L') {
    if (b[20] !== 0x2f) return { ok: false, reason: 'bad_structure' };
    const w = 1 + (b[21] | ((b[22] & 0x3f) << 8));
    const h = 1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10));
    return { mime: 'image/webp', ext: 'webp', ...dims(w, h) };
  }
  return { ok: false, reason: 'bad_structure' };
}

// Активное содержимое PDF: скрипты, запуск программ, вложенные файлы, автодействия, формы XFA, мультимедиа.
const PDF_DANGER = /\/(?:JavaScript|JS|Launch|EmbeddedFiles?|RichMedia|XFA|AA|SubmitForm|ImportData|GoToR|GoToE)(?![A-Za-z])/;
const decodeNames = (s) => s.replace(/#([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))); // /J#61vaScript → /JavaScript

function pdf(b) {
  if (b.length < 16 || b.toString('latin1', 0, 5) !== '%PDF-' || !/^[12]\.\d$/.test(b.toString('latin1', 5, 8))) return null;
  if (!b.toString('latin1', Math.max(0, b.length - 1024)).includes('%%EOF')) return { ok: false, reason: 'bad_structure' };
  const raw = b.toString('latin1');
  if (PDF_DANGER.test(decodeNames(raw))) return { ok: false, reason: 'active_content' };
  // Ключевые слова могут быть спрятаны в сжатых потоках (ObjStm): распаковываем с жестким бюджетом (защита от zip-бомб).
  let budget = LIMITS.pdfInflateBudget;
  const re = /stream\r?\n/g;
  let m;
  while ((m = re.exec(raw))) {
    const start = m.index + m[0].length;
    const end = raw.indexOf('endstream', start);
    if (end < 0) return { ok: false, reason: 'bad_structure' };
    const dict = raw.slice(Math.max(0, m.index - 512), m.index);
    if (/\/FlateDecode/.test(dict)) {
      let out;
      try {
        out = zlib.inflateSync(b.subarray(start, end), { maxOutputLength: budget });
      } catch (e) {
        if (e && e.code === 'ERR_BUFFER_TOO_LARGE') return { ok: false, reason: 'decompression_bomb' };
        continue; // поврежденный/нестандартный поток: само по себе не опасно — сервер PDF не исполняет
      }
      budget -= out.length;
      if (budget <= 0) return { ok: false, reason: 'decompression_bomb' };
      if (PDF_DANGER.test(decodeNames(out.toString('latin1')))) return { ok: false, reason: 'active_content' };
    }
    re.lastIndex = end;
  }
  return { mime: 'application/pdf', ext: 'pdf', ok: true };
}

/** Возвращает { ok, mime, ext, width?, height?, reason? }. Неизвестный формат → { ok:false, reason:'unknown_type' }. */
export function sniff(buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) return { ok: false, reason: 'empty' };
  for (const detect of [png, jpeg, webp, pdf]) {
    const r = detect(buf);
    if (r) return r.ok === false ? r : { ...r, ok: true };
  }
  return { ok: false, reason: 'unknown_type' };
}
