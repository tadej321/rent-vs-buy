/**
 * Parity: projectBuy/projectRent (new package) ≡ BuyProjection/RentProjection (old engine).
 * Every numeric assertion uses toBeCloseTo(…, 6) to allow floating-point reassociation.
 * If a case fails by more, a formula was changed — diff, don't widen the tolerance.
 */
import { describe, it, expect } from 'vitest';
import { projectBuy, projectRent } from '@rent-vs-buy/calculations';
import { BuyProjection, RentProjection } from '@rent-vs-buy/comparison-engine';
import type { BuyParameters, RentParameters } from '@rent-vs-buy/types';

const defaultBuy = (overrides: Partial<BuyParameters> = {}): BuyParameters => ({
  purchasePrice: 220_000,
  usableArea: 60,
  propertyType: 'apartment_resale',
  municipalityId: 'ljubljana',
  buildingAge: 30,
  downPaymentPct: 0.20,
  loanTermYears: 20,
  mortgageRate: 0.038,
  mortgageRateType: 'fixed',
  loanOriginationFeePct: 0.005,
  mortgageInsuranceMonthly: 0,
  financeDownPayment: false,
  initialFurnishing: 0,
  agentCommissionBuyPct: 0.02,
  appraisalFee: 250,
  legalFees: 300,
  notaryFee: 600,
  landRegistryFee: 100,
  homeInsurancePct: 0.0015,
  maintenanceRatePerM2New: 16,
  maintenanceRatePerM2Aged: 42,
  maintenanceAgeCapYears: 60,
  monthlyUtilities: 120,
  upravnikMonthlyFee: 30,
  nuszPointValueEurPerPoint: 0.0008,
  nuszPointsPerM2: 100,
  agentCommissionSellPct: 0.02,
  earlyRepaymentFeePct: 0.01,
  saleNotaryAndRegistryFee: 500,
  appreciationRate: 0.03,
  inflationCpi: 0.025,
  nuszPointValueGrowthRate: 0.02,
  discountRate: 0.04,
  holdingPeriodYears: 30,
  isPrimaryResidence: true,
  investmentReturnRate: 0.075,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: 30,
  ...overrides,
});

const defaultRent = (overrides: Partial<RentParameters> = {}): RentParameters => ({
  monthlyRentBase: 800,
  usableArea: 60,
  propertyType: 'apartment',
  municipalityId: 'ljubljana',
  furnished: 'unfurnished',
  securityDepositMonths: 2,
  agencyFeeTenantMonths: 1,
  moveInOneTimeCosts: 200,
  furnishingsInitial: 0,
  monthlyOperatingCosts: 50,
  monthlyIndividualUtilities: 130,
  annualMinorMaintenance: 100,
  assumedMoveFrequencyYears: 5,
  movingCostPerMove: 500,
  expectedDamageDeductionPct: 0,
  investmentReturnRate: 0.075,
  investDownPayment: true,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: 30,
  rentIndexation: 0.025,
  inflationCpi: 0.025,
  discountRate: 0.04,
  holdingPeriodYears: 30,
  ...overrides,
});

type BuyScenario = { label: string; params: BuyParameters; years: number };
type RentScenario = { label: string; params: RentParameters; years: number };

const BUY_SCENARIOS: BuyScenario[] = [
  { label: 'default 30y', params: defaultBuy(), years: 30 },
  { label: 'financeDownPayment', params: defaultBuy({ financeDownPayment: true }), years: 30 },
  {
    label: 'apartment_new (VAT + NUSZ exempt)',
    params: defaultBuy({ propertyType: 'apartment_new', buildingAge: 0 }),
    years: 30,
  },
  {
    label: 'house_resale (no upravnik/rezervni sklad)',
    params: defaultBuy({ propertyType: 'house_resale' }),
    years: 30,
  },
  {
    label: 'loanTerm < horizon (10y loan, 30y horizon)',
    params: defaultBuy({ loanTermYears: 10 }),
    years: 30,
  },
  {
    label: 'loanTerm > horizon (25y loan, 15y horizon)',
    params: defaultBuy({ loanTermYears: 25 }),
    years: 15,
  },
  { label: 'horizon 1y', params: defaultBuy(), years: 1 },
  { label: 'horizon 5y', params: defaultBuy(), years: 5 },
  { label: 'horizon 15y', params: defaultBuy(), years: 15 },
];

