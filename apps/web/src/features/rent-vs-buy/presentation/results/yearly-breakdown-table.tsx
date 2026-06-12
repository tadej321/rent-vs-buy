'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type {
  ExtendedComparisonResult,
  YearlyDetail,
} from '@/features/rent-vs-buy/application/run-comparison';
import { AnimatedCollapse } from '@/shared/ui/animated-collapse';
import { Badge } from '@/shared/ui/badge';
import { cn } from '@/shared/lib/cn';

interface YearlyBreakdownTableProps {
  result: ExtendedComparisonResult;
}

const eur0 = new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fmt = (v: number) => eur0.format(Math.round(v));
const fmtZero = (v: number) => (Math.round(v) === 0 ? '—' : fmt(v));

export function YearlyBreakdownTable({ result }: YearlyBreakdownTableProps) {
  const t = useTranslations('compare.results.table');
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set());

  const toggle = (year: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary/40">
            <tr className="text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-3 py-3 text-left font-medium">{t('year')}</th>
              <th className="px-3 py-3 text-right font-medium text-buy">{t('buyExpense')}</th>
              <th className="px-3 py-3 text-right font-medium text-rent">{t('rentExpense')}</th>
              <th className="px-3 py-3 text-right font-medium text-buy">{t('buyInvest')}</th>
              <th className="px-3 py-3 text-right font-medium text-rent">{t('rentInvest')}</th>
              <th className="px-3 py-3 text-right font-medium">{t('difference')}</th>
              <th className="w-8 px-2 py-3" aria-hidden />
            </tr>
          </thead>
          <tbody>
            {result.yearlyDetail.map((row, idx) => (
              <YearRow
                key={row.year}
                row={row}
                striped={idx % 2 === 1}
                isBreakEven={row.year === result.breakEvenYear}
                open={open.has(row.year)}
                onToggle={() => toggle(row.year)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function YearRow({
  row,
  striped,
  isBreakEven,
  open,
  onToggle,
}: {
  row: YearlyDetail;
  striped: boolean;
  isBreakEven: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations('compare.results.table');
  // Annual cost gap: positive when buying costs less than renting this year.
  // The break-even badge marks the first year this turns positive.
  const delta = row.rent.expenseTotal - row.buy.expenseTotal;
  const favorBuy = Math.round(delta) > 0;
  const favorRent = Math.round(delta) < 0;

  return (
    <>
      <tr
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className={cn(
          'cursor-pointer border-t border-border font-mono tabular-nums transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
          striped && 'bg-secondary/20',
          open && 'bg-secondary/40',
        )}
      >
        <td className={cn('px-3 py-2', isBreakEven ? 'font-semibold text-accent' : 'text-foreground')}>
          <span className="inline-flex items-center gap-2">
            {row.year}
            {isBreakEven && (
              <Badge variant="accent" className="px-2 py-0 font-sans text-[0.65rem]">
                {t('breakEven')}
              </Badge>
            )}
          </span>
        </td>
        <td className="px-3 py-2 text-right text-buy">{fmt(row.buy.expenseTotal)}</td>
        <td className="px-3 py-2 text-right text-rent">{fmt(row.rent.expenseTotal)}</td>
        <td className="px-3 py-2 text-right text-buy">{fmtZero(row.buy.investmentContribution)}</td>
        <td className="px-3 py-2 text-right text-rent">{fmtZero(row.rent.investmentContribution)}</td>
        <td
          className={cn(
            'px-3 py-2 text-right font-semibold',
            favorBuy && 'text-buy',
            favorRent && 'text-rent',
            !favorBuy && !favorRent && 'text-muted-foreground',
          )}
        >
          {favorBuy || favorRent ? fmt(Math.abs(delta)) : '—'}
        </td>
        <td className="px-2 py-2 text-right text-muted-foreground">
          <ChevronDown className={cn('inline h-4 w-4 transition-transform', open && 'rotate-180')} />
        </td>
      </tr>
      <tr>
        <td colSpan={7} className="p-0">
          <AnimatedCollapse open={open}>
            <YearDetailPanel row={row} />
          </AnimatedCollapse>
        </td>
      </tr>
    </>
  );
}

function YearDetailPanel({ row }: { row: YearlyDetail }) {
  const t = useTranslations('compare.results.table');
  const tt = useTranslations('compare.results.totals');
  const tb = useTranslations('compare.results.breakdowns.buy');
  const tr = useTranslations('compare.results.breakdowns.rent');

  // The verdict here is cumulative — through year N, which side has cost less in
  // total. This can lag the per-year break-even badge: buying often turns
  // cheaper yearly well before its upfront costs are recouped in total.
  const cumulativeDelta = row.rent.cumulativeExpense - row.buy.cumulativeExpense;
  const favorBuy = Math.round(cumulativeDelta) > 0;
  const favorRent = Math.round(cumulativeDelta) < 0;

  return (
    <div className="border-t border-border bg-secondary/10 px-4 py-4 font-sans">
      <div className="grid gap-4 md:grid-cols-2">
        <SidePanel tone="buy" title={tt('buy.title')}>
          <Group label={t('expenses')}>
            <Line tone="buy" label={tb('mortgage')} value={row.buy.mortgage} />
            <Line tone="buy" label={tb('recurring')} value={row.buy.recurring} />
            <Line tone="buy" label={tb('statutory')} value={row.buy.statutory} />
            <Line tone="buy" label={t('subtotal')} value={row.buy.expenseTotal} emphasis />
          </Group>
          <Group label={t('investment')}>
            <Line tone="buy" label={t('contribution')} value={row.buy.investmentContribution} muteZero />
          </Group>
        </SidePanel>

        <SidePanel tone="rent" title={tt('rent.title')}>
          <Group label={t('expenses')}>
            <Line tone="rent" label={tr('rent')} value={row.rent.rent} />
            <Line tone="rent" label={tr('recurring')} value={row.rent.recurring} />
            <Line tone="rent" label={tr('churn')} value={row.rent.churn} muteZero />
            <Line tone="rent" label={t('subtotal')} value={row.rent.expenseTotal} emphasis />
          </Group>
          <Group label={t('investment')}>
            <Line tone="rent" label={t('contribution')} value={row.rent.investmentContribution} muteZero />
          </Group>
        </SidePanel>
      </div>

      <div className="mt-4 rounded-md border border-border bg-card p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t('through', { year: row.year })}
        </p>
        <div className="grid gap-x-6 sm:grid-cols-2">
          <div>
            <Line tone="buy" label={t('spentSoFar')} value={row.buy.cumulativeExpense} />
            <Line tone="buy" label={t('investedSoFar')} value={row.buy.portfolioValue} muteZero />
            <Line tone="buy" label={t('netWorth')} value={row.buy.wealth} muted />
          </div>
          <div>
            <Line tone="rent" label={t('spentSoFar')} value={row.rent.cumulativeExpense} />
            <Line tone="rent" label={t('investedSoFar')} value={row.rent.portfolioValue} muteZero />
            <Line tone="rent" label={t('netWorth')} value={row.rent.wealth} muted />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between border-t border-border pt-2">
          <span className="text-sm font-medium text-foreground">
            {favorBuy ? t('favorsBuy') : favorRent ? t('favorsRent') : t('tied')}
          </span>
          <span
            className={cn(
              'font-mono text-sm font-semibold tabular-nums',
              favorBuy && 'text-buy',
              favorRent && 'text-rent',
              !favorBuy && !favorRent && 'text-muted-foreground',
            )}
          >
            {favorBuy || favorRent ? fmt(Math.abs(cumulativeDelta)) : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}

const PANEL_BY_TONE = {
  buy: 'relative border-buy/30 bg-buy/[0.04] before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-l-md before:bg-buy',
  rent: 'relative border-rent/30 bg-rent/[0.04] before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-l-md before:bg-rent',
} as const;

function SidePanel({
  tone,
  title,
  children,
}: {
  tone: 'buy' | 'rent';
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('rounded-md border px-4 py-3', PANEL_BY_TONE[tone])}>
      <h4 className={cn('mb-2 text-sm font-semibold', tone === 'buy' ? 'text-buy' : 'text-rent')}>{title}</h4>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function Line({
  tone,
  label,
  value,
  emphasis,
  muteZero,
  muted,
}: {
  tone: 'buy' | 'rent';
  label: string;
  value: number;
  emphasis?: boolean;
  muteZero?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-3 py-0.5 text-sm',
        emphasis && 'mt-1 border-t border-border pt-1.5 font-semibold',
      )}
    >
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          'font-mono tabular-nums',
          muted ? 'text-muted-foreground' : tone === 'buy' ? 'text-buy' : 'text-rent',
        )}
      >
        {muteZero ? fmtZero(value) : fmt(value)}
      </span>
    </div>
  );
}
