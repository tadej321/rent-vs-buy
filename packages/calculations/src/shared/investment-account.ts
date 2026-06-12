import type { InvestmentTranche, InvestmentTaxBreakdown } from '@rent-vs-buy/types';
import { SecuritiesCapitalGainsTaxRule } from '../statutory/securities-capital-gains-tax-rule';

// Tracks an equity-index portfolio funded by per-year tranches. Each tranche
// keeps its own basis and contribution year because Slovenian securities CGT
// (ZDoh-2) brackets by *per-tranche* holding period, not by average. A tranche
// contributed at year 20 and sold at year 30 has 10 years' holding (15%
// bracket); the year-0 basis has 30 years (0%).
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

  balanceAt(year: number): number {
    let total = 0;
    for (const tranche of this.tranches) {
      if (tranche.contributedAtYear > year) continue;
      total += tranche.basis * Math.pow(1 + this.returnRate, year - tranche.contributedAtYear);
    }
    return total;
  }

  totalBasis(): number {
    let total = 0;
    for (const tranche of this.tranches) total += tranche.basis;
    return total;
  }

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
