import { StatutoryRule } from './statutory-rule';

export type CapitalGainsTaxInput = {
  purchasePrice: number;
  salePrice: number;
  holdingYears: number;
  isPrimaryResidence: boolean;
};

export type CapitalGainsTaxOutput = {
  taxAmount: number;
  effectiveRate: number;
  exempt: boolean;
};

const PRIMARY_RESIDENCE_MIN_YEARS = 3;

// FURS — ZDoh-2, čl. 92–104.
// Brackets (real estate): 25% (0–5y), 20% (5–10y), 15% (10–15y), 0% (≥15y).
// Primary residence exemption: 0% if owned & lived in ≥3 years before sale.
export class CapitalGainsTaxRule extends StatutoryRule<CapitalGainsTaxInput, CapitalGainsTaxOutput> {
  override readonly id = 'FURS.ZDoh2.cgt.realEstate.v2026';
  override readonly source = 'FURS — ZDoh-2 čl. 92–104; 25/20/15/0% by holding years; primary-residence exemption ≥3y';

  override apply(input: CapitalGainsTaxInput): CapitalGainsTaxOutput {
    if (input.isPrimaryResidence && input.holdingYears >= PRIMARY_RESIDENCE_MIN_YEARS) {
      return { taxAmount: 0, effectiveRate: 0, exempt: true };
    }
    const gain = input.salePrice - input.purchasePrice;
    if (gain <= 0) {
      return { taxAmount: 0, effectiveRate: 0, exempt: false };
    }
    const rate = this.bracketRate(input.holdingYears);
    return { taxAmount: gain * rate, effectiveRate: rate, exempt: false };
  }

  private bracketRate(years: number): number {
    if (years < 5) return 0.25;
    if (years < 10) return 0.20;
    if (years < 15) return 0.15;
    return 0;
  }
}
