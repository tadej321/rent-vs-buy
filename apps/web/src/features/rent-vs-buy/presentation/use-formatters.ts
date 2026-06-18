'use client';

import { useMemo } from 'react';
import { useLocale } from 'next-intl';

// Currency/number formatters bound to the ACTIVE locale. Result components must
// not hardcode 'sl-SI' — that renders Slovenian grouping ("1.234 €") even in the
// /en locale. Passing the next-intl locale to Intl.NumberFormat yields the right
// convention per locale ("€1,234" for en, "1.234 €" for sl).
export function useEur0(): Intl.NumberFormat {
  const locale = useLocale();
  return useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'EUR',
        // Cap displayed decimals at 2; keep whole amounts clean (currency style
        // defaults the minimum to 2, so set it to 0 explicitly to avoid "€240,000.00").
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }),
    [locale],
  );
}

export function useEurCompact(): Intl.NumberFormat {
  const locale = useLocale();
  return useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'EUR',
        notation: 'compact',
        maximumFractionDigits: 1,
      }),
    [locale],
  );
}

// Rounded-EUR helpers used by tables/breakdowns; fmtZero renders an em dash for
// values that round to zero.
export function useEurHelpers() {
  const eur0 = useEur0();
  return useMemo(() => {
    const fmt = (v: number) => eur0.format(Math.round(v));
    const fmtZero = (v: number) => (Math.round(v) === 0 ? '—' : fmt(v));
    return { eur0, fmt, fmtZero };
  }, [eur0]);
}
