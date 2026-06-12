'use client';

import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { formToInputs, type InputsFormValues } from '../inputs/form-shape';
import { STATIC_DEFAULTS } from '../engine-input/defaults';
import { useComparisonResult } from '../comparison/use-comparison-result';
import { VerdictHero } from './verdict-hero';
import { TotalsCards } from './totals-cards';
import { ResultsTabs } from './results-tabs';
import { CostsOfBuyingSection } from './costs-of-buying-section';
import { CostsOfRentingSection } from './costs-of-renting-section';
import { TerminalWealthSection } from './terminal-wealth-section';
import { HowCalculatedDialog } from './how-calculated-dialog';

interface ResultsPanelProps {
  referenceData: ReferenceData;
}

export function ResultsPanel({ referenceData }: ResultsPanelProps) {
  const { control } = useFormContext<InputsFormValues>();
  const values = useWatch({ control }) as InputsFormValues;
  const inputs = useMemo(() => formToInputs(values), [values]);
  const result = useComparisonResult(inputs, referenceData);
  const horizonYears = inputs.h ?? STATIC_DEFAULTS.holdingPeriodYears;

  return (
    <div className="space-y-6">
      <VerdictHero result={result} horizonYears={horizonYears} />
      <TotalsCards result={result} horizonYears={horizonYears} />
      <ResultsTabs result={result} />
      <div className="space-y-3">
        <CostsOfBuyingSection breakdowns={result.buyBreakdowns} horizonYears={horizonYears} />
        <CostsOfRentingSection breakdowns={result.rentBreakdowns} horizonYears={horizonYears} />
        <TerminalWealthSection result={result} horizonYears={horizonYears} />
      </div>
      <div className="flex justify-end">
        <HowCalculatedDialog />
      </div>
    </div>
  );
}
