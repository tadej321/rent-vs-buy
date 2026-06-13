'use client';

import { useTranslations } from 'next-intl';
import type { ComparisonResult } from '@rent-vs-buy/types';
import { Badge } from '@/shared/ui/badge';
import { InputsDrawerTrigger } from '../inputs/inputs-drawer-trigger';
import { useEur0 } from '../use-formatters';

interface VerdictHeroProps {
  result: ComparisonResult;
  horizonYears: number;
}

export function VerdictHero({ result, horizonYears }: VerdictHeroProps) {
  const t = useTranslations('compare.results.verdict');
  const eur0 = useEur0();
  // Expenses-first headline: the winner is the side that spends less cash over
  // the horizon — the SAME metric the totals cards emphasise, so the verdict and
  // the emphasised card can never contradict each other. The discounted NPV is
  // kept as the secondary detail line below, not as the headline decision.
  const buySpent = result.buyTerminalWealth.cumulativeCashflowPaid;
  const rentSpent = result.rentTerminalWealth.cumulativeCashflowPaid;
  const buyWins = buySpent <= rentSpent;
  const magnitude = Math.abs(buySpent - rentSpent);
  const verdictKey = buyWins ? 'buyBetter' : 'rentBetter';
  return (
    <section className="rounded-lg border border-border bg-card p-6 shadow-card">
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
        {result.breakEvenYear !== null ? (
          <Badge variant="accent">{t('breakEven', { year: result.breakEvenYear })}</Badge>
        ) : (
          <Badge variant="outline">{t('noBreakEven')}</Badge>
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
