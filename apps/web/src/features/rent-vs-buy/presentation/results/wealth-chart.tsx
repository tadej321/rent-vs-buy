'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import type { ComparisonResult } from '@rent-vs-buy/types';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useEur0, useEurCompact } from '../use-formatters';

interface WealthChartProps {
  result: ComparisonResult;
}

const BUY = '#4F46E5';
const RENT = '#0D9488';
const WEALTH = '#059669';

export function WealthChart({ result }: WealthChartProps) {
  const t = useTranslations('compare.results.chart');
  const eur0 = useEur0();
  const compact = useEurCompact();
  const data = useMemo(
    () => result.wealthSeries.map((s) => ({ year: s.year, buy: s.buyWealth, rent: s.rentWealth })),
    [result.wealthSeries],
  );
  const crossoverYear = result.wealthCrossoverYear;

  return (
    <div className="rounded-lg border border-border bg-gradient-to-b from-wealth-surface to-card p-4 shadow-card sm:p-6">
      <div className="flex items-baseline justify-between">
        <h3 className="text-base font-semibold">{t('wealth.title')}</h3>
        <p className="text-xs text-muted-foreground">{t('wealth.subtitle')}</p>
      </div>
      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="wealthBuyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={BUY} stopOpacity={0.18} />
                <stop offset="100%" stopColor={BUY} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="wealthRentFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={RENT} stopOpacity={0.16} />
                <stop offset="100%" stopColor={RENT} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="year"
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#64748B', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#64748B', fontSize: 12 }}
              tickFormatter={(v) => compact.format(v as number)}
              width={70}
            />
            <ReferenceLine y={0} stroke="#94A3B8" />
            {crossoverYear !== null ? (
              <ReferenceLine
                x={crossoverYear}
                stroke={WEALTH}
                strokeDasharray="4 4"
                label={{
                  value: t('wealth.crossover', { year: crossoverYear }),
                  fill: WEALTH,
                  fontSize: 11,
                  position: 'top',
                }}
              />
            ) : null}
            <Tooltip
              cursor={{ stroke: '#0F172A', strokeOpacity: 0.1 }}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid #E2E8F0',
                fontSize: 12,
                padding: 8,
                fontFamily: 'var(--font-mono)',
              }}
              formatter={(value, name) => [
                eur0.format(Math.round(Number(value))),
                name === 'buy' ? t('wealth.buy') : t('wealth.rent'),
              ]}
              labelFormatter={(year) => t('wealth.tooltipYear', { year })}
            />
            <Legend
              align="left"
              verticalAlign="top"
              iconType="plainline"
              wrapperStyle={{ fontSize: 12, paddingBottom: 8 }}
              formatter={(name) => (name === 'buy' ? t('wealth.buy') : t('wealth.rent'))}
            />
            <Area
              type="monotone"
              dataKey="rent"
              stroke={RENT}
              strokeWidth={2}
              fill="url(#wealthRentFill)"
              dot={false}
            />
            <Area
              type="monotone"
              dataKey="buy"
              stroke={BUY}
              strokeWidth={2}
              fill="url(#wealthBuyFill)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
