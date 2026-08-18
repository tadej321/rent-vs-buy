'use client';

import { useTranslations } from 'next-intl';
import { useFormContext, useWatch } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AnimatedCollapse } from '@/shared/ui/animated-collapse';
import { PercentField } from './advanced/field/percent-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';
import type { InputsFormValues } from './form-shape';

// CPI and the discount rate are comparison-level assumptions: one value each,
// applied to both the buy and rent sides. They live in the shared scenario card
// next to the horizon, revealed (like the per-side fields) only when advanced is
// on. They must be registered exactly once — duplicating them per side rebinds
// the same RHF field name to multiple inputs and freezes the watched value.
export function SharedMacroSection({ referenceData }: { referenceData: ReferenceData }) {
  const t = useTranslations('compare.inputs.advanced.macro');
  const { control } = useFormContext<InputsFormValues>();
  const advanced = (useWatch({ control, name: 'buyAdvanced' }) as boolean | undefined) ?? false;

  return (
    <AnimatedCollapse open={advanced}>
      <div className="grid gap-4 pt-4 sm:grid-cols-2">
        <PercentField name="inflationCpi" label={t('cpi.label')} placeholder={referenceData.cpiInflation.inflationCpi} />
        <PercentField name="discountRate" label={t('discountRate.label')} placeholder={STATIC_DEFAULTS.discountRate} hint={t('discountRate.hint')} />
      </div>
    </AnimatedCollapse>
  );
}
