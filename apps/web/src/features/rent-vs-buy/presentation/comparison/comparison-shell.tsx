'use client';

import { useCallback, useMemo, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import type { InputsFormValues } from '../inputs/form-shape';
import { buildResolvedFormDefaults } from './scenario-conversion';
import { BuySide } from '../inputs/sides/buy-side';
import { RentSide } from '../inputs/sides/rent-side';
import { AdvancedToggle } from '../inputs/advanced-toggle';
import { AdvancedDefaultsSync } from '../inputs/advanced-defaults-sync';
import { HorizonField } from '../inputs/simple/horizon-field';
import { SharedMacroSection } from '../inputs/shared-macro-section';
import { ResultsPanel } from '../results/results-panel';
import { ComparisonLayout } from './comparison-layout';
import { PresetBar } from './preset-bar';

interface ComparisonShellProps {
  initialReferenceData: ReferenceData;
}

export function ComparisonShell({ initialReferenceData }: ComparisonShellProps) {
  const [referenceData, setReferenceData] = useState<ReferenceData>(initialReferenceData);
  const defaultValues = useMemo(() => buildResolvedFormDefaults(initialReferenceData), [initialReferenceData]);
  const methods = useForm<InputsFormValues>({ defaultValues, mode: 'onChange' });

  const handleMunicipalityChange = useCallback(async (municipalityId: string) => {
    try {
      const res = await fetch(`/api/reference-data/${encodeURIComponent(municipalityId)}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as ReferenceData | null;
      if (data) setReferenceData(data);
    } catch {
      // keep previous reference data
    }
  }, []);

  return (
    <FormProvider {...methods}>
      <ComparisonLayout
        inputs={
          <div className="space-y-6">
            <AdvancedDefaultsSync referenceData={referenceData} />
            <PresetBar referenceData={referenceData} />
            <section className="rounded-lg border border-border bg-card p-5 shadow-card">
              <div className="sm:max-w-xs">
                <HorizonField />
              </div>
              <SharedMacroSection referenceData={referenceData} />
            </section>
            <div className="grid gap-6">
              <BuySide referenceData={referenceData} onMunicipalityChange={handleMunicipalityChange} />
              <RentSide referenceData={referenceData} onMunicipalityChange={handleMunicipalityChange} />
            </div>
            <AdvancedToggle />
          </div>
        }
        results={<ResultsPanel referenceData={referenceData} />}
      />
    </FormProvider>
  );
}
