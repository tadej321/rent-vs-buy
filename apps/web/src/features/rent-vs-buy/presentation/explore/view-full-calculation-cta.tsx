'use client';

import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { buildCompareHref } from './cta-href';
import type { Mode } from './use-outlook-selection';

interface ViewFullCalculationCtaProps {
  slug: string | null; // null ⇒ disabled (region selected, or nothing selected)
  mode: Mode;
}

// Enabled only for a data-backed municipality. Region selections and the empty
// state render a disabled control (the calculator is per-municipality).
export function ViewFullCalculationCta({ slug, mode }: ViewFullCalculationCtaProps) {
  const locale = useLocale();
  const t = useTranslations('home');
  const base =
    'inline-flex h-11 w-full items-center justify-center rounded-md px-6 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

  if (!slug) {
    return (
      <span aria-disabled="true" className={cn(base, 'cursor-not-allowed bg-primary/40 text-primary-foreground/70')}>
        {t('rail.cta')}
      </span>
    );
  }

  return (
    <a href={buildCompareHref(locale, slug, mode)} className={cn(base, 'bg-primary text-primary-foreground hover:bg-primary/90')}>
      {t('rail.cta')}
    </a>
  );
}
