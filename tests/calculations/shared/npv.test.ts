import { describe, it, expect } from 'vitest';
import { npv } from '@rent-vs-buy/calculations';

describe('npv', () => {
  it('zero discount rate returns undiscounted sum', () => {
    expect(npv([100, 200, 300], 0)).toBeCloseTo(600, 6);
  });

  it('discounts each cashflow by (1+r)^i', () => {
    const r = 0.10;
    const cf = [100, 200];
    const expected = 100 / Math.pow(1.10, 0) + 200 / Math.pow(1.10, 1);
    expect(npv(cf, r)).toBeCloseTo(expected, 6);
  });
});
