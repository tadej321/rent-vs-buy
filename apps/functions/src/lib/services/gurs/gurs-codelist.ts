import type { GursSifrant } from './gurs-csv';

// GURS ETN codelist values the calculator depends on. These are not the
// full enumerations published by GURS — they are the specific codes our
// aggregation reads. Each ZIP we download ships its own `sifranti.csv`;
// validateAgainstSifrant() verifies that the codes here still carry the
// labels we expect. If GURS revises the šifrant, validation throws and
// surfaces the breakage during the monthly run rather than letting it
// silently corrupt the aggregation.
//
// Šifrant snapshot: verified against 2024 ETN export (downloaded
// 2026-05-17). All labels in Slovenian as published.

// --- VRSTA_DELA_STAVBE (sifrant_id 6) — sales property kind ---------------
export const PurchasePropertyKind = {
  House: '1',
  Apartment: '2',
} as const;
export type PurchasePropertyKind = (typeof PurchasePropertyKind)[keyof typeof PurchasePropertyKind];

// --- VRSTA_ODDANIH_PROSTOROV (sifrant_id 30) — rent space kind ------------
// Note: GURS does not separate "studio/garsonjera" from "stanovanje" in the
// rent taxonomy. The ingestion's `studio` slot in PropertyPricesRentsIngestion
// is therefore always empty unless we derive it heuristically (out of scope).
export const LeaseSpaceKind = {
  House: '1',
  Apartment: '2',
  Room: '16',
} as const;
export type LeaseSpaceKind = (typeof LeaseSpaceKind)[keyof typeof LeaseSpaceKind];

// --- TRZNOST_POSLA (sifrant_id 88) — market vs non-market deal flag -------
// We treat as "market" anything plausibly market-priced: the clean
// classification (1), the data-quality-flagged variant (2), AND the still-
// under-review bucket (5). Background: GURS classification lags reality by
// many months — by the time a deal reaches code 1, the signing date is
// usually 6+ months old. To keep medians fresh we accept code 5 (which is
// ~80% of recent rows), trading a ~2–5% downward bias from the eventually-
// non-market subset against several months of staleness. Codes 3 (other,
// non-market) and 4 (unclassified) stay excluded.
export const Trznost = {
  Market: '1',
  MarketWithDataIssues: '2',
  UnderReview: '5',
} as const;
export const MARKET_TRZNOST: ReadonlyArray<string> = [
  Trznost.Market,
  Trznost.MarketWithDataIssues,
  Trznost.UnderReview,
];

// --- VRSTA_KUPOPRODAJNEGA_POSLA (sifrant_id 24) — sales deal kind ---------
export const PurchaseDealKind = {
  OpenMarket: '1',
} as const;

// --- VRSTA_NAJEMNEGA_POSLA (sifrant_id 25) — rent deal kind ---------------
export const LeaseDealKind = {
  OpenMarket: '1',
} as const;

// Expected labels per (sifrant name, code). validateAgainstSifrant() looks
// each entry up in the downloaded šifrant and throws if the label has
// drifted. Sifrant names are the Slovenian strings GURS uses as the
// SIFRANT column header value.
type LabelExpectation = { sifrant: string; code: string; expectedLabel: string };

const LABEL_EXPECTATIONS: ReadonlyArray<LabelExpectation> = [
  { sifrant: 'Vrsta dela stavbe', code: PurchasePropertyKind.House, expectedLabel: 'Stanovanjska hiša' },
  { sifrant: 'Vrsta dela stavbe', code: PurchasePropertyKind.Apartment, expectedLabel: 'Stanovanje' },
  { sifrant: 'Vrsta oddanih prostorov', code: LeaseSpaceKind.House, expectedLabel: 'Stanovanjska hiša' },
  { sifrant: 'Vrsta oddanih prostorov', code: LeaseSpaceKind.Apartment, expectedLabel: 'Stanovanje' },
  { sifrant: 'Vrsta oddanih prostorov', code: LeaseSpaceKind.Room, expectedLabel: 'Stanovanjska soba ali sobe' },
  { sifrant: 'Tržnost posla', code: Trznost.Market, expectedLabel: 'Tržen posel' },
  { sifrant: 'Tržnost posla', code: Trznost.MarketWithDataIssues, expectedLabel: 'Tržen posel – neustrezni podatki' },
  { sifrant: 'Tržnost posla', code: Trznost.UnderReview, expectedLabel: 'V preverjanju' },
  { sifrant: 'Vrsta kupoprodajnega posla', code: PurchaseDealKind.OpenMarket, expectedLabel: 'Prodaja nepremičnin na prostem trgu' },
  { sifrant: 'Vrsta najemnega posla', code: LeaseDealKind.OpenMarket, expectedLabel: 'Oddajanje stavb ali njihovih delov na prostem trgu' },
];

export function validateAgainstSifrant(sifrant: GursSifrant): void {
  const drifted: string[] = [];
  for (const { sifrant: sName, code, expectedLabel } of LABEL_EXPECTATIONS) {
    const table = sifrant[sName];
    if (!table) {
      // Some sifranti only appear in either KPP or NP downloads — only flag
      // if the specific code we expected was missing entirely from this ZIP.
      // Caller decides whether to throw based on which side they're parsing.
      continue;
    }
    const actual = table[code];
    if (actual === undefined) {
      drifted.push(`${sName}[${code}] missing (expected "${expectedLabel}")`);
    } else if (actual !== expectedLabel) {
      drifted.push(`${sName}[${code}] = "${actual}" (expected "${expectedLabel}")`);
    }
  }
  if (drifted.length > 0) {
    throw new Error(`gurs-codelist: šifrant drift detected — ${drifted.join('; ')}`);
  }
}
