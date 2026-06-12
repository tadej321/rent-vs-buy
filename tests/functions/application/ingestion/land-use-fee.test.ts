import { describe, it, expect } from 'vitest';
import {
  LandUseFeeAdapter,
  LAND_USE_FEE_FIXTURE,
} from '../../../../apps/functions/src/lib/application/ingestion/land-use-fee';

describe('LandUseFeeAdapter', () => {
  it('returns one record per fixture entry', async () => {
    const adapter = new LandUseFeeAdapter();
    const records = await adapter.fetch();
    expect(records.length).toBe(LAND_USE_FEE_FIXTURE.length);
    expect(records.map((r) => r.municipalityId).sort()).toEqual(
      LAND_USE_FEE_FIXTURE.map((e) => e.municipalityId).sort(),
    );
  });

  it('exposes EUR-per-point and points-per-m² with positive values', async () => {
    const adapter = new LandUseFeeAdapter();
    const records = await adapter.fetch();
    const ljubljana = records.find((r) => r.municipalityId === 'ljubljana');
    expect(ljubljana?.pointValueEuro).toBeGreaterThan(0);
    expect(ljubljana?.pointsPerSquareMeter).toBeGreaterThan(0);
  });

  it('rejects malformed entries via validate()', () => {
    const adapter = new LandUseFeeAdapter();
    expect(() =>
      adapter.validate({ municipalityId: '', municipalityName: 'x', pointValueEuro: -1 }),
    ).toThrow();
  });
});
