import { StatutoryRule } from './statutory-rule';

export type SecuritiesCapitalGainsTaxInput = {
  acquisitionPrice: number;
  salePrice: number;
  holdingYears: number;
};

export type SecuritiesCapitalGainsTaxOutput = {
  taxAmount: number;
  effectiveRate: number;
};

// FURS — ZDoh-2, dohodek iz kapitala (income from capital), securities.
// Brackets mirror the real-property CGT: 25% (<5y), 20% (5–10y), 15% (10–15y),
// 0% (≥15y). No primary-residence concept applies. Applied per tranche by
// InvestmentAccount.taxAtExit, because each contribution has its own holding
// period.
export class SecuritiesCapitalGainsTaxRule extends StatutoryRule<
  SecuritiesCapitalGainsTaxInput,
  SecuritiesCapitalGainsTaxOutput
> {
  override readonly id = 'FURS.ZDoh2.cgt.securities.v2026';
  override readonly source =
    'FURS — ZDoh-2, dohodek iz kapitala (vrednostni papirji); 25/20/15/0% by holding years';

  override apply(input: SecuritiesCapitalGainsTaxInput): SecuritiesCapitalGainsTaxOutput {
    const gain = input.salePrice - input.acquisitionPrice;
    if (gain <= 0) {
      return { taxAmount: 0, effectiveRate: 0 };
    }
    const rate = this.bracketRate(input.holdingYears);
    return { taxAmount: gain * rate, effectiveRate: rate };
  }

  private bracketRate(years: number): number {
    if (years < 5) return 0.25;
    if (years < 10) return 0.20;
    if (years < 15) return 0.15;
    return 0;
  }
}
