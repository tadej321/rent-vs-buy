import { describe, it, expect, vi } from 'vitest';
import { CpiInflationAdapter } from '../../../../apps/functions/src/lib/application/ingestion/cpi-inflation';
import { SursService } from '../../../../apps/functions/src/lib/services/surs/surs-service';

function fakeSurs(indexValue: number): SursService {
  return {
    fetchLatestSeriesValue: vi.fn(async () => indexValue),
  } as unknown as SursService;
}

describe('CpiInflationAdapter', () => {
  it('returns the YoY rate (index - 100) from SiStat', async () => {
    const adapter = new CpiInflationAdapter(fakeSurs(103.1));
    const slices = await adapter.fetch();
    expect(slices).toEqual([{ inflationCpi: 103.1 - 100 }]);
  });

  it('handles deflationary readings', async () => {
    const adapter = new CpiInflationAdapter(fakeSurs(98.5));
    const [slice] = await adapter.fetch();
    expect(slice.inflationCpi).toBeCloseTo(-1.5, 10);
  });

  it('rejects rates outside the schema bounds', async () => {
    const insane = new CpiInflationAdapter(fakeSurs(500));
    await expect(insane.fetch()).rejects.toThrow();
  });
});
