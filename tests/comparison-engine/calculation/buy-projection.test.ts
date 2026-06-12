import { describe, it, expect } from 'vitest';
import {
  BuyProjection,
  computeAverageAnnualBuyCost,
  AnnuityAmortizationSchedule,
  TransferTaxRule,
  VatRule,
  CapitalGainsTaxRule,
  RezervniSkladRule,
  NuszRule,
  effectiveMaintenanceRatePerM2,
} from '@rent-vs-buy/comparison-engine';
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

describe('AnnuityAmortizationSchedule', () => {
  it('produces an annuity payment that pays off the balance at the end of term', () => {
    const s = new AnnuityAmortizationSchedule();
    const entries = s.generate(100_000, 0.05, 10);
    expect(entries).toHaveLength(10);
    expect(entries[9]!.closingBalance).toBeCloseTo(0, 6);
    // Engine uses monthly compounding (standard bank practice): monthly payment × 12.
    const monthlyRate = 0.05 / 12;
    const months = 10 * 12;
    const monthlyPayment =
      (100_000 * monthlyRate * Math.pow(1 + monthlyRate, months)) /
      (Math.pow(1 + monthlyRate, months) - 1);
    const expectedAnnualPayment = monthlyPayment * 12;
    expect(entries[0]!.annualPayment).toBeCloseTo(expectedAnnualPayment, 6);
  });

  it('falls back to linear repayment when rate is zero', () => {
    const s = new AnnuityAmortizationSchedule();
    s.generate(100_000, 0, 10);
    expect(s.annualPaymentAt(1)).toBe(10_000);
    expect(s.balanceAt(5)).toBeCloseTo(50_000, 6);
    expect(s.balanceAt(10)).toBe(0);
  });

  it('returns 0 balance/payment outside the loan term', () => {
    const s = new AnnuityAmortizationSchedule();
    s.generate(100_000, 0.04, 25);
    expect(s.annualPaymentAt(0)).toBe(0);
    expect(s.annualPaymentAt(26)).toBe(0);
    expect(s.balanceAt(25)).toBe(0);
    expect(s.balanceAt(100)).toBe(0);
  });
});

describe('Statutory rules', () => {
  it('TransferTaxRule applies 2% only to resale', () => {
    const r = new TransferTaxRule();
    expect(r.apply({ salePrice: 100_000, propertyType: 'apartment_resale' })).toEqual({
      taxAmount: 2_000,
      rate: 0.02,
      applies: true,
    });
    expect(r.apply({ salePrice: 100_000, propertyType: 'house_new' })).toEqual({
      taxAmount: 0,
      rate: 0,
      applies: false,
    });
  });

  it('VatRule picks 9.5% at ≤120 m² and 22% above', () => {
    const r = new VatRule();
    expect(r.apply({ salePrice: 100_000, usableArea: 70 })).toEqual({
      vatAmount: 9_500,
      rate: 0.095,
    });
    expect(r.apply({ salePrice: 100_000, usableArea: 121 })).toEqual({
      vatAmount: 22_000,
      rate: 0.22,
    });
  });

  it('CapitalGainsTaxRule exempts primary residence held ≥3 years', () => {
    const r = new CapitalGainsTaxRule();
    expect(
      r.apply({ purchasePrice: 100_000, salePrice: 150_000, holdingYears: 5, isPrimaryResidence: true }),
    ).toEqual({ taxAmount: 0, effectiveRate: 0, exempt: true });
  });

  it('CapitalGainsTaxRule walks the bracket schedule', () => {
    const r = new CapitalGainsTaxRule();
    const gain = 50_000;
    expect(
      r.apply({ purchasePrice: 100_000, salePrice: 150_000, holdingYears: 2, isPrimaryResidence: false }).taxAmount,
    ).toBeCloseTo(gain * 0.25, 6);
    expect(
      r.apply({ purchasePrice: 100_000, salePrice: 150_000, holdingYears: 7, isPrimaryResidence: false }).taxAmount,
    ).toBeCloseTo(gain * 0.20, 6);
    expect(
      r.apply({ purchasePrice: 100_000, salePrice: 150_000, holdingYears: 12, isPrimaryResidence: false }).taxAmount,
    ).toBeCloseTo(gain * 0.15, 6);
    expect(
      r.apply({ purchasePrice: 100_000, salePrice: 150_000, holdingYears: 20, isPrimaryResidence: false }).taxAmount,
    ).toBe(0);
  });

  it('RezervniSkladRule selects the right tier by building age', () => {
    const r = new RezervniSkladRule();
    expect(r.apply({ usableArea: 60, buildingAgeAtYear: 5 }).tierApplied).toBe('not_applicable');
    expect(r.apply({ usableArea: 60, buildingAgeAtYear: 15 })).toEqual({
      monthlyContribution: 60 * 0.20,
      tierApplied: '11_to_30',
    });
    expect(r.apply({ usableArea: 60, buildingAgeAtYear: 45 })).toEqual({
      monthlyContribution: 60 * 0.25,
      tierApplied: '31_to_60',
    });
    expect(r.apply({ usableArea: 60, buildingAgeAtYear: 80 })).toEqual({
      monthlyContribution: 60 * 0.30,
      tierApplied: 'over_60',
    });
  });

  it('NuszRule multiplies area, point value, and points per m²', () => {
    const r = new NuszRule();
    expect(r.apply({ usableArea: 60, pointValue: 0.001, pointsPerM2: 100 }).annualAmount).toBeCloseTo(6, 6);
  });
});

