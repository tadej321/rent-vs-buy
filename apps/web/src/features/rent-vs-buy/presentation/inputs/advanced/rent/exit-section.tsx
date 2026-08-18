'use client';

import { useTranslations } from 'next-intl';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { CurrencyField } from '../field/currency-field';
import { IntegerField } from '../field/integer-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';

export function RentExitSection() {
  const t = useTranslations('compare.inputs.advanced.exit');
  return (
    <AdvancedSection tone="rent" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <IntegerField name="assumedMoveFrequencyYears" label={t('moveFrequency.label')} placeholder={STATIC_DEFAULTS.assumedMoveFrequencyYears} unitSuffix={t('moveFrequency.unit')} min={1} max={30} hint={t('moveFrequency.hint')} />
        <CurrencyField name="movingCostPerMove" label={t('movingCost.label')} placeholder={STATIC_DEFAULTS.movingCostPerMove} />
        <PercentField name="expectedDamageDeductionPct" label={t('depositDamage.label')} placeholder={STATIC_DEFAULTS.expectedDamageDeductionPct} hint={t('depositDamage.hint')} />
      </div>
    </AdvancedSection>
  );
}
