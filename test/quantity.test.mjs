// Количество: обязательные граничные случаи + property-based тесты (собственный генератор, без зависимостей).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQuantity } from '../server/domain/quantity.mjs';
import { MAX_QUANTITY } from '../server/domain/catalog.mjs';

const MOQ = { min: 20, max: MAX_QUANTITY };

test('quantity: обязательные случаи из требований', () => {
  const cases = [
    [-1, false], [0, false], [1, false /* меньше MOQ=20 */], [20, true], [1.5, false],
    [Number.MAX_SAFE_INTEGER, false], [Number.MAX_SAFE_INTEGER + 2, false], [1e21, false], [MAX_QUANTITY, true], [MAX_QUANTITY + 1, false],
    [null, false], [undefined, false], ['50', false], [' 50 ', false], ['5e1', false], [[50], false], [{ value: 50 }, false],
    [NaN, false], [Infinity, false], [-Infinity, false], [-0, false], [true, false], [50n, false], [new Number(50), false],
  ];
  for (const [value, ok] of cases) {
    assert.equal(parseQuantity(value, MOQ).ok, ok, `quantity=${String(value)} (${typeof value})`);
  }
  assert.equal(parseQuantity(1).ok, true, 'quantity=1 при MOQ=1 допустимо');
  assert.equal(parseQuantity(0).ok, false);
});

test('quantity: неверная конфигурация границ — отказ (fail closed)', () => {
  assert.equal(parseQuantity(5, { min: 0, max: 10 }).ok, false);
  assert.equal(parseQuantity(5, { min: 10, max: 5 }).ok, false);
  assert.equal(parseQuantity(5, { min: 1.5, max: 10 }).ok, false);
});

// Простой детерминированный PRNG: воспроизводимые прогоны.
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const SPECIAL = [0, -0, 1, -1, 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER, Number.MAX_VALUE, Number.EPSILON, 2 ** 31, 2 ** 32, 2 ** 53, -(2 ** 31)];

function randomValue(r) {
  const k = Math.floor(r() * 9);
  switch (k) {
    case 0: return Math.floor(r() * 2_000_000) - 500_000;            // целые вокруг диапазона
    case 1: return (r() - 0.5) * 10 ** Math.floor(r() * 25);         // дробные/огромные
    case 2: return SPECIAL[Math.floor(r() * SPECIAL.length)];
    case 3: return String(Math.floor(r() * 1000));
    case 4: return [Math.floor(r() * 1000)];
    case 5: return { n: Math.floor(r() * 1000) };
    case 6: return r() < 0.5 ? null : undefined;
    case 7: return r() < 0.5;
    default: return Math.floor(r() * 100);
  }
}

test('quantity: property — принимается ТОЛЬКО безопасное целое в [min, max]', () => {
  const r = rng(20261215);
  for (let i = 0; i < 20_000; i++) {
    const min = 1 + Math.floor(r() * 500);
    const max = min + Math.floor(r() * MAX_QUANTITY);
    const v = randomValue(r);
    const expected = typeof v === 'number' && Number.isSafeInteger(v) && !Object.is(v, -0) && v >= min && v <= max;
    const got = parseQuantity(v, { min, max });
    assert.equal(got.ok, expected, `v=${String(v)} min=${min} max=${max}`);
    if (got.ok) assert.equal(got.value, v);
  }
});
