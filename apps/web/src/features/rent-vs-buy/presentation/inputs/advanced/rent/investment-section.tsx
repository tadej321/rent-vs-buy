'use client';

import { useTranslations } from 'next-intl';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { CurrencyField } from '../field/currency-field';
import { BooleanField } from '../field/boolean-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';

interface RentInvestmentSectionProps {
  referenceData: ReferenceData;
}

export function RentInvestmentSection({ referenceData }: RentInvestmentSectionProps) {
  const t = useTranslations('compare.inputs.advanced.investment');
  // ref value is a fraction; the PercentField shows percents.
  const equityPlaceholder = referenceData.equityIndex.equityIndexNominalReturnAnnualPercent * 100;
  return (
    <AdvancedSection tone="rent" title={t('title')} subtitle={t('subtitle')}>
      <div className="space-y-4">
        <PercentField name="rentInvestmentReturnRate" label={t('returnRate.label')} placeholder={equityPlaceholder} />
        <BooleanField name="rentInvestDownPayment" label={t('investDownPayment.label')} hint={t('investDownPayment.hint')} defaultPlaceholder={true} />
        <CurrencyField name="rentMinimumYearlyInvestment" label={t('minimumInvestment.label')} placeholder={STATIC_DEFAULTS.minimumYearlyInvestment} hint={t('minimumInvestment.hint')} />
      </div>
    </AdvancedSection>
  );
}
