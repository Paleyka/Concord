// Проверка лицензий зависимостей по package-lock.json (allowlist). Сейчас runtime-зависимостей нет.
import fs from 'node:fs';

const ALLOWED = new Set(['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', '0BSD', 'BlueOak-1.0.0', 'CC0-1.0', 'Unlicense']);
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const bad = [];
let n = 0;
for (const [name, meta] of Object.entries(lock.packages || {})) {
  if (!name) continue; // корневой пакет
  n++;
  const lic = meta.license || 'UNKNOWN';
  const ok = lic.replace(/[()]/g, '').split(/\s+OR\s+/).some((l) => ALLOWED.has(l.trim()));
  if (!ok) bad.push(`${name}: ${lic}`);
}
if (bad.length) {
  console.error('Недопустимые лицензии:\n' + bad.map((b) => `  - ${b}`).join('\n'));
  process.exit(1);
}
console.log(`license-check: OK (${n} зависимостей)`);
