import { logger } from 'firebase-functions';
import {
  parsePropertyPricesRentsIngestion,
  type PropertyPricesRentsIngestion,
} from '@rent-vs-buy/types';
import { HttpRequestError } from '../../core/http-client';
import { IngestionAdapter } from './ingestion-adapter';
import { GursService } from '../../services/gurs/gurs-service';
import {
  LeaseDealKind,
  LeaseSpaceKind,
  MARKET_TRZNOST,
  PurchaseDealKind,
  PurchasePropertyKind,
} from '../../services/gurs/gurs-codelist';
import type { GursLeaseRow, GursPurchaseRow } from '../../services/gurs/gurs-csv';

// Per-municipality property-sale and rent medians, year-over-year CAGR, and
// property appreciation — derived by aggregating GURS ETN transaction rows
// pulled live from the JGP public REST API.
//
// Two horizons inside one aggregation pass:
//   - Current-market medians (per-municipality + national) come from rows
//     whose contract date falls within the trailing 12 months ending at
//     asOfDate. Used by the UI to display "the current average".
//   - CAGR / appreciation use whatever yearly data we have. With the current
//     2-year fetch this is year-over-year only; longer history requires an
//     annual-mode refresh (out of scope this rewrite).
//
// Memory model: never hold `GursPurchaseRow[]` / `GursLeaseRow[]` for more
// than one year at a time. Each yearly fetch's rows are accumulated into
// running buckets and then released for GC. Critical on Cloud Functions Gen2
// 256 MB instances.

// --- Type seams the orchestrator wires up --------------------------------

// Uppercase Slovenian občina name → calculator slug. Built in the
// orchestrator from MunicipalitiesAdapter output (canonical SURS names
// normalised the same way as ETN names). Rows whose name is absent from the
// map are tracked separately; finalise() throws if too many distinct names
// go unmatched (silent dropping hides data corruption).
export type MunicipalityNameMap = Readonly<Record<string, string>>;
export type MunicipalityNameMapProvider = () => Promise<MunicipalityNameMap>;

// --- Constants -----------------------------------------------------------

const CURRENT_MARKET_WINDOW_MONTHS = 12;
const UNMATCHED_NAME_THRESHOLD = 5;

const PURCHASE_KIND_TO_SALE_TYPE: Record<string, 'apartment' | 'house'> = {
  [PurchasePropertyKind.House]: 'house',
  [PurchasePropertyKind.Apartment]: 'apartment',
};

const LEASE_KIND_TO_RENT_TYPE: Record<string, 'apartment' | 'house' | 'room'> = {
  [LeaseSpaceKind.House]: 'house',
  [LeaseSpaceKind.Apartment]: 'apartment',
  [LeaseSpaceKind.Room]: 'room',
};

// --- Adapter -------------------------------------------------------------

export class PropertyPricesRentsAdapter extends IngestionAdapter<PropertyPricesRentsIngestion> {
  override readonly sourceId = 'GURS_ETN.JGP';
  override readonly description =
    'GURS real-estate transaction and lease register (ETN) via JGP public API — per-municipality medians, rent CAGR, price appreciation';

  constructor(
    private readonly gurs: GursService,
    private readonly municipalityNameMap: MunicipalityNameMapProvider,
    // Snapshot date for the 12-month window. Defaults to a fresh "now" per
    // fetch; injected by tests for determinism.
    private readonly now: () => Date = () => new Date(),
  ) {
    super();
  }

  private cached: Promise<PropertyPricesRentsIngestion[]> | undefined;

  async fetch(): Promise<PropertyPricesRentsIngestion[]> {
    if (!this.cached) {
      this.cached = this.runFetch();
    }
    return this.cached;
  }

  validate(raw: unknown): PropertyPricesRentsIngestion {
    return parsePropertyPricesRentsIngestion(raw);
  }

