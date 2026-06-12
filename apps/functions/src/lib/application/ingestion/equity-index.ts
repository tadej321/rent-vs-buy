import { parseEquityIndexIngestion, type EquityIndexIngestion } from '@rent-vs-buy/types';
import { IngestionAdapter } from './ingestion-adapter';

// Equity-index long-run return — used by the rent-side investment leg in the
// comparison engine. The "ingested" value is the S&P 500 nominal annualised
// total return in EUR over a long window. This is a forward-looking parameter
// — empirical long-window averages are more credible than a recent-period API
// pull, so v1 ships with a curated constant. A real adapter (e.g. Stooq /
// Eurostat / Banka Slovenije + EURUSD) can plug in later by swapping the
// `source` callback in the constructor.
//
// Default value rationale: S&P 500 long-run nominal total return (1928–2024)
// in USD ~10%/yr; adjusted to EUR via long-run USD/EUR drift and dividend
// reinvestment yields a working figure around 7.5%.

const DEFAULT_EQUITY_INDEX_NOMINAL_EUR_RETURN = 0.075;

type EquityIndexSource = () => Promise<number>;

const constantSource: EquityIndexSource = async () => DEFAULT_EQUITY_INDEX_NOMINAL_EUR_RETURN;

export class EquityIndexAdapter extends IngestionAdapter<EquityIndexIngestion> {
  override readonly sourceId = 'EquityIndex.SP500.eur-nominal';
  override readonly description =
    'S&P 500 long-run nominal annualised total return, EUR-denominated. Curated constant (1928–2024 USD return EUR-adjusted via long-run USD/EUR drift). Substitute with a live source by passing a different EquityIndexSource.';

  constructor(private readonly source: EquityIndexSource = constantSource) {
    super();
  }

  async fetch(): Promise<EquityIndexIngestion[]> {
    const equityIndexNominalReturnAnnualPercent = await this.source();
    return [this.validate({ equityIndexNominalReturnAnnualPercent })];
  }

  validate(raw: unknown): EquityIndexIngestion {
    return parseEquityIndexIngestion(raw);
  }
}
