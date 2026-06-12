import { describe, it, expect } from 'vitest';
import { projectBuy } from '@rent-vs-buy/calculations';
import {
  AnnuityAmortizationSchedule,
  purchaseCosts,
  mortgageCosts,
  recurringCosts,
  statutoryCosts,
  salePriceAtYear,
  hypotheticalHomeEquity,
  rezervniSkladAnnual,
} from '../../calculations-internal';
import type { BuyParameters } from '@rent-vs-buy/types';

const baseParams = (overrides: Partial<BuyParameters> = {}): BuyParameters => ({
  purchasePrice: 100_000,
  usableArea: 60,
  propertyType: 'apartment_resale',
  municipalityId: 'ljubljana',
  buildingAge: 50,
  downPaymentPct: 1,
  loanTermYears: 0,
  mortgageRate: 0,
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
  nuszPointValueEurPerPoint: 0.001,
  nuszPointsPerM2: 100,
  agentCommissionSellPct: 0,
  earlyRepaymentFeePct: 0,
  saleNotaryAndRegistryFee: 0,
  appreciationRate: 0,
  inflationCpi: 0,
  nuszPointValueGrowthRate: 0,
  discountRate: 0.05,
  holdingPeriodYears: 5,
  isPrimaryResidence: true,
  investmentReturnRate: 0.07,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: 5,
  ...overrides,
});

describe('purchaseCosts', () => {
  it('resale: adds transfer tax to cashflow', () => {
    const loanPrincipal = 0;
    const result = purchaseCosts(baseParams(), loanPrincipal);
    expect(result.taxKind).toBe('transferTax');
    expect(result.taxEmbeddedInPrice).toBe(false);
    expect(result.transferTaxOrVat).toBeCloseTo(2_000, 6);
    expect(result.total).toBeCloseTo(102_000, 6);
  });

  it('new build ≤120m²: VAT embedded, no transfer tax added', () => {
    const p = baseParams({ propertyType: 'apartment_new', usableArea: 70, buildingAge: 0 });
    const result = purchaseCosts(p, 0);
    expect(result.taxKind).toBe('vat');
    expect(result.taxEmbeddedInPrice).toBe(true);
    expect(result.transferTaxOrVat).toBeCloseTo(9_500, 6);
    // downPaymentPct=1 → downPayment=100k; no extra tax in cashflow → total=100k.
    expect(result.total).toBeCloseTo(100_000, 6);
  });

  it('financed down payment: downPayment is 0 in cashflow', () => {
    const p = baseParams({ financeDownPayment: true, loanOriginationFeePct: 0 });
    const result = purchaseCosts(p, 100_000);
    expect(result.downPayment).toBe(0);
  });
});

describe('mortgageCosts', () => {
  it('zero after loan term', () => {
    const schedule = new AnnuityAmortizationSchedule();
    schedule.generate(80_000, 0.04, 5);
    const result = mortgageCosts(baseParams({ loanTermYears: 5 }), schedule, 6);
    expect(result.total).toBe(0);
  });

  it('adds insurance per year', () => {
    const schedule = new AnnuityAmortizationSchedule();
    schedule.generate(80_000, 0.04, 10);
    const p = baseParams({ loanTermYears: 10, mortgageInsuranceMonthly: 20 });
    const result = mortgageCosts(p, schedule, 1);
    expect(result.insurance).toBe(240);
    expect(result.total).toBeGreaterThan(240);
  });
});

describe('recurringCosts', () => {
  it('apartment netting: maintenance floored at 0 when reserve > gross', () => {
    const p = baseParams({
      propertyType: 'apartment_resale',
      maintenanceRatePerM2New: 1,
      maintenanceRatePerM2Aged: 1,
      maintenanceAgeCapYears: 60,
    });
    const rezervni = rezervniSkladAnnual(p, 1);
    const result = recurringCosts(p, 1, rezervni);
    expect(result.maintenance).toBe(0);
  });

  it('house: maintenance = full curve amount, no rezervni deduction', () => {
    const p = baseParams({
      propertyType: 'house_resale',
      maintenanceRatePerM2New: 35,
      maintenanceRatePerM2Aged: 100,
      maintenanceAgeCapYears: 60,
    });
    const result = recurringCosts(p, 1, 0);
    // rate = 35 + 65 * (51/60) = 35 + 55.25 = 90.25; gross = 90.25 * 60 = 5415.
    expect(result.maintenance).toBeCloseTo(5415, 6);
  });
});

