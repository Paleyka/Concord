// Серверный каталог — единственный источник правды о товарах, минимальных тиражах и способах нанесения.
// Значения из браузера (название, цена, MOQ) сервер не принимает: только slug, который сверяется здесь.
import { products, methods } from '../../build/data.mjs';

export const MAX_QUANTITY = 1_000_000; // разумный верхний предел тиража для одной заявки

export function buildCatalog(list = products, methodMap = methods) {
  const byslug = new Map();
  for (const p of list) {
    const min = p.min;
    const max = p.max ?? MAX_QUANTITY;
    if (!Number.isSafeInteger(min) || min < 1 || !Number.isSafeInteger(max) || max < min || max > MAX_QUANTITY) {
      throw new Error(`Некорректные min/max у товара ${p.slug}`); // ошибка данных — сервер не стартует
    }
    for (const m of p.methods) if (!methodMap[m]) throw new Error(`Неизвестный способ нанесения ${m} у ${p.slug}`);
    byslug.set(p.slug, Object.freeze({ slug: p.slug, name: p.name, min, max, methods: Object.freeze([...p.methods]), active: p.active !== false }));
  }
  return {
    get: (slug) => byslug.get(slug) || null,
    methodName: (key) => (key === 'consult' ? 'Нужна консультация' : methodMap[key]?.name || null),
  };
}
