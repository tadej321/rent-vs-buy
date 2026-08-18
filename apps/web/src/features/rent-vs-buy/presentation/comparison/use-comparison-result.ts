'use client';

import { useMemo } from 'react';
import type { ReferenceData } from '@rent-vs-buy/types';
import { runScenario } from '@/features/rent-vs-buy/application/run-scenario';
import type { ExtendedComparisonResult } from '@/features/rent-vs-buy/application/run-comparison';
import type { ScenarioInputs } from '@/features/rent-vs-buy/application/engine-input/inputs-schema';

export function useComparisonResult(inputs: ScenarioInputs, referenceData: ReferenceData): ExtendedComparisonResult {
  return useMemo(() => runScenario(inputs, referenceData), [inputs, referenceData]);
}
