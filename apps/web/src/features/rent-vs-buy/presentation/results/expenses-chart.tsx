'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import type { ComparisonResult } from '@rent-vs-buy/types';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface ExpensesChartProps {
  result: ComparisonResult;
}

const BUY = '#4F46E5';
const RENT = '#0D9488';

const compact = new Intl.NumberFormat('sl-SI', {
  style: 'currency',
  currency: 'EUR',
  notation: 'compact',
  maximumFractionDigits: 1,
});
const eur0 = new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export function ExpensesChart({ result }: ExpensesChartProps) {
  const t = useTranslations('compare.results.chart');
  const data = useMemo(
    () => result.series.map((s) => ({ year: s.year, buy: s.buyCashflow, rent: s.rentCashflow })),
    [result.series],
  );

  // The break-even year is the yearly-basis crossover (first year buying costs
  // less than renting per year), computed once in the engine.
  const crossoverYear = result.breakEvenYear;

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-6">
      <div className="flex items-baseline justify-between">
        <h3 className="text-base font-semibold">{t('expenses.title')}</h3>
        <p className="text-xs text-muted-foreground">{t('expenses.subtitle')}</p>
      </div>
      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#64748B', fontSize: 12 }}
              tickFormatter={(v) => compact.format(v as number)}
              width={70}
            />
            {crossoverYear !== null ? (
              <ReferenceLine
                x={crossoverYear}
                stroke="#64748B"
                strokeDasharray="4 4"
                label={{
                  value: t('expenses.crossover', { year: crossoverYear }),
                  fill: '#64748B',
                  fontSize: 11,
                  position: 'top',
                }}
              />
            ) : null}
            <Tooltip
              cursor={{ stroke: '#0F172A', strokeOpacity: 0.1 }}
              contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12, padding: 8, fontFamily: 'var(--font-mono)' }}
              formatter={(value, name) => [eur0.format(Math.round(Number(value))), String(name)]}
              labelFormatter={(year) => t('expenses.tooltipYear', { year })}
            />
            <Legend align="left" verticalAlign="top" iconType="plainline" wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} formatter={(name) => (name === 'buy' ? t('expenses.buy') : t('expenses.rent'))} />
            <Line type="monotone" dataKey="buy" stroke={BUY} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="rent" stroke={RENT} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
