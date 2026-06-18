export type YearlyCashflow = {
  year: number;
  buyCashflow: number;
  rentCashflow: number;
  cumulativeBuy: number;
  cumulativeRent: number;
};

export type YearlyWealth = {
  year: number;
  buyWealth: number;
  rentWealth: number;
};

// Per-year ledger of each side's equity-index investment account. Year 0 holds
// the seeded initial basis (rent side gets the down-payment-equivalent the
// buyer locked into property; buy side starts at 0). Each subsequent year, the
// opening balance equals the previous year's closing, growth is opening ×
// returnRate, and closing = opening × (1+r) + contribution.
export type InvestmentSeriesEntry = {
  year: number;
  buyContribution: number;
  buyBalanceGross: number;
  rentContribution: number;
  rentBalanceGross: number;
};

// Buy-side terminal wealth at year N:
//   homeEquityAfterTax  = salePriceAtN − outstandingLoan − sellingCosts − propertyCgt
//   investmentPortfolio = net value of the buy-side InvestmentAccount after securities CGT
//                         (funded only in years where buying was cheaper than renting)
//   total               = sum of both, minus cumulative cash outflow paid
export type BuyTerminalWealth = {
  salePriceAtN: number;
  outstandingLoan: number;
  sellingCosts: number;
  propertyCapitalGainsTax: number;
  homeEquityAfterTax: number;
  investmentPortfolioAfterTax: number;
  cumulativeCashflowPaid: number;
  total: number;
};

// Rent-side terminal wealth at year N:
//   investmentPortfolio = net value of the rent-side InvestmentAccount after securities CGT,
//                         seeded with the down-payment-equivalent + closing the renter did
//                         not spend, plus yearly surplus contributions in years renting
//                         was cheaper than buying
//   total               = portfolio − cumulative cash outflow paid (rent + utilities + churn)
export type RentTerminalWealth = {
  investmentPortfolioAfterTax: number;
  investmentPortfolioGross: number;
  securitiesCapitalGainsTax: number;
  cumulativeCashflowPaid: number;
  depositReturned: number;
  total: number;
};

export type ComparisonResult = {
  npvBuy: number;
  npvRent: number;
  // First year buying costs less than renting on a yearly basis
  // (buyCashflow < rentCashflow); null if it never does within the horizon.
  // Expense crossover — not a wealth crossover.
  breakEvenYear: number | null;
  // First year buying's net worth overtakes renting's (buyWealth >= rentWealth
  // in `wealthSeries`); null if it never does within the horizon. Wealth-mode
  // peer of breakEvenYear.
  wealthCrossoverYear: number | null;
  series: YearlyCashflow[];
  wealthSeries: YearlyWealth[];
  investmentSeries: InvestmentSeriesEntry[];
  buyTerminalWealth: BuyTerminalWealth;
  rentTerminalWealth: RentTerminalWealth;
};

export type AverageAnnualBuyCost = {
  averageAnnualGross: number;
  averageAnnualNet: number;
};

export type AverageAnnualRentCost = {
  averageAnnualGross: number;
  averageAnnualNet: number;
};
