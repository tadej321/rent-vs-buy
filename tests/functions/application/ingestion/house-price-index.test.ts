import { describe, it, expect, vi } from 'vitest';
import { HousePriceIndexAdapter } from '../../../../apps/functions/src/lib/application/ingestion/house-price-index';
import { SursService } from '../../../../apps/functions/src/lib/services/surs/surs-service';
import { EurostatService } from '../../../../apps/functions/src/lib/services/eurostat/eurostat-service';

function fakeSurs(impl: () => Promise<number>): SursService {
  return { fetchLatestSeriesValue: vi.fn(impl) } as unknown as SursService;
}

function fakeEurostat(impl: () => Promise<number>): EurostatService {
  return { fetchLatestSeriesValue: vi.fn(impl) } as unknown as EurostatService;
}

describe('HousePriceIndexAdapter', () => {
  it('returns the SURS national rate (index - 100) replicated across regions', async () => {
    const adapter = new HousePriceIndexAdapter(
      fakeSurs(async () => 105.5),
      fakeEurostat(async () => {
        throw new Error('Eurostat should not be called when SURS succeeds');
      }),
    );
    const [slice] = await adapter.fetch();
    expect(slice.appreciationRateByRegion).toEqual({
      ljubljana: 5.5,
      coast: 5.5,
      rest: 5.5,
    });
  });

  it('falls back to Eurostat when SURS throws', async () => {
    const adapter = new HousePriceIndexAdapter(
      fakeSurs(async () => {
        throw new Error('SURS offline');
      }),
      fakeEurostat(async () => 4.2),
    );
    const [slice] = await adapter.fetch();
    expect(slice.appreciationRateByRegion).toEqual({
      ljubljana: 4.2,
      coast: 4.2,
      rest: 4.2,
    });
  });

  it('rejects out-of-bound rates from either source', async () => {
    const adapter = new HousePriceIndexAdapter(
      fakeSurs(async () => 500),
      fakeEurostat(async () => 4.2),
    );
    await expect(adapter.fetch()).rejects.toThrow();
  });
});
