import type { SIRegion } from '@rent-vs-buy/types';

// SI region buckets used by the calculator's appreciationRateByRegion model.
// 'ljubljana'  → City of Ljubljana only
// 'coast'      → Slovenian Riviera (Koper, Izola, Piran, Ankaran)
// 'rest'       → everything else
//
// Keep this map narrow — it covers the v1 NuszAdapter fixture.
// When the fixture grows, extend this map alongside it.
export const MUNICIPALITY_REGION: Record<string, SIRegion> = {
  ljubljana: 'ljubljana',
  maribor: 'rest',
  koper: 'coast',
  kranj: 'rest',
  celje: 'rest',
  velenje: 'rest',
  'novo-mesto': 'rest',
  'murska-sobota': 'rest',
  ptuj: 'rest',
  'slovenj-gradec': 'rest',
};

export function regionFor(municipalityId: string): SIRegion {
  const region = MUNICIPALITY_REGION[municipalityId];
  if (!region) {
    throw new Error(`region-map: unknown municipalityId "${municipalityId}"`);
  }
  return region;
}
