'use client';

import { useTranslations } from 'next-intl';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { CurrencyField } from '../field/currency-field';
import { IntegerField } from '../field/integer-field';
import { STATIC_DEFAULTS } from '../../../engine-input/defaults';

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
        <CurrencyField name="buyAdditionalYearlyInvestment" label={t('yearlyContribution.label')} placeholder={STATIC_DEFAULTS.additionalYearlyInvestment} hint={t('yearlyContribution.hint')} />
        <div className="grid grid-cols-2 gap-3">
          <IntegerField name="buyAdditionalInvestmentStartYear" label={t('startYear.label')} placeholder={STATIC_DEFAULTS.additionalInvestmentStartYear} min={1} max={50} />
          <IntegerField name="buyAdditionalInvestmentEndYear" label={t('endYear.label')} min={1} max={50} />
        </div>
      </div>
    </AdvancedSection>
  );
}
