import { parse as parseCsvSync } from 'csv-parse/sync';

// Pure parsers for GURS ETN CSV-DO2 files distributed inside JGP ZIP
// downloads. No I/O — each function takes a CSV string, returns typed rows.
//
// CSV-DO2 conventions verified from real 2024 ZIPs (May 2026):
//   - comma delimiter, double-quote escaping for fields containing commas
//   - decimal separator: dot
//   - date format: DD.MM.YYYY (e.g. 19.11.2024)
//   - empty fields ⇒ empty string (we coerce to undefined for optionals)
//
// The codelist (etn-Šifranti) ships with each ZIP — we parse it into a
// per-sifrant map so the service can validate that codes we depend on
// still carry the labels we expect (gurs-codelist.validateAgainstSifrant).

// --- row types ------------------------------------------------------------

// Real ETN data is messy: classification fields (TRZNOST_POSLA, deal-kind,
// property-kind, sometimes even OBCINA) are blank in a non-trivial subset
// of rows where the upstream processing hasn't completed yet. We treat all
// such fields as optional in the parser and let the adapter's filters drop
// rows that lack enough information. Only ID_POSLA stays required because
// it's the join key.

export type GursPurchasePosli = {
  idPosla: string;
  contractDate: string | undefined; // ISO YYYY-MM-DD (DATUM_SKLENITVE_POGODBE)
  contractPriceEur: number | undefined; // POGODBENA_CENA_ODSKODNINA (deal-level)
  trznostCode: string | undefined; // TRZNOST_POSLA
  dealKindCode: string | undefined; // VRSTA_KUPOPRODAJNEGA_POSLA
  year: number | undefined; // LETO
};

export type GursPurchaseDelistavb = {
  idPosla: string;
  obcinaName: string | undefined; // OBCINA (uppercase Slovenian občina name)
  propertyKindCode: string | undefined; // VRSTA_DELA_STAVBE
  yearBuilt: number | undefined; // LETO_IZGRADNJE_DELA_STAVBE
  areaM2: number | undefined; // UPORABNA_POVRSINA, falling back to POVRSINA_DELA_STAVBE
  contractPriceEur: number | undefined; // POGODBENA_CENA_DELA_STAVBE
};

export type GursLeasePosli = {
  idPosla: string;
  contractStartDate: string | undefined; // ISO YYYY-MM-DD (DATUM_ZACETKA_NAJEMA)
  monthlyRentEur: number | undefined; // POGODBENA_NAJEMNINA (deal-level)
  trznostCode: string | undefined;
  dealKindCode: string | undefined; // VRSTA_NAJEMNEGA_POSLA
  year: number | undefined;
};

export type GursLeaseDelistavb = {
  idPosla: string;
  obcinaName: string | undefined;
  spaceKindCode: string | undefined; // VRSTA_ODDANIH_PROSTOROV
  areaM2: number | undefined; // UPORABNA_POVRSINA_ODDANIH_PROSTOROV, falling back to POVRSINA_ODDANIH_PROSTOROV
  monthlyRentEur: number | undefined; // POGODBENA_NAJEMNINA_POSAMEZNIH_ODDANIH_PROSTOROV
};

// Joined (per-building-part) row produced by the service after inner-joining
// DELISTAVB with POSLI on ID_POSLA. These are the rows the adapter consumes.

export type GursPurchaseRow = GursPurchaseDelistavb & {
  contractDate: string | undefined;
  trznostCode: string | undefined;
  dealKindCode: string | undefined;
  year: number | undefined;
};

export type GursLeaseRow = GursLeaseDelistavb & {
  contractStartDate: string | undefined;
  trznostCode: string | undefined;
  dealKindCode: string | undefined;
  year: number | undefined;
};

// Sifrant parsed from ETN_*_sifranti_*.csv. Keyed by the Slovenian sifrant
// name (e.g. "Vrsta dela stavbe", "Tržnost posla"). Inner record maps the
// numeric code (as string) to its human-readable label.

