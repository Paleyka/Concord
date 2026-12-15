// Проверка живости для Docker HEALTHCHECK (в distroless-образе нет curl/sh).
import http from 'node:http';

const origin = new URL(process.env.PUBLIC_ORIGIN || 'http://localhost:8080');
const req = http.get({ host: '127.0.0.1', port: Number(process.env.PORT || 8080), path: '/api/health', headers: { Host: origin.host }, timeout: 3000 }, (res) => {
  res.resume();
  process.exit(res.statusCode === 200 ? 0 : 1);
});
req.on('timeout', () => { req.destroy(); process.exit(1); });
req.on('error', () => process.exit(1));
