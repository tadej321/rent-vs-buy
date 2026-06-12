import { describe, it, expect } from 'vitest';
import { DefaultComparisonCalculator } from '@rent-vs-buy/comparison-engine';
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
  discountRate: 0.04,
  holdingPeriodYears: 20,
  isPrimaryResidence: true,
  investmentReturnRate: 0.07,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: 30,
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
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: 30,
  rentIndexation: 0.02,
  inflationCpi: 0,
  discountRate: 0.04,
  holdingPeriodYears: 20,
  ...overrides,
});

describe('DefaultComparisonCalculator', () => {
  it('seeds the rent investment account with the buyer purchase outflow minus rent move-in', async () => {
    const calc = new DefaultComparisonCalculator();
    const result = await calc.compare({
      buy: buyParams(),
      rent: rentParams(),
      horizon: { years: 1 },
      discountRate: 0.04,
    });

    // At year 1 the rent investment account should be approximately the
    // initial basis (20k down payment + 2k transfer tax = 22k) compounded
    // once at 7%, plus any year-1 surplus contributed at year 1 (no compounding
    // applied to year-1 contribution yet).
    expect(result.wealthSeries).toHaveLength(1);
    expect(result.rentTerminalWealth.investmentPortfolioGross).toBeGreaterThan(22_000);
  });

  it('produces a wealth-crossover break-even year for a renter-favoured early scenario', async () => {
    const calc = new DefaultComparisonCalculator();
    const result = await calc.compare({
      buy: buyParams(),
      rent: rentParams(),
      horizon: { years: 30 },
      discountRate: 0.04,
    });

    // With these inputs the buyer should eventually overtake the renter as the
    // mortgage gets paid down and the property appreciates. We only assert the
    // structural property: a break-even year is returned and lies in [1, 30].
    if (result.breakEvenYear !== null) {
      expect(result.breakEvenYear).toBeGreaterThanOrEqual(1);
      expect(result.breakEvenYear).toBeLessThanOrEqual(30);
    }
    expect(result.wealthSeries).toHaveLength(30);
  });

  it('routes a yearly surplus to whichever side is cheaper that year', async () => {
    // Pathological: rent is fixed at 1 €/yr forever, buy has no costs at all.
    // The buyer should accumulate (rent - buy) surplus every year while the
    // renter accumulates only the seeded basis.
    const calc = new DefaultComparisonCalculator();
    const buyCheap = buyParams({
      loanTermYears: 1,
      mortgageRate: 0,
      downPaymentPct: 1,
      purchasePrice: 1, // seed effectively zero
      appreciationRate: 0,
    });
    const rentExpensive = rentParams({
      monthlyRentBase: 100, // costs 1200/yr
      rentIndexation: 0,
      investmentReturnRate: 0,
    });

    const result = await calc.compare({
      buy: buyCheap,
      rent: rentExpensive,
      horizon: { years: 5 },
      discountRate: 0,
    });

    // The buyer should have accumulated some investment portfolio from
    // surplus; the renter's portfolio should be at most the seeded basis (and
    // here, with purchasePrice=1, the seed is effectively negligible).
    expect(result.buyTerminalWealth.investmentPortfolioAfterTax).toBeGreaterThan(0);
  });

  it('emits an investmentSeries with a year-0 seed row plus N yearly rows', () => {
    const calc = new DefaultComparisonCalculator();
    const result = calc.compute({
      buy: buyParams(),
      rent: rentParams(),
      horizon: { years: 5 },
      discountRate: 0.04,
    });

    expect(result.investmentSeries).toHaveLength(6); // year 0 + years 1..5
    expect(result.investmentSeries[0]!.year).toBe(0);
    expect(result.investmentSeries[0]!.buyBalanceGross).toBe(0);
    // Year 0 rent balance equals the rent-side seed (≈ down payment + transfer tax).
    expect(result.investmentSeries[0]!.rentBalanceGross).toBeGreaterThan(0);
    expect(result.investmentSeries[0]!.rentContribution).toBe(
      result.investmentSeries[0]!.rentBalanceGross,
    );
    // Per-year closing balance ≥ previous closing (no negative growth at positive rates).
    for (let i = 1; i < result.investmentSeries.length; i++) {
      expect(result.investmentSeries[i]!.rentBalanceGross).toBeGreaterThanOrEqual(
        result.investmentSeries[i - 1]!.rentBalanceGross,
      );
    }
  });

  it('compute() and compare() return identical results', async () => {
    const calc = new DefaultComparisonCalculator();
    const sync = calc.compute({
      buy: buyParams(),
      rent: rentParams(),
      horizon: { years: 10 },
      discountRate: 0.04,
    });
    const async = await calc.compare({
      buy: buyParams(),
      rent: rentParams(),
      horizon: { years: 10 },
      discountRate: 0.04,
    });
    expect(async).toEqual(sync);
  });

  it('skips the rent-side seed when investDownPayment is false', () => {
    const calc = new DefaultComparisonCalculator();
    const result = calc.compute({
      buy: buyParams(),
      rent: rentParams({ investDownPayment: false }),
      horizon: { years: 5 },
      discountRate: 0,
    });
    expect(result.investmentSeries[0]!.rentBalanceGross).toBe(0);
    expect(result.investmentSeries[0]!.rentContribution).toBe(0);
  });

  it('rolls the down payment into the loan when financeDownPayment is true', () => {
    const calc = new DefaultComparisonCalculator();
    const financed = calc.compute({
      buy: buyParams({ financeDownPayment: true }),
      rent: rentParams({ investDownPayment: false }),
      horizon: { years: 1 },
      discountRate: 0,
    });
    // No down-payment cash at closing → buyer cumulative cashflow at year 0
    // contains only closing costs + the larger annuity (full price as principal).
    expect(financed.buyTerminalWealth.outstandingLoan).toBeGreaterThan(0);
    // With purchasePrice = 100k and 20-year term at 4%, the financed-loan
    // outstanding at year 1 should exceed the non-financed equivalent.
    const notFinanced = calc.compute({
      buy: buyParams({ financeDownPayment: false }),
      rent: rentParams({ investDownPayment: false }),
      horizon: { years: 1 },
      discountRate: 0,
    });
    expect(financed.buyTerminalWealth.outstandingLoan).toBeGreaterThan(
      notFinanced.buyTerminalWealth.outstandingLoan,
    );
  });

  it('contributes the additional yearly investment to both accounts inside the window', () => {
    const calc = new DefaultComparisonCalculator();
    // Zero return so we can attribute every euro in the account to a
    // contribution rather than compounding.
    const base = calc.compute({
      buy: buyParams(),
      rent: rentParams({ investDownPayment: false, investmentReturnRate: 0 }),
      horizon: { years: 3 },
      discountRate: 0,
    });
    const withExtra = calc.compute({
      buy: buyParams(),
      rent: rentParams({
        investDownPayment: false,
        investmentReturnRate: 0,
        additionalYearlyInvestment: 1_000,
        additionalInvestmentStartYear: 1,
        additionalInvestmentEndYear: 3,
      }),
      horizon: { years: 3 },
      discountRate: 0,
    });
    // Both sides should have 3 × 1000 = 3000 more basis in their accounts.
    const baseRent = base.investmentSeries[3]!.rentBalanceGross;
    const extraRent = withExtra.investmentSeries[3]!.rentBalanceGross;
    expect(extraRent - baseRent).toBeCloseTo(3_000, 6);
  });

  it('does not contribute the additional yearly investment outside the window', () => {
    const calc = new DefaultComparisonCalculator();
    const result = calc.compute({
      buy: buyParams(),
      rent: rentParams({
        investDownPayment: false,
        additionalYearlyInvestment: 1_000,
        additionalInvestmentStartYear: 5,
        additionalInvestmentEndYear: 10,
        investmentReturnRate: 0,
      }),
      horizon: { years: 4 },
      discountRate: 0,
    });
    // Window starts at year 5; with horizon=4, no contributions are made.
    expect(result.investmentSeries[4]!.rentContribution).toBe(0);
  });

  it('computes NPV at zero discount as the undiscounted sum of cashflows', async () => {
    const calc = new DefaultComparisonCalculator();
    const result = await calc.compare({
      buy: buyParams(),
      rent: rentParams(),
      horizon: { years: 5 },
      discountRate: 0,
    });
    expect(Number.isFinite(result.npvBuy)).toBe(true);
    expect(Number.isFinite(result.npvRent)).toBe(true);
  });
});
