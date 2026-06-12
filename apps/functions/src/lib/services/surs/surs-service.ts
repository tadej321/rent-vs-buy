import { z } from 'zod';
import { requestJson } from '../../core/http-client';
import { denseJsonStatSchema, pickLatestDense } from '../../utils/json-stat';

// Statistični urad RS — SiStat PX-Web JSON-STAT 2.0 over POST, no auth.
// API help: https://pxweb.stat.si/SiStat/sl/Home/Help
//
// This service models the SiStat protocol — how to talk to PX-Web — and exposes
// typed reads. It does not know what any particular series *means*; mapping
// table paths and dimension cuts to domain concepts (CPI, HPI, household
// consumption, …) lives in the per-concept adapters under `lib/application/ingestion/`.

const SISTAT_BASE = 'https://pxweb.stat.si/SiStatData/api/v1/sl/Data';

// PX-Web exposes one URL per table. Concept adapters reference these constants
// rather than hand-rolling paths so the SiStat surface stays in one place.
export const SURS_TABLES = {
  consumerPriceIndexMonthly: `${SISTAT_BASE}/0400608S.px`,
  housePriceIndexAnnual: `${SISTAT_BASE}/0419005S.px`,
  householdFinalConsumption: `${SISTAT_BASE}/0301941S.px`,
  // Population by občina+half-year+age; a stable table whose OBČINE dimension
  // we read for the canonical municipality codelist (codes + Slovenian names).
  populationByMunicipality: `${SISTAT_BASE}/05C4003S.px`,
} as const;

export type SursDimensionFilter = {
  code: string;
  values: ReadonlyArray<string>;
};

export type SursDimensionMember = {
  code: string;
  label: string;
};

type HttpClient = typeof requestJson;

// PX-Web metadata endpoint shape (GET on the table path). Each variable
// declares its codes (`values`) and human-readable labels (`valueTexts`),
// always parallel arrays.
const tableMetadataSchema = z.object({
  variables: z.array(
    z.object({
      code: z.string(),
      values: z.array(z.string()),
      valueTexts: z.array(z.string()),
    }),
  ),
});

export class SursService {
  constructor(private readonly http: HttpClient = requestJson) {}

  // Returns the most recent value of the series identified by the given
  // dimension cuts on the given table. Callers supply the filters their
  // table requires; the service returns the latest non-null dense value.
  async fetchLatestSeriesValue(
    tablePath: string,
    filters: ReadonlyArray<SursDimensionFilter>,
  ): Promise<number> {
    const body = {
      query: filters.map((f) => ({
        code: f.code,
        selection: { filter: 'item', values: [...f.values] },
      })),
      response: { format: 'json-stat2' },
    };
    const raw = await this.http(tablePath, { method: 'POST', body });
    const ds = denseJsonStatSchema.parse(raw);
    return pickLatestDense(ds);
  }

  // Returns the (code, label) pairs for one dimension of the given table.
  // Used to pull authoritative codelists (e.g. OBČINE) from any table that
  // declares the dimension — PX-Web exposes the same dimension metadata
  // regardless of which table you query.
  async fetchDimensionMembers(
    tablePath: string,
    dimensionCode: string,
  ): Promise<SursDimensionMember[]> {
    const raw = await this.http(tablePath, { method: 'GET' });
    const meta = tableMetadataSchema.parse(raw);
    const dim = meta.variables.find((v) => v.code === dimensionCode);
    if (!dim) {
      throw new Error(
        `SursService: dimension "${dimensionCode}" not present in table ${tablePath}`,
      );
    }
    if (dim.values.length !== dim.valueTexts.length) {
      throw new Error(
        `SursService: dimension "${dimensionCode}" returned mismatched values/valueTexts`,
      );
    }
    return dim.values.map((code, i) => ({ code, label: dim.valueTexts[i] }));
  }
}
