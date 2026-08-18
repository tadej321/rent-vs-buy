'use client';

import { useTranslations } from 'next-intl';
import { AdvancedSection } from '../advanced-section';
import { CurrencyField } from '../field/currency-field';
import { IntegerField } from '../field/integer-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';

export function RentClosingSection() {
  const t = useTranslations('compare.inputs.advanced.closing');
  return (
    <AdvancedSection tone="rent" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <IntegerField name="securityDepositMonths" label={t('securityDeposit.label')} placeholder={STATIC_DEFAULTS.securityDepositMonths} unitSuffix={t('securityDeposit.unit')} min={0} max={6} />
        <IntegerField name="agencyFeeTenantMonths" label={t('agencyFee.label')} placeholder={STATIC_DEFAULTS.agencyFeeTenantMonths} unitSuffix={t('agencyFee.unit')} min={0} max={4} />
        <CurrencyField name="moveInOneTimeCosts" label={t('moveInCosts.label')} placeholder={STATIC_DEFAULTS.moveInOneTimeCosts} />
        <CurrencyField name="furnishingsInitial" label={t('rentFurnishings.label')} placeholder={STATIC_DEFAULTS.furnishingsInitial} />
      </div>
    </AdvancedSection>
  );
}
