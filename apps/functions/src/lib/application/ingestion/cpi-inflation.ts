import {
  parseCpiInflationIngestion,
  type CpiInflationIngestion,
} from '@rent-vs-buy/types';
import { IngestionAdapter } from './ingestion-adapter';
import { SursService, SURS_TABLES } from '../../services/surs/surs-service';

// Consumer-price inflation (YoY total CPI) from SURS SiStat table 0400608S.
// The table publishes an index value (e.g. 103.1 = +3.1% YoY); we subtract
// 100 to expose a rate. The dimension code that selects "annual % change" is
// MERITVE='2'; ŽIVLJENJSKA POTREBŠČINA='TOT' restricts the response to the
// overall basket (the table otherwise carries one series per ECOICOP class).

const FILTERS = [
  { code: 'MERITVE', values: ['2'] },
  { code: 'ŽIVLJENJSKA POTREBŠČINA', values: ['TOT'] },
] as const;

export class CpiInflationAdapter extends IngestionAdapter<CpiInflationIngestion> {
  override readonly sourceId = 'SURS_SiStat.CPI';
  override readonly description =
    'Slovenian consumer price index, total YoY rate (SURS SiStat 0400608S)';

  constructor(private readonly surs: SursService = new SursService()) {
    super();
  }

  async fetch(): Promise<CpiInflationIngestion[]> {
    const index = await this.surs.fetchLatestSeriesValue(
      SURS_TABLES.consumerPriceIndexMonthly,
      FILTERS,
    );
    return [this.validate({ inflationCpi: index - 100 })];
  }

  validate(raw: unknown): CpiInflationIngestion {
    return parseCpiInflationIngestion(raw);
  }
}
