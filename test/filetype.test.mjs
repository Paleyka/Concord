// Определение типа файла по содержимому: разрешенные форматы, подмены, полиглоты, активное содержимое, бомбы.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { sniff } from '../server/domain/filetype.mjs';
import { makePng, makeJpeg, makeWebp, makePdf, pdfWithStream } from './helpers.mjs';

test('разрешенные форматы распознаются вместе с размерами', () => {
  assert.deepEqual([sniff(makePng(3, 4)).mime, sniff(makePng(3, 4)).width, sniff(makePng(3, 4)).height], ['image/png', 3, 4]);
  const j = sniff(makeJpeg(16, 8));
  assert.deepEqual([j.ok, j.mime, j.width, j.height], [true, 'image/jpeg', 16, 8]);
  const w = sniff(makeWebp(10, 20));
  assert.deepEqual([w.ok, w.mime, w.width, w.height], [true, 'image/webp', 10, 20]);
  assert.equal(sniff(makePdf()).mime, 'application/pdf');
});

test('запрещенные и опасные форматы отклоняются', () => {
  const bad = {
    svg: '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script></svg>',
    html: '<!doctype html><script>alert(1)</script>',
    exe: 'MZ\x90\x00\x03\x00\x00\x00PE\x00\x00',
    elf: '\x7fELF\x02\x01\x01',
    zip: 'PK\x03\x04\x14\x00\x00\x00',
    gif: 'GIF89a\x01\x00\x01\x00',
    php: '<?php system($_GET["c"]); ?>',
    sh: '#!/bin/sh\nrm -rf /',
  };
  for (const [name, content] of Object.entries(bad)) {
    const r = sniff(Buffer.from(content, 'latin1'));
    assert.equal(r.ok, false, name);
  }
  assert.equal(sniff(Buffer.alloc(0)).ok, false);
});

test('полиглоты и хвосты после конца изображения отклоняются', () => {
  assert.equal(sniff(Buffer.concat([makePng(), Buffer.from('<script>alert(1)</script>')])).reason, 'trailing_data');
  assert.equal(sniff(Buffer.concat([makeJpeg(), Buffer.from('PK\x03\x04')])).reason, 'trailing_data');
  assert.equal(sniff(Buffer.concat([makeWebp(), Buffer.from('xx')])).reason, 'trailing_data');
  const truncated = makePng().subarray(0, 40);
  assert.equal(sniff(truncated).ok, false);
});

test('изображения-«бомбы» по размеру в пикселях отклоняются', () => {
  assert.equal(sniff(makePng(20_000, 20_000)).reason, 'too_many_pixels');
  assert.equal(sniff(makePng(12_000, 12_000)).reason, 'too_many_pixels');
  assert.equal(sniff(makeJpeg(65_000, 2)).reason, 'too_many_pixels');
  assert.equal(sniff(makePng(0, 10)).reason, 'bad_dimensions');
});

test('PDF с активным содержимым отклоняется, включая обфускацию и сжатые потоки', () => {
  assert.equal(sniff(makePdf('1 0 obj<</OpenAction<</S/JavaScript/JS(app.alert(1))>>>>endobj\n')).reason, 'active_content');
  assert.equal(sniff(makePdf('1 0 obj<</S/J#61vaScript>>endobj\n')).reason, 'active_content');
  assert.equal(sniff(makePdf('1 0 obj<</S/Launch/F(cmd.exe)>>endobj\n')).reason, 'active_content');
  assert.equal(sniff(makePdf('1 0 obj<</EmbeddedFiles 2 0 R>>endobj\n')).reason, 'active_content');
  assert.equal(sniff(pdfWithStream('<</S/JavaScript/JS(app.alert(1))>>')).reason, 'active_content');
  assert.equal(sniff(Buffer.from('%PDF-1.7\nno eof marker', 'latin1')).ok, false);
});

test('PDF: защита от zip-бомбы в сжатых потоках', () => {
  const bomb = zlib.deflateSync(Buffer.alloc(80 * 1024 * 1024)); // ~80 КБ → 80 МБ
  const pdf = Buffer.concat([Buffer.from('%PDF-1.7\n1 0 obj<</Filter/FlateDecode>>stream\n', 'latin1'), bomb, Buffer.from('\nendstream endobj\n%%EOF\n', 'latin1')]);
  assert.equal(sniff(pdf).reason, 'decompression_bomb');
});