export type GursSifrant = Record<string, Record<string, string>>;

// --- parsers --------------------------------------------------------------

export function parsePurchasePosli(csv: string): GursPurchasePosli[] {
  return parseRecords(csv).map((r) => ({
    idPosla: requireString(r.ID_POSLA, 'KPP_POSLI.ID_POSLA'),
    contractDate: parseDateOptional(r.DATUM_SKLENITVE_POGODBE),
    contractPriceEur: parseFloatOptional(r.POGODBENA_CENA_ODSKODNINA),
    trznostCode: optionalString(r.TRZNOST_POSLA),
    dealKindCode: optionalString(r.VRSTA_KUPOPRODAJNEGA_POSLA),
    year: parseIntOptional(r.LETO),
  }));
}

export function parsePurchaseDelistavb(csv: string): GursPurchaseDelistavb[] {
  return parseRecords(csv).map((r) => ({
    idPosla: requireString(r.ID_POSLA, 'KPP_DELISTAVB.ID_POSLA'),
    obcinaName: optionalString(r.OBCINA)?.trim(),
    propertyKindCode: optionalString(r.VRSTA_DELA_STAVBE),
    yearBuilt: parseIntOptional(r.LETO_IZGRADNJE_DELA_STAVBE),
    areaM2: preferUsableArea(r.UPORABNA_POVRSINA, r.POVRSINA_DELA_STAVBE),
    contractPriceEur: parseFloatOptional(r.POGODBENA_CENA_DELA_STAVBE),
  }));
}

export function parseLeasePosli(csv: string): GursLeasePosli[] {
  return parseRecords(csv).map((r) => ({
    idPosla: requireString(r.ID_POSLA, 'NP_POSLI.ID_POSLA'),
    contractStartDate: parseDateOptional(r.DATUM_ZACETKA_NAJEMA),
    monthlyRentEur: parseFloatOptional(r.POGODBENA_NAJEMNINA),
    trznostCode: optionalString(r.TRZNOST_POSLA),
    dealKindCode: optionalString(r.VRSTA_NAJEMNEGA_POSLA),
    year: parseIntOptional(r.LETO),
  }));
}

export function parseLeaseDelistavb(csv: string): GursLeaseDelistavb[] {
  return parseRecords(csv).map((r) => ({
    idPosla: requireString(r.ID_POSLA, 'NP_DELISTAVB.ID_POSLA'),
    obcinaName: optionalString(r.OBCINA)?.trim(),
    spaceKindCode: optionalString(r.VRSTA_ODDANIH_PROSTOROV),
    areaM2: preferUsableArea(r.UPORABNA_POVRSINA_ODDANIH_PROSTOROV, r.POVRSINA_ODDANIH_PROSTOROV),
    monthlyRentEur: parseFloatOptional(r.POGODBENA_NAJEMNINA_POSAMEZNIH_ODDANIH_PROSTOROV),
  }));
}

export function parseSifranti(csv: string): GursSifrant {
  const out: GursSifrant = {};
  for (const r of parseRecords(csv)) {
    const sifrantName = (r.SIFRANT ?? '').trim();
    const code = (r.NUMERICNA_VREDNOST ?? '').trim();
    const label = (r.OPIS ?? '').trim();
    if (!sifrantName || !code) continue;
    if (!out[sifrantName]) out[sifrantName] = {};
    out[sifrantName][code] = label;
  }
  return out;
}

// --- join helpers (service uses these) ------------------------------------

// Real ETN data (observed May 2026) has the per-part price field
// (POGODBENA_CENA_DELA_STAVBE) blank for ~all single-part deals — the
// price is only filled at deal level (POGODBENA_CENA_ODSKODNINA in POSLI).
// For single-part deals we can safely use the deal-level price as the
// per-part price. For multi-part deals we lack a way to allocate the deal
// price across parts, so the per-part price (if missing) stays missing and
// the row drops out at validation. Same logic applies to lease rent.

