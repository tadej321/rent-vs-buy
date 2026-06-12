import { StatutoryRule } from './statutory-rule';

export type RezervniSkladInput = {
  usableArea: number;
  buildingAgeAtYear: number;
};

export type RezervniSkladTier = '11_to_30' | '31_to_60' | 'over_60' | 'not_applicable';

export type RezervniSkladOutput = {
  monthlyContribution: number;
  tierApplied: RezervniSkladTier;
};

const TIER_RATES: Record<Exclude<RezervniSkladTier, 'not_applicable'>, number> = {
  '11_to_30': 0.20,
  '31_to_60': 0.25,
  over_60: 0.30,
};

// Pravilnik o merilih za določitev prispevka etažnega lastnika v rezervni sklad.
// Tiers by building age: €0.20/m²/month (11–30y), €0.25 (31–60y), €0.30 (>60y); not applicable <11y.
// Source: https://pisrs.si/Pis.web/pregledPredpisa?id=PRAV5399
export class RezervniSkladRule extends StatutoryRule<RezervniSkladInput, RezervniSkladOutput> {
  override readonly id = 'SI.rezervniSklad.Pravilnik.v2026';
  override readonly source = 'Pravilnik PRAV5399; €0.20/€0.25/€0.30 per m²/month by building age tier';

  override apply(input: RezervniSkladInput): RezervniSkladOutput {
    const tier = this.tierFor(input.buildingAgeAtYear);
    if (tier === 'not_applicable') {
      return { monthlyContribution: 0, tierApplied: tier };
    }
    return {
      monthlyContribution: input.usableArea * TIER_RATES[tier],
      tierApplied: tier,
    };
  }

  private tierFor(age: number): RezervniSkladTier {
    if (age <= 10) return 'not_applicable';
    if (age <= 30) return '11_to_30';
    if (age <= 60) return '31_to_60';
    return 'over_60';
  }
}
