'use client';

import { useTranslations } from 'next-intl';
import type { ComparisonResult } from '@rent-vs-buy/types';
import { cn } from '@/shared/lib/cn';

interface TotalsCardsProps {
  result: ComparisonResult;
  horizonYears: number;
}

const eur0 = new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export function TotalsCards({ result, horizonYears }: TotalsCardsProps) {
  const t = useTranslations('compare.results.totals');
  // Expenses first: the headline figure is total cash spent over the horizon;
  // the side that spent less wins. Net worth is a second-tier line below.
  const buySpent = result.buyTerminalWealth.cumulativeCashflowPaid;
  const rentSpent = result.rentTerminalWealth.cumulativeCashflowPaid;
  const buyWins = buySpent <= rentSpent;
  const delta = Math.abs(buySpent - rentSpent);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SideCard
        tone="buy"
        title={t('buy.title')}
        spendingLabel={t('cashflowOverN', { years: horizonYears })}
        spending={buySpent}
        netWorthLabel={t('netWorthAtN', { years: horizonYears })}
        netWorth={result.buyTerminalWealth.total}
        emphasized={buyWins}
        delta={buyWins ? delta : null}
        deltaLabel={t('deltaVsOther')}
      />
      <SideCard
        tone="rent"
        title={t('rent.title')}
        spendingLabel={t('cashflowOverN', { years: horizonYears })}
        spending={rentSpent}
        netWorthLabel={t('netWorthAtN', { years: horizonYears })}
        netWorth={result.rentTerminalWealth.total}
        emphasized={!buyWins}
        delta={!buyWins ? delta : null}
        deltaLabel={t('deltaVsOther')}
      />
    </div>
  );
}

type Tone = 'buy' | 'rent';

interface SideCardProps {
  tone: Tone;
  title: string;
  spendingLabel: string;
  spending: number;
  netWorthLabel: string;
  netWorth: number;
  emphasized: boolean;
  delta: number | null;
  deltaLabel: string;
}

const WRAPPER_BY_TONE: Record<Tone, string> = {
  buy: 'border-buy/30 bg-buy/[0.06]',
  rent: 'border-rent/30 bg-rent/[0.06]',
};

const RAIL_BY_TONE: Record<Tone, string> = {
  buy: 'bg-buy',
  rent: 'bg-rent',
};

const HEADING_BY_TONE: Record<Tone, string> = {
  buy: 'text-buy',
  rent: 'text-rent',
};

function SideCard({ tone, title, spendingLabel, spending, netWorthLabel, netWorth, emphasized, delta, deltaLabel }: SideCardProps) {
  return (
    <div
      className={cn(
        'relative rounded-lg border p-5 shadow-card',
        WRAPPER_BY_TONE[tone],
        emphasized && 'ring-1 ring-foreground/10',
      )}
    >
      <span aria-hidden className={cn('absolute inset-y-0 left-0 w-1 rounded-l-lg', RAIL_BY_TONE[tone])} />
      <div className="flex items-center justify-between">
        <h3 className={cn('text-sm font-semibold', HEADING_BY_TONE[tone])}>{title}</h3>
        {delta !== null ? (
          <span className="rounded-full bg-[color:var(--color-profit)]/10 px-2 py-0.5 text-xs font-medium text-[color:var(--color-profit)]">
            +{new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(delta)}{' '}
            {deltaLabel}
          </span>
        ) : null}
      </div>
      <div className="mt-4 space-y-3">
        <Metric label={spendingLabel} value={spending} bigger />
        <Metric label={netWorthLabel} value={netWorth} muted />
      </div>
    </div>
  );
}

function Metric({ label, value, bigger, muted }: { label: string; value: number; bigger?: boolean; muted?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          'font-mono tabular-nums',
          bigger ? 'text-2xl font-semibold' : 'text-lg',
          muted && 'text-muted-foreground',
        )}
      >
        {eur0.format(Math.round(value))}
      </p>
    </div>
  );
}
