'use client';

import { useTranslations } from 'next-intl';
import type { BuyBreakdowns } from '@/features/rent-vs-buy/application/run-comparison';
import { BreakdownLine, BreakdownSection } from './breakdown-section';

interface CostsOfBuyingSectionProps {
  breakdowns: BuyBreakdowns;
  horizonYears: number;
}

const eur0 = new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export function CostsOfBuyingSection({ breakdowns, horizonYears }: CostsOfBuyingSectionProps) {
  const t = useTranslations('compare.results.breakdowns.buy');
  const { purchase, mortgageTotal, recurringTotal, statutoryTotal } = breakdowns;

  const summary = purchase.total + mortgageTotal + recurringTotal + statutoryTotal;

  return (
    <BreakdownSection tone="buy" title={t('title', { years: horizonYears })} summaryValue={summary} formatValue={(v) => eur0.format(Math.round(v))}>
      <div className="space-y-4">
        <div>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('purchase')}</h4>
          <BreakdownLine label={t('downPayment')} value={purchase.downPayment} />
          <BreakdownLine label={t('origination')} value={purchase.loanOriginationFee} />
          <BreakdownLine label={t('agentBuy')} value={purchase.agentCommissionBuy} />
          <BreakdownLine label={t('appraisal')} value={purchase.appraisalFee} />
          <BreakdownLine label={t('legal')} value={purchase.legalFees} />
          <BreakdownLine label={t('notary')} value={purchase.notaryFee} />
          <BreakdownLine label={t('landRegistry')} value={purchase.landRegistryFee} />
          <BreakdownLine label={t(purchase.taxKind === 'vat' ? 'vat' : 'transferTax') + (purchase.taxEmbeddedInPrice ? ` ${t('embedded')}` : '')} value={purchase.transferTaxOrVat} />
          <BreakdownLine label={t('furnishing')} value={purchase.initialFurnishing} />
          <BreakdownLine label={t('purchaseSubtotal')} value={purchase.total} emphasis />
        </div>
        <div>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('ongoing', { years: horizonYears })}</h4>
          <BreakdownLine label={t('mortgage')} value={mortgageTotal} />
          <BreakdownLine label={t('recurring')} value={recurringTotal} />
          <BreakdownLine label={t('statutory')} value={statutoryTotal} />
        </div>
        <BreakdownLine label={t('total', { years: horizonYears })} value={summary} emphasis />
      </div>
    </BreakdownSection>
  );
}
