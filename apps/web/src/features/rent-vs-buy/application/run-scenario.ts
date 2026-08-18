import type { ReferenceData } from '@rent-vs-buy/types';
import { runComparison, type ExtendedComparisonResult } from './run-comparison';
import type { ScenarioInputs } from './engine-input/inputs-schema';
import { buildBuyParameters } from './engine-input/build-buy-parameters';
import { buildRentParameters } from './engine-input/build-rent-parameters';
import { STATIC_DEFAULTS } from './engine-input/defaults';

const pctToFrac = (pct: number): number => pct / 100;

// Compose the full comparison from compact scenario inputs + reference data.
// Pure and framework-free so it runs identically in the client hook
// (useComparisonResult) and on the server (computeRegionalOutlook).
export function runScenario(inputs: ScenarioInputs, ref: ReferenceData): ExtendedComparisonResult {
  const buy = buildBuyParameters(inputs, ref);
  const rent = buildRentParameters(inputs, ref);
  const years = inputs.h ?? STATIC_DEFAULTS.holdingPeriodYears;
  const discountRate = pctToFrac(inputs.dr ?? STATIC_DEFAULTS.discountRate);
  return runComparison({ buy, rent, years, discountRate });
}
