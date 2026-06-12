import {
  BuyProjection,
  DefaultComparisonCalculator,
  RentProjection,
  type PurchaseBreakdown,
  type TerminalBreakdown as BuyTerminalBreakdown,
  type MoveInBreakdown,
  type RentTerminalBreakdown,
} from '@rent-vs-buy/comparison-engine';
import type {
  BuyParameters,
  RentParameters,
  Horizon,
  ComparisonResult,
} from '@rent-vs-buy/types';

export interface BuyBreakdowns {
  purchase: PurchaseBreakdown;
  terminal: BuyTerminalBreakdown;
  mortgageTotal: number;
  recurringTotal: number;
  statutoryTotal: number;
}

export interface RentBreakdowns {
  moveIn: MoveInBreakdown;
  terminal: RentTerminalBreakdown;
  rentTotal: number;
  recurringTotal: number;
  churnTotal: number;
}

// Per-year detail powering the expandable rows of the year-by-year table.
// Each side's annual cash outflow is split into named expense groups plus the
// equity-portfolio contribution; cumulative figures are the running sums up to
// and including that year (the buy side's cumulative starts at the purchase
// cashflow, the rent side's at move-in). `wealth` is the net worth if the
// household exited at that year — second-tier context; the primary comparison
// is on expenses (annual and cumulative cashflow).
export interface BuyYearDetail {
  mortgage: number;
  recurring: number;
  statutory: number;
  expenseTotal: number;
  investmentContribution: number;
  portfolioValue: number;
  cumulativeExpense: number;
  wealth: number;
}

export interface RentYearDetail {
  rent: number;
  recurring: number;
  churn: number;
  expenseTotal: number;
  investmentContribution: number;
  portfolioValue: number;
  cumulativeExpense: number;
  wealth: number;
}

export interface YearlyDetail {
  year: number;
  buy: BuyYearDetail;
  rent: RentYearDetail;
}

export interface ExtendedComparisonResult extends ComparisonResult {
  buyBreakdowns: BuyBreakdowns;
  rentBreakdowns: RentBreakdowns;
  yearlyDetail: YearlyDetail[];
}

const calculator = new DefaultComparisonCalculator();

export function runComparison(input: {
  buy: BuyParameters;
  rent: RentParameters;
  horizon: Horizon;
  discountRate: number;
}): ExtendedComparisonResult {
  const result = calculator.compute(input);

  const buyProj = new BuyProjection(input.buy, input.horizon);
  const rentProj = new RentProjection(input.rent, input.horizon);

  let mortgageTotal = 0;
  let buyRecurringTotal = 0;
  let buyStatutoryTotal = 0;
  let rentTotal = 0;
  let rentRecurringTotal = 0;
  let churnTotal = 0;
  const yearlyDetail: YearlyDetail[] = [];

  for (let year = 1; year <= input.horizon.years; year++) {
    const mortgage = buyProj.mortgagePayment(year);
    const buyRecurring = buyProj.recurringCosts(year);
    const buyStatutory = buyProj.statutoryCosts(year);
    const rentPay = rentProj.rentPayment(year);
    const rentRecurring = rentProj.operatingCosts(year);
    const churn = rentProj.churnCosts(year);

    mortgageTotal += mortgage;
    buyRecurringTotal += buyRecurring;
    buyStatutoryTotal += buyStatutory;
    rentTotal += rentPay;
    rentRecurringTotal += rentRecurring;
    churnTotal += churn;

    // series is 0-indexed over years 1..N; investmentSeries[0] is the year-0
    // seed, so year Y lives at index Y; wealthSeries is 0-indexed like series.
    const flow = result.series[year - 1]!;
    const inv = result.investmentSeries[year]!;
    const wealth = result.wealthSeries[year - 1]!;

    yearlyDetail.push({
      year,
      buy: {
        mortgage,
        recurring: buyRecurring,
        statutory: buyStatutory,
        expenseTotal: flow.buyCashflow,
        investmentContribution: inv.buyContribution,
        portfolioValue: inv.buyBalanceGross,
        cumulativeExpense: flow.cumulativeBuy,
        wealth: wealth.buyWealth,
      },
      rent: {
        rent: rentPay,
        recurring: rentRecurring,
        churn,
        expenseTotal: flow.rentCashflow,
        investmentContribution: inv.rentContribution,
        portfolioValue: inv.rentBalanceGross,
        cumulativeExpense: flow.cumulativeRent,
        wealth: wealth.rentWealth,
      },
    });
  }

  return {
    ...result,
    buyBreakdowns: {
      purchase: buyProj.purchaseBreakdown(),
      terminal: buyProj.terminalBreakdown(),
      mortgageTotal,
      recurringTotal: buyRecurringTotal,
      statutoryTotal: buyStatutoryTotal,
    },
    rentBreakdowns: {
      moveIn: rentProj.moveInBreakdown(),
      terminal: rentProj.terminalBreakdown(),
      rentTotal,
      recurringTotal: rentRecurringTotal,
      churnTotal,
    },
    yearlyDetail,
  };
}
