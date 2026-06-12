import {
  RentProjection,
  type MoveInBreakdown,
  type RentBreakdown,
  type RentRecurringBreakdown,
  type ChurnBreakdown,
  type RentTerminalBreakdown,
} from '@rent-vs-buy/comparison-engine';
import type {
  RentParameters,
  Horizon,
  AverageAnnualRentCost,
} from '@rent-vs-buy/types';

export const DEFAULT_HORIZON_YEARS = 10;

export const DEFAULT_RENT_PARAMETERS: RentParameters = {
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

  // S&P 500 long-run nominal total return, EUR-denominated. Matches the
  // macro-feed default from EquityIndexAdapter so the form starts on the same
  // value the ingestion pipeline would supply.
  investmentReturnRate: 0.075,
  investDownPayment: true,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: DEFAULT_HORIZON_YEARS,

  rentIndexation: 0.025,
  inflationCpi: 0.025,
  discountRate: 0.04,
  holdingPeriodYears: DEFAULT_HORIZON_YEARS,
};

export type RentYearBreakdown = {
  year: number;
  rent: RentBreakdown;
  recurring: RentRecurringBreakdown;
  churn: ChurnBreakdown;
  total: number;
};

export type RentProjectionResult = {
  moveIn: MoveInBreakdown;
  yearly: RentYearBreakdown[];
  terminal: RentTerminalBreakdown;
  totalGrossOutflow: number;
  average: AverageAnnualRentCost;
};

export function runRentProjection(
  params: RentParameters,
  horizon: Horizon,
): RentProjectionResult {
  const projection = new RentProjection(params, horizon);

  const yearly: RentYearBreakdown[] = [];
  for (let year = 1; year <= horizon.years; year++) {
    const rent = projection.rentBreakdown(year);
    const recurring = projection.recurringBreakdown(year);
    const churn = projection.churnBreakdown(year);
    yearly.push({
      year,
      rent,
      recurring,
      churn,
      total: rent.total + recurring.total + churn.total,
    });
  }

  return {
    moveIn: projection.moveInBreakdown(),
    yearly,
    terminal: projection.terminalBreakdown(),
    totalGrossOutflow: projection.totalGrossOutflow(),
    average: projection.averageAnnualCost(),
  };
}
