import {
  BuyProjection,
  type PurchaseBreakdown,
  type MortgageBreakdown,
  type RecurringBreakdown,
  type StatutoryBreakdown,
  type TerminalBreakdown,
} from '@rent-vs-buy/comparison-engine';
import type {
  BuyParameters,
  Horizon,
  AverageAnnualBuyCost,
} from '@rent-vs-buy/types';

export const DEFAULT_HORIZON_YEARS = 10;

export const DEFAULT_BUY_PARAMETERS: BuyParameters = {
  purchasePrice: 220_000,
  usableArea: 60,
  propertyType: 'apartment_resale',
  municipalityId: 'ljubljana',
  buildingAge: 30,

  downPaymentPct: 0.2,
  loanTermYears: 25,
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
  holdingPeriodYears: DEFAULT_HORIZON_YEARS,
  isPrimaryResidence: true,

  // S&P 500 long-run nominal total return, EUR-denominated. Matches the
  // EquityIndexAdapter macro-feed default.
  investmentReturnRate: 0.075,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: DEFAULT_HORIZON_YEARS,
};

export type YearBreakdown = {
  year: number;
  mortgage: MortgageBreakdown;
  recurring: RecurringBreakdown;
  statutory: StatutoryBreakdown;
  total: number;
};

export type BuyProjectionResult = {
  purchase: PurchaseBreakdown;
  yearly: YearBreakdown[];
  terminal: TerminalBreakdown;
  totalGrossOutflow: number;
  average: AverageAnnualBuyCost;
};

export function runBuyProjection(
  params: BuyParameters,
  horizon: Horizon,
): BuyProjectionResult {
  const projection = new BuyProjection(params, horizon);

  const yearly: YearBreakdown[] = [];
  for (let year = 1; year <= horizon.years; year++) {
    const mortgage = projection.mortgageBreakdown(year);
    const recurring = projection.recurringBreakdown(year);
    const statutory = projection.statutoryBreakdown(year);
    yearly.push({
      year,
      mortgage,
      recurring,
      statutory,
      total: mortgage.total + recurring.total + statutory.total,
    });
  }

  return {
    purchase: projection.purchaseBreakdown(),
    yearly,
    terminal: projection.terminalBreakdown(),
    totalGrossOutflow: projection.totalGrossOutflow(),
    average: projection.averageAnnualCost(),
  };
}
