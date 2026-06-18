'use client';

import { useTranslations } from 'next-intl';
import type { ComparisonResult } from '@rent-vs-buy/types';
import { cn } from '@/shared/lib/cn';
import { useEur0 } from '../use-formatters';
import type { ResultsFrame } from './results-frame';

interface TotalsCardsProps {
  result: ComparisonResult;
  horizonYears: number;
  frame: ResultsFrame;
}

export function TotalsCards({ result, horizonYears, frame }: TotalsCardsProps) {
  const t = useTranslations('compare.results.totals');
  const isWealth = frame === 'wealth';
  const buySpent = result.buyTerminalWealth.cumulativeCashflowPaid;
  const rentSpent = result.rentTerminalWealth.cumulativeCashflowPaid;
  const buyNet = result.buyTerminalWealth.total;
  const rentNet = result.rentTerminalWealth.total;
  const buyWins = isWealth ? buyNet >= rentNet : buySpent <= rentSpent;
  const delta = isWealth ? Math.abs(buyNet - rentNet) : Math.abs(buySpent - rentSpent);
  const spendingLabel = t('cashflowOverN', { years: horizonYears });
  const netWorthLabel = t('netWorthAtN', { years: horizonYears });
  const deltaLabel = isWealth ? t('deltaWealth') : t('deltaVsOther');

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SideCard
        tone="buy"
        title={t('buy.title')}
        primaryLabel={isWealth ? netWorthLabel : spendingLabel}
        primaryValue={isWealth ? buyNet : buySpent}
        secondaryLabel={isWealth ? spendingLabel : netWorthLabel}
        secondaryValue={isWealth ? buySpent : buyNet}
        emphasized={buyWins}
        delta={buyWins ? delta : null}
        deltaLabel={deltaLabel}
      />
      <SideCard
        tone="rent"
        title={t('rent.title')}
        primaryLabel={isWealth ? netWorthLabel : spendingLabel}
        primaryValue={isWealth ? rentNet : rentSpent}
        secondaryLabel={isWealth ? spendingLabel : netWorthLabel}
        secondaryValue={isWealth ? rentSpent : rentNet}
        emphasized={!buyWins}
        delta={!buyWins ? delta : null}
        deltaLabel={deltaLabel}
      />
    </div>
  );
}

type Tone = 'buy' | 'rent';

interface SideCardProps {
  tone: Tone;
  title: string;
  primaryLabel: string;
  primaryValue: number;
  secondaryLabel: string;
  secondaryValue: number;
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

function SideCard({
  tone,
  title,
  primaryLabel,
  primaryValue,
  secondaryLabel,
  secondaryValue,
  emphasized,
  delta,
  deltaLabel,
}: SideCardProps) {
  const eur0 = useEur0();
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
            +{eur0.format(delta)}{' '}
            {deltaLabel}
          </span>
        ) : null}
      </div>
      <div className="mt-4 space-y-3">
        <Metric label={primaryLabel} value={primaryValue} bigger />
        <Metric label={secondaryLabel} value={secondaryValue} muted />
      </div>
    </div>
  );
}

function Metric({ label, value, bigger, muted }: { label: string; value: number; bigger?: boolean; muted?: boolean }) {
  const eur0 = useEur0();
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
