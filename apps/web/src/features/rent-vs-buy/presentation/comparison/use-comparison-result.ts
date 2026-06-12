'use client';

import { useMemo } from 'react';
import type { ReferenceData } from '@rent-vs-buy/types';
import { runComparison, type ExtendedComparisonResult } from '@/features/rent-vs-buy/application/run-comparison';
import type { ScenarioInputs } from '../engine-input/inputs-schema';
import { buildBuyParameters } from '../engine-input/build-buy-parameters';
import { buildRentParameters } from '../engine-input/build-rent-parameters';
import { STATIC_DEFAULTS } from '../engine-input/defaults';

const pctToFrac = (pct: number) => pct / 100;

export function useComparisonResult(inputs: ScenarioInputs, referenceData: ReferenceData): ExtendedComparisonResult {
  return useMemo(() => {
    const buy = buildBuyParameters(inputs, referenceData);
    const rent = buildRentParameters(inputs, referenceData);
    const years = inputs.h ?? STATIC_DEFAULTS.holdingPeriodYears;
    const discountRate = pctToFrac(inputs.dr ?? STATIC_DEFAULTS.discountRate);

    return runComparison({ buy, rent, years, discountRate });
  }, [inputs, referenceData]);
}