const RENT_SCENARIOS: RentScenario[] = [
  { label: 'default 30y', params: defaultRent(), years: 30 },
  { label: 'no move frequency', params: defaultRent({ assumedMoveFrequencyYears: 0 }), years: 30 },
  { label: 'investDownPayment false', params: defaultRent({ investDownPayment: false }), years: 30 },
  { label: 'horizon 1y', params: defaultRent(), years: 1 },
  { label: 'horizon 5y', params: defaultRent(), years: 5 },
  { label: 'horizon 15y', params: defaultRent(), years: 15 },
];

describe('BuyProjection parity', () => {
  for (const { label, params, years } of BUY_SCENARIOS) {
    it(label, () => {
      const newRes = projectBuy(params, years);
      const oldProj = new BuyProjection(params, { years });

      // purchase
      const oldPurchase = oldProj.purchaseBreakdown();
      expect(newRes.purchase.total).toBeCloseTo(oldPurchase.total, 6);
      expect(newRes.purchase.downPayment).toBeCloseTo(oldPurchase.downPayment, 6);
      expect(newRes.purchase.transferTaxOrVat).toBeCloseTo(oldPurchase.transferTaxOrVat, 6);
      expect(newRes.purchase.taxKind).toBe(oldPurchase.taxKind);

      // terminal
      const oldTerminal = oldProj.terminalBreakdown();
      expect(newRes.terminal.gross).toBeCloseTo(oldTerminal.gross, 6);
      expect(newRes.terminal.salePrice).toBeCloseTo(oldTerminal.salePrice, 6);
      expect(newRes.terminal.net).toBeCloseTo(oldTerminal.net, 6);

      // totals
      expect(newRes.totalGrossOutflow).toBeCloseTo(oldProj.totalGrossOutflow(), 6);

      // per-year
      for (let year = 1; year <= years; year++) {
        const yr = newRes.years[year - 1]!;
        expect(yr.total).toBeCloseTo(oldProj.projectYear(year), 6);
        expect(yr.mortgage.total).toBeCloseTo(oldProj.mortgagePayment(year), 6);
        expect(yr.recurring.total).toBeCloseTo(oldProj.recurringCosts(year), 6);
        expect(yr.statutory.total).toBeCloseTo(oldProj.statutoryCosts(year), 6);
        expect(yr.hypotheticalHomeEquity).toBeCloseTo(oldProj.hypotheticalHomeEquityAt(year), 6);
      }
    });
  }
});

describe('RentProjection parity', () => {
  for (const { label, params, years } of RENT_SCENARIOS) {
    it(label, () => {
      const newRes = projectRent(params, years);
      const oldProj = new RentProjection(params, { years });

      // move-in
      const oldMoveIn = oldProj.moveInBreakdown();
      expect(newRes.moveIn.total).toBeCloseTo(oldMoveIn.total, 6);

      // terminal
      const oldTerminal = oldProj.terminalBreakdown();
      expect(newRes.terminal.depositReturned).toBeCloseTo(oldTerminal.depositReturned, 6);
      expect(newRes.terminal.net).toBeCloseTo(oldTerminal.net, 6);

      // totals
      expect(newRes.totalGrossOutflow).toBeCloseTo(oldProj.totalGrossOutflow(), 6);

      // per-year
      for (let year = 1; year <= years; year++) {
        const yr = newRes.years[year - 1]!;
        expect(yr.total).toBeCloseTo(oldProj.projectYear(year), 6);
        expect(yr.rent.total).toBeCloseTo(oldProj.rentPayment(year), 6);
        expect(yr.recurring.total).toBeCloseTo(oldProj.operatingCosts(year), 6);
        expect(yr.churn.total).toBeCloseTo(oldProj.churnCosts(year), 6);
        expect(yr.refundableDeposit).toBeCloseTo(oldProj.refundableDepositAt(year), 6);
      }
    });
  }
});
