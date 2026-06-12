import type { ComparisonScenario, ReferenceData } from '@rent-vs-buy/types';
import type { InputsFormValues } from '../inputs/form-shape';
import { buildBuyParameters } from '../engine-input/build-buy-parameters';
import { buildRentParameters } from '../engine-input/build-rent-parameters';
import { buildFormDefaults, formToInputs } from '../inputs/form-shape';
import { STATIC_DEFAULTS } from '../engine-input/defaults';

const fracToPct = (frac: number): number => frac * 100;
const pctToFrac = (pct: number): number => pct / 100;

// Build a ComparisonScenario snapshot from current form state — used when
// the user saves a preset. ref data is needed to fill in the engine-shape
// parameters that the URL omits.
export function formToScenario(values: InputsFormValues, ref: ReferenceData): ComparisonScenario {
  const url = formToInputs(values);
  const buy = buildBuyParameters(url, ref);
  const rent = buildRentParameters(url, ref);
  return {
    buy,
    rent,
    horizonYears: values.holdingPeriodYears,
    discountRate: pctToFrac(values.discountRate ?? STATIC_DEFAULTS.discountRate),
    investmentEnabled: true,
  };
}

// Inverse — produce form values from a loaded preset. Rate fields stored as
// fractions in the scenario are converted to percent for the form.
export function scenarioToForm(scenario: ComparisonScenario, advanced: boolean): InputsFormValues {
  const { buy, rent } = scenario;
  return {
    // simple
    purchasePrice: buy.purchasePrice,
    monthlyRentBase: rent.monthlyRentBase,
    holdingPeriodYears: scenario.horizonYears,
    buyMunicipalityId: buy.municipalityId,
    rentMunicipalityId: rent.municipalityId,
    buyUsableArea: buy.usableArea,
    rentUsableArea: rent.usableArea,
    buyPropertyType: buy.propertyType,
    // RentParameters.propertyType is narrower ('apartment'|'house') than form's PropertyType;
    // map back to the matching resale variant.
    rentPropertyType: rent.propertyType === 'house' ? 'house_resale' : 'apartment_resale',
    downPaymentPct: fracToPct(buy.downPaymentPct),
    isPrimaryResidence: buy.isPrimaryResidence,
    buyAdvanced: advanced,
    rentAdvanced: advanced,
    compareVisible: false,

    // financing
    loanTermYears: buy.loanTermYears,
    mortgageRate: fracToPct(buy.mortgageRate),
    mortgageRateType: buy.mortgageRateType,
    loanOriginationFeePct: fracToPct(buy.loanOriginationFeePct),
    mortgageInsuranceMonthly: buy.mortgageInsuranceMonthly,
    financeDownPayment: buy.financeDownPayment,

    // closing
    agentCommissionBuyPct: fracToPct(buy.agentCommissionBuyPct),
    appraisalFee: buy.appraisalFee,
    legalFees: buy.legalFees,
    notaryFee: buy.notaryFee,
    landRegistryFee: buy.landRegistryFee,
    initialFurnishing: buy.initialFurnishing,
    securityDepositMonths: rent.securityDepositMonths,
    agencyFeeTenantMonths: rent.agencyFeeTenantMonths,
    moveInOneTimeCosts: rent.moveInOneTimeCosts,
    furnishingsInitial: rent.furnishingsInitial,

    // recurring
    homeInsurancePct: fracToPct(buy.homeInsurancePct),
    // Maintenance curve endpoints + age cap are edited directly.
    maintenanceRatePerM2New: buy.maintenanceRatePerM2New,
    maintenanceRatePerM2Aged: buy.maintenanceRatePerM2Aged,
    maintenanceAgeCapYears: buy.maintenanceAgeCapYears,
    monthlyUtilities: buy.monthlyUtilities,
    upravnikMonthlyFee: buy.upravnikMonthlyFee,
    nuszPointValueEurPerPoint: buy.nuszPointValueEurPerPoint,
    nuszPointsPerM2: buy.nuszPointsPerM2,
    buildingAge: buy.buildingAge,
    furnished: rent.furnished,
    monthlyOperatingCosts: rent.monthlyOperatingCosts,
    monthlyIndividualUtilities: rent.monthlyIndividualUtilities,
    annualMinorMaintenance: rent.annualMinorMaintenance,

    // exit
    agentCommissionSellPct: fracToPct(buy.agentCommissionSellPct),
    earlyRepaymentFeePct: fracToPct(buy.earlyRepaymentFeePct),
    saleNotaryAndRegistryFee: buy.saleNotaryAndRegistryFee,
    assumedMoveFrequencyYears: rent.assumedMoveFrequencyYears,
    movingCostPerMove: rent.movingCostPerMove,
    expectedDamageDeductionPct: fracToPct(rent.expectedDamageDeductionPct),

    // macro
    appreciationRate: fracToPct(buy.appreciationRate),
    inflationCpi: fracToPct(buy.inflationCpi),
    nuszPointValueGrowthRate: fracToPct(buy.nuszPointValueGrowthRate),
    discountRate: fracToPct(scenario.discountRate),
    rentIndexation: fracToPct(rent.rentIndexation),

    // investment — buy
    buyInvestmentReturnRate: fracToPct(buy.investmentReturnRate),
    buyAdditionalYearlyInvestment: buy.additionalYearlyInvestment,
    buyAdditionalInvestmentStartYear: buy.additionalInvestmentStartYear,
    buyAdditionalInvestmentEndYear: buy.additionalInvestmentEndYear,

    // investment — rent
    rentInvestmentReturnRate: fracToPct(rent.investmentReturnRate),
    rentInvestDownPayment: rent.investDownPayment,
    rentAdditionalYearlyInvestment: rent.additionalYearlyInvestment,
    rentAdditionalInvestmentStartYear: rent.additionalInvestmentStartYear,
    rentAdditionalInvestmentEndYear: rent.additionalInvestmentEndYear,
  };
}

// Form defaults with every advanced field resolved to its concrete
// reference-data default (instead of null), so the advanced inputs render real
// numbers rather than placeholders. Simple top-level fields keep their authored
// defaults (e.g. monthlyRentBase stays null so the suggested-rent placeholder
// still shows). Municipality-dependent fields are resolved for the default
// municipality and become concrete user values from here on.
export function buildResolvedFormDefaults(ref: ReferenceData): InputsFormValues {
  const base = buildFormDefaults();
  const resolved = scenarioToForm(formToScenario(base, ref), base.buyAdvanced);
  return {
    ...resolved,
    purchasePrice: base.purchasePrice,
    monthlyRentBase: base.monthlyRentBase,
    holdingPeriodYears: base.holdingPeriodYears,
    buyMunicipalityId: base.buyMunicipalityId,
    rentMunicipalityId: base.rentMunicipalityId,
    buyUsableArea: base.buyUsableArea,
    rentUsableArea: base.rentUsableArea,
    buyPropertyType: base.buyPropertyType,
    rentPropertyType: base.rentPropertyType,
    downPaymentPct: base.downPaymentPct,
    isPrimaryResidence: base.isPrimaryResidence,
    buyAdvanced: base.buyAdvanced,
    rentAdvanced: base.rentAdvanced,
    compareVisible: base.compareVisible,
  };
}
