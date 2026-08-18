'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useFormContext, useWatch } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { formToInputs, type InputsFormValues } from '../inputs/form-shape';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';
import { useComparisonResult } from '../comparison/use-comparison-result';
import { VerdictHero } from './verdict-hero';
import { TotalsCards } from './totals-cards';
import { ResultsTabs } from './results-tabs';
import { CostsOfBuyingSection } from './costs-of-buying-section';
import { CostsOfRentingSection } from './costs-of-renting-section';
import { WealthOfBuyingSection } from './wealth-of-buying-section';
import { WealthOfRentingSection } from './wealth-of-renting-section';
import { ResultsModeSwitch } from './results-mode-switch';
import { HowCalculatedDialog } from './how-calculated-dialog';
import type { ResultsFrame } from './results-frame';

interface ResultsPanelProps {
  referenceData: ReferenceData;
}

export function ResultsPanel({ referenceData }: ResultsPanelProps) {
  const { control } = useFormContext<InputsFormValues>();
  const values = useWatch({ control }) as InputsFormValues;
  const inputs = useMemo(() => formToInputs(values), [values]);
  const result = useComparisonResult(inputs, referenceData);
  const horizonYears = inputs.h ?? STATIC_DEFAULTS.holdingPeriodYears;
  const searchParams = useSearchParams();
  const [frame, setFrame] = useState<ResultsFrame>(searchParams.get('view') === 'wealth' ? 'wealth' : 'costs');

  return (
    <div className="space-y-6">
      <ResultsModeSwitch value={frame} onChange={setFrame} />
      <VerdictHero result={result} horizonYears={horizonYears} frame={frame} />
      <TotalsCards result={result} horizonYears={horizonYears} frame={frame} />
      <ResultsTabs result={result} frame={frame} />
      <div className="space-y-3">
        {frame === 'costs' ? (
          <>
            <CostsOfBuyingSection breakdowns={result.buyBreakdowns} horizonYears={horizonYears} />
            <CostsOfRentingSection breakdowns={result.rentBreakdowns} horizonYears={horizonYears} />
          </>
        ) : (
          <>
            <WealthOfBuyingSection wealth={result.buyTerminalWealth} horizonYears={horizonYears} />
            <WealthOfRentingSection wealth={result.rentTerminalWealth} horizonYears={horizonYears} />
          </>
        )}
      </div>
      <div className="flex justify-end">
        <HowCalculatedDialog />
      </div>
    </div>
  );
}
