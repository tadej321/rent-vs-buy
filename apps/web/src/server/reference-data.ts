import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { ReferenceDataService } from '@rent-vs-buy/services';
import type { ReferenceData } from '@rent-vs-buy/types';

// Server-only reference-data accessor.
//
// Reads the latest snapshot from the Firestore `reference-data` collection
// (written monthly by the `refreshReferenceData` Cloud Function) and caches
// it for one hour. The data is identical across municipalities — the slice
// per município lives inside the document — so a single cache entry serves
// every consumer.
//
// Layered cache:
//   L1: React `cache()` — dedupes calls within a single request.
//   L2: `unstable_cache` — persists across requests in the Next.js data cache,
//       revalidated every hour or on demand via `revalidateTag(CACHE_TAG)`.

export const REFERENCE_DATA_CACHE_TAG = 'reference-data';
export const DEFAULT_MUNICIPALITY_ID = 'ljubljana';

const ONE_HOUR_SECONDS = 60 * 60;

async function fetchSnapshot(): Promise<ReferenceData> {
  const service = new ReferenceDataService();
  return service.getLatest();
}

// Persist the snapshot across requests only in production. In development the
// persistent layer is skipped entirely so a re-ingested snapshot or a
// reference-data schema change is picked up on the next request — otherwise the
// Next.js data cache keeps serving a stale document across dev restarts.
const fetchLatestSnapshot =
  process.env.NODE_ENV === 'production'
    ? unstable_cache(fetchSnapshot, ['reference-data-snapshot'], {
        revalidate: ONE_HOUR_SECONDS,
        tags: [REFERENCE_DATA_CACHE_TAG],
      })
    : fetchSnapshot;

export const getReferenceData = cache(async (): Promise<ReferenceData> => {
  return fetchLatestSnapshot();
});
