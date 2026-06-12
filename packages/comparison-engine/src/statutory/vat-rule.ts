import { StatutoryRule } from './statutory-rule';

export type VatInput = {
  salePrice: number;
  usableArea: number;
};

export type VatOutput = {
  vatAmount: number;
  rate: number;
};

const VAT_REDUCED = 0.095;
const VAT_STANDARD = 0.22;
const REDUCED_AREA_THRESHOLD_M2 = 120;

// FURS — ZDDV-1; 9.5% for usable area ≤120 m², 22% above; applies to new-build transfers only.
export class VatRule extends StatutoryRule<VatInput, VatOutput> {
  override readonly id = 'FURS.ZDDV1.vat.newBuild.v2026';
  override readonly source = 'FURS — ZDDV-1; 9.5% (≤120 m²) / 22% (>120 m²); new-build transfers only';

  override apply(input: VatInput): VatOutput {
    const rate = input.usableArea <= REDUCED_AREA_THRESHOLD_M2 ? VAT_REDUCED : VAT_STANDARD;
    return { vatAmount: input.salePrice * rate, rate };
  }
}
