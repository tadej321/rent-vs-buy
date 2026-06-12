import type { PropertyType, ReferenceData, SIRegion } from '@rent-vs-buy/types';
import {
  DEFAULT_BUY_PARAMETERS,
  DEFAULT_RENT_PARAMETERS,
  DEFAULT_HORIZON_YEARS,
  DEFAULT_DISCOUNT_RATE,
} from '@rent-vs-buy/calculations';

const fracToPct = (f: number) => f * 100;

// Percent-convention defaults for form placeholder values.
// All values are derived from the canonical package defaults — keep no independent numbers here.
export const STATIC_DEFAULTS = {
  purchasePrice: DEFAULT_BUY_PARAMETERS.purchasePrice,
  monthlyRentBase: DEFAULT_RENT_PARAMETERS.monthlyRentBase,
  holdingPeriodYears: DEFAULT_HORIZON_YEARS,
  usableArea: DEFAULT_BUY_PARAMETERS.usableArea,
  buildingAge: DEFAULT_BUY_PARAMETERS.buildingAge,
  downPaymentPct: fracToPct(DEFAULT_BUY_PARAMETERS.downPaymentPct),

  loanTermYears: DEFAULT_BUY_PARAMETERS.loanTermYears,
  loanOriginationFeePct: fracToPct(DEFAULT_BUY_PARAMETERS.loanOriginationFeePct),
  mortgageInsuranceMonthly: DEFAULT_BUY_PARAMETERS.mortgageInsuranceMonthly,
  initialFurnishing: DEFAULT_BUY_PARAMETERS.initialFurnishing,

  agentCommissionBuyPct: fracToPct(DEFAULT_BUY_PARAMETERS.agentCommissionBuyPct),
  appraisalFee: DEFAULT_BUY_PARAMETERS.appraisalFee,
  legalFees: DEFAULT_BUY_PARAMETERS.legalFees,
  notaryFee: DEFAULT_BUY_PARAMETERS.notaryFee,
  landRegistryFee: DEFAULT_BUY_PARAMETERS.landRegistryFee,

  monthlyUtilities: DEFAULT_BUY_PARAMETERS.monthlyUtilities,
  upravnikMonthlyFee: DEFAULT_BUY_PARAMETERS.upravnikMonthlyFee,
  homeInsurancePct: fracToPct(DEFAULT_BUY_PARAMETERS.homeInsurancePct),

  agentCommissionSellPct: fracToPct(DEFAULT_BUY_PARAMETERS.agentCommissionSellPct),
  earlyRepaymentFeePct: fracToPct(DEFAULT_BUY_PARAMETERS.earlyRepaymentFeePct),
  saleNotaryAndRegistryFee: DEFAULT_BUY_PARAMETERS.saleNotaryAndRegistryFee,
  nuszPointValueGrowthRate: fracToPct(DEFAULT_BUY_PARAMETERS.nuszPointValueGrowthRate),
  discountRate: fracToPct(DEFAULT_DISCOUNT_RATE),
  additionalYearlyInvestment: DEFAULT_BUY_PARAMETERS.additionalYearlyInvestment,
  additionalInvestmentStartYear: DEFAULT_BUY_PARAMETERS.additionalInvestmentStartYear,

  // rent side
  securityDepositMonths: DEFAULT_RENT_PARAMETERS.securityDepositMonths,
  agencyFeeTenantMonths: DEFAULT_RENT_PARAMETERS.agencyFeeTenantMonths,
  moveInOneTimeCosts: DEFAULT_RENT_PARAMETERS.moveInOneTimeCosts,
  furnishingsInitial: DEFAULT_RENT_PARAMETERS.furnishingsInitial,
  monthlyOperatingCosts: DEFAULT_RENT_PARAMETERS.monthlyOperatingCosts,
  monthlyIndividualUtilities: DEFAULT_RENT_PARAMETERS.monthlyIndividualUtilities,
  annualMinorMaintenance: DEFAULT_RENT_PARAMETERS.annualMinorMaintenance,
  assumedMoveFrequencyYears: DEFAULT_RENT_PARAMETERS.assumedMoveFrequencyYears,
  movingCostPerMove: DEFAULT_RENT_PARAMETERS.movingCostPerMove,
  expectedDamageDeductionPct: fracToPct(DEFAULT_RENT_PARAMETERS.expectedDamageDeductionPct),

  defaultMunicipalityId: DEFAULT_BUY_PARAMETERS.municipalityId,
} as const;

// Price growth uses the stable regional house-price-index average, not the
// per-municipality CAGR: that CAGR is a year-over-year move between a couple of
// noisy GURS medians (e.g. +13% in one year) and is not a credible long-run
// appreciation assumption. The per-municipality median price *level* still
// drives the purchase price; only the *growth* uses the regional average.
const COAST_MUNICIPALITY_SLUGS = new Set(['koper', 'izola', 'piran', 'ankaran']);

function siRegionForMunicipality(slug: string): SIRegion {
  if (slug === 'ljubljana') return 'ljubljana';
  if (COAST_MUNICIPALITY_SLUGS.has(slug)) return 'coast';
  return 'rest';
}

export function appreciationRateDefault(ref: ReferenceData, municipalityId: string): number {
  return ref.housePriceIndex.appreciationRateByRegion[siRegionForMunicipality(municipalityId)];
}

export function dwellingClassFor(t: PropertyType | undefined): 'apartment' | 'house' {
  if (!t) return 'apartment';
  return t.startsWith('apartment') ? 'apartment' : 'house';
}

export function isNewBuildType(t: PropertyType | undefined): boolean {
  return t === 'apartment_new' || t === 'house_new';
}

export function resaleVariantOf(t: PropertyType): PropertyType {
  if (t === 'apartment_new') return 'apartment_resale';
  if (t === 'house_new') return 'house_resale';
  return t;
}

export function rentalPropertyTypeFor(t: PropertyType | undefined): 'apartment' | 'house' {
  return dwellingClassFor(t);
}

// Rent growth has no regional series and the per-municipality rent CAGR is just
// as noisy as the price CAGR, so the long-run anchor is CPI.
export function rentIndexationDefault(ref: ReferenceData): number {
  return ref.cpiInflation.inflationCpi;
}

export function nuszPointValueDefault(ref: ReferenceData, municipalityId: string): number {
  return ref.landUseFee.byMunicipality[municipalityId]?.pointValueEuro ?? 0;
}

export function nuszPointsPerM2Default(ref: ReferenceData, municipalityId: string): number {
  return ref.landUseFee.byMunicipality[municipalityId]?.pointsPerSquareMeter ?? 0;
}

export function medianRentPerM2Default(
  ref: ReferenceData,
  municipalityId: string,
  type: 'apartment' | 'house' | 'studio' | 'room',
): number {
  return ref.propertyPricesRents.medianRentEuroPerSquareMeter[type][municipalityId] ?? 0;
}

export function medianSalePricePerM2Default(
  ref: ReferenceData,
  municipalityId: string,
  dwellingClass: 'apartment' | 'house',
): number {
  return ref.propertyPricesRents.medianSalePriceEuroPerSquareMeter[dwellingClass][municipalityId] ?? 0;
}
