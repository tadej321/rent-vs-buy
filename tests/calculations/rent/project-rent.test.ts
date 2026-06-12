import { describe, it, expect } from 'vitest';
import { projectRent } from '@rent-vs-buy/calculations';
import { monthlyRentAt, leaseStartYearFor, refundableDepositAt, computeChurnSetup, churnCosts } from '../../calculations-internal';
import type { RentParameters } from '@rent-vs-buy/types';

const baseParams = (overrides: Partial<RentParameters> = {}): RentParameters => ({
  monthlyRentBase: 800,
  usableArea: 60,
  propertyType: 'apartment',
  municipalityId: 'ljubljana',
  furnished: 'unfurnished',
  securityDepositMonths: 2,
  agencyFeeTenantMonths: 1,
  moveInOneTimeCosts: 0,
  furnishingsInitial: 0,
  monthlyOperatingCosts: 0,
  monthlyIndividualUtilities: 0,
  annualMinorMaintenance: 0,
  assumedMoveFrequencyYears: 0,
  movingCostPerMove: 0,
  expectedDamageDeductionPct: 0,
  investmentReturnRate: 0.07,
  investDownPayment: true,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: 30,
  rentIndexation: 0,
  inflationCpi: 0,
  discountRate: 0.04,
  holdingPeriodYears: 5,
  ...overrides,
});

describe('rent-path', () => {
  it('monthlyRentAt: year 1 = base, subsequent years grow', () => {
    const p = baseParams({ rentIndexation: 0.02 });
    expect(monthlyRentAt(p, 1)).toBe(800);
    expect(monthlyRentAt(p, 2)).toBeCloseTo(800 * 1.02, 6);
  });

  it('leaseStartYearFor: no churn = always 1', () => {
    const p = baseParams({ assumedMoveFrequencyYears: 0 });
    expect(leaseStartYearFor(p, 5)).toBe(1);
  });

  it('leaseStartYearFor: freq=5, years 1-5 → lease 1; year 6 → lease 6', () => {
    const p = baseParams({ assumedMoveFrequencyYears: 5 });
    expect(leaseStartYearFor(p, 1)).toBe(1);
    expect(leaseStartYearFor(p, 5)).toBe(1);
    expect(leaseStartYearFor(p, 6)).toBe(6);
    expect(leaseStartYearFor(p, 10)).toBe(6);
    expect(leaseStartYearFor(p, 11)).toBe(11);
  });
});

describe('deposit', () => {
  it('refundable deposit matches securityDepositMonths * monthly at lease start', () => {
    const p = baseParams({ securityDepositMonths: 2, rentIndexation: 0.10, assumedMoveFrequencyYears: 5 });
    // Year 6 = new lease at year 6 rent; monthly = 800 * 1.1^5.
    const expectedMonthly = 800 * Math.pow(1.1, 5);
    const expectedDeposit = 2 * expectedMonthly;
    expect(refundableDepositAt(p, 6)).toBeCloseTo(expectedDeposit, 6);
  });
});

describe('churn-costs smoothing', () => {
  it('smoothing preserves horizon totals', () => {
    const p = baseParams({
      assumedMoveFrequencyYears: 3,
      agencyFeeTenantMonths: 1,
      movingCostPerMove: 500,
    });
    const { totals, weightSum } = computeChurnSetup(p, 10);
    let sumChurn = 0;
    for (let year = 1; year <= 10; year++) {
      sumChurn += churnCosts(p, year, totals, weightSum).total;
    }
    expect(sumChurn).toBeCloseTo(totals.total, 6);
  });

  it('no churn when freq <= 0', () => {
    const p = baseParams({ assumedMoveFrequencyYears: 0 });
    const { totals, weightSum } = computeChurnSetup(p, 5);
    expect(totals.total).toBe(0);
    expect(churnCosts(p, 1, totals, weightSum).total).toBe(0);
  });
});

describe('projectRent', () => {
  it('totalGrossOutflow = moveIn + yearly rent + terminal.gross', () => {
    const p = baseParams({ assumedMoveFrequencyYears: 0 });
    const result = projectRent(p, 5);
    const moveIn = 2 * 800 + 1 * 800; // deposit + agency
    const yearlyRent = 800 * 12 * 5;
    // terminal.gross = 0 (only net is negative, reflecting deposit returned)
    expect(result.totalGrossOutflow).toBeCloseTo(moveIn + yearlyRent, 6);
  });

  it('cumulative outflow starts from moveIn', () => {
    const p = baseParams({ assumedMoveFrequencyYears: 0 });
    const result = projectRent(p, 5);
    const moveIn = 2 * 800 + 1 * 800;
    expect(result.years[0]!.cumulativeOutflow).toBeCloseTo(moveIn + 800 * 12, 6);
  });

  it('refundable deposit in year row tracks lease deposit', () => {
    const p = baseParams();
    const result = projectRent(p, 5);
    expect(result.years[0]!.refundableDeposit).toBeCloseTo(2 * 800, 6);
  });

  it('averageAnnualNet accounts for deposit returned', () => {
    const p = baseParams({ assumedMoveFrequencyYears: 0 });
    const result = projectRent(p, 5);
    expect(result.averageAnnualNet).toBeCloseTo(
      (result.totalGrossOutflow - result.terminal.depositReturned) / 5,
      6,
    );
  });
});
