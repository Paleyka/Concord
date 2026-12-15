// Поиск секретов в отслеживаемых файлах и (с --history) во всей истории git.
// Дополняет, но не заменяет GitHub Secret Scanning + Push Protection (включаются в настройках репозитория).
// Найденный в истории секрет считается скомпрометированным: его нужно РОТИРОВАТЬ, а не только удалить.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const PATTERNS = [
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY( BLOCK)?-----/],
  ['telegram bot token', /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/],
  ['aws access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['github token', /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ['slack token', /\bxox[abpors]-[A-Za-z0-9-]{10,}\b/],
  ['google api key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['stripe key', /\b(?:sk|rk)_live_[0-9A-Za-z]{20,}\b/],
  ['jwt', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
  ['generic secret assignment', /\b(?:password|passwd|secret|api[_-]?key|token)\b\s*[:=]\s*['"][A-Za-z0-9+/_\-!@#$%^&*]{12,}['"]/i],
  ['connection string with password', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^:\s/]+:[^@\s]{6,}@/i],
];
// Тестовые фикстуры с заведомо поддельными значениями
const ALLOW = [/test\/.*\.test\.mjs$/, /scripts\/secret-scan\.mjs$/];
const FORBIDDEN_FILES = /(^|\/)(\.env(\..*)?|.*\.pem|.*\.key|id_rsa|id_ed25519|.*\.sqlite|.*\.p12|.*\.pfx|secrets\/.+)$/;

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
const findings = [];

for (const file of git('ls-files', '-z').split('\0').filter(Boolean)) {
  if (FORBIDDEN_FILES.test(file) && !file.endsWith('.example')) findings.push(`${file}: файл такого типа не должен быть в репозитории`);
  if (ALLOW.some((r) => r.test(file)) || !fs.existsSync(file) || fs.statSync(file).size > 2_000_000) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const [name, re] of PATTERNS) if (re.test(text)) findings.push(`${file}: ${name}`);
}

if (process.argv.includes('--history')) {
  // Проверяем все добавленные строки во всей истории (включая удаленные позже секреты).
  const log = git('log', '--all', '-p', '--no-color', '--unified=0', '--format=commit %H');
  let commit = '';
  let file = '';
  for (const line of log.split('\n')) {
    if (line.startsWith('commit ')) commit = line.slice(7, 19);
    else if (line.startsWith('+++ b/')) file = line.slice(6);
    else if (line.startsWith('+') && !ALLOW.some((r) => r.test(file))) {
      for (const [name, re] of PATTERNS) if (re.test(line)) findings.push(`history ${commit} ${file}: ${name}`);
    }
  }
}

if (findings.length) {
  console.error('Найдены возможные секреты:\n' + [...new Set(findings)].map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
console.log('secret-scan: OK');
