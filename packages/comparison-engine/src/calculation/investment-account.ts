import { SecuritiesCapitalGainsTaxRule } from '../statutory/securities-capital-gains-tax-rule';

export type InvestmentTranche = {
  contributedAtYear: number;
  basis: number;
};

export type InvestmentTaxBreakdown = {
  gross: number;
  tax: number;
  net: number;
};

// Tracks an equity-index portfolio funded by per-year tranches. Each tranche
// keeps its own basis and contribution year because Slovenian securities CGT
// (ZDoh-2) brackets by *per-tranche* holding period, not by average. A tranche
// contributed at year 20 and sold at year 30 has 10 years' holding (15%
// bracket); the year-0 basis has 30 years (0%).
//
// Math:
//   value(t, T) = basis(t) × (1 + r)^(T − t)   per tranche
//   gain(t, T)  = value − basis
//   tax(t, T)   = SecuritiesCapitalGainsTaxRule.apply(...) with holdingYears = T − t
//
// Year 0 is the contribution point for the initial basis (the down-payment-
// equivalent the renter avoided locking into property). Subsequent yearly
// surpluses are contributed at integer years 1..N.
export class InvestmentAccount {
  private readonly tranches: InvestmentTranche[] = [];
  private readonly returnRate: number;
  private readonly cgtRule: SecuritiesCapitalGainsTaxRule;

  constructor(
    initialBasis: number,
    annualReturnRate: number,
    cgtRule: SecuritiesCapitalGainsTaxRule = new SecuritiesCapitalGainsTaxRule(),
  ) {
    this.returnRate = annualReturnRate;
    this.cgtRule = cgtRule;
    if (initialBasis > 0) {
      this.tranches.push({ contributedAtYear: 0, basis: initialBasis });
    }
  }

  contribute(year: number, amount: number): void {
    if (amount <= 0) return;
    this.tranches.push({ contributedAtYear: year, basis: amount });
  }

  // Gross balance at the end of `year` (before any tax).
  balanceAt(year: number): number {
    let total = 0;
    for (const tranche of this.tranches) {
      if (tranche.contributedAtYear > year) continue;
      total += tranche.basis * Math.pow(1 + this.returnRate, year - tranche.contributedAtYear);
    }
    return total;
  }

  // Total invested basis across all tranches (sum of contributions, undiscounted).
  totalBasis(): number {
    let total = 0;
    for (const tranche of this.tranches) total += tranche.basis;
    return total;
  }

  // Sells everything at `exitYear`, applying securities CGT per tranche based
  // on each tranche's holding period. Returns the gross sale value, total tax,
  // and net proceeds.
  taxAtExit(exitYear: number): InvestmentTaxBreakdown {
    let gross = 0;
    let tax = 0;
    for (const tranche of this.tranches) {
      if (tranche.contributedAtYear > exitYear) continue;
      const holdingYears = exitYear - tranche.contributedAtYear;
      const value = tranche.basis * Math.pow(1 + this.returnRate, holdingYears);
      gross += value;
      tax += this.cgtRule.apply({
        acquisitionPrice: tranche.basis,
        salePrice: value,
        holdingYears,
      }).taxAmount;
    }
    return { gross, tax, net: gross - tax };
  }
}