export function joinPurchaseRows(
  posli: ReadonlyArray<GursPurchasePosli>,
  delistavb: ReadonlyArray<GursPurchaseDelistavb>,
): GursPurchaseRow[] {
  const byId = new Map<string, GursPurchasePosli>();
  for (const p of posli) byId.set(p.idPosla, p);
  const partsPerDeal = countByKey(delistavb, (d) => d.idPosla);
  const rows: GursPurchaseRow[] = [];
  for (const d of delistavb) {
    const p = byId.get(d.idPosla);
    if (!p) continue;
    const effectivePrice =
      d.contractPriceEur ?? (partsPerDeal.get(d.idPosla) === 1 ? p.contractPriceEur : undefined);
    rows.push({
      ...d,
      contractPriceEur: effectivePrice,
      contractDate: p.contractDate,
      trznostCode: p.trznostCode,
      dealKindCode: p.dealKindCode,
      year: p.year,
    });
  }
  return rows;
}

export function joinLeaseRows(
  posli: ReadonlyArray<GursLeasePosli>,
  delistavb: ReadonlyArray<GursLeaseDelistavb>,
): GursLeaseRow[] {
  const byId = new Map<string, GursLeasePosli>();
  for (const p of posli) byId.set(p.idPosla, p);
  const partsPerDeal = countByKey(delistavb, (d) => d.idPosla);
  const rows: GursLeaseRow[] = [];
  for (const d of delistavb) {
    const p = byId.get(d.idPosla);
    if (!p) continue;
    const effectiveRent =
      d.monthlyRentEur ?? (partsPerDeal.get(d.idPosla) === 1 ? p.monthlyRentEur : undefined);
    rows.push({
      ...d,
      monthlyRentEur: effectiveRent,
      contractStartDate: p.contractStartDate,
      trznostCode: p.trznostCode,
      dealKindCode: p.dealKindCode,
      year: p.year,
    });
  }
  return rows;
}

function countByKey<T, K>(items: ReadonlyArray<T>, key: (t: T) => K): Map<K, number> {
  const counts = new Map<K, number>();
  for (const item of items) {
    const k = key(item);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return counts;
}

// --- internals ------------------------------------------------------------

function parseRecords(csv: string): Array<Record<string, string>> {
  return parseCsvSync(csv, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  }) as Array<Record<string, string>>;
}

function requireString(value: string | undefined, path: string): string {
  if (value === undefined || value === '') {
    throw new Error(`gurs-csv: missing required field at ${path}`);
  }
  return value;
}

function optionalString(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  return value;
}

function parseDateOptional(value: string | undefined): string | undefined {
  if (!value) return undefined;
  // DD.MM.YYYY → YYYY-MM-DD
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
  if (!m) return undefined;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function parseIntOptional(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && Number.isInteger(n) ? n : undefined;
}

function parseFloatOptional(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

// The €/m² medians built from these rows are multiplied back by the user's
// "usable area" (uporabna površina) input in the web app, so the denominator
// must be usable area too. GURS publishes its headline €/m² on usable area as
// well; dividing by gross building-part area instead understated the rate by
// ~12% (Ljubljana apartments: 4,371 → 4,956 €/m²) AND mixed units. We prefer
// the usable-area column and fall back to gross only when usable is blank
// (sale rows: ~0.4% missing; lease "oddani prostori" usable: ~26% missing),
// keeping coverage at 100% so thin municipalities don't lose their median.
function preferUsableArea(
  usable: string | undefined,
  gross: string | undefined,
): number | undefined {
  return firstPositive(parseFloatOptional(usable), parseFloatOptional(gross));
}

function firstPositive(...values: Array<number | undefined>): number | undefined {
  for (const v of values) {
    if (v !== undefined && v > 0) return v;
  }
  return undefined;
}
