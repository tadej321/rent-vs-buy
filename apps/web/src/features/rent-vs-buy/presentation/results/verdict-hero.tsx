'use client';

import { useTranslations } from 'next-intl';
import type { ComparisonResult } from '@rent-vs-buy/types';
import { Badge } from '@/shared/ui/badge';
import { InputsDrawerTrigger } from '../inputs/inputs-drawer-trigger';

interface VerdictHeroProps {
  result: ComparisonResult;
  horizonYears: number;
}

const eur0 = new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export function VerdictHero({ result, horizonYears }: VerdictHeroProps) {
  const t = useTranslations('compare.results.verdict');
  const npvDelta = result.npvBuy - result.npvRent;
  // npvBuy / npvRent are cashflows (negative when costly). The cheaper side
  // has the LARGER (less negative) NPV. If npvBuy > npvRent → buying is cheaper.
  const buyWins = npvDelta > 0;
  const magnitude = Math.abs(npvDelta);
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
