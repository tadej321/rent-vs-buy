'use client';

import { useTranslations } from 'next-intl';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { CurrencyField } from '../field/currency-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';

export function BuyClosingSection() {
  const t = useTranslations('compare.inputs.advanced.closing');
  return (
    <AdvancedSection tone="buy" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <PercentField name="agentCommissionBuyPct" label={t('agentBuy.label')} placeholder={STATIC_DEFAULTS.agentCommissionBuyPct} />
        <CurrencyField name="appraisalFee" label={t('appraisal.label')} placeholder={STATIC_DEFAULTS.appraisalFee} />
        <CurrencyField name="legalFees" label={t('legal.label')} placeholder={STATIC_DEFAULTS.legalFees} />
        <CurrencyField name="notaryFee" label={t('notary.label')} placeholder={STATIC_DEFAULTS.notaryFee} />
        <CurrencyField name="landRegistryFee" label={t('landRegistry.label')} placeholder={STATIC_DEFAULTS.landRegistryFee} />
        <CurrencyField name="initialFurnishing" label={t('initialFurnishing.label')} placeholder={STATIC_DEFAULTS.initialFurnishing} hint={t('initialFurnishing.hint')} />
      </div>
    </AdvancedSection>
  );
}
