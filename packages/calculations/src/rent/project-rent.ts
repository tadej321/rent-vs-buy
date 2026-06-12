import type { RentParameters } from '@rent-vs-buy/types';
import type { RentProjectionResult, RentProjectionYear } from '@rent-vs-buy/types';
import { moveInCosts } from './move-in-costs';
import { rentPaymentBreakdown } from './rent-path';
import { operatingCosts } from './operating-costs';
import { computeChurnSetup, churnCosts } from './churn-costs';
import { refundableDepositAt, terminalBreakdown } from './deposit';

export function projectRent(params: RentParameters, years: number): RentProjectionResult {
  const moveIn = moveInCosts(params);

  // Compute churn totals + weight sum once to avoid O(n²).
  const { totals: churnTotals, weightSum: churnWeightSum } = computeChurnSetup(params, years);

  const yearRows: RentProjectionYear[] = [];
  let cumulative = moveIn.total;

  for (let year = 1; year <= years; year++) {
    const rent = rentPaymentBreakdown(params, year);
    const recurring = operatingCosts(params, year);
    const churn = churnCosts(params, year, churnTotals, churnWeightSum);
    const total = rent.total + recurring.total + churn.total;
    cumulative += total;
    yearRows.push({
      year,
      rent,
      recurring,
      churn,
      total,
      cumulativeOutflow: cumulative,
      refundableDeposit: refundableDepositAt(params, year),
    });
  }

  const terminal = terminalBreakdown(params, years);
  const totalGrossOutflow =
    moveIn.total + yearRows.reduce((s, y) => s + y.total, 0) + terminal.gross;
  return {
    moveIn,
    years: yearRows,
    terminal,
    totalGrossOutflow,
    averageAnnualGross: totalGrossOutflow / years,
    averageAnnualNet: (totalGrossOutflow - terminal.depositReturned) / years,
  };
}
