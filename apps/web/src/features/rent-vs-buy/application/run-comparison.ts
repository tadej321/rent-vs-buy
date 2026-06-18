import {
  projectBuy,
  projectRent,
  InvestmentAccount,
  npv,
} from '@rent-vs-buy/calculations';
import type {
  BuyParameters,
  RentParameters,
  ComparisonResult,
  YearlyCashflow,
  YearlyWealth,
  InvestmentSeriesEntry,
  BuyTerminalWealth,
  RentTerminalWealth,
  BuyPurchaseBreakdown,
  BuyTerminalBreakdown,
  RentMoveInBreakdown,
  RentTerminalBreakdown,
} from '@rent-vs-buy/types';

export interface BuyBreakdowns {
  purchase: BuyPurchaseBreakdown;
  terminal: BuyTerminalBreakdown;
  mortgageTotal: number;
  recurringTotal: number;
  statutoryTotal: number;
}

export interface RentBreakdowns {
  moveIn: RentMoveInBreakdown;
  terminal: RentTerminalBreakdown;
  rentTotal: number;
  recurringTotal: number;
  churnTotal: number;
}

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

export function runComparison(input: {
  buy: BuyParameters;
  rent: RentParameters;
  years: number;
  discountRate: number;
}): ExtendedComparisonResult {
  const { buy, rent, years, discountRate } = input;

  const buyRes = projectBuy(buy, years);
  const rentRes = projectRent(rent, years);

  const initialRentBasis = rent.investDownPayment
    ? Math.max(0, buyRes.purchase.total - rentRes.moveIn.total)
    : 0;

  const rentInvAccount = new InvestmentAccount(initialRentBasis, rent.investmentReturnRate);
  const buyInvAccount = new InvestmentAccount(0, buy.investmentReturnRate);

  const rentAddStart = Math.max(1, rent.additionalInvestmentStartYear);
  const rentAddEnd = Math.min(years, rent.additionalInvestmentEndYear);
  const rentAdditional = Math.max(0, rent.additionalYearlyInvestment);
  const isRentAdditionalYear = (y: number) =>
    y >= rentAddStart && y <= rentAddEnd && rentAdditional > 0;

  const buyAddStart = Math.max(1, buy.additionalInvestmentStartYear);
  const buyAddEnd = Math.min(years, buy.additionalInvestmentEndYear);
  const buyAdditional = Math.max(0, buy.additionalYearlyInvestment);
  const isBuyAdditionalYear = (y: number) =>
    y >= buyAddStart && y <= buyAddEnd && buyAdditional > 0;

  const series: YearlyCashflow[] = [];
  const wealthSeries: YearlyWealth[] = [];
  const investmentSeries: InvestmentSeriesEntry[] = [
    {
      year: 0,
      buyContribution: 0,
      buyBalanceGross: 0,
      rentContribution: initialRentBasis,
      rentBalanceGross: initialRentBasis,
    },
  ];

  let mortgageTotal = 0;
  let buyRecurringTotal = 0;
  let buyStatutoryTotal = 0;
  let rentTotal = 0;
  let rentRecurringTotal = 0;
  let churnTotal = 0;
  const yearlyDetail: YearlyDetail[] = [];

  for (let year = 1; year <= years; year++) {
    const buyYear = buyRes.years[year - 1]!;
    const rentYear = rentRes.years[year - 1]!;
    const buyCashflow = buyYear.total;
    const rentCashflow = rentYear.total;

    const surplus = buyCashflow - rentCashflow;
    let buyContribution = 0;
    let rentContribution = 0;
    if (surplus > 0) {
      rentContribution = surplus;
      rentInvAccount.contribute(year, surplus);
    } else if (surplus < 0) {
      buyContribution = -surplus;
      buyInvAccount.contribute(year, -surplus);
    }
    if (isBuyAdditionalYear(year)) {
      buyContribution += buyAdditional;
      buyInvAccount.contribute(year, buyAdditional);
    }
    if (isRentAdditionalYear(year)) {
      rentContribution += rentAdditional;
      rentInvAccount.contribute(year, rentAdditional);
    }

    series.push({
      year,
      buyCashflow,
      rentCashflow,
      cumulativeBuy: buyYear.cumulativeOutflow,
      cumulativeRent: rentYear.cumulativeOutflow,
    });

    investmentSeries.push({
      year,
      buyContribution,
      buyBalanceGross: buyInvAccount.balanceAt(year),
      rentContribution,
      rentBalanceGross: rentInvAccount.balanceAt(year),
    });

    const buyWealth = buyYear.hypotheticalHomeEquity + buyInvAccount.taxAtExit(year).net;
    const rentWealth = rentInvAccount.taxAtExit(year).net + rentYear.refundableDeposit;
    wealthSeries.push({ year, buyWealth, rentWealth });

    mortgageTotal += buyYear.mortgage.total;
    buyRecurringTotal += buyYear.recurring.total;
    buyStatutoryTotal += buyYear.statutory.total;
    rentTotal += rentYear.rent.total;
    rentRecurringTotal += rentYear.recurring.total;
    churnTotal += rentYear.churn.total;

    yearlyDetail.push({
      year,
      buy: {
        mortgage: buyYear.mortgage.total,
        recurring: buyYear.recurring.total,
        statutory: buyYear.statutory.total,
        expenseTotal: buyCashflow,
        investmentContribution: buyContribution,
        portfolioValue: buyInvAccount.balanceAt(year),
        cumulativeExpense: buyYear.cumulativeOutflow,
        wealth: buyWealth,
      },
      rent: {
        rent: rentYear.rent.total,
        recurring: rentYear.recurring.total,
        churn: rentYear.churn.total,
        expenseTotal: rentCashflow,
        investmentContribution: rentContribution,
        portfolioValue: rentInvAccount.balanceAt(year),
        cumulativeExpense: rentYear.cumulativeOutflow,
        wealth: rentWealth,
      },
    });
  }

  const breakEvenYear = findBreakEven(series);
  const wealthCrossoverYear = findWealthCrossover(wealthSeries);

  const buyTerminalWealth = buildBuyTerminal(buyRes.terminal, buyInvAccount, years, buyRes.purchase.total + series.reduce((s, e) => s + e.buyCashflow, 0));
  const rentTerminalWealth = buildRentTerminal(rentRes.terminal, rentInvAccount, years, rentRes.moveIn.total + series.reduce((s, e) => s + e.rentCashflow, 0));

  const npvBuy = npv(
    [buyRes.purchase.total, ...buyRes.years.map((y) => y.total), buyRes.terminal.net],
    discountRate,
  );
  const npvRent = npv(
    [rentRes.moveIn.total, ...rentRes.years.map((y) => y.total), rentRes.terminal.net],
    discountRate,
  );

  return {
    npvBuy,
    npvRent,
    breakEvenYear,
    wealthCrossoverYear,
    series,
    wealthSeries,
    investmentSeries,
    buyTerminalWealth,
    rentTerminalWealth,
    buyBreakdowns: {
      purchase: buyRes.purchase,
      terminal: buyRes.terminal,
      mortgageTotal,
      recurringTotal: buyRecurringTotal,
      statutoryTotal: buyStatutoryTotal,
    },
    rentBreakdowns: {
      moveIn: rentRes.moveIn,
      terminal: rentRes.terminal,
      rentTotal,
      recurringTotal: rentRecurringTotal,
      churnTotal,
    },
    yearlyDetail,
  };
}

