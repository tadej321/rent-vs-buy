import type { RentParameters } from '@rent-vs-buy/types';
import type { RentChurnBreakdown } from '@rent-vs-buy/types';
import { cpiFactor } from '../shared/escalation';
import { monthlyRentAt } from './rent-path';
import { refundableDepositAt } from './deposit';

// Raw lump a move incurs in `year` (zero in non-move years).
function churnLumpAt(params: RentParameters, year: number): RentChurnBreakdown {
  const freq = params.assumedMoveFrequencyYears;
  const isMoveYear = freq > 0 && year > 1 && (year - 1) % freq === 0;
  if (!isMoveYear) {
    return { agencyFee: 0, moveInOneTime: 0, movingCost: 0, depositTopUp: 0, total: 0 };
  }
  const currentMonthlyRent = monthlyRentAt(params, year);
  const cpi = cpiFactor(params.inflationCpi, year);
  const agencyFee = params.agencyFeeTenantMonths * currentMonthlyRent;
  const moveInOneTime = params.moveInOneTimeCosts * cpi;
  const movingCost = params.movingCostPerMove * cpi;
  // Top-up = new deposit at today's rent − returning deposit from ending lease.
  const newDeposit = params.securityDepositMonths * currentMonthlyRent;
  const depositTopUp = newDeposit - refundableDepositAt(params, year - 1);
  return {
    agencyFee,
    moveInOneTime,
    movingCost,
    depositTopUp,
    total: agencyFee + moveInOneTime + movingCost + depositTopUp,
  };
}

// Compute churn totals and weight sum once per projectRent call (O(n) not O(n²)).
export function computeChurnSetup(
  params: RentParameters,
  years: number,
): { totals: RentChurnBreakdown; weightSum: number } {
  const totals: RentChurnBreakdown = {
    agencyFee: 0,
    moveInOneTime: 0,
    movingCost: 0,
    depositTopUp: 0,
    total: 0,
  };
  let weightSum = 0;
  for (let year = 1; year <= years; year++) {
    const lump = churnLumpAt(params, year);
    totals.agencyFee += lump.agencyFee;
    totals.moveInOneTime += lump.moveInOneTime;
    totals.movingCost += lump.movingCost;
    totals.depositTopUp += lump.depositTopUp;
    totals.total += lump.total;
    weightSum += monthlyRentAt(params, year);
  }
  return { totals, weightSum };
}

// Churn costs smoothed across the horizon (see rent-projection comments).
export function churnCosts(
  params: RentParameters,
  year: number,
  totals: RentChurnBreakdown,
  weightSum: number,
): RentChurnBreakdown {
  if (totals.total === 0 || weightSum <= 0) {
    return { agencyFee: 0, moveInOneTime: 0, movingCost: 0, depositTopUp: 0, total: 0 };
  }
  const share = monthlyRentAt(params, year) / weightSum;
  return {
    agencyFee: totals.agencyFee * share,
    moveInOneTime: totals.moveInOneTime * share,
    movingCost: totals.movingCost * share,
    depositTopUp: totals.depositTopUp * share,
    total: totals.total * share,
  };
}
