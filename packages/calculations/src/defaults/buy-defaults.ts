import type { BuyParameters } from '@rent-vs-buy/types';
import { DEFAULT_HORIZON_YEARS, DEFAULT_DISCOUNT_RATE } from './shared-defaults';

// Full-snapshot defaults. All rate fields are fractions (0.2 = 20%).
// Fields tagged [snapshot] are seeded from live reference data as of 2026-06-12;
// update when ingested reference data changes significantly.
export const DEFAULT_BUY_PARAMETERS: BuyParameters = {
  purchasePrice: 220_000,
  usableArea: 60,
  propertyType: 'apartment_resale',
  municipalityId: 'ljubljana',
  buildingAge: 30,

  downPaymentPct: 0.20,
  loanTermYears: 20,
  mortgageRate: 0.038, // [snapshot] BSI fixed-rate feed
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
  maintenanceRatePerM2New: 16,   // [snapshot] maintenance reference €/m²/yr
  maintenanceRatePerM2Aged: 42,  // [snapshot] maintenance reference €/m²/yr
  maintenanceAgeCapYears: 60,    // [snapshot] maintenance reference years
  monthlyUtilities: 120,
  upravnikMonthlyFee: 30,
  nuszPointValueEurPerPoint: 0.0008, // [snapshot] land-use-fee (ljubljana)
  nuszPointsPerM2: 100,              // [snapshot] land-use-fee (ljubljana)

  agentCommissionSellPct: 0.02,
  earlyRepaymentFeePct: 0.01,
  saleNotaryAndRegistryFee: 500,

  appreciationRate: 0.03,   // [snapshot] regional house-price-index average
  inflationCpi: 0.025,      // [snapshot] CPI reference
  nuszPointValueGrowthRate: 0.02,
  isPrimaryResidence: true,

  investmentReturnRate: 0.075, // [snapshot] equity-index reference
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: DEFAULT_HORIZON_YEARS,

  // Retained until Phase 6 removes them from the type.
  holdingPeriodYears: DEFAULT_HORIZON_YEARS,
  discountRate: DEFAULT_DISCOUNT_RATE,
};
