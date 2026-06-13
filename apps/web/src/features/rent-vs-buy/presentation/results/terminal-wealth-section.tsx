'use client';

import { useTranslations } from 'next-intl';
import type { ComparisonResult } from '@rent-vs-buy/types';
import { BreakdownLine, BreakdownSection } from './breakdown-section';
import { useEur0 } from '../use-formatters';

interface TerminalWealthSectionProps {
  result: ComparisonResult;
  horizonYears: number;
}

export function TerminalWealthSection({ result, horizonYears }: TerminalWealthSectionProps) {
  const t = useTranslations('compare.results.breakdowns.terminal');
  const eur0 = useEur0();
  const buy = result.buyTerminalWealth;
  const rent = result.rentTerminalWealth;
  // Collapsed-header teaser: the GAP between the two sides' terminal net worth.
  // Summing buy.total + rent.total would be meaningless — you are the buyer or
  // the renter, never both — so the difference is the only comparable scalar.
  const summary = Math.abs(buy.total - rent.total);
  return (
    <BreakdownSection title={t('title', { years: horizonYears })} summaryValue={summary} formatValue={(v) => eur0.format(Math.round(v))}>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-buy">{t('buy.title')}</h4>
          <BreakdownLine label={t('buy.salePrice')} value={buy.salePriceAtN} />
          <BreakdownLine label={t('buy.outstandingLoan')} value={-buy.outstandingLoan} />
          <BreakdownLine label={t('buy.sellingCosts')} value={-buy.sellingCosts} />
          <BreakdownLine label={t('buy.cgt')} value={-buy.propertyCapitalGainsTax} />
          <BreakdownLine label={t('buy.homeEquity')} value={buy.homeEquityAfterTax} emphasis />
          <BreakdownLine label={t('buy.investment')} value={buy.investmentPortfolioAfterTax} />
          <BreakdownLine label={t('buy.total')} value={buy.total} emphasis />
        </div>
        <div>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-rent">{t('rent.title')}</h4>
          <BreakdownLine label={t('rent.portfolioGross')} value={rent.investmentPortfolioGross} />
          <BreakdownLine label={t('rent.cgt')} value={-rent.securitiesCapitalGainsTax} />
          <BreakdownLine label={t('rent.portfolioNet')} value={rent.investmentPortfolioAfterTax} emphasis />
          <BreakdownLine label={t('rent.deposit')} value={rent.depositReturned} />
          <BreakdownLine label={t('rent.total')} value={rent.total} emphasis />
        </div>
      </div>
    </BreakdownSection>
  );
}
