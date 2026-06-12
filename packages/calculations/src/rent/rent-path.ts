import type { RentParameters } from '@rent-vs-buy/types';
import type { RentPaymentBreakdown } from '@rent-vs-buy/types';

// Indexed monthly rent in a given horizon year. Year 1 carries no growth (exponent 0).
export function monthlyRentAt(params: RentParameters, year: number): number {
  return params.monthlyRentBase * Math.pow(1 + params.rentIndexation, year - 1);
}

// The horizon year in which the lease covering `year` began: year 1, then
// every move year (1 + k·freq). With no churn (freq ≤ 0) every year belongs to the original lease.
export function leaseStartYearFor(params: RentParameters, year: number): number {
  const freq = params.assumedMoveFrequencyYears;
  if (freq <= 0) return 1;
  return 1 + Math.floor((year - 1) / freq) * freq;
}

export function rentPaymentBreakdown(params: RentParameters, year: number): RentPaymentBreakdown {
  const monthly = monthlyRentAt(params, year);
  const annual = monthly * 12;
  return { monthlyAtYear: monthly, annual, total: annual };
}
