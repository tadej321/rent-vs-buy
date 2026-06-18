'use client';

import { useTranslations } from 'next-intl';
import type { ComparisonResult } from '@rent-vs-buy/types';
import { Badge } from '@/shared/ui/badge';
import { InputsDrawerTrigger } from '../inputs/inputs-drawer-trigger';
import { useEur0 } from '../use-formatters';
import type { ResultsFrame } from './results-frame';

interface VerdictHeroProps {
  result: ComparisonResult;
  horizonYears: number;
  frame: ResultsFrame;
}

export function VerdictHero({ result, horizonYears, frame }: VerdictHeroProps) {
  const t = useTranslations('compare.results.verdict');
  const eur0 = useEur0();
  const isWealth = frame === 'wealth';
  const buyMetric = isWealth ? result.buyTerminalWealth.total : result.buyTerminalWealth.cumulativeCashflowPaid;
  const rentMetric = isWealth ? result.rentTerminalWealth.total : result.rentTerminalWealth.cumulativeCashflowPaid;
  const buyWins = isWealth ? buyMetric >= rentMetric : buyMetric <= rentMetric;
  const magnitude = Math.abs(buyMetric - rentMetric);
  const verdictKey = isWealth ? (buyWins ? 'buyWealthier' : 'rentWealthier') : (buyWins ? 'buyBetter' : 'rentBetter');

  return (
    <section className="relative overflow-hidden rounded-lg border border-border bg-card p-6 shadow-card">
      {isWealth && <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-wealth" />}
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('eyebrow', { years: horizonYears })}</p>
        <InputsDrawerTrigger />
      </div>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        {t.rich(verdictKey, {
          amount: () => (
            <span className="font-mono tabular-nums text-foreground">{eur0.format(magnitude)}</span>
          ),
          years: horizonYears,
        })}
      </h2>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        {isWealth ? (
          result.wealthCrossoverYear !== null ? (
            <Badge variant="profit">{t('wealthCrossover', { year: result.wealthCrossoverYear })}</Badge>
          ) : (
            <Badge variant="outline">{t('noWealthCrossover')}</Badge>
          )
        ) : (
          result.breakEvenYear !== null ? (
            <Badge variant="accent">{t('breakEven', { year: result.breakEvenYear })}</Badge>
          ) : (
            <Badge variant="outline">{t('noBreakEven')}</Badge>
          )
        )}
        <span className="text-muted-foreground">
          {t('npvHint', {
            buy: eur0.format(Math.round(result.npvBuy)),
            rent: eur0.format(Math.round(result.npvRent)),
          })}
        </span>
      </div>
    </section>
  );
}
