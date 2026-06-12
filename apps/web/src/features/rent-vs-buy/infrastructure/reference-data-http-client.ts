import type { ReferenceDataProvider } from '@rent-vs-buy/comparison-engine';

// Web-side adapter that calls the Next.js Route Handler (/api/reference-data/*).
// Implements ReferenceDataProvider; concrete implementation deferred.
export interface ReferenceDataHttpClient extends ReferenceDataProvider {}
