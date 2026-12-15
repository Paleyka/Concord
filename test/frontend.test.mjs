// Проверка собранного сайта (dist/): строгая CSP, отсутствие inline-кода, опасных DOM-API, секретов и debug-артефактов.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cspString, BOOT_SCRIPT } from '../build/csp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = fs.existsSync(DIST) ? walk(DIST) : [];
const html = files.filter((f) => f.endsWith('.html'));

test('сборка существует', () => assert.ok(html.length >= 30, 'сначала выполните сборку: npm run build'));

test('каждая страница: CSP meta, только разрешенные inline-скрипты, нет inline-обработчиков и стилей', () => {
  const meta = cspString({ forMeta: true });
  for (const f of html) {
    const s = fs.readFileSync(f, 'utf8');
    const rel = path.relative(DIST, f);
    assert.ok(s.includes(`<meta http-equiv="Content-Security-Policy" content="${meta}">`), `${rel}: нет CSP`);
    for (const m of s.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
      const attrs = m[1] || '';
      if (/\ssrc=/.test(attrs)) continue;
      if (/type="application\/ld\+json"/.test(attrs)) { JSON.parse(m[2]); continue; }
      assert.equal(m[2], BOOT_SCRIPT, `${rel}: неразрешенный inline-скрипт`);
    }
    assert.ok(!/\son[a-z]+\s*=/i.test(s), `${rel}: inline-обработчик события`);
    assert.ok(!/\sstyle\s*=/i.test(s), `${rel}: inline-стиль`);
    assert.ok(!/javascript:/i.test(s), `${rel}: javascript: URL`);
    for (const a of s.matchAll(/<a\s[^>]*target="_blank"[^>]*>/g)) assert.ok(/rel="[^"]*noopener/.test(a[0]), `${rel}: target=_blank без noopener`);
    for (const src of s.matchAll(/<script[^>]+src="([^"]+)"/g)) assert.ok(!/^https?:|^\/\//.test(src[1]), `${rel}: внешний скрипт ${src[1]}`);
  }
});

test('JS: нет опасных DOM-sink и динамического исполнения кода', () => {
  for (const f of files.filter((x) => x.endsWith('.js'))) {
    const s = fs.readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '');
    for (const bad of ['.innerHTML', '.outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function', 'setTimeout("', "setTimeout('", 'localStorage', 'sessionStorage']) {
      assert.ok(!s.includes(bad), `${path.relative(DIST, f)}: ${bad}`);
    }
  }
});

test('в сборке нет секретов, source maps, dot-файлов и бэкапов', () => {
  const secretPatterns = [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/, /AKIA[0-9A-Z]{16}/, /ghp_[A-Za-z0-9]{36}/, /(?:password|secret|api[_-]?key)\s*[:=]\s*['"][^'"]{8,}/i];
  for (const f of files) {
    const rel = path.relative(DIST, f);
    assert.ok(!/\.(map|env|bak|old|orig|sql|sqlite|log|swp)$|(^|\/)\.(env|git)/.test(rel), `лишний файл: ${rel}`);
    if (/\.(html|js|css|json|svg|txt|xml)$/.test(f)) {
      const s = fs.readFileSync(f, 'utf8');
      for (const p of secretPatterns) assert.ok(!p.test(s), `${rel}: похоже на секрет (${p})`);
      assert.ok(!s.includes('sourceMappingURL'), `${rel}: sourceMappingURL`);
    }
  }
});

test('формы: поля соответствуют серверной схеме, файл — только безопасные форматы', () => {
  const allowed = new Set(['source', 'product', 'quantity', 'method', 'name', 'company', 'phone', 'whatsapp', 'request', 'website', 'logo']);
  for (const f of html) {
    const s = fs.readFileSync(f, 'utf8');
    for (const form of s.matchAll(/<form[^>]*data-quote[\s\S]*?<\/form>/g)) {
      for (const n of form[0].matchAll(/\sname="([^"]+)"/g)) assert.ok(allowed.has(n[1]), `${path.relative(DIST, f)}: поле ${n[1]}`);
      assert.ok(!/accept="[^"]*svg/.test(form[0]), 'SVG не должен предлагаться к загрузке');
    }
  }
});
