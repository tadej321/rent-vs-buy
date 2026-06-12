import type { BuyParameters } from '@rent-vs-buy/types';
import type { BuyStatutoryBreakdown } from '@rent-vs-buy/types';
import { NuszRule, NUSZ_NEWBUILD_EXEMPTION_YEARS } from '../statutory/nusz-rule';
import { RezervniSkladRule } from '../statutory/rezervni-sklad-rule';
import { isApartment, isNewBuild } from './property-type';

const nuszRule = new NuszRule();
const rezervniSkladRule = new RezervniSkladRule();

// Returns the statutory breakdown AND the raw rezervniSklad value so recurring-costs
// can deduct it from the all-in maintenance figure without a second computation.
export function statutoryCosts(
  params: BuyParameters,
  year: number,
): BuyStatutoryBreakdown & { _rezervniSkladForDeduction: number } {
  const nuszExempt = isNewBuild(params.propertyType) && year <= NUSZ_NEWBUILD_EXEMPTION_YEARS;
  const nusz = nuszExempt
    ? 0
    : nuszRule.apply({
        usableArea: params.usableArea,
        pointValue:
          params.nuszPointValueEurPerPoint * Math.pow(1 + params.nuszPointValueGrowthRate, year - 1),
        pointsPerM2: params.nuszPointsPerM2,
      }).annualAmount;

  const rezervniSklad = rezervniSkladAnnual(params, year);
  return { nusz, rezervniSklad, total: nusz + rezervniSklad, _rezervniSkladForDeduction: rezervniSklad };
}

// Annual rezervni-sklad contribution for the given year. Apartments only;
// ages with the building so it crosses tiers mid-horizon.
export function rezervniSkladAnnual(params: BuyParameters, year: number): number {
  if (!isApartment(params.propertyType)) return 0;
  return (
    rezervniSkladRule.apply({
      usableArea: params.usableArea,
      buildingAgeAtYear: params.buildingAge + year,
    }).monthlyContribution * 12
  );
}
