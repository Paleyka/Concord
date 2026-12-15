// Строгая проверка количества. Только number-тип JSON, только безопасное целое в [min, max].
// Строки ("10"), массивы, объекты, null, дроби, NaN, ±Infinity, -0, переполнение — отклоняются.
import { MAX_QUANTITY } from './catalog.mjs';

export function parseQuantity(value, { min = 1, max = MAX_QUANTITY } = {}) {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min < 1 || max < min) {
    return { ok: false, reason: 'config' }; // неверные границы — fail closed
  }
  if (typeof value !== 'number') return { ok: false, reason: 'type' };
  if (!Number.isFinite(value)) return { ok: false, reason: 'finite' };
  if (!Number.isInteger(value)) return { ok: false, reason: 'integer' };
  if (!Number.isSafeInteger(value)) return { ok: false, reason: 'range' };
  if (Object.is(value, -0) || value < min) return { ok: false, reason: 'min' };
  if (value > max) return { ok: false, reason: 'max' };
  return { ok: true, value };
}
