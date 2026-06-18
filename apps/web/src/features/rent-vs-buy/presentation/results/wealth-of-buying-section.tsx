'use client';

import { useTranslations } from 'next-intl';
import type { BuyTerminalWealth } from '@rent-vs-buy/types';
import { BreakdownLine, BreakdownSection } from './breakdown-section';
import { useEur0 } from '../use-formatters';

interface Props {
  wealth: BuyTerminalWealth;
  horizonYears: number;
}

export function WealthOfBuyingSection({ wealth, horizonYears }: Props) {
  const t = useTranslations('compare.results.breakdowns');
  const eur0 = useEur0();
  return (
    <BreakdownSection
      tone="buy"
      title={t('wealthBuy.title', { years: horizonYears })}
      summaryValue={wealth.total}
      formatValue={(v) => eur0.format(Math.round(v))}
    >
      <div className="space-y-0.5">
        <BreakdownLine label={t('terminal.buy.salePrice')} value={wealth.salePriceAtN} />
        <BreakdownLine label={t('terminal.buy.outstandingLoan')} value={-wealth.outstandingLoan} />
        <BreakdownLine label={t('terminal.buy.sellingCosts')} value={-wealth.sellingCosts} />
        <BreakdownLine label={t('terminal.buy.cgt')} value={-wealth.propertyCapitalGainsTax} />
        <BreakdownLine label={t('terminal.buy.homeEquity')} value={wealth.homeEquityAfterTax} emphasis />
        <BreakdownLine label={t('terminal.buy.investment')} value={wealth.investmentPortfolioAfterTax} />
        <BreakdownLine label={t('terminal.buy.total')} value={wealth.total} emphasis />
      </div>
    </BreakdownSection>
  );
}
