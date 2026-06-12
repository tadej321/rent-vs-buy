import type { RentParameters } from '@rent-vs-buy/types';
import { DEFAULT_HORIZON_YEARS, DEFAULT_DISCOUNT_RATE } from './shared-defaults';

// Full-snapshot defaults. All rate fields are fractions (0.2 = 20%).
// Fields tagged [snapshot] are seeded from live reference data as of 2026-06-12.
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

  investmentReturnRate: 0.075, // [snapshot] equity-index reference
  investDownPayment: true,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,
  additionalInvestmentEndYear: DEFAULT_HORIZON_YEARS,

  rentIndexation: 0.025, // [snapshot] CPI (rent growth anchors to CPI)
  inflationCpi: 0.025,   // [snapshot] CPI reference

  // Retained until Phase 6 removes them from the type.
  holdingPeriodYears: DEFAULT_HORIZON_YEARS,
  discountRate: DEFAULT_DISCOUNT_RATE,
};
