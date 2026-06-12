'use client';

import { useMemo } from 'react';
import type { ReferenceData } from '@rent-vs-buy/types';
import { runComparison, type ExtendedComparisonResult } from '@/features/rent-vs-buy/application/run-comparison';
import type { ScenarioInputs } from '../engine-input/inputs-schema';
import { buildBuyParameters } from '../engine-input/build-buy-parameters';
import { buildRentParameters } from '../engine-input/build-rent-parameters';
import { STATIC_DEFAULTS } from '../engine-input/defaults';

export function useComparisonResult(inputs: ScenarioInputs, referenceData: ReferenceData): ExtendedComparisonResult {
  return useMemo(() => {
    const buy = buildBuyParameters(inputs, referenceData);
    const rent = buildRentParameters(inputs, referenceData);
    const horizonYears = inputs.h ?? STATIC_DEFAULTS.holdingPeriodYears;

    return runComparison({
      buy,
      rent,
      horizon: { years: horizonYears },
      discountRate: buy.discountRate,
    });
  }, [inputs, referenceData]);
}
