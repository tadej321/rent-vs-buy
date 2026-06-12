import {
  DefaultComparisonCalculator,
  type ComparisonCalculator,
} from '@rent-vs-buy/comparison-engine';
import type {
  ComparisonResult,
  BuyParameters,
  RentParameters,
  Horizon,
  HousePriceIndexReference,
  EquityIndexReference,
  SIRegion,
} from '@rent-vs-buy/types';

export interface ComputeComparisonUseCase {
  execute(input: {
    buy: BuyParameters;
    rent: RentParameters;
    horizon: Horizon;
    discountRate: number;
    calculator: ComparisonCalculator;
  }): Promise<ComparisonResult>;
}

// Thin concrete implementation. The use-case interface is a stable boundary
// the presentation layer depends on; the impl just delegates to whichever
// calculator the caller injected. Reference-data fallback is a separate
// concern — see resolveBuyAppreciation / resolveRentEquityReturn helpers
// below, which the caller applies before constructing BuyParameters /
// RentParameters.
export class DefaultComputeComparison implements ComputeComparisonUseCase {
  async execute(input: {
    buy: BuyParameters;
    rent: RentParameters;
    horizon: Horizon;
    discountRate: number;
    calculator: ComparisonCalculator;
  }): Promise<ComparisonResult> {
    return input.calculator.compare({
      buy: input.buy,
      rent: input.rent,
      horizon: input.horizon,
      discountRate: input.discountRate,
    });
  }
}

// Convenience factory — returns the default-wired use case and calculator.
// Presentation layer calls `runComparison(params)` without needing to know
// which concrete calculator is in play.
export function buildDefaultComputeComparison(): {
  useCase: ComputeComparisonUseCase;
  calculator: ComparisonCalculator;
} {
  return {
    useCase: new DefaultComputeComparison(),
    calculator: new DefaultComparisonCalculator(),
  };
}

// Fallback resolvers — used by the input-construction step (form → params)
// when the user has not overridden a value. They're plain functions so they
// can be unit-tested without instantiating the use case.

export function resolveBuyAppreciation(
  userOverride: number | undefined,
  hpi: HousePriceIndexReference,
  region: SIRegion,
): number {
  return userOverride ?? hpi.appreciationRateByRegion[region];
}

export function resolveRentEquityReturn(
  userOverride: number | undefined,
  equity: EquityIndexReference,
): number {
  return userOverride ?? equity.equityIndexNominalReturnAnnualPercent;
}
