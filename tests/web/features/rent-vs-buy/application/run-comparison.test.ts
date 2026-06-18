import { describe, it, expect } from 'vitest';
import { runComparison } from '@/features/rent-vs-buy/application/run-comparison';
import type { BuyParameters, RentParameters } from '@rent-vs-buy/types';

const buyParams = (overrides: Partial<BuyParameters> = {}): BuyParameters => ({
  purchasePrice: 100_000,
  usableArea: 60,
  propertyType: 'apartment_resale',
  municipalityId: 'ljubljana',
  buildingAge: 30,
  downPaymentPct: 0.2,
  loanTermYears: 20,
  mortgageRate: 0.04,
  mortgageRateType: 'fixed',
  loanOriginationFeePct: 0,
  mortgageInsuranceMonthly: 0,
  financeDownPayment: false,
  initialFurnishing: 0,
  agentCommissionBuyPct: 0,
  appraisalFee: 0,
  legalFees: 0,
  notaryFee: 0,
  landRegistryFee: 0,
  homeInsurancePct: 0,
  maintenanceRatePerM2New: 0,
  maintenanceRatePerM2Aged: 0,
  maintenanceAgeCapYears: 60,
  monthlyUtilities: 0,
  upravnikMonthlyFee: 0,
  nuszPointValueEurPerPoint: 0,
  nuszPointsPerM2: 0,
  agentCommissionSellPct: 0,
  earlyRepaymentFeePct: 0,
  saleNotaryAndRegistryFee: 0,
  appreciationRate: 0.03,
  inflationCpi: 0,
  nuszPointValueGrowthRate: 0,
  isPrimaryResidence: true,
  investmentReturnRate: 0.07,
  minimumYearlyInvestment: 0,
  ...overrides,
});

const rentParams = (overrides: Partial<RentParameters> = {}): RentParameters => ({
  monthlyRentBase: 500,
  usableArea: 60,
  propertyType: 'apartment',
  municipalityId: 'ljubljana',
  furnished: 'unfurnished',
  securityDepositMonths: 0,
  agencyFeeTenantMonths: 0,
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
  minimumYearlyInvestment: 0,
  rentIndexation: 0.02,
  inflationCpi: 0,
  ...overrides,
});