describe('statutoryCosts', () => {
  it('NUSZ exempt for new build in first 5 years', () => {
    const p = baseParams({ propertyType: 'house_new', buildingAge: 0, usableArea: 70 });
    expect(statutoryCosts(p, 1).nusz).toBe(0);
    expect(statutoryCosts(p, 5).nusz).toBe(0);
    expect(statutoryCosts(p, 6).nusz).toBeGreaterThan(0);
  });

  it('rezervni sklad changes with tier crossing', () => {
    const p = baseParams({ buildingAge: 58, propertyType: 'apartment_resale' });
    // age 59 → 31_to_60 tier
    expect(statutoryCosts(p, 1).rezervniSklad).toBeCloseTo(60 * 0.25 * 12, 6);
    // age 61 → over_60 tier
    expect(statutoryCosts(p, 3).rezervniSklad).toBeCloseTo(60 * 0.30 * 12, 6);
  });
});

describe('projectBuy — no-mortgage scenario', () => {
  it('totalGrossOutflow sums correctly: 100k + 2k transfer + 5×6 NUSZ = 102,930', () => {
    const result = projectBuy(baseParams(), 5);
    expect(result.totalGrossOutflow).toBeCloseTo(102_930, 6);
  });

  it('averageAnnualGross and averageAnnualNet match expected', () => {
    const result = projectBuy(baseParams(), 5);
    expect(result.averageAnnualGross).toBeCloseTo(20_586, 6);
    expect(result.averageAnnualNet).toBeCloseTo(586, 6);
  });

  it('year rows have correct cumulative outflow', () => {
    const result = projectBuy(baseParams(), 5);
    // purchase = 102k; year 1: NUSZ=6 + rezervniSklad=180 (age 51 → 31_to_60 tier, 60*0.25*12) = 186.
    // cumulative after year 1 = 102,000 + 186 = 102,186.
    expect(result.years[0]!.cumulativeOutflow).toBeCloseTo(102_186, 6);
  });

  it('hypotheticalHomeEquity tracks sale proceeds net of costs', () => {
    const p = baseParams({ appreciationRate: 0.05, isPrimaryResidence: false });
    const result = projectBuy(p, 5);
    // At year 1, sale price = 100k * 1.05; no loan; CGT applies (< 5y → 25%).
    const salePrice = 100_000 * 1.05;
    const cgt = (salePrice - 100_000) * 0.25;
    expect(result.years[0]!.hypotheticalHomeEquity).toBeCloseTo(salePrice - cgt, 6);
  });
});

describe('projectBuy — property-type gating', () => {
  it('houses skip rezervni sklad', () => {
    const apt = projectBuy(baseParams({ propertyType: 'apartment_resale' }), 5);
    const house = projectBuy(baseParams({ propertyType: 'house_resale' }), 5);
    // 60 * 0.25 * 12 * 5 = 900 difference in rezervni sklad over 5 years.
    expect(apt.totalGrossOutflow - house.totalGrossOutflow).toBeCloseTo(900, 6);
  });

  it('new build: VAT embedded, no extra cashflow; transfer tax info still shown', () => {
    const resale = projectBuy(baseParams({ propertyType: 'house_resale', buildingAge: 50 }), 5);
    const newBuild = projectBuy(
      baseParams({ propertyType: 'house_new', usableArea: 70, buildingAge: 0 }),
      5,
    );
    // Resale adds 2k transfer tax + 5*7 NUSZ; new build adds 0+0.
    expect(newBuild.totalGrossOutflow - resale.totalGrossOutflow).toBeCloseTo(-2_030, 6);
    expect(newBuild.purchase.taxKind).toBe('vat');
    expect(newBuild.purchase.taxEmbeddedInPrice).toBe(true);
    expect(newBuild.purchase.transferTaxOrVat).toBeCloseTo(9_500, 6);
  });
});
