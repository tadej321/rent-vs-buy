'use client';

import { useTranslations } from 'next-intl';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { rentIndexationDefault } from '@/features/rent-vs-buy/application/engine-input/defaults';

interface RentMacroSectionProps {
  referenceData: ReferenceData;
}

export function RentMacroSection({ referenceData }: RentMacroSectionProps) {
  const t = useTranslations('compare.inputs.advanced.macro');

  return (
    <AdvancedSection tone="rent" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <PercentField name="rentIndexation" label={t('rentIndexation.label')} placeholder={rentIndexationDefault(referenceData)} hint={t('rentIndexation.hint')} />
      </div>
    </AdvancedSection>
  );
}