function findBreakEven(series: ReadonlyArray<YearlyCashflow>): number | null {
  for (const s of series) {
    if (s.buyCashflow < s.rentCashflow) return s.year;
  }
  return null;
}

function findWealthCrossover(series: ReadonlyArray<YearlyWealth>): number | null {
  for (const s of series) {
    if (s.buyWealth >= s.rentWealth) return s.year;
  }
  return null;
}

function buildBuyTerminal(
  terminal: BuyTerminalBreakdown,
  account: InvestmentAccount,
  years: number,
  cumulativeCashflowPaid: number,
): BuyTerminalWealth {
  const investment = account.taxAtExit(years);
  const homeEquityAfterTax = terminal.salePrice - terminal.gross;
  return {
    salePriceAtN: terminal.salePrice,
    outstandingLoan: terminal.outstandingBalance,
    sellingCosts:
      terminal.agentCommissionSell + terminal.saleNotaryAndRegistry + terminal.earlyRepayment,
    propertyCapitalGainsTax: terminal.capitalGainsTax,
    homeEquityAfterTax,
    investmentPortfolioAfterTax: investment.net,
    cumulativeCashflowPaid,
    total: homeEquityAfterTax + investment.net,
  };
}

function buildRentTerminal(
  terminal: RentTerminalBreakdown,
  account: InvestmentAccount,
  years: number,
  cumulativeCashflowPaid: number,
): RentTerminalWealth {
  const investment = account.taxAtExit(years);
  return {
    investmentPortfolioAfterTax: investment.net,
    investmentPortfolioGross: investment.gross,
    securitiesCapitalGainsTax: investment.tax,
    cumulativeCashflowPaid,
    depositReturned: terminal.depositReturned,
    total: investment.net + terminal.depositReturned,
  };
}