  private async runFetch(): Promise<PropertyPricesRentsIngestion[]> {
    const asOf = this.now();
    const asOfIso = isoDate(asOf);
    const windowStartIso = isoDate(subtractMonths(asOf, CURRENT_MARKET_WINDOW_MONTHS));
    const map = await this.municipalityNameMap();
    const state: AccumulatorState = { buckets: newBuckets(), unmatchedNames: new Set() };

    const years = await this.chooseYears(asOf);
    if (years.length === 0) {
      throw new Error('PropertyPricesRentsAdapter: no ETN years available from JGP');
    }
    const options: AccumulateOptions = { map, asOfIso, windowStartIso };
    for (const year of years) {
      await this.ingestYear(state, year, options);
    }

    return [this.validate(finalise(state))];
  }

  // Decide which years to fetch. Default: [currentYear, currentYear-1]. If
  // the current-year file 404s (early January publication lag), drop it and
  // continue with [currentYear-1] alone. Single-year operation produces
  // valid medians; CAGR just loses its second data point.
  private async chooseYears(asOf: Date): Promise<number[]> {
    const cy = asOf.getUTCFullYear();
    return [cy, cy - 1];
  }

  private async ingestYear(
    state: AccumulatorState,
    year: number,
    options: AccumulateOptions,
  ): Promise<void> {
    const [purchases, leases] = await Promise.allSettled([
      this.gurs.fetchPurchases(year),
      this.gurs.fetchLeases(year),
    ]);
    handleYearResult('purchases', year, purchases, (rows) =>
      accumulatePurchases(state, rows, options),
    );
    handleYearResult('leases', year, leases, (rows) =>
      accumulateLeases(state, rows, options),
    );
  }
}

function handleYearResult<T>(
  side: 'purchases' | 'leases',
  year: number,
  result: PromiseSettledResult<{ rows: T[] }>,
  consume: (rows: T[]) => void,
): void {
  if (result.status === 'fulfilled') {
    consume(result.value.rows);
    return;
  }
  if (isMissingYear(result.reason)) {
    logger.warn(`PropertyPricesRentsAdapter: ETN ${side} ${year} not yet published — skipping`);
    return;
  }
  throw result.reason;
}

function isMissingYear(err: unknown): boolean {
  return err instanceof HttpRequestError && (err.status === 404 || err.status === 500);
}

// --- Buckets and accumulation -------------------------------------------

type SaleType = 'apartment' | 'house';
type RentType = 'apartment' | 'house' | 'studio' | 'room';

type AggregationBuckets = {
  salesByMunicipalityAndType: Map<string, Map<SaleType, number[]>>;
  salesByMunicipalityAndYear: Map<string, Map<number, number[]>>;
  leasesByMunicipalityAndType: Map<string, Map<RentType, number[]>>;
  leasesByMunicipalityAndYear: Map<string, Map<number, number[]>>;
  nationalApartmentPricesPerM2: number[];
  nationalHousePricesPerM2: number[];
};

type AccumulatorState = {
  buckets: AggregationBuckets;
  unmatchedNames: Set<string>;
};

type AccumulateOptions = {
  map: MunicipalityNameMap;
  asOfIso: string;
  windowStartIso: string;
};

function newBuckets(): AggregationBuckets {
  return {
    salesByMunicipalityAndType: new Map(),
    salesByMunicipalityAndYear: new Map(),
    leasesByMunicipalityAndType: new Map(),
    leasesByMunicipalityAndYear: new Map(),
    nationalApartmentPricesPerM2: [],
    nationalHousePricesPerM2: [],
  };
}

