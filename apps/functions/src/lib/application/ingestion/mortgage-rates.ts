import {
  parseMortgageRatesIngestion,
  type MortgageRatesIngestion,
} from '@rent-vs-buy/types';
import { IngestionAdapter } from './ingestion-adapter';
import { BsiService, BSI_TABLES } from '../../services/bsi/bsi-service';

// Use case: produce the latest national average mortgage rates (fixed and
// variable) used as defaults for the user-facing rate input.
//
// Source: BSI table I2_4_3AE.px — MFI IR of New Loans to Households in
// Domestic Currency. Items codes pick the maturity bucket:
//   "12" — over 10 years initial rate fixation → long-term fixed proxy
//   "9"  — floating + up to 1 year initial rate fixation → variable

const ITEMS_MORTGAGE_FIXED_GT_10Y = '12';
const ITEMS_MORTGAGE_VARIABLE_FLOATING = '9';

export class MortgageRatesAdapter extends IngestionAdapter<MortgageRatesIngestion> {
  override readonly sourceId = 'BSI';
  override readonly description =
    'National average mortgage rates (fixed >10y, variable ≤1y) from Bank of Slovenia';

  constructor(private readonly bsi: BsiService = new BsiService()) {
    super();
  }

  async fetch(): Promise<MortgageRatesIngestion[]> {
    const [fixed, variable] = await Promise.all([
      this.bsi.fetchLatestSeriesValue(BSI_TABLES.mfiHouseholdLoans, ITEMS_MORTGAGE_FIXED_GT_10Y),
      this.bsi.fetchLatestSeriesValue(
        BSI_TABLES.mfiHouseholdLoans,
        ITEMS_MORTGAGE_VARIABLE_FLOATING,
      ),
    ]);
    return [this.validate({ mortgageRateFixed: fixed, mortgageRateVariable: variable })];
  }

  validate(raw: unknown): MortgageRatesIngestion {
    return parseMortgageRatesIngestion(raw);
  }
}
