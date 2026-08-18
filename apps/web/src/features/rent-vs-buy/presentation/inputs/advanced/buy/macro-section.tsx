'use client';

import { useTranslations } from 'next-intl';
import { useFormContext } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { STATIC_DEFAULTS, appreciationRateDefault } from '@/features/rent-vs-buy/application/engine-input/defaults';
import type { InputsFormValues } from '../../form-shape';

interface BuyMacroSectionProps {
  referenceData: ReferenceData;
}

export function BuyMacroSection({ referenceData }: BuyMacroSectionProps) {
  const t = useTranslations('compare.inputs.advanced.macro');
  const { watch } = useFormContext<InputsFormValues>();
  const municipalityId = watch('buyMunicipalityId');

  return (
    <AdvancedSection tone="buy" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <PercentField name="appreciationRate" label={t('appreciation.label')} placeholder={appreciationRateDefault(referenceData, municipalityId)} hint={t('appreciation.hint')} />
        <PercentField name="nuszPointValueGrowthRate" label={t('nuszGrowth.label')} placeholder={STATIC_DEFAULTS.nuszPointValueGrowthRate} />
      </div>
    </AdvancedSection>
  );
}
