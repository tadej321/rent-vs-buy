import type { PropertyType, ReferenceData, SIRegion } from '@rent-vs-buy/types';

// Out-of-the-box defaults, kept aligned with the pre-refactor
// DEFAULT_BUY_PARAMETERS / DEFAULT_RENT_PARAMETERS in
// application/run-buy-projection.ts and run-rent-projection.ts.
// Percent values are stored as percents (e.g. 20 = 20 %); fractions in
// BuyParameters / RentParameters are produced by the build-* functions.
export const STATIC_DEFAULTS = {
  purchasePrice: 220_000,
  monthlyRentBase: 800,
  holdingPeriodYears: 30,
  usableArea: 60,
  buildingAge: 30,
  downPaymentPct: 20,

  loanTermYears: 20,
  loanOriginationFeePct: 0.5,
  mortgageInsuranceMonthly: 0,
  initialFurnishing: 0,

  agentCommissionBuyPct: 2,
  appraisalFee: 250,
  legalFees: 300,
  notaryFee: 600,
  landRegistryFee: 100,

  monthlyUtilities: 120,
  upravnikMonthlyFee: 30,
  homeInsurancePct: 0.15,

  agentCommissionSellPct: 2,
  earlyRepaymentFeePct: 1,
  saleNotaryAndRegistryFee: 500,
  nuszPointValueGrowthRate: 2,
  discountRate: 4,
  additionalYearlyInvestment: 0,
  additionalInvestmentStartYear: 1,

  // rent side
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

  // Fallback municipality when nothing in URL — slug, matching the
  // reference-data municipality keys.
  defaultMunicipalityId: 'ljubljana',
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

// The resale counterpart of a property type. A new build that is no longer
// age 0 is a contradiction, so editing its age switches it to resale.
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
