'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { OutlookEntry, RegionOutlookEntry } from '@/features/rent-vs-buy/application/compute-regional-outlook';
import { Badge } from '@/shared/ui/badge';
import { cn } from '@/shared/lib/cn';
import { useEur0 } from '../use-formatters';
import type { Mode } from './use-outlook-selection';

export interface RailSelection {
  kind: 'region' | 'muni';
  entry: OutlookEntry | RegionOutlookEntry;
  name: string;
  regionName?: string; // for the municipality breadcrumb
  pinned: boolean;
  muniCount?: number; // for region average note
}

interface OutlookRailProps {
  mode: Mode;
  horizonYears: number;
  selection: RailSelection | null;
  cta: ReactNode;
}

export function OutlookRail({ mode, horizonYears, selection, cta }: OutlookRailProps) {
  const t = useTranslations('home');
  const eur0 = useEur0();
  const isWealth = mode === 'wealth';

  return (
    <div className="flex flex-col gap-4">
      {/* breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 px-0.5 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <span className={cn(!selection && 'font-semibold text-foreground')}>{t('rail.breadcrumbRoot')}</span>
        {selection?.kind === 'region' && (
          <>
            <span className="opacity-50">›</span>
            <span className="font-semibold text-foreground">{selection.name}</span>
          </>
        )}
        {selection?.kind === 'muni' && (
          <>
            {selection.regionName && (
              <>
                <span className="opacity-50">›</span>
                <span>{selection.regionName}</span>
              </>
            )}
            <span className="opacity-50">›</span>
            <span className="font-semibold text-foreground">{selection.name}</span>
          </>
        )}
      </nav>

      {/* verdict card */}
      <section className={cn('relative overflow-hidden rounded-lg border border-border bg-card p-6 shadow-card')}>
        {isWealth && <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-wealth" />}

        {selection ? (
          <VerdictBody
            selection={selection}
            mode={mode}
            horizonYears={horizonYears}
            eur0={eur0}
            t={t}
          />
        ) : (
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{t('rail.emptyTitle')}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t('rail.emptyBody', { years: horizonYears })}
            </p>
          </div>
        )}
      </section>

      {/* side cards */}
      <SideCards selection={selection} mode={mode} horizonYears={horizonYears} eur0={eur0} t={t} />

      {cta}
    </div>
  );
}

type Translator = ReturnType<typeof useTranslations>;
type Formatter = ReturnType<typeof useEur0>;

function VerdictBody({
  selection,
  mode,
  horizonYears,
  eur0,
  t,
}: {
  selection: RailSelection;
  mode: Mode;
  horizonYears: number;
  eur0: Formatter;
  t: Translator;
}) {
  const isWealth = mode === 'wealth';
  const e = selection.entry;
  const buyVal = isWealth ? e.buyWealth : e.buyExp;
  const rentVal = isWealth ? e.rentWealth : e.rentExp;
  const winner = isWealth ? e.wealthWinner : e.expWinner;
  const buyWins = winner === 'buy';
  const margin = Math.abs(buyVal - rentVal);
  const marginFmt = eur0.format(Math.round(margin));
  const headlineKey = isWealth ? (buyWins ? 'rail.wealthBuy' : 'rail.wealthRent') : buyWins ? 'rail.expBuy' : 'rail.expRent';

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {selection.kind === 'region' ? t('rail.region') : t('rail.municipality')}
        </span>
        <span className="text-base font-bold tracking-tight">{selection.name}</span>
      </div>

      <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('rail.eyebrow', { years: horizonYears })}</p>

      <h2 className="mt-2 text-2xl font-semibold tracking-tight">
        {t.rich(headlineKey, {
          amount: () => <span className="font-mono tabular-nums">{marginFmt}</span>,
          years: horizonYears,
        })}
      </h2>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className={cn(
            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
            buyWins ? 'bg-buy/10 text-buy' : 'bg-rent/10 text-rent',
          )}
        >
          {buyWins ? t('legend.buyWins') : t('legend.rentWins')}
        </span>
        {isWealth ? (
          <Badge variant="profit">{t('rail.moreNetWorth', { amount: marginFmt })}</Badge>
        ) : (
          <Badge variant="accent">{t('rail.saves', { amount: marginFmt })}</Badge>
        )}
        <Badge variant="outline">{t('rail.horizon', { years: horizonYears })}</Badge>
        {selection.pinned && (
          <Badge variant="outline" className="gap-1">
            <LockIcon /> {t('rail.locked')}
          </Badge>
        )}
      </div>

      {selection.kind === 'region' && selection.muniCount != null && (
        <p className="mt-3 text-xs text-muted-foreground">
          {t('rail.regionAverage', { count: selection.muniCount })}
        </p>
      )}
    </div>
  );
}

function SideCards({
  selection,
  mode,
  horizonYears,
  eur0,
  t,
}: {
  selection: RailSelection | null;
  mode: Mode;
  horizonYears: number;
  eur0: Formatter;
  t: Translator;
}) {
  const isWealth = mode === 'wealth';
  const e = selection?.entry;
  const buyVal = e ? (isWealth ? e.buyWealth : e.buyExp) : null;
  const rentVal = e ? (isWealth ? e.rentWealth : e.rentExp) : null;
  const winner = e ? (isWealth ? e.wealthWinner : e.expWinner) : null;
  const caption = isWealth ? t('rail.capWealth', { years: horizonYears }) : t('rail.capExp', { years: horizonYears });

  return (
    <div className="grid grid-cols-2 gap-3">
      <SideCard
        tone="buy"
        title={t('rail.buying')}
        value={buyVal}
        caption={caption}
        win={winner === 'buy'}
        eur0={eur0}
      />
      <SideCard
        tone="rent"
        title={t('rail.renting')}
        value={rentVal}
        caption={caption}
        win={winner === 'rent'}
        eur0={eur0}
      />
    </div>
  );
}

function SideCard({
  tone,
  title,
  value,
  caption,
  win,
  eur0,
}: {
  tone: 'buy' | 'rent';
  title: string;
  value: number | null;
  caption: string;
  win: boolean;
  eur0: Formatter;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border p-4 shadow-card',
        tone === 'buy' ? 'border-buy/30 bg-buy/[0.06]' : 'border-rent/30 bg-rent/[0.06]',
        win && (tone === 'buy' ? 'ring-1 ring-buy' : 'ring-1 ring-rent'),
      )}
    >
      <span aria-hidden className={cn('absolute inset-y-0 left-0 w-1', tone === 'buy' ? 'bg-buy' : 'bg-rent')} />
      <h3 className={cn('text-sm font-semibold', tone === 'buy' ? 'text-buy' : 'text-rent')}>{title}</h3>
      <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">{value == null ? '—' : eur0.format(Math.round(value))}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{caption}</p>
    </div>
  );
}

function LockIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
