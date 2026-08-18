'use client';

import { useTranslations } from 'next-intl';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { CurrencyField } from '../field/currency-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';

interface BuyInvestmentSectionProps {
  referenceData: ReferenceData;
}

export function BuyInvestmentSection({ referenceData }: BuyInvestmentSectionProps) {
  const t = useTranslations('compare.inputs.advanced.investment');
  // ref value is a fraction; the PercentField shows percents.
  const equityPlaceholder = referenceData.equityIndex.equityIndexNominalReturnAnnualPercent * 100;
  return (
    <AdvancedSection tone="buy" title={t('title')} subtitle={t('subtitle')}>
      <div className="space-y-4">
        <PercentField name="buyInvestmentReturnRate" label={t('returnRate.label')} placeholder={equityPlaceholder} hint={t('returnRate.hint')} />
        <CurrencyField name="buyMinimumYearlyInvestment" label={t('minimumInvestment.label')} placeholder={STATIC_DEFAULTS.minimumYearlyInvestment} hint={t('minimumInvestment.hint')} />
      </div>
    </AdvancedSection>
  );
}
