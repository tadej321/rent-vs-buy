'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

interface ComparisonLayoutProps {
  inputs: ReactNode;
  results: ReactNode;
}

// Two-column dashboard: inputs stacked vertically on the left, calculations on
// the right. On narrow screens the two stack (inputs first, then results).
export function ComparisonLayout({ inputs, results }: ComparisonLayoutProps) {
  const t = useTranslations('compare.sections');
  return (
    <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-8 px-4 py-6 lg:grid-cols-[minmax(360px,440px)_1fr] lg:items-start lg:px-8 lg:py-10">
      <section id="inputs" aria-label={t('inputs')}>
        {inputs}
      </section>
      <section aria-label={t('results')} className="lg:sticky lg:top-20 lg:self-start">
        {results}
      </section>
    </div>
  );
}
