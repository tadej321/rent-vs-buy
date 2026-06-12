import type { RentParameters } from '@rent-vs-buy/types';
import type { RentRecurringBreakdown } from '@rent-vs-buy/types';
import { cpiFactor } from '../shared/escalation';

export function operatingCosts(params: RentParameters, year: number): RentRecurringBreakdown {
  const cpi = cpiFactor(params.inflationCpi, year);
  const operating = params.monthlyOperatingCosts * 12 * cpi;
  const individualUtilities = params.monthlyIndividualUtilities * 12 * cpi;
  const minorMaintenance = params.annualMinorMaintenance * cpi;
  return {
    operating,
    individualUtilities,
    minorMaintenance,
    total: operating + individualUtilities + minorMaintenance,
  };
}