describe('BuyProjection — hand-checkable no-mortgage scenario', () => {
  // Pure cash purchase, primary residence, no fees, no inflation.
  // Everything is hand-computable: 100k purchase + 2k transfer tax + 5×186 statutory = 102,930 gross.
  // Net = 102,930 − 100,000 (sale at flat appreciation) = 2,930.
  const params = baseParams();

  it('totalGrossOutflow sums purchase + recurring + statutory + terminal correctly', () => {
    const buy = new BuyProjection(params, { years: params.holdingPeriodYears });
    expect(buy.totalGrossOutflow()).toBeCloseTo(102_930, 6);
  });

  it('averageAnnualCost yields gross 20,586 and net 586', () => {
    const result = computeAverageAnnualBuyCost(params);
    expect(result.averageAnnualGross).toBeCloseTo(20_586, 6);
    expect(result.averageAnnualNet).toBeCloseTo(586, 6);
  });
});

describe('BuyProjection — property-type gating', () => {
  it('houses skip rezervni sklad', () => {
    const apartment = computeAverageAnnualBuyCost(baseParams({ propertyType: 'apartment_resale' }));
    const house = computeAverageAnnualBuyCost(baseParams({ propertyType: 'house_resale' }));
    // Apartment carries 60·0.25·12 = 180/yr extra over 5 years = 900 extra gross → 180/yr extra average.
    expect(apartment.averageAnnualGross - house.averageAnnualGross).toBeCloseTo(180, 6);
  });

  it('new builds embed VAT in the price (no extra cash outflow) and skip transfer tax', () => {
    const resale = new BuyProjection(
      baseParams({ propertyType: 'house_resale', buildingAge: 50 }),
      { years: 5 },
    );
    const newBuild = new BuyProjection(
      baseParams({ propertyType: 'house_new', usableArea: 70, buildingAge: 0 }),
      { years: 5 },
    );
    // Resale cashflow: +2,000 transfer tax, +5×6 = 30 NUSZ.
    // New build cashflow: 0 added VAT (embedded in price), NUSZ exempt yrs 1-5.
    // Delta (new − resale) = 0 − 2,000 − 30 = −2,030.
    expect(newBuild.totalGrossOutflow() - resale.totalGrossOutflow()).toBeCloseTo(-2_030, 6);
    // VAT is still reported on the breakdown as an informational line.
    expect(newBuild.purchaseBreakdown().taxKind).toBe('vat');
    expect(newBuild.purchaseBreakdown().taxEmbeddedInPrice).toBe(true);
    expect(newBuild.purchaseBreakdown().transferTaxOrVat).toBeCloseTo(9_500, 6);
  });

  it('NUSZ exemption ends at year 5 for new builds', () => {
    // Holding 6 years: year 6 NUSZ kicks in (6) vs. years 1–5 exempt.
    const buy = new BuyProjection(
      baseParams({
        propertyType: 'house_new',
        usableArea: 70,
        buildingAge: 0,
        holdingPeriodYears: 6,
      }),
      { years: 6 },
    );
    const buy5 = new BuyProjection(
      baseParams({
        propertyType: 'house_new',
        usableArea: 70,
        buildingAge: 0,
        holdingPeriodYears: 5,
      }),
      { years: 5 },
    );
    // year-6 incremental NUSZ = 70 · 0.001 · 100 = 7. Plus other recurring/statutory deltas are zero in this scenario.
    expect(buy.totalGrossOutflow() - buy5.totalGrossOutflow()).toBeCloseTo(7, 6);
  });
});

