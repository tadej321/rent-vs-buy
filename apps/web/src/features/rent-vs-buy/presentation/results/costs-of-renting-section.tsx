'use client';

import { useTranslations } from 'next-intl';
import type { RentBreakdowns } from '@/features/rent-vs-buy/application/run-comparison';
import { BreakdownLine, BreakdownSection } from './breakdown-section';

interface CostsOfRentingSectionProps {
  breakdowns: RentBreakdowns;
  horizonYears: number;
}

const eur0 = new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export function CostsOfRentingSection({ breakdowns, horizonYears }: CostsOfRentingSectionProps) {
  const t = useTranslations('compare.results.breakdowns.rent');
  const { moveIn, rentTotal, recurringTotal, churnTotal } = breakdowns;
  const summary = moveIn.total + rentTotal + recurringTotal + churnTotal;
  return (
    <BreakdownSection tone="rent" title={t('title', { years: horizonYears })} summaryValue={summary} formatValue={(v) => eur0.format(Math.round(v))}>
      <div className="space-y-4">
        <div>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('moveIn')}</h4>
          <BreakdownLine label={t('securityDeposit')} value={moveIn.securityDeposit} />
          <BreakdownLine label={t('agencyFee')} value={moveIn.agencyFee} />
          <BreakdownLine label={t('moveInCosts')} value={moveIn.moveInOneTime} />
          <BreakdownLine label={t('furnishings')} value={moveIn.furnishings} />
          <BreakdownLine label={t('moveInSubtotal')} value={moveIn.total} emphasis />
        </div>
        <div>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('ongoing', { years: horizonYears })}</h4>
          <BreakdownLine label={t('rent')} value={rentTotal} />
          <BreakdownLine label={t('recurring')} value={recurringTotal} />
          <BreakdownLine label={t('churn')} value={churnTotal} />
        </div>
        <BreakdownLine label={t('total', { years: horizonYears })} value={summary} emphasis />
      </div>
    </BreakdownSection>
  );
}
