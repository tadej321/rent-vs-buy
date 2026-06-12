import type { RentParameters } from '@rent-vs-buy/types';
import type { RentTerminalBreakdown } from '@rent-vs-buy/types';
import { monthlyRentAt, leaseStartYearFor } from './rent-path';

// Deposit the tenant gets back if tenancy ended at `year`: the current lease's
// deposit (sized to the rent at that lease's start) net of damage deduction.
export function refundableDepositAt(params: RentParameters, year: number): number {
  const monthly = monthlyRentAt(params, leaseStartYearFor(params, year));
  const deposit = params.securityDepositMonths * monthly;
  return deposit * (1 - params.expectedDamageDeductionPct);
}

export function terminalBreakdown(params: RentParameters, years: number): RentTerminalBreakdown {
  // Deposit held at exit is the last lease's, sized to the rent when that lease began.
  const heldMonthlyRent = monthlyRentAt(params, leaseStartYearFor(params, years));
  const securityDeposit = params.securityDepositMonths * heldMonthlyRent;
  const damageDeduction = params.expectedDamageDeductionPct * securityDeposit;
  const depositReturned = securityDeposit - damageDeduction;
  const gross = 0;
  return {
    securityDeposit,
    damageDeduction,
    depositReturned,
    gross,
    net: gross - depositReturned,
  };
}
