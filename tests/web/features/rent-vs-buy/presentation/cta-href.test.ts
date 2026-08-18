import { describe, it, expect } from 'vitest';
import { buildCompareHref } from '@/features/rent-vs-buy/presentation/explore/cta-href';

describe('buildCompareHref', () => {
  it('deep-links a municipality on both sides with the costs view', () => {
    expect(buildCompareHref('sl', 'ljubljana', 'exp')).toBe('/sl/compare?bm=ljubljana&rm=ljubljana&view=costs');
  });

  it('maps wealth mode to the wealth view and respects locale', () => {
    expect(buildCompareHref('en', 'maribor', 'wealth')).toBe('/en/compare?bm=maribor&rm=maribor&view=wealth');
  });
});
