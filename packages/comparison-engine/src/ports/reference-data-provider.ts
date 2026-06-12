import type { ReferenceData } from '@rent-vs-buy/types';

// Outbound port — the engine asks for the composed reference-data document.
// Per-concept slices live as nested keys (mortgageRates, housePriceIndex, …);
// consumers pull from the slice that owns the field they need.
export interface ReferenceDataProvider {
  get(): Promise<ReferenceData>;
}
