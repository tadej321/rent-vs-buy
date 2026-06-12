import { describe, it, expect } from 'vitest';
import { cpiFactor } from '../../calculations-internal';

describe('cpiFactor', () => {
  it('year 1 has no growth (exponent 0)', () => {
    expect(cpiFactor(0.05, 1)).toBe(1);
  });
  it('year 2 has one period of growth', () => {
    expect(cpiFactor(0.05, 2)).toBeCloseTo(1.05, 6);
  });
  it('year 5 compounds correctly', () => {
    expect(cpiFactor(0.03, 5)).toBeCloseTo(Math.pow(1.03, 4), 6);
  });
});
