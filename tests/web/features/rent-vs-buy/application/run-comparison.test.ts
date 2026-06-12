/**
 * Parity: runComparison (new, in apps/web application layer) ≡ DefaultComparisonCalculator.compute (old engine).
 * Every ComparisonResult field must match to 6 decimal places.
 */
import { describe, it, expect } from 'vitest';
import { runComparison } from '@/features/rent-vs-buy/application/run-comparison';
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

type Scenario = { label: string; buy: BuyParameters; rent: RentParameters; years: number };

const SCENARIOS: Scenario[] = [
  { label: 'base 20y', buy: buyParams(), rent: rentParams(), years: 20 },
  { label: 'base 5y', buy: buyParams(), rent: rentParams(), years: 5 },
  { label: 'base 1y', buy: buyParams(), rent: rentParams(), years: 1 },
  { label: 'base 30y', buy: buyParams(), rent: rentParams(), years: 30 },
  {
    label: 'financeDownPayment',
    buy: buyParams({ financeDownPayment: true }),
    rent: rentParams(),
    years: 20,
  },
  {
    label: 'investDownPayment=false',
    buy: buyParams(),
    rent: rentParams({ investDownPayment: false }),
    years: 10,
  },
  {
    label: 'additionalYearlyInvestment rent',
    buy: buyParams(),
    rent: rentParams({
      additionalYearlyInvestment: 1_000,
      additionalInvestmentStartYear: 2,
      additionalInvestmentEndYear: 8,
    }),
    years: 10,
  },
  {
    label: 'apartment_new',
    buy: buyParams({ propertyType: 'apartment_new', buildingAge: 0 }),
    rent: rentParams(),
    years: 10,
  },
  {
    label: 'house_resale',
    buy: buyParams({ propertyType: 'house_resale' }),
    rent: rentParams(),
    years: 15,
  },
];

describe('runComparison parity vs DefaultComparisonCalculator', () => {
  const calc = new DefaultComparisonCalculator();

  for (const { label, buy, rent, years } of SCENARIOS) {
    it(label, () => {
      const newRes = runComparison({ buy, rent, years, discountRate: buy.discountRate });
      const oldRes = calc.compute({ buy, rent, horizon: { years }, discountRate: buy.discountRate });

      expect(newRes.npvBuy).toBeCloseTo(oldRes.npvBuy, 6);
      expect(newRes.npvRent).toBeCloseTo(oldRes.npvRent, 6);
      expect(newRes.breakEvenYear).toBe(oldRes.breakEvenYear);

      expect(newRes.series).toHaveLength(oldRes.series.length);
      for (let i = 0; i < oldRes.series.length; i++) {
        const n = newRes.series[i]!;
        const o = oldRes.series[i]!;
        expect(n.year).toBe(o.year);
        expect(n.buyCashflow).toBeCloseTo(o.buyCashflow, 6);
        expect(n.rentCashflow).toBeCloseTo(o.rentCashflow, 6);
        expect(n.cumulativeBuy).toBeCloseTo(o.cumulativeBuy, 6);
        expect(n.cumulativeRent).toBeCloseTo(o.cumulativeRent, 6);
      }

      expect(newRes.wealthSeries).toHaveLength(oldRes.wealthSeries.length);
      for (let i = 0; i < oldRes.wealthSeries.length; i++) {
        const n = newRes.wealthSeries[i]!;
        const o = oldRes.wealthSeries[i]!;
        expect(n.year).toBe(o.year);
        expect(n.buyWealth).toBeCloseTo(o.buyWealth, 6);
        expect(n.rentWealth).toBeCloseTo(o.rentWealth, 6);
      }

      expect(newRes.investmentSeries).toHaveLength(oldRes.investmentSeries.length);
      for (let i = 0; i < oldRes.investmentSeries.length; i++) {
        const n = newRes.investmentSeries[i]!;
        const o = oldRes.investmentSeries[i]!;
        expect(n.year).toBe(o.year);
        expect(n.buyContribution).toBeCloseTo(o.buyContribution, 6);
        expect(n.buyBalanceGross).toBeCloseTo(o.buyBalanceGross, 6);
        expect(n.rentContribution).toBeCloseTo(o.rentContribution, 6);
        expect(n.rentBalanceGross).toBeCloseTo(o.rentBalanceGross, 6);
      }

      const nt = newRes.buyTerminalWealth;
      const ot = oldRes.buyTerminalWealth;
      expect(nt.salePriceAtN).toBeCloseTo(ot.salePriceAtN, 6);
      expect(nt.outstandingLoan).toBeCloseTo(ot.outstandingLoan, 6);
      expect(nt.sellingCosts).toBeCloseTo(ot.sellingCosts, 6);
      expect(nt.propertyCapitalGainsTax).toBeCloseTo(ot.propertyCapitalGainsTax, 6);
      expect(nt.homeEquityAfterTax).toBeCloseTo(ot.homeEquityAfterTax, 6);
      expect(nt.investmentPortfolioAfterTax).toBeCloseTo(ot.investmentPortfolioAfterTax, 6);
      expect(nt.cumulativeCashflowPaid).toBeCloseTo(ot.cumulativeCashflowPaid, 6);
      expect(nt.total).toBeCloseTo(ot.total, 6);

      const nr = newRes.rentTerminalWealth;
      const or = oldRes.rentTerminalWealth;
      expect(nr.investmentPortfolioAfterTax).toBeCloseTo(or.investmentPortfolioAfterTax, 6);
      expect(nr.investmentPortfolioGross).toBeCloseTo(or.investmentPortfolioGross, 6);
      expect(nr.securitiesCapitalGainsTax).toBeCloseTo(or.securitiesCapitalGainsTax, 6);
      expect(nr.cumulativeCashflowPaid).toBeCloseTo(or.cumulativeCashflowPaid, 6);
      expect(nr.depositReturned).toBeCloseTo(or.depositReturned, 6);
      expect(nr.total).toBeCloseTo(or.total, 6);
    });
  }
});
