import { logger } from 'firebase-functions';
import {
  parseHousePriceIndexIngestion,
  type HousePriceIndexIngestion,
} from '@rent-vs-buy/types';
import { IngestionAdapter } from './ingestion-adapter';
import { SursService, SURS_TABLES } from '../../services/surs/surs-service';
import { EurostatService } from '../../services/eurostat/eurostat-service';

// Residential house-price index — annual % YoY per cohesion region.
// SURS only publishes the residential HPI at the national level (no
// cohesion-region split). Both SURS and the Eurostat fallback therefore
// replicate the national value across all three regions; the multi-source
// shape exists for future regional disaggregation without changing the
// downstream contract.
//
// Precedence is resolved inside this adapter so the orchestrator stays pure:
// SURS first; if SURS fails or returns no value, fall back to Eurostat.

const SURS_FILTERS = [{ code: 'INDEKSI', values: ['2'] }] as const;
const EUROSTAT_DATASET = 'prc_hpi_a';
const EUROSTAT_PARAMS: Readonly<Record<string, string>> = {
  geo: 'SI',
  unit: 'RCH_A_AVG',
  purchase: 'TOTAL',
};

export class HousePriceIndexAdapter extends IngestionAdapter<HousePriceIndexIngestion> {
  override readonly sourceId = 'SURS_SiStat.HPI+Eurostat.prc_hpi_a';
  override readonly description =
    'Residential HPI YoY % — SURS national index with Eurostat prc_hpi_a fallback; both replicate national value across regions';

  constructor(
    private readonly surs: SursService = new SursService(),
    private readonly eurostat: EurostatService = new EurostatService(),
  ) {
    super();
  }

  async fetch(): Promise<HousePriceIndexIngestion[]> {
    const national = await this.fetchNationalRate();
    const slice: HousePriceIndexIngestion = {
      appreciationRateByRegion: {
        ljubljana: national,
        coast: national,
        rest: national,
      },
    };
    return [this.validate(slice)];
  }

  validate(raw: unknown): HousePriceIndexIngestion {
    return parseHousePriceIndexIngestion(raw);
  }

  private async fetchNationalRate(): Promise<number> {
    try {
      const index = await this.surs.fetchLatestSeriesValue(
        SURS_TABLES.housePriceIndexAnnual,
        SURS_FILTERS,
      );
      return index - 100;
    } catch (err) {
      logger.warn('HousePriceIndexAdapter: SURS failed, falling back to Eurostat', err);
      return this.eurostat.fetchLatestSeriesValue(EUROSTAT_DATASET, EUROSTAT_PARAMS);
    }
  }
}
