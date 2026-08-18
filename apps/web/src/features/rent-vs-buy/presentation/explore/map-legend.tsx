'use client';

import { useTranslations } from 'next-intl';
import type { Mode } from './use-outlook-selection';

interface MapLegendProps {
  mode: Mode;
  horizonYears: number;
}

export function MapLegend({ mode, horizonYears }: MapLegendProps) {
  const t = useTranslations('home');
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
      <span className="flex items-center gap-2">
        <span className="h-3.5 w-3.5 rounded border border-foreground/15" style={{ background: 'var(--color-buy)' }} />
        {t('legend.buyWins')}
      </span>
      <span className="flex items-center gap-2">
        <span className="h-3.5 w-3.5 rounded border border-foreground/15" style={{ background: 'var(--color-rent)' }} />
        {t('legend.rentWins')}
      </span>
      <span className="flex items-center gap-2">
        <span className="h-3.5 w-3.5 rounded border border-foreground/15 bg-muted" />
        {t('legend.noData')}
      </span>
      <span className="ml-auto">
        {mode === 'exp' ? t('legend.modeExp', { years: horizonYears }) : t('legend.modeWealth', { years: horizonYears })}
      </span>
    </div>
  );
}
