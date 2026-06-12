import { requestJson } from '../../core/http-client';
import { pickLatestSparse, sparseJsonStatSchema } from '../../utils/json-stat';

// Eurostat dissemination API speaks JSON-STAT 2.0 over GET, no auth.
// https://wikis.ec.europa.eu/display/EUROSTATHELP/API+-+JSON+and+unicode+web+services
//
// This service models the Eurostat protocol — URL construction + JSON-STAT
// parsing — and exposes typed reads. It does not know what any particular
// dataset *means*; mapping dataset codes and query params to domain concepts
// lives in the per-concept adapters under `lib/application/ingestion/`.

const EUROSTAT_BASE =
  'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data';

type HttpClient = typeof requestJson;

export class EurostatService {
  constructor(private readonly http: HttpClient = requestJson) {}

  // Returns the most recent value of the dataset slice identified by `params`.
  // Eurostat encodes the value array sparsely (object keyed by flat index);
  // `pickLatestSparse` walks the keys in descending flat-index order.
  async fetchLatestSeriesValue(
    datasetCode: string,
    params: Readonly<Record<string, string>>,
  ): Promise<number> {
    const query = new URLSearchParams(params).toString();
    const url = `${EUROSTAT_BASE}/${datasetCode}?${query}`;
    const raw = await this.http(url);
    const ds = sparseJsonStatSchema.parse(raw);
    return pickLatestSparse(ds);
  }
}
