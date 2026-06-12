import { z } from 'zod';
import { requestBytes, requestJson } from '../../core/http-client';
import {
  joinLeaseRows,
  joinPurchaseRows,
  parseLeaseDelistavb,
  parseLeasePosli,
  parsePurchaseDelistavb,
  parsePurchasePosli,
  parseSifranti,
  type GursLeaseRow,
  type GursPurchaseRow,
  type GursSifrant,
} from './gurs-csv';
import { unzipEtnEntries } from './gurs-zip';
import { validateAgainstSifrant } from './gurs-codelist';

// Surveying and Mapping Authority of the Republic of Slovenia (GURS) —
// real-estate transaction and lease register (ETN, CC-BY 4.0). Distributed
// via the JGP public REST API at https://ipi.eprostor.gov.si/jgp-service-api.
//
// API mechanics (verified anonymous, 2026-05-19):
//   1. GET /display-views/groups/{groupId}/composite-products/{productId}/file
//        ?filterParam=DRZAVA&filterValue=1&filterYear=YYYY
//      → returns { url: "<signed token URL>" }
//   2. GET <signed URL> → returns the ZIP bytes (~3 MB sales, ~14 MB rents/yr)
//
// Each ZIP contains the year's POSLI (deal-level), DELISTAVB (per-property
// building-part), and the sifranti (codelist that ships with the data).
// We inner-join DELISTAVB → POSLI on ID_POSLA so the rows the adapter
// consumes carry both the per-property fields and the deal-level fields.

const JGP_BASE = 'https://ipi.eprostor.gov.si/jgp-service-api';
const JGP_ETN_GROUP_ID = 127;
const JGP_SALES_PRODUCT_ID = 321; // KPP — kupoprodajni posli
const JGP_RENTS_PRODUCT_ID = 322; // NP  — najemni posli
const JGP_FILTER_PARAM = 'DRZAVA';
const JGP_FILTER_VALUE_SLOVENIA = '1';

const signedDownloadSchema = z.object({ url: z.string().url() });

type FetchJson = typeof requestJson;
type FetchBytes = typeof requestBytes;

export class GursService {
  constructor(
    private readonly fetchJson: FetchJson = requestJson,
    private readonly fetchBytes: FetchBytes = requestBytes,
  ) {}

  async fetchPurchases(
    year: number,
  ): Promise<{ rows: GursPurchaseRow[]; sifrant: GursSifrant }> {
    const entries = await this.downloadAndUnzip(JGP_SALES_PRODUCT_ID, year);
    const sifrant = entries.sifranti
      ? parseSifranti(entries.sifranti)
      : (() => {
          throw new Error(`GursService.fetchPurchases(${year}): sifranti.csv missing from ZIP`);
        })();
    validateAgainstSifrant(sifrant);
    const posli = entries.posli
      ? parsePurchasePosli(entries.posli)
      : (() => {
          throw new Error(`GursService.fetchPurchases(${year}): POSLI.csv missing`);
        })();
    const delistavb = entries.delistavb
      ? parsePurchaseDelistavb(entries.delistavb)
      : (() => {
          throw new Error(`GursService.fetchPurchases(${year}): DELISTAVB.csv missing`);
        })();
    return { rows: joinPurchaseRows(posli, delistavb), sifrant };
  }

  async fetchLeases(
    year: number,
  ): Promise<{ rows: GursLeaseRow[]; sifrant: GursSifrant }> {
    const entries = await this.downloadAndUnzip(JGP_RENTS_PRODUCT_ID, year);
    const sifrant = entries.sifranti
      ? parseSifranti(entries.sifranti)
      : (() => {
          throw new Error(`GursService.fetchLeases(${year}): sifranti.csv missing from ZIP`);
        })();
    validateAgainstSifrant(sifrant);
    const posli = entries.posli
      ? parseLeasePosli(entries.posli)
      : (() => {
          throw new Error(`GursService.fetchLeases(${year}): POSLI.csv missing`);
        })();
    const delistavb = entries.delistavb
      ? parseLeaseDelistavb(entries.delistavb)
      : (() => {
          throw new Error(`GursService.fetchLeases(${year}): DELISTAVB.csv missing`);
        })();
    return { rows: joinLeaseRows(posli, delistavb), sifrant };
  }

  private async downloadAndUnzip(productId: number, year: number) {
    const indirection = `${JGP_BASE}/display-views/groups/${JGP_ETN_GROUP_ID}/composite-products/${productId}/file?filterParam=${JGP_FILTER_PARAM}&filterValue=${JGP_FILTER_VALUE_SLOVENIA}&filterYear=${year}`;
    const raw = await this.fetchJson(indirection);
    const { url } = signedDownloadSchema.parse(raw);
    const bytes = await this.fetchBytes(url);
    return unzipEtnEntries(bytes);
  }
}
