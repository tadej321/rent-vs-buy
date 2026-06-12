import type { BuyParameters } from '@rent-vs-buy/types';
import type { RentParameters } from '@rent-vs-buy/types';
import type { Horizon } from '@rent-vs-buy/types';
import type {
  ComparisonResult,
  YearlyCashflow,
  YearlyWealth,
  InvestmentSeriesEntry,
  BuyTerminalWealth,
  RentTerminalWealth,
} from '@rent-vs-buy/types';
import { BuyProjection } from './buy-projection';
import { RentProjection } from './rent-projection';
import { InvestmentAccount } from './investment-account';
import { SecuritiesCapitalGainsTaxRule } from '../statutory/securities-capital-gains-tax-rule';
import type { ComparisonCalculator } from './comparison-calculator';

export type ComparisonInput = {
  buy: BuyParameters;
  rent: RentParameters;
  horizon: Horizon;
  discountRate: number;
};

// Default concrete ComparisonCalculator. Runs buy and rent projections side by
// side, then applies the "invest the differential" rule across years.
//
// Wealth-comparison frame: both households are assumed to deploy the *same*
// cash each year — equal to whichever side is more expensive. The cheaper side
// invests the surplus in an equity-index portfolio (rent-side and buy-side
// each have their own InvestmentAccount, so the symmetry holds whichever side
// is cheaper in a given year). At year 0, the renter additionally seeds their
// account with (buy purchase cashflow − rent move-in cashflow) — the capital
// the buyer locked into the property that the renter did not.
//
// Expenses are the primary lens — what the household actually pays year to
// year. breakEvenYear = first y where the annual cost of buying drops below
// the annual cost of renting (buyCashflow < rentCashflow), else null. This is
// the expense crossover, not a wealth crossover.
//
// Wealth is second-tier context, computed but not used for the break-even.
// Wealth at year y:
//   buy_wealth(y)  = hypothetical home equity if sold at y  +  buy investment account net
//   rent_wealth(y) = rent investment account net  +  refundable security deposit
//
// `compute` is synchronous (no I/O in the math); `compare` is the async
// interface implementation and simply wraps `compute` so callers depending on
// the abstract `ComparisonCalculator` keep their async contract.
export class DefaultComparisonCalculator implements ComparisonCalculator {
  private readonly cgtRule: SecuritiesCapitalGainsTaxRule;

  constructor(cgtRule: SecuritiesCapitalGainsTaxRule = new SecuritiesCapitalGainsTaxRule()) {
    this.cgtRule = cgtRule;
  }

