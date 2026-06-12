import { describe, it, expect } from 'vitest';
import {
  InvestmentAccount,
  SecuritiesCapitalGainsTaxRule,
} from '@rent-vs-buy/comparison-engine';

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
    // Balance at year 10:
    //   tranche-1 grew 9 years → 1000 * 1.05^9
    //   tranche-5 grew 5 years → 1000 * 1.05^5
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
    // Three tranches, all sold at year 15:
    //   year 0   → 15y holding → 0% (≥15y bracket)
    //   year 6   → 9y holding  → 20% (5–10y bracket)
    //   year 12  → 3y holding  → 25% (<5y bracket)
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

  it('honours bracket boundary years (5, 10, 15)', () => {
    const rule = new SecuritiesCapitalGainsTaxRule();
    // Synthetic 100% gain for clarity.
    const flat = (years: number) =>
      rule.apply({ acquisitionPrice: 100, salePrice: 200, holdingYears: years }).effectiveRate;
    expect(flat(0)).toBe(0.25);
    expect(flat(4)).toBe(0.25);
    expect(flat(5)).toBe(0.20);
    expect(flat(9)).toBe(0.20);
    expect(flat(10)).toBe(0.15);
    expect(flat(14)).toBe(0.15);
    expect(flat(15)).toBe(0);
    expect(flat(30)).toBe(0);
  });

  it('returns zero tax when there is no gain', () => {
    const rule = new SecuritiesCapitalGainsTaxRule();
    expect(rule.apply({ acquisitionPrice: 100, salePrice: 100, holdingYears: 3 }).taxAmount).toBe(0);
    expect(rule.apply({ acquisitionPrice: 100, salePrice: 50, holdingYears: 3 }).taxAmount).toBe(0);
  });
});
