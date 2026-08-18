import type { PropertyType, MortgageRateType, FurnishedStatus } from '@rent-vs-buy/types';
import type { ScenarioInputs } from '@/features/rent-vs-buy/application/engine-input/inputs-schema';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';

export interface InputsFormValues {
  // simple
  purchasePrice: number | null;
  monthlyRentBase: number | null;
  holdingPeriodYears: number;
  buyMunicipalityId: string;
  rentMunicipalityId: string;
  buyUsableArea: number;
  rentUsableArea: number;
  buyPropertyType: PropertyType;
  rentPropertyType: PropertyType;
  downPaymentPct: number;
  isPrimaryResidence: boolean;
  buyAdvanced: boolean;
  rentAdvanced: boolean;
  compareVisible: boolean;

  // advanced (kept here so Phase 6 can fill them; Phase 4 doesn't read them)
  loanTermYears: number | null;
  mortgageRate: number | null;
  mortgageRateType: MortgageRateType | null;
  loanOriginationFeePct: number | null;
  mortgageInsuranceMonthly: number | null;
  financeDownPayment: boolean | null;

  agentCommissionBuyPct: number | null;
  appraisalFee: number | null;
  legalFees: number | null;
  notaryFee: number | null;
  landRegistryFee: number | null;
  initialFurnishing: number | null;
  securityDepositMonths: number | null;
  agencyFeeTenantMonths: number | null;
  moveInOneTimeCosts: number | null;
  furnishingsInitial: number | null;

  homeInsurancePct: number | null;
  maintenanceRatePerM2New: number | null;
  maintenanceRatePerM2Aged: number | null;
  maintenanceAgeCapYears: number | null;
  monthlyUtilities: number | null;
  upravnikMonthlyFee: number | null;
  nuszPointValueEurPerPoint: number | null;
  nuszPointsPerM2: number | null;
  buildingAge: number | null;
  furnished: FurnishedStatus | null;
  monthlyOperatingCosts: number | null;
  monthlyIndividualUtilities: number | null;
  annualMinorMaintenance: number | null;

  agentCommissionSellPct: number | null;
  earlyRepaymentFeePct: number | null;
  saleNotaryAndRegistryFee: number | null;
  assumedMoveFrequencyYears: number | null;
  movingCostPerMove: number | null;
  expectedDamageDeductionPct: number | null;

  appreciationRate: number | null;
  inflationCpi: number | null;
  nuszPointValueGrowthRate: number | null;
  discountRate: number | null;
  rentIndexation: number | null;

  buyInvestmentReturnRate: number | null;
  buyMinimumYearlyInvestment: number | null;

  rentInvestmentReturnRate: number | null;
  rentInvestDownPayment: boolean | null;
  rentMinimumYearlyInvestment: number | null;
}

export function buildFormDefaults(): InputsFormValues {
  return {
    purchasePrice: null,
    monthlyRentBase: null,
    holdingPeriodYears: STATIC_DEFAULTS.holdingPeriodYears,
    buyMunicipalityId: STATIC_DEFAULTS.defaultMunicipalityId,
    rentMunicipalityId: STATIC_DEFAULTS.defaultMunicipalityId,
    buyUsableArea: STATIC_DEFAULTS.usableArea,
    rentUsableArea: STATIC_DEFAULTS.usableArea,
    buyPropertyType: 'apartment_resale',
    rentPropertyType: 'apartment_resale',
    downPaymentPct: STATIC_DEFAULTS.downPaymentPct,
    isPrimaryResidence: true,
    buyAdvanced: false,
    rentAdvanced: false,
    compareVisible: false,

    loanTermYears: null,
    mortgageRate: null,
    mortgageRateType: 'fixed',
    loanOriginationFeePct: null,
    mortgageInsuranceMonthly: null,
    financeDownPayment: null,

    agentCommissionBuyPct: null,
    appraisalFee: null,
    legalFees: null,
    notaryFee: null,
    landRegistryFee: null,
    initialFurnishing: null,
    securityDepositMonths: null,
    agencyFeeTenantMonths: null,
    moveInOneTimeCosts: null,
    furnishingsInitial: null,

    homeInsurancePct: null,
    maintenanceRatePerM2New: null,
    maintenanceRatePerM2Aged: null,
    maintenanceAgeCapYears: null,
    monthlyUtilities: null,
    upravnikMonthlyFee: null,
    nuszPointValueEurPerPoint: null,
    nuszPointsPerM2: null,
    buildingAge: null,
    furnished: null,
    monthlyOperatingCosts: null,
    monthlyIndividualUtilities: null,
    annualMinorMaintenance: null,

    agentCommissionSellPct: null,
    earlyRepaymentFeePct: null,
    saleNotaryAndRegistryFee: null,
    assumedMoveFrequencyYears: null,
    movingCostPerMove: null,
    expectedDamageDeductionPct: null,

    appreciationRate: null,
    inflationCpi: null,
    nuszPointValueGrowthRate: null,
    discountRate: null,
    rentIndexation: null,

    buyInvestmentReturnRate: null,
    buyMinimumYearlyInvestment: null,

    rentInvestmentReturnRate: null,
    rentInvestDownPayment: true,
    rentMinimumYearlyInvestment: null,
  };
}