describe('BuyProjection — rezervni-sklad tier crossing', () => {
  it('crosses from 31–60 to >60 tier when building age passes 60 mid-horizon', () => {
    // Building age 58, holding 5 years → ages 59, 60, 61, 62, 63.
    // Years 1-2: tier 31_to_60 (€0.25/m²/mo), Years 3-5: tier over_60 (€0.30/m²/mo).
    // 60 m² area: 60·0.25·12·2 + 60·0.30·12·3 = 360 + 648 = 1008.
    const buy = new BuyProjection(
      baseParams({ buildingAge: 58, propertyType: 'apartment_resale' }),
      { years: 5 },
    );
    // Total gross = 100k + 2k transfer + 5×6 NUSZ + 1008 rezervni sklad = 103,038.
    expect(buy.totalGrossOutflow()).toBeCloseTo(103_038, 6);
  });
});

describe('BuyProjection — maintenance €/m²/yr age curve', () => {
  // baseParams: buildingAge 50, area 60, no CPI. Year 1 → age 51, t = 51/60 = 0.85.
  it('apartment maintenance follows the curve, net of the reserve fund', () => {
    const buy = new BuyProjection(
      baseParams({
        propertyType: 'apartment_resale',
        maintenanceRatePerM2New: 16,
        maintenanceRatePerM2Aged: 42,
        maintenanceAgeCapYears: 60,
      }),
      { years: 5 },
    );
    // rate = 16 + 26·0.85 = 38.1 → gross = 38.1·60 = 2286.
    // reserve at age 51 = 60·0.25·12 = 180 → maintenance = 2286 − 180 = 2106.
    expect(buy.recurringBreakdown(1).maintenance).toBeCloseTo(2106, 6);
  });

  it('house maintenance is the full curve amount (no reserve fund)', () => {
    const buy = new BuyProjection(
      baseParams({
        propertyType: 'house_resale',
        maintenanceRatePerM2New: 35,
        maintenanceRatePerM2Aged: 100,
        maintenanceAgeCapYears: 60,
      }),
      { years: 5 },
    );
    // rate = 35 + 65·0.85 = 90.25 → gross = 90.25·60 = 5415, no deduction.
    expect(buy.recurringBreakdown(1).maintenance).toBeCloseTo(5415, 6);
  });

  it('re-levels the curve to the user override while preserving age shape', () => {
    // anchor = curve(50) = 16 + 26·(50/60) = 37.6667; baseRate = curve(51) = 38.1.
    // effective = 38.1 · (50 / 37.6667) = 50.575.
    const rate = effectiveMaintenanceRatePerM2({
      buildingAge: 50,
      year: 1,
      newRate: 16,
      agedRate: 42,
      ageCapYears: 60,
      override: 50,
    });
    expect(rate).toBeCloseTo(50.575, 3);
  });

  it('floors apartment maintenance at 0 when the reserve fund exceeds the gross rate', () => {
    const buy = new BuyProjection(
      baseParams({
        propertyType: 'apartment_resale',
        maintenanceRatePerM2New: 1,
        maintenanceRatePerM2Aged: 1,
        maintenanceAgeCapYears: 60,
      }),
      { years: 5 },
    );
    // gross = 1·60 = 60 < reserve 180 → floored to 0 (never negative).
    expect(buy.recurringBreakdown(1).maintenance).toBe(0);
  });
});

describe('BuyProjection — mortgage payoff at sale', () => {
  it('outstanding loan balance is paid at sale when N < loanTermYears', () => {
    const params = baseParams({
      downPaymentPct: 0.20,
      loanTermYears: 20,
      mortgageRate: 0.04,
      holdingPeriodYears: 10,
      // strip everything else for isolation
      buildingAge: 0,
      propertyType: 'house_new',
      usableArea: 70,
      appreciationRate: 0,
    });
    const buy = new BuyProjection(params, { years: params.holdingPeriodYears });
    const schedule = new AnnuityAmortizationSchedule();
    const principal = params.purchasePrice * (1 - params.downPaymentPct);
    schedule.generate(principal, params.mortgageRate, params.loanTermYears);
    const expectedBalance = schedule.balanceAt(10);
    // Sanity: roughly 60% of principal still outstanding after 10 of 20 years on a 4% loan.
    expect(expectedBalance).toBeGreaterThan(principal * 0.55);
    expect(expectedBalance).toBeLessThan(principal * 0.65);
    // VAT on new builds is embedded in the purchase price → 0 added cash outflow.
    // The outstanding balance must show up in totalGrossOutflow at sale (we can't isolate it precisely without
    // re-deriving every term, but we can assert that gross > sum-of-mortgage-payments + purchase + recurring).
    const sumMortgage = schedule.annualPaymentAt(1) * 10;
    // VAT for new builds is embedded in the price — no extra cash line.
    const purchase = 0.20 * params.purchasePrice;
    expect(buy.totalGrossOutflow()).toBeGreaterThan(sumMortgage + purchase + expectedBalance - 1);
  });
});