// Exported for tests.
export function accumulatePurchases(
  state: AccumulatorState,
  rows: ReadonlyArray<GursPurchaseRow>,
  options: AccumulateOptions,
): void {
  const { map, asOfIso, windowStartIso } = options;
  const counters = {
    total: 0,
    droppedNonMarket: 0,
    droppedNonOpenMarket: 0,
    droppedNonResidentialKind: 0,
    droppedNoObcina: 0,
    droppedBadAreaPrice: 0,
    droppedUnknownSlug: 0,
    droppedOutOfWindow: 0,
    kept: 0,
  };
  for (const row of rows) {
    counters.total += 1;
    if (row.trznostCode === undefined || !MARKET_TRZNOST.includes(row.trznostCode)) {
      counters.droppedNonMarket += 1;
      continue;
    }
    if (row.dealKindCode !== PurchaseDealKind.OpenMarket) { counters.droppedNonOpenMarket += 1; continue; }
    if (row.propertyKindCode === undefined) { counters.droppedNonResidentialKind += 1; continue; }
    const saleType = PURCHASE_KIND_TO_SALE_TYPE[row.propertyKindCode];
    if (!saleType) { counters.droppedNonResidentialKind += 1; continue; }
    if (row.obcinaName === undefined) { counters.droppedNoObcina += 1; continue; }
    if (row.areaM2 === undefined || row.areaM2 <= 0) { counters.droppedBadAreaPrice += 1; continue; }
    if (row.contractPriceEur === undefined || row.contractPriceEur <= 0) { counters.droppedBadAreaPrice += 1; continue; }

    const slug = map[normalizeObcinaName(row.obcinaName)];
    if (!slug) {
      counters.droppedUnknownSlug += 1;
      state.unmatchedNames.add(row.obcinaName);
      continue;
    }
    const pricePerM2 = row.contractPriceEur / row.areaM2;
    const inWindow =
      row.contractDate !== undefined &&
      row.contractDate >= windowStartIso &&
      row.contractDate <= asOfIso;

    if (inWindow) {
      counters.kept += 1;
      const typeMap = getOrInit(state.buckets.salesByMunicipalityAndType, slug, () => new Map<SaleType, number[]>());
      const arr = typeMap.get(saleType) ?? [];
      arr.push(pricePerM2);
      typeMap.set(saleType, arr);
      if (saleType === 'apartment') state.buckets.nationalApartmentPricesPerM2.push(pricePerM2);
      if (saleType === 'house') state.buckets.nationalHousePricesPerM2.push(pricePerM2);
    } else {
      counters.droppedOutOfWindow += 1;
    }
    if (row.year !== undefined) {
      const yearMap = getOrInit(state.buckets.salesByMunicipalityAndYear, slug, () => new Map<number, number[]>());
      const yearArr = yearMap.get(row.year) ?? [];
      yearArr.push(pricePerM2);
      yearMap.set(row.year, yearArr);
    }
  }
  logger.info(
    `PropertyPricesRentsAdapter.accumulatePurchases counters: ${JSON.stringify(counters)} (window ${windowStartIso}..${asOfIso})`,
  );
}

// Exported for tests.
export function accumulateLeases(
  state: AccumulatorState,
  rows: ReadonlyArray<GursLeaseRow>,
  options: AccumulateOptions,
): void {
  const { map, asOfIso, windowStartIso } = options;
  for (const row of rows) {
    if (row.trznostCode === undefined || !MARKET_TRZNOST.includes(row.trznostCode)) continue;
    if (row.dealKindCode !== LeaseDealKind.OpenMarket) continue;
    if (row.spaceKindCode === undefined) continue;
    const rentType = LEASE_KIND_TO_RENT_TYPE[row.spaceKindCode];
    if (!rentType) continue;
    if (row.obcinaName === undefined) continue;
    if (row.areaM2 === undefined || row.areaM2 <= 0) continue;
    if (row.monthlyRentEur === undefined || row.monthlyRentEur <= 0) continue;

    const slug = map[normalizeObcinaName(row.obcinaName)];
    if (!slug) {
      state.unmatchedNames.add(row.obcinaName);
      continue;
    }
    const rentPerM2 = row.monthlyRentEur / row.areaM2;
    const inWindow =
      row.contractStartDate !== undefined &&
      row.contractStartDate >= windowStartIso &&
      row.contractStartDate <= asOfIso;

    if (inWindow) {
      const typeMap = getOrInit(state.buckets.leasesByMunicipalityAndType, slug, () => new Map<RentType, number[]>());
      const arr = typeMap.get(rentType) ?? [];
      arr.push(rentPerM2);
      typeMap.set(rentType, arr);
    }
    if (row.year !== undefined) {
      const yearMap = getOrInit(state.buckets.leasesByMunicipalityAndYear, slug, () => new Map<number, number[]>());
      const yearArr = yearMap.get(row.year) ?? [];
      yearArr.push(rentPerM2);
      yearMap.set(row.year, yearArr);
    }
  }
}

