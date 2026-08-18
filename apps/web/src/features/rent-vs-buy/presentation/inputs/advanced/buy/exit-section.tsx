'use client';

import { useTranslations } from 'next-intl';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { CurrencyField } from '../field/currency-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';

export function BuyExitSection() {
  const t = useTranslations('compare.inputs.advanced.exit');
  return (
    <AdvancedSection tone="buy" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <PercentField name="agentCommissionSellPct" label={t('agentSell.label')} placeholder={STATIC_DEFAULTS.agentCommissionSellPct} />
        <PercentField name="earlyRepaymentFeePct" label={t('earlyRepayment.label')} placeholder={STATIC_DEFAULTS.earlyRepaymentFeePct} />
        <CurrencyField name="saleNotaryAndRegistryFee" label={t('saleNotary.label')} placeholder={STATIC_DEFAULTS.saleNotaryAndRegistryFee} />
      </div>
    </AdvancedSection>
  );
}
