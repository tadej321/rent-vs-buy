import { describe, it, expect } from 'vitest';
import { InvestmentAccount } from '@rent-vs-buy/calculations';

describe('InvestmentAccount', () => {
  it('compounds the initial basis at the return rate', () => {
    const acc = new InvestmentAccount(1_000, 0.10);
    expect(acc.balanceAt(0)).toBeCloseTo(1_000, 6);
    expect(acc.balanceAt(1)).toBeCloseTo(1_100, 6);
    expect(acc.balanceAt(10)).toBeCloseTo(1_000 * Math.pow(1.10, 10), 6);
  });

  it('treats per-year contributions as separate tranches with their own holding periods', () => {
    const acc = new InvestmentAccount(0, 0.05);
    acc.contribute(1, 1_000);
    acc.contribute(5, 1_000);
    const expected = 1_000 * Math.pow(1.05, 9) + 1_000 * Math.pow(1.05, 5);
    expect(acc.balanceAt(10)).toBeCloseTo(expected, 6);
  });

  it('ignores zero or negative contributions', () => {
    const acc = new InvestmentAccount(0, 0.05);
    acc.contribute(1, 0);
    acc.contribute(2, -500);
    acc.contribute(3, 1_000);
    expect(acc.totalBasis()).toBe(1_000);
  });

  it('applies CGT brackets per tranche by holding period', () => {
    const acc = new InvestmentAccount(0, 0.10);
    acc.contribute(0, 1_000);
    acc.contribute(6, 1_000);
    acc.contribute(12, 1_000);
    const { gross, tax, net } = acc.taxAtExit(15);
    const v0 = 1_000 * Math.pow(1.10, 15);
    const v1 = 1_000 * Math.pow(1.10, 9);
    const v2 = 1_000 * Math.pow(1.10, 3);
    expect(gross).toBeCloseTo(v0 + v1 + v2, 6);
    const expectedTax = (v0 - 1_000) * 0 + (v1 - 1_000) * 0.20 + (v2 - 1_000) * 0.25;
    expect(tax).toBeCloseTo(expectedTax, 6);
    expect(net).toBeCloseTo(gross - tax, 6);
  });
});
