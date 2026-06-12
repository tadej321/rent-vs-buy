import type { RentParameters, ReferenceData } from '@rent-vs-buy/types';
import type { ScenarioInputs } from './inputs-schema';
import {
  STATIC_DEFAULTS,
  medianRentPerM2Default,
  rentIndexationDefault,
  rentalPropertyTypeFor,
} from './defaults';

const pctToFrac = (pct: number): number => pct / 100;

export function buildRentParameters(inputs: ScenarioInputs, ref: ReferenceData): RentParameters {
  const propertyType = rentalPropertyTypeFor(inputs.rpt);
  const area = inputs.rua ?? STATIC_DEFAULTS.usableArea;
  const municipalityId = inputs.rm ?? STATIC_DEFAULTS.defaultMunicipalityId;
  const horizon = inputs.h ?? STATIC_DEFAULTS.holdingPeriodYears;

  const rentFromRef = medianRentPerM2Default(ref, municipalityId, propertyType) * area;

  return {
    monthlyRentBase: inputs.r ?? (rentFromRef > 0 ? Math.round(rentFromRef) : STATIC_DEFAULTS.monthlyRentBase),
    usableArea: area,
    propertyType,
    municipalityId,
    furnished: inputs.fu ?? 'unfurnished',

    securityDepositMonths: inputs.sd ?? STATIC_DEFAULTS.securityDepositMonths,
    agencyFeeTenantMonths: inputs.afe ?? STATIC_DEFAULTS.agencyFeeTenantMonths,
    moveInOneTimeCosts: inputs.mio ?? STATIC_DEFAULTS.moveInOneTimeCosts,
    furnishingsInitial: inputs.fi ?? STATIC_DEFAULTS.furnishingsInitial,

    monthlyOperatingCosts: inputs.moc ?? STATIC_DEFAULTS.monthlyOperatingCosts,
    monthlyIndividualUtilities: inputs.miu ?? STATIC_DEFAULTS.monthlyIndividualUtilities,
    annualMinorMaintenance: inputs.amm ?? STATIC_DEFAULTS.annualMinorMaintenance,

    assumedMoveFrequencyYears: inputs.mfy ?? STATIC_DEFAULTS.assumedMoveFrequencyYears,
    movingCostPerMove: inputs.mcp ?? STATIC_DEFAULTS.movingCostPerMove,

    expectedDamageDeductionPct: pctToFrac(inputs.edd ?? STATIC_DEFAULTS.expectedDamageDeductionPct),

    // The ref value is already a fraction (e.g. 0.075); only the user override
    // arrives as a percent from the PercentField and needs conversion.
    investmentReturnRate:
      inputs.rirr !== undefined
        ? pctToFrac(inputs.rirr)
        : ref.equityIndex.equityIndexNominalReturnAnnualPercent,
    investDownPayment: inputs.ridp ?? true,
    additionalYearlyInvestment: inputs.ray ?? STATIC_DEFAULTS.additionalYearlyInvestment,
    additionalInvestmentStartYear: inputs.rsy ?? STATIC_DEFAULTS.additionalInvestmentStartYear,
    additionalInvestmentEndYear: inputs.rey ?? horizon,

    rentIndexation: pctToFrac(inputs.ri ?? rentIndexationDefault(ref)),
    inflationCpi: pctToFrac(inputs.cpi ?? ref.cpiInflation.inflationCpi),
    discountRate: pctToFrac(inputs.dr ?? STATIC_DEFAULTS.discountRate),
    holdingPeriodYears: horizon,
  };
}
