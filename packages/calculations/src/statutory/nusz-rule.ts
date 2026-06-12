import { StatutoryRule } from './statutory-rule';

type NuszInput = {
  usableArea: number;
  pointValue: number;
  pointsPerM2: number;
};

type NuszOutput = {
  annualAmount: number;
};

// Building-land use fee — Zakon o stavbnih zemljiščih (ZSZ).
// Formula: usableArea × pointValue × pointsPerM²; point value is set annually
// per municipality by local ordinance.
export class NuszRule extends StatutoryRule<NuszInput, NuszOutput> {
  override readonly id = 'SI.NUSZ.ZSZ.municipality.formula';
  override readonly source = 'ZSZ; per-municipality ordinance; formula: area [m²] × pointValue [€/point] × pointsPerM²';

  override apply(input: NuszInput): NuszOutput {
    return {
      annualAmount: input.usableArea * input.pointValue * input.pointsPerM2,
    };
  }
}

// New builds are exempt from NUSZ for the first 5 years (ZSZ art. 58).
export const NUSZ_NEWBUILD_EXEMPTION_YEARS = 5;
