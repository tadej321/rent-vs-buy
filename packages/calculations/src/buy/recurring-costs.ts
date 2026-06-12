import type { BuyParameters } from '@rent-vs-buy/types';
import type { BuyRecurringBreakdown } from '@rent-vs-buy/types';
import { cpiFactor } from '../shared/escalation';
import { effectiveMaintenanceRatePerM2 } from '../shared/maintenance-curve';
import { isApartment } from './property-type';

export function recurringCosts(
  params: BuyParameters,
  year: number,
  rezervniSkladAnnual: number,
): BuyRecurringBreakdown {
  const cpi = cpiFactor(params.inflationCpi, year);
  const homeInsurance = params.homeInsurancePct * params.purchasePrice;
  // All-in €/m²/yr curve, escalated by CPI. For apartments, net out the
  // rezervni sklad (its own statutory line) to avoid double-counting. Floor at 0.
  const maintenanceRatePerM2 = effectiveMaintenanceRatePerM2({
    buildingAge: params.buildingAge,
    year,
    newRate: params.maintenanceRatePerM2New,
    agedRate: params.maintenanceRatePerM2Aged,
    ageCapYears: params.maintenanceAgeCapYears,
    override: params.maintenanceRatePerM2Override,
  });
  const grossMaintenance = maintenanceRatePerM2 * params.usableArea * cpi;
  const maintenance = isApartment(params.propertyType)
    ? Math.max(grossMaintenance - rezervniSkladAnnual, 0)
    : grossMaintenance;
  const utilities = params.monthlyUtilities * 12 * cpi;
  const upravnik = isApartment(params.propertyType) ? params.upravnikMonthlyFee * 12 * cpi : 0;
  return {
    homeInsurance,
    maintenance,
    utilities,
    upravnik,
    total: homeInsurance + maintenance + utilities + upravnik,
  };
}
