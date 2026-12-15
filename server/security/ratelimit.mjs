// Ограничение частоты: token bucket с ограниченным числом ключей (сам лимитер не может «съесть» память).
// Ключи — комбинации IP, сессии и маршрута; разные лимиты для разных операций (см. LIMITS).
export function createLimiter({ capacity, perSec, maxKeys = 50_000, now = () => Date.now() }) {
  const buckets = new Map();
  return {
    take(key, cost = 1) {
      const t = now();
      let b = buckets.get(key);
      if (b) {
        buckets.delete(key); // LRU: перемещаем в конец
        b.tokens = Math.min(capacity, b.tokens + ((t - b.at) / 1000) * perSec);
        b.at = t;
      } else {
        b = { tokens: capacity, at: t };
        if (buckets.size >= maxKeys) buckets.delete(buckets.keys().next().value);
      }
      buckets.set(key, b);
      if (b.tokens >= cost) {
        b.tokens -= cost;
        return { ok: true, retryAfter: 0 };
      }
      return { ok: false, retryAfter: (cost - b.tokens) / perSec };
    },
    size: () => buckets.size,
  };
}

// capacity — «пачка» запросов, perSec — скорость восстановления.
export const LIMITS = {
  apiIp: { capacity: 60, perSec: 1 },                // любой /api: 60 сразу, далее 1/с с одного IP
  sessionIp: { capacity: 20, perSec: 20 / 600 },     // выдача сессий: 20 за 10 минут с IP
  uploadSession: { capacity: 5, perSec: 5 / 3600 },  // загрузки: 5 в час на сессию
  uploadIp: { capacity: 20, perSec: 20 / 3600 },     // и 20 в час на IP (NAT: много людей за одним адресом)
  quoteSession: { capacity: 5, perSec: 5 / 600 },    // заявки: 5 за 10 минут на сессию
  quoteIp: { capacity: 30, perSec: 30 / 3600 },      // и 30 в час на IP
  staticIp: { capacity: 600, perSec: 20 },           // статика: щедро (основная нагрузка — на CDN)
};

export function createLimiters(now) {
  return Object.fromEntries(Object.entries(LIMITS).map(([k, v]) => [k, createLimiter({ ...v, now })]));
}