describe('runComparison', () => {
  it('seeds the rent investment account with the buyer purchase outflow minus rent move-in', () => {
    const result = runComparison({
      buy: buyParams(),
      rent: rentParams(),
      years: 1,
      discountRate: 0.04,
    });

    // Rent investment account is seeded with (20k down + 2k transfer tax = 22k) at year 0.
    // At year 1 the balance should exceed 22k (compounded + any surplus).
    expect(result.wealthSeries).toHaveLength(1);
    expect(result.rentTerminalWealth.investmentPortfolioGross).toBeGreaterThan(22_000);
  });

  it('returns a break-even year in [1, 30] when buying becomes cheaper', () => {
    const result = runComparison({
      buy: buyParams(),
      rent: rentParams(),
      years: 30,
      discountRate: 0.04,
    });

    if (result.breakEvenYear !== null) {
      expect(result.breakEvenYear).toBeGreaterThanOrEqual(1);
      expect(result.breakEvenYear).toBeLessThanOrEqual(30);
    }
    if (result.wealthCrossoverYear !== null) {
      expect(result.wealthCrossoverYear).toBeGreaterThanOrEqual(1);
      expect(result.wealthCrossoverYear).toBeLessThanOrEqual(30);
    }
    expect(result.wealthSeries).toHaveLength(30);
  });

  it('routes yearly surplus to whichever side is cheaper', () => {
    // Rent expensive, buy nearly free — buyer should accumulate investment from surplus.
    const result = runComparison({
      buy: buyParams({
        loanTermYears: 1,
        mortgageRate: 0,
        downPaymentPct: 1,
        purchasePrice: 1,
        appreciationRate: 0,
      }),
      rent: rentParams({ monthlyRentBase: 100, rentIndexation: 0, investmentReturnRate: 0 }),
      years: 5,
      discountRate: 0,
    });

    expect(result.buyTerminalWealth.investmentPortfolioAfterTax).toBeGreaterThan(0);
  });

  it('emits investmentSeries with a year-0 seed row plus N yearly rows', () => {
    const result = runComparison({
      buy: buyParams(),
      rent: rentParams(),
      years: 5,
      discountRate: 0.04,
    });

    expect(result.investmentSeries).toHaveLength(6); // year 0 + years 1..5
    expect(result.investmentSeries[0]!.year).toBe(0);
    expect(result.investmentSeries[0]!.buyBalanceGross).toBe(0);
    expect(result.investmentSeries[0]!.rentBalanceGross).toBeGreaterThan(0);
    expect(result.investmentSeries[0]!.rentContribution).toBe(
      result.investmentSeries[0]!.rentBalanceGross,
    );
    for (let i = 1; i < result.investmentSeries.length; i++) {
      expect(result.investmentSeries[i]!.rentBalanceGross).toBeGreaterThanOrEqual(
        result.investmentSeries[i - 1]!.rentBalanceGross,
      );
    }
  });

  it('skips the rent-side seed when investDownPayment is false', () => {
    const result = runComparison({
      buy: buyParams(),
      rent: rentParams({ investDownPayment: false }),
      years: 5,
      discountRate: 0,
    });

    expect(result.investmentSeries[0]!.rentBalanceGross).toBe(0);
    expect(result.investmentSeries[0]!.rentContribution).toBe(0);
  });

  it('rolls the down payment into the loan when financeDownPayment is true', () => {
    const financed = runComparison({
      buy: buyParams({ financeDownPayment: true }),
      rent: rentParams({ investDownPayment: false }),
      years: 1,
      discountRate: 0,
    });
    const notFinanced = runComparison({
      buy: buyParams({ financeDownPayment: false }),
      rent: rentParams({ investDownPayment: false }),
      years: 1,
      discountRate: 0,
    });

    expect(financed.buyTerminalWealth.outstandingLoan).toBeGreaterThan(0);
    expect(financed.buyTerminalWealth.outstandingLoan).toBeGreaterThan(
      notFinanced.buyTerminalWealth.outstandingLoan,
    );
  });

  it('floors a side investment at minimumYearlyInvestment during its expensive years', () => {
    // Rent is trivially cheap, so buying is the more expensive option every
    // year and the buyer would normally invest nothing. The €1,000 floor makes
    // the buyer keep investing; with a 0% return it accrues to €3,000 by year 3.
    const result = runComparison({
      buy: buyParams({ investmentReturnRate: 0, minimumYearlyInvestment: 1_000 }),
      rent: rentParams({
        monthlyRentBase: 1,
        rentIndexation: 0,
        investDownPayment: false,
        investmentReturnRate: 0,
      }),
      years: 3,
      discountRate: 0,
    });

    expect(result.investmentSeries[1]!.buyContribution).toBeCloseTo(1_000, 6);
    expect(result.investmentSeries[3]!.buyContribution).toBeCloseTo(1_000, 6);
    expect(result.investmentSeries[3]!.buyBalanceGross).toBeCloseTo(3_000, 6);
  });

  it('does not cap the cheaper side: the differential wins when larger than the floor', () => {
    // Default params make the buyer the cheaper side early on, so the buyer
    // invests its (sizeable) surplus. A tiny €1 floor must not change that.
    const withFloor = runComparison({
      buy: buyParams({ investmentReturnRate: 0, minimumYearlyInvestment: 1 }),
      rent: rentParams({ investDownPayment: false, investmentReturnRate: 0 }),
      years: 3,
      discountRate: 0,
    });
    const noFloor = runComparison({
      buy: buyParams({ investmentReturnRate: 0, minimumYearlyInvestment: 0 }),
      rent: rentParams({ investDownPayment: false, investmentReturnRate: 0 }),
      years: 3,
      discountRate: 0,
    });

    expect(withFloor.investmentSeries[3]!.buyBalanceGross).toBeCloseTo(
      noFloor.investmentSeries[3]!.buyBalanceGross,
      6,
    );
    // Far above 3 years of the €1 floor (€3): the differential is what accrued.
    expect(withFloor.investmentSeries[3]!.buyBalanceGross).toBeGreaterThan(3);
  });

  it('computes NPV at zero discount as a finite number', () => {
    const result = runComparison({
      buy: buyParams(),
      rent: rentParams(),
      years: 5,
      discountRate: 0,
    });

    expect(Number.isFinite(result.npvBuy)).toBe(true);
    expect(Number.isFinite(result.npvRent)).toBe(true);
  });
});