// number|null fields registered with valueAsNumber yield NaN when the user
// clears the input. NaN passes through `?? default` unchanged (NaN ?? x === NaN)
// and then poisons the projection (e.g. `for (year <= NaN)` never runs), so map
// any non-finite value to undefined here to let the downstream defaults apply.
const finite = (n: number): number | undefined => (Number.isFinite(n) ? n : undefined);

export function formToInputs(values: InputsFormValues): ScenarioInputs {
  // Nulls drop to undefined — meaning "use ref-data default".
  const out: ScenarioInputs = {
    p: values.purchasePrice ?? undefined,
    r: values.monthlyRentBase ?? undefined,
    h: finite(values.holdingPeriodYears),
    bm: values.buyMunicipalityId,
    rm: values.rentMunicipalityId,
    bua: finite(values.buyUsableArea),
    rua: finite(values.rentUsableArea),
    bpt: values.buyPropertyType,
    rpt: values.rentPropertyType,
    dp: values.downPaymentPct,
    pr: values.isPrimaryResidence,
    badv: values.buyAdvanced || undefined,
    radv: values.rentAdvanced || undefined,
    c: values.compareVisible || undefined,

    lt: values.loanTermYears ?? undefined,
    mr: values.mortgageRate ?? undefined,
    mrt: values.mortgageRateType ?? undefined,
    lof: values.loanOriginationFeePct ?? undefined,
    mim: values.mortgageInsuranceMonthly ?? undefined,
    fdp: values.financeDownPayment ?? undefined,

    acb: values.agentCommissionBuyPct ?? undefined,
    af: values.appraisalFee ?? undefined,
    lf: values.legalFees ?? undefined,
    nf: values.notaryFee ?? undefined,
    lrf: values.landRegistryFee ?? undefined,
    if_: values.initialFurnishing ?? undefined,
    sd: values.securityDepositMonths ?? undefined,
    afe: values.agencyFeeTenantMonths ?? undefined,
    mio: values.moveInOneTimeCosts ?? undefined,
    fi: values.furnishingsInitial ?? undefined,

    hi: values.homeInsurancePct ?? undefined,
    mrn: values.maintenanceRatePerM2New ?? undefined,
    mra: values.maintenanceRatePerM2Aged ?? undefined,
    mac: values.maintenanceAgeCapYears ?? undefined,
    mu: values.monthlyUtilities ?? undefined,
    upr: values.upravnikMonthlyFee ?? undefined,
    npv: values.nuszPointValueEurPerPoint ?? undefined,
    npm: values.nuszPointsPerM2 ?? undefined,
    ba: values.buildingAge ?? undefined,
    fu: values.furnished ?? undefined,
    moc: values.monthlyOperatingCosts ?? undefined,
    miu: values.monthlyIndividualUtilities ?? undefined,
    amm: values.annualMinorMaintenance ?? undefined,

    acs: values.agentCommissionSellPct ?? undefined,
    erf: values.earlyRepaymentFeePct ?? undefined,
    snr: values.saleNotaryAndRegistryFee ?? undefined,
    mfy: values.assumedMoveFrequencyYears ?? undefined,
    mcp: values.movingCostPerMove ?? undefined,
    edd: values.expectedDamageDeductionPct ?? undefined,

    apr: values.appreciationRate ?? undefined,
    cpi: values.inflationCpi ?? undefined,
    npg: values.nuszPointValueGrowthRate ?? undefined,
    dr: values.discountRate ?? undefined,
    ri: values.rentIndexation ?? undefined,

    birr: values.buyInvestmentReturnRate ?? undefined,
    bay: values.buyMinimumYearlyInvestment ?? undefined,

    rirr: values.rentInvestmentReturnRate ?? undefined,
    ridp: values.rentInvestDownPayment ?? undefined,
    ray: values.rentMinimumYearlyInvestment ?? undefined,
  };
  return out;
}