  compute(input: ComparisonInput): ComparisonResult {
    const { buy, rent, horizon, discountRate } = input;
    const buyProj = new BuyProjection(buy, horizon);
    const rentProj = new RentProjection(rent, horizon);

    const purchaseCashflow = buyProj.purchaseCashflow();
    const moveInCashflow = rentProj.moveInCashflow();
    // Seed the rent-side investment account with the cash the buyer locked
    // into the property that the renter avoided — unless the user said they
    // wouldn't actually invest that capital (investDownPayment=false), in
    // which case there is no seed and the rent side starts at zero.
    const initialRentBasis = rent.investDownPayment
      ? Math.max(0, purchaseCashflow - moveInCashflow)
      : 0;

    const rentInvAccount = new InvestmentAccount(
      initialRentBasis,
      rent.investmentReturnRate,
      this.cgtRule,
    );
    const buyInvAccount = new InvestmentAccount(0, buy.investmentReturnRate, this.cgtRule);

    // Additional yearly contributions are per-side: each household decides
    // independently how much extra discretionary savings to invest, and into
    // which account. Windows are clamped into the horizon.
    const rentAddStart = Math.max(1, rent.additionalInvestmentStartYear);
    const rentAddEnd = Math.min(horizon.years, rent.additionalInvestmentEndYear);
    const rentAdditional = Math.max(0, rent.additionalYearlyInvestment);
    const isRentAdditionalYear = (y: number) =>
      y >= rentAddStart && y <= rentAddEnd && rentAdditional > 0;

    const buyAddStart = Math.max(1, buy.additionalInvestmentStartYear);
    const buyAddEnd = Math.min(horizon.years, buy.additionalInvestmentEndYear);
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
    let cumulativeBuy = purchaseCashflow;
    let cumulativeRent = moveInCashflow;

    for (let year = 1; year <= horizon.years; year++) {
      const buyCashflow = buyProj.projectYear(year);
      const rentCashflow = rentProj.projectYear(year);
      cumulativeBuy += buyCashflow;
      cumulativeRent += rentCashflow;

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

      series.push({ year, buyCashflow, rentCashflow, cumulativeBuy, cumulativeRent });

      investmentSeries.push({
        year,
        buyContribution,
        buyBalanceGross: buyInvAccount.balanceAt(year),
        rentContribution,
        rentBalanceGross: rentInvAccount.balanceAt(year),
      });

      const buyWealth =
        buyProj.hypotheticalHomeEquityAt(year) + buyInvAccount.taxAtExit(year).net;
      const rentWealth =
        rentInvAccount.taxAtExit(year).net + rentProj.refundableDepositAt(year);
      wealthSeries.push({ year, buyWealth, rentWealth });
    }

    const breakEvenYear = this.findBreakEven(series);

    const buyTerminalWealth = this.buyTerminal(buyProj, buyInvAccount, horizon, cumulativeBuy);
    const rentTerminalWealth = this.rentTerminal(rentProj, rentInvAccount, horizon, cumulativeRent);

    const npvBuy = this.npv(
      [purchaseCashflow, ...series.map((s) => s.buyCashflow), buyProj.terminalCashflow()],
      discountRate,
    );
    const npvRent = this.npv(
      [moveInCashflow, ...series.map((s) => s.rentCashflow), rentProj.terminalCashflow()],
      discountRate,
    );

    return {
      npvBuy,
      npvRent,
      breakEvenYear,
      series,
      wealthSeries,
      investmentSeries,
      buyTerminalWealth,
      rentTerminalWealth,
    };
  }

  async compare(input: ComparisonInput): Promise<ComparisonResult> {
    return this.compute(input);
  }

  // First year buying is cheaper than renting on a yearly basis. Cumulative
  // wealth is deliberately not consulted: the user cares first about what each
  // option costs them per year, not their hypothetical net worth.
  private findBreakEven(series: ReadonlyArray<YearlyCashflow>): number | null {
    for (const s of series) {
      if (s.buyCashflow < s.rentCashflow) return s.year;
    }
    return null;
  }

  private buyTerminal(
    buyProj: BuyProjection,
    buyInvAccount: InvestmentAccount,
    horizon: Horizon,
    cumulativeCashflowPaid: number,
  ): BuyTerminalWealth {
    const terminal = buyProj.terminalBreakdown();
    const investment = buyInvAccount.taxAtExit(horizon.years);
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

  private rentTerminal(
    rentProj: RentProjection,
    rentInvAccount: InvestmentAccount,
    horizon: Horizon,
    cumulativeCashflowPaid: number,
  ): RentTerminalWealth {
    const terminal = rentProj.terminalBreakdown();
    const investment = rentInvAccount.taxAtExit(horizon.years);
    return {
      investmentPortfolioAfterTax: investment.net,
      investmentPortfolioGross: investment.gross,
      securitiesCapitalGainsTax: investment.tax,
      cumulativeCashflowPaid,
      depositReturned: terminal.depositReturned,
      total: investment.net + terminal.depositReturned,
    };
  }

  private npv(cashflows: ReadonlyArray<number>, discountRate: number): number {
    let total = 0;
    for (let i = 0; i < cashflows.length; i++) {
      total += cashflows[i]! / Math.pow(1 + discountRate, i);
    }
    return total;
  }
}
