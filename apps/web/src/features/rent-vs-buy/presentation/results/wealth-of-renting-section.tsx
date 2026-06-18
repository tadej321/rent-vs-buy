'use client';

import { useTranslations } from 'next-intl';
import type { RentTerminalWealth } from '@rent-vs-buy/types';
import { BreakdownLine, BreakdownSection } from './breakdown-section';
import { useEur0 } from '../use-formatters';

interface Props {
  wealth: RentTerminalWealth;
  horizonYears: number;
}

export function WealthOfRentingSection({ wealth, horizonYears }: Props) {
  const t = useTranslations('compare.results.breakdowns');
  const eur0 = useEur0();
  return (
    <BreakdownSection
      tone="rent"
      title={t('wealthRent.title', { years: horizonYears })}
      summaryValue={wealth.total}
      formatValue={(v) => eur0.format(Math.round(v))}
    >
      <div className="space-y-0.5">
        <BreakdownLine label={t('terminal.rent.portfolioGross')} value={wealth.investmentPortfolioGross} />
        <BreakdownLine label={t('terminal.rent.cgt')} value={-wealth.securitiesCapitalGainsTax} />
        <BreakdownLine label={t('terminal.rent.portfolioNet')} value={wealth.investmentPortfolioAfterTax} emphasis />
        <BreakdownLine label={t('terminal.rent.deposit')} value={wealth.depositReturned} />
        <BreakdownLine label={t('terminal.rent.total')} value={wealth.total} emphasis />
      </div>
    </BreakdownSection>
  );
}
