import { requestJson } from '../../core/http-client';
import { denseJsonStatSchema, pickLatestDense } from '../../utils/json-stat';

// Bank of Slovenia (BSI) — PX-Web JSON-STAT 2.0 over POST, no auth.
// API root: https://px.bsi.si/api/v1/en/serije_ang/
// (Note: no `pxweb` segment in the API path even though the human portal lives
// under /pxweb/. The earlier apl.bsi.si host redirects to www.bsi.si.)
//
// This service models the BSI protocol — how to talk to PX-Web — and exposes
// typed reads. It does not know what any particular series *means*; mapping
// table paths and item codes to domain concepts (mortgage rates, deposit
// rates, ...) lives in the per-concept adapters under `lib/ingestion/`.

const BSI_BASE = 'https://px.bsi.si/api/v1/en/serije_ang/20_obrestne_mere';

// PX-Web exposes one URL per table. Concept adapters reference these constants
// rather than hand-rolling paths so the BSI surface stays in one place.
export const BSI_TABLES = {
  mfiHouseholdLoans: `${BSI_BASE}/20_OBR_MERE_MFI/I2_4_3AE.px`,
  interbankRates: `${BSI_BASE}/30_OBR_MERE_DEN_TRG/I2_2E.px`,
} as const;

const FREQUENCY_MONTHLY = '0';

type HttpClient = typeof requestJson;

export class BsiService {
  constructor(private readonly http: HttpClient = requestJson) {}

  // Returns the most recent monthly value of the given (table, items) series.
  // The PX-Web table determines the metric (rates, volumes, ...); the items
  // code selects the row within that table.
  async fetchLatestSeriesValue(tablePath: string, itemsCode: string): Promise<number> {
    const body = {
      query: [
        { code: 'Items', selection: { filter: 'item', values: [itemsCode] } },
        { code: 'Frequency', selection: { filter: 'item', values: [FREQUENCY_MONTHLY] } },
      ],
      response: { format: 'json-stat2' },
    };
    const raw = await this.http(tablePath, { method: 'POST', body });
    const ds = denseJsonStatSchema.parse(raw);
    return pickLatestDense(ds);
  }
}