// Exported for tests.
export function finalise(state: AccumulatorState): PropertyPricesRentsIngestion {
  if (state.unmatchedNames.size > UNMATCHED_NAME_THRESHOLD) {
    const sample = [...state.unmatchedNames].slice(0, 10).join(', ');
    throw new Error(
      `PropertyPricesRentsAdapter: ${state.unmatchedNames.size} OBCINA names did not match the municipality slug map (sample: ${sample})`,
    );
  }

  const salePricesPerM2: PropertyPricesRentsIngestion['medianSalePriceEuroPerSquareMeter'] = {
    apartment: {},
    house: {},
  };
  for (const [slug, typeMap] of state.buckets.salesByMunicipalityAndType) {
    for (const [type, values] of typeMap) {
      const m = median(values);
      if (m !== undefined) salePricesPerM2[type][slug] = m;
    }
  }

  const rentsPerM2: PropertyPricesRentsIngestion['medianRentEuroPerSquareMeter'] = {
    apartment: {},
    house: {},
    studio: {},
    room: {},
  };
  for (const [slug, typeMap] of state.buckets.leasesByMunicipalityAndType) {
    for (const [type, values] of typeMap) {
      const m = median(values);
      if (m !== undefined) rentsPerM2[type][slug] = m;
    }
  }

  const propertyAppreciationAnnualPercent: Record<string, number> = {};
  for (const [slug, byYear] of state.buckets.salesByMunicipalityAndYear) {
    const cagr = computeCagr(byYear);
    if (cagr !== undefined) propertyAppreciationAnnualPercent[slug] = cagr;
  }

  const rentCompoundAnnualGrowthRate5YearPercent: Record<string, number> = {};
  for (const [slug, byYear] of state.buckets.leasesByMunicipalityAndYear) {
    const cagr = computeCagr(byYear);
    if (cagr !== undefined) rentCompoundAnnualGrowthRate5YearPercent[slug] = cagr;
  }

  return {
    medianSalePriceEuroPerSquareMeter: salePricesPerM2,
    medianRentEuroPerSquareMeter: rentsPerM2,
    rentCompoundAnnualGrowthRate5YearPercent,
    propertyAppreciationAnnualPercent,
    nationalMedianPricePerM2Apartment: median(state.buckets.nationalApartmentPricesPerM2) ?? 0,
    nationalMedianPricePerM2House: median(state.buckets.nationalHousePricesPerM2) ?? 0,
  };
}

// --- Helpers -------------------------------------------------------------

export function normalizeObcinaName(raw: string): string {
  // ETN OBCINA is uppercase Slovenian with no bilingual suffixes. SURS labels
  // are mixed case with bilingual variants (e.g. "Koper/Capodistria"). The
  // orchestrator-side builder applies the same normalisation. NFC handles
  // composed/decomposed accents; collapse " - " ↔ "-" so the few občina
  // names with hyphens line up.
  return raw
    .normalize('NFC')
    .toUpperCase()
    .replace(/\s*-\s*/g, '-')
    .trim();
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function subtractMonths(d: Date, months: number): Date {
  const out = new Date(d.getTime());
  out.setUTCMonth(out.getUTCMonth() - months);
  return out;
}

function getOrInit<K, V>(map: Map<K, V>, key: K, factory: () => V): V {
  const existing = map.get(key);
  if (existing !== undefined) return existing;
  const created = factory();
  map.set(key, created);
  return created;
}

function median(values: ReadonlyArray<number>): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function computeCagr(byYear: Map<number, number[]>): number | undefined {
  const years = [...byYear.keys()].sort((a, b) => a - b);
  if (years.length < 2) return undefined;
  const first = median(byYear.get(years[0])!);
  const last = median(byYear.get(years[years.length - 1])!);
  if (first === undefined || last === undefined || first <= 0) return undefined;
  const span = years[years.length - 1] - years[0];
  if (span <= 0) return undefined;
  return (Math.pow(last / first, 1 / span) - 1) * 100;
}