// Inverse of formToInputs: overlay the URL-present scenario inputs onto resolved
// form defaults. A field is taken from the URL only when its compact key is set;
// otherwise the base default is kept. Used to hydrate the compare form from a
// deep-link (e.g. the homepage "View full calculation" CTA).
export function inputsToFormValues(inputs: ScenarioInputs, base: InputsFormValues): InputsFormValues {
  return {
    ...base,
    purchasePrice: inputs.p ?? base.purchasePrice,
    monthlyRentBase: inputs.r ?? base.monthlyRentBase,
    holdingPeriodYears: inputs.h ?? base.holdingPeriodYears,
    buyMunicipalityId: inputs.bm ?? base.buyMunicipalityId,
    rentMunicipalityId: inputs.rm ?? base.rentMunicipalityId,
    buyUsableArea: inputs.bua ?? base.buyUsableArea,
    rentUsableArea: inputs.rua ?? base.rentUsableArea,
    buyPropertyType: inputs.bpt ?? base.buyPropertyType,
    rentPropertyType: inputs.rpt ?? base.rentPropertyType,
    downPaymentPct: inputs.dp ?? base.downPaymentPct,
    isPrimaryResidence: inputs.pr ?? base.isPrimaryResidence,
    buyAdvanced: inputs.badv ?? base.buyAdvanced,
    rentAdvanced: inputs.radv ?? base.rentAdvanced,
    compareVisible: inputs.c ?? base.compareVisible,

    loanTermYears: inputs.lt ?? base.loanTermYears,
    mortgageRate: inputs.mr ?? base.mortgageRate,
    mortgageRateType: inputs.mrt ?? base.mortgageRateType,
    loanOriginationFeePct: inputs.lof ?? base.loanOriginationFeePct,
    mortgageInsuranceMonthly: inputs.mim ?? base.mortgageInsuranceMonthly,
    financeDownPayment: inputs.fdp ?? base.financeDownPayment,

    agentCommissionBuyPct: inputs.acb ?? base.agentCommissionBuyPct,
    appraisalFee: inputs.af ?? base.appraisalFee,
    legalFees: inputs.lf ?? base.legalFees,
    notaryFee: inputs.nf ?? base.notaryFee,
    landRegistryFee: inputs.lrf ?? base.landRegistryFee,
    initialFurnishing: inputs.if_ ?? base.initialFurnishing,
    securityDepositMonths: inputs.sd ?? base.securityDepositMonths,
    agencyFeeTenantMonths: inputs.afe ?? base.agencyFeeTenantMonths,
    moveInOneTimeCosts: inputs.mio ?? base.moveInOneTimeCosts,
    furnishingsInitial: inputs.fi ?? base.furnishingsInitial,

    homeInsurancePct: inputs.hi ?? base.homeInsurancePct,
    maintenanceRatePerM2New: inputs.mrn ?? base.maintenanceRatePerM2New,
    maintenanceRatePerM2Aged: inputs.mra ?? base.maintenanceRatePerM2Aged,
    maintenanceAgeCapYears: inputs.mac ?? base.maintenanceAgeCapYears,
    monthlyUtilities: inputs.mu ?? base.monthlyUtilities,
    upravnikMonthlyFee: inputs.upr ?? base.upravnikMonthlyFee,
    nuszPointValueEurPerPoint: inputs.npv ?? base.nuszPointValueEurPerPoint,
    nuszPointsPerM2: inputs.npm ?? base.nuszPointsPerM2,
    buildingAge: inputs.ba ?? base.buildingAge,
    furnished: inputs.fu ?? base.furnished,
    monthlyOperatingCosts: inputs.moc ?? base.monthlyOperatingCosts,
    monthlyIndividualUtilities: inputs.miu ?? base.monthlyIndividualUtilities,
    annualMinorMaintenance: inputs.amm ?? base.annualMinorMaintenance,

    agentCommissionSellPct: inputs.acs ?? base.agentCommissionSellPct,
    earlyRepaymentFeePct: inputs.erf ?? base.earlyRepaymentFeePct,
    saleNotaryAndRegistryFee: inputs.snr ?? base.saleNotaryAndRegistryFee,
    assumedMoveFrequencyYears: inputs.mfy ?? base.assumedMoveFrequencyYears,
    movingCostPerMove: inputs.mcp ?? base.movingCostPerMove,
    expectedDamageDeductionPct: inputs.edd ?? base.expectedDamageDeductionPct,

    appreciationRate: inputs.apr ?? base.appreciationRate,
    inflationCpi: inputs.cpi ?? base.inflationCpi,
    nuszPointValueGrowthRate: inputs.npg ?? base.nuszPointValueGrowthRate,
    discountRate: inputs.dr ?? base.discountRate,
    rentIndexation: inputs.ri ?? base.rentIndexation,

    buyInvestmentReturnRate: inputs.birr ?? base.buyInvestmentReturnRate,
    buyMinimumYearlyInvestment: inputs.bay ?? base.buyMinimumYearlyInvestment,

    rentInvestmentReturnRate: inputs.rirr ?? base.rentInvestmentReturnRate,
    rentInvestDownPayment: inputs.ridp ?? base.rentInvestDownPayment,
    rentMinimumYearlyInvestment: inputs.ray ?? base.rentMinimumYearlyInvestment,
  };
}
