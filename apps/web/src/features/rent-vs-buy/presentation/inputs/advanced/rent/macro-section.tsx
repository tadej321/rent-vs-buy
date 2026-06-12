'use client';

import { useTranslations } from 'next-intl';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { IntegerField } from '../field/integer-field';
import { STATIC_DEFAULTS, rentIndexationDefault } from '../../../engine-input/defaults';

interface RentMacroSectionProps {
  referenceData: ReferenceData;
}

export function RentMacroSection({ referenceData }: RentMacroSectionProps) {
  const t = useTranslations('compare.inputs.advanced.macro');
  const tHorizon = useTranslations('compare.inputs.simple');

  return (
    <AdvancedSection tone="rent" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <PercentField name="rentIndexation" label={t('rentIndexation.label')} placeholder={rentIndexationDefault(referenceData)} hint={t('rentIndexation.hint')} />
        <IntegerField name="holdingPeriodYears" label={tHorizon('horizon.label')} placeholder={STATIC_DEFAULTS.holdingPeriodYears} unitSuffix={tHorizon('horizon.unit')} min={1} />
        <PercentField name="inflationCpi" label={t('cpi.label')} placeholder={referenceData.cpiInflation.inflationCpi} />
        <PercentField name="discountRate" label={t('discountRate.label')} placeholder={STATIC_DEFAULTS.discountRate} hint={t('discountRate.hint')} />
      </div>
    </AdvancedSection>
  );
}
