import type { Mode } from './use-outlook-selection';

// Builds a deep-link into the full calculator with a municipality pre-applied on
// both the buy and rent sides (the map computes each entry with bm===rm===slug),
// and the results view matching the active map mode. Pure + locale-aware so it is
// unit-testable without React.
export function buildCompareHref(locale: string, slug: string, mode: Mode): string {
  const view = mode === 'wealth' ? 'wealth' : 'costs';
  const params = new URLSearchParams({ bm: slug, rm: slug, view });
  return `/${locale}/compare?${params.toString()}`;
}
