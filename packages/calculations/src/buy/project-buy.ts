import type { BuyParameters } from '@rent-vs-buy/types';
import type { BuyProjectionResult, BuyProjectionYear } from '@rent-vs-buy/types';
import { AnnuityAmortizationSchedule } from '../shared/amortization';
import { purchaseCosts } from './purchase-costs';
import { mortgageCosts } from './mortgage-costs';
import { recurringCosts } from './recurring-costs';
import { statutoryCosts } from './statutory-costs';
import { terminalBreakdown, hypotheticalHomeEquity } from './sale';

export function projectBuy(params: BuyParameters, years: number): BuyProjectionResult {
  // financeDownPayment rolls the down payment into the mortgage principal.
  const loanPrincipal = params.financeDownPayment
    ? params.purchasePrice
    : params.purchasePrice * (1 - params.downPaymentPct);

  const schedule = new AnnuityAmortizationSchedule();
  schedule.generate(loanPrincipal, params.mortgageRate, params.loanTermYears);

  const purchase = purchaseCosts(params, loanPrincipal);

  const yearRows: BuyProjectionYear[] = [];
  let cumulative = purchase.total;

  for (let year = 1; year <= years; year++) {
    const statutory = statutoryCosts(params, year);
    const mortgage = mortgageCosts(params, schedule, year);
    const recurring = recurringCosts(params, year, statutory._rezervniSkladForDeduction);
    const total = mortgage.total + recurring.total + statutory.total;
    cumulative += total;
    yearRows.push({
      year,
      mortgage,
      recurring,
      statutory,
      total,
      cumulativeOutflow: cumulative,
      outstandingLoanBalance: schedule.balanceAt(year),
      hypotheticalHomeEquity: hypotheticalHomeEquity(params, schedule, year),
    });
  }

  const terminal = terminalBreakdown(params, schedule, years);
  const totalGrossOutflow =
    purchase.total + yearRows.reduce((s, y) => s + y.total, 0) + terminal.gross;
  return {
    purchase,
    years: yearRows,
    terminal,
    totalGrossOutflow,
    averageAnnualGross: totalGrossOutflow / years,
    averageAnnualNet: (totalGrossOutflow - terminal.salePrice) / years,
  };
}
