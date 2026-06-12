import { describe, it, expect, vi } from 'vitest';
import { MortgageRatesAdapter } from '../../../../apps/functions/src/lib/application/ingestion/mortgage-rates';
import { BsiService } from '../../../../apps/functions/src/lib/services/bsi/bsi-service';

function fakeBsi(byItemsCode: Record<string, number>): BsiService {
  return {
    fetchLatestSeriesValue: vi.fn(async (_table: string, itemsCode: string) => {
      const value = byItemsCode[itemsCode];
      if (value === undefined) throw new Error(`unexpected itemsCode ${itemsCode}`);
      return value;
    }),
  } as unknown as BsiService;
}

describe('MortgageRatesAdapter', () => {
  it('returns the latest fixed and variable rates from BSI', async () => {
    const adapter = new MortgageRatesAdapter(fakeBsi({ '12': 3.4, '9': 4.8 }));
    const slices = await adapter.fetch();
    expect(slices).toEqual([{ mortgageRateFixed: 3.4, mortgageRateVariable: 4.8 }]);
  });

  it('rejects values outside the schema bounds', async () => {
    const negative = new MortgageRatesAdapter(fakeBsi({ '12': -1, '9': 4.8 }));
    await expect(negative.fetch()).rejects.toThrow();
    const tooLarge = new MortgageRatesAdapter(fakeBsi({ '12': 3.4, '9': 99 }));
    await expect(tooLarge.fetch()).rejects.toThrow();
  });
});
