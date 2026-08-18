'use client';

import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FormProvider, useForm } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { scenarioInputsSchema } from '@/features/rent-vs-buy/application/engine-input/inputs-schema';
import { inputsToFormValues, type InputsFormValues } from '../inputs/form-shape';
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
  const searchParams = useSearchParams();
  // Hydrate the form from URL search params (deep-link), falling back to resolved
  // reference-data defaults. Read once for the initial form state.
  const defaultValues = useMemo(() => {
    const base = buildResolvedFormDefaults(initialReferenceData);
    const parsed = scenarioInputsSchema.safeParse(Object.fromEntries(searchParams.entries()));
    return parsed.success ? inputsToFormValues(parsed.data, base) : base;
  }, [initialReferenceData, searchParams]);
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
