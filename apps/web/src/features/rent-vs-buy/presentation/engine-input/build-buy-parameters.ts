import type { BuyParameters, ReferenceData } from '@rent-vs-buy/types';
import type { ScenarioInputs } from './inputs-schema';
import {
  STATIC_DEFAULTS,
  appreciationRateDefault,
  dwellingClassFor,
  medianSalePricePerM2Default,
  nuszPointValueDefault,
  nuszPointsPerM2Default,
} from './defaults';

// URL inputs and STATIC_DEFAULTS use percent values (e.g. 20 = 20 %).
// BuyParameters fields like mortgageRate, downPaymentPct, appreciationRate
// are consumed by the engine as fractions (0.2 = 20 %). This module converts
// at the boundary.
const pctToFrac = (pct: number): number => pct / 100;

export function buildBuyParameters(inputs: ScenarioInputs, ref: ReferenceData): BuyParameters {
  const propertyType = inputs.bpt ?? 'apartment_resale';
  const dwellingClass = dwellingClassFor(propertyType);
  const municipalityId = inputs.bm ?? STATIC_DEFAULTS.defaultMunicipalityId;
  const horizon = inputs.h ?? STATIC_DEFAULTS.holdingPeriodYears;
  const area = inputs.bua ?? STATIC_DEFAULTS.usableArea;

  const mortgageRateType = inputs.mrt ?? 'fixed';
  const mortgageRatePct =
    inputs.mr ??
    (mortgageRateType === 'fixed' ? ref.mortgageRates.mortgageRateFixed : ref.mortgageRates.mortgageRateVariable);

  // Default purchase price = municipality median sale €/m² × area; static
  // fallback only when the municipality has no reference price.
  const saleFromRef = medianSalePricePerM2Default(ref, municipalityId, dwellingClass) * area;

  return {
    purchasePrice: inputs.p ?? (saleFromRef > 0 ? Math.round(saleFromRef) : STATIC_DEFAULTS.purchasePrice),
    usableArea: area,
    propertyType,
    municipalityId,
    buildingAge: inputs.ba ?? STATIC_DEFAULTS.buildingAge,

    downPaymentPct: pctToFrac(inputs.dp ?? STATIC_DEFAULTS.downPaymentPct),
    loanTermYears: inputs.lt ?? STATIC_DEFAULTS.loanTermYears,
    mortgageRate: pctToFrac(mortgageRatePct),
    mortgageRateType,
    loanOriginationFeePct: pctToFrac(inputs.lof ?? STATIC_DEFAULTS.loanOriginationFeePct),
    mortgageInsuranceMonthly: inputs.mim ?? STATIC_DEFAULTS.mortgageInsuranceMonthly,
    financeDownPayment: inputs.fdp ?? false,

    initialFurnishing: inputs.if_ ?? STATIC_DEFAULTS.initialFurnishing,

    agentCommissionBuyPct: pctToFrac(inputs.acb ?? STATIC_DEFAULTS.agentCommissionBuyPct),
    appraisalFee: inputs.af ?? STATIC_DEFAULTS.appraisalFee,
    legalFees: inputs.lf ?? STATIC_DEFAULTS.legalFees,
    notaryFee: inputs.nf ?? STATIC_DEFAULTS.notaryFee,
    landRegistryFee: inputs.lrf ?? STATIC_DEFAULTS.landRegistryFee,

    homeInsurancePct: pctToFrac(inputs.hi ?? STATIC_DEFAULTS.homeInsurancePct),
    // Maintenance is an all-in €/m²/yr curve the engine evaluates at
    // buildingAge + projection year. The user can edit each endpoint directly
    // (mrn/mra) and the age cap (mac); each falls back to the persisted,
    // dwelling-class–specific reference data. All are €/m²/yr or years — no pct
    // conversion. The override path is intentionally unused now that the curve
    // is fully editable.
    maintenanceRatePerM2New: inputs.mrn ?? ref.maintenance.maintenanceRatePerM2[dwellingClass].new,
    maintenanceRatePerM2Aged: inputs.mra ?? ref.maintenance.maintenanceRatePerM2[dwellingClass].aged,
    maintenanceAgeCapYears: inputs.mac ?? ref.maintenance.ageCapYears,
    monthlyUtilities: inputs.mu ?? STATIC_DEFAULTS.monthlyUtilities,
    upravnikMonthlyFee: inputs.upr ?? STATIC_DEFAULTS.upravnikMonthlyFee,
    nuszPointValueEurPerPoint: inputs.npv ?? nuszPointValueDefault(ref, municipalityId),
    nuszPointsPerM2: inputs.npm ?? nuszPointsPerM2Default(ref, municipalityId),

    agentCommissionSellPct: pctToFrac(inputs.acs ?? STATIC_DEFAULTS.agentCommissionSellPct),
    earlyRepaymentFeePct: pctToFrac(inputs.erf ?? STATIC_DEFAULTS.earlyRepaymentFeePct),
    saleNotaryAndRegistryFee: inputs.snr ?? STATIC_DEFAULTS.saleNotaryAndRegistryFee,

    appreciationRate: pctToFrac(inputs.apr ?? appreciationRateDefault(ref, municipalityId)),
    inflationCpi: pctToFrac(inputs.cpi ?? ref.cpiInflation.inflationCpi),
    nuszPointValueGrowthRate: pctToFrac(inputs.npg ?? STATIC_DEFAULTS.nuszPointValueGrowthRate),
    discountRate: pctToFrac(inputs.dr ?? STATIC_DEFAULTS.discountRate),
    holdingPeriodYears: horizon,
    isPrimaryResidence: inputs.pr ?? true,

    // The ref value is already a fraction (e.g. 0.075); only the user override
    // arrives as a percent from the PercentField and needs conversion.
    investmentReturnRate:
      inputs.birr !== undefined
        ? pctToFrac(inputs.birr)
        : ref.equityIndex.equityIndexNominalReturnAnnualPercent,
    additionalYearlyInvestment: inputs.bay ?? STATIC_DEFAULTS.additionalYearlyInvestment,
    additionalInvestmentStartYear: inputs.bsy ?? STATIC_DEFAULTS.additionalInvestmentStartYear,
    additionalInvestmentEndYear: inputs.bey ?? horizon,
  };
}
