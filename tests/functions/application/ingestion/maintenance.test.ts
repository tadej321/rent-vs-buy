import { describe, it, expect } from 'vitest';
import type { MaintenanceIngestion } from '@rent-vs-buy/types';
import { MaintenanceAdapter } from '../../../../apps/functions/src/lib/application/ingestion/maintenance';

describe('MaintenanceAdapter', () => {
  it('returns the curated all-in €/m²/yr curve by dwelling class', async () => {
    const [slice] = await new MaintenanceAdapter().fetch();
    expect(slice.maintenanceRatePerM2.apartment).toEqual({ new: 16, aged: 42 });
    expect(slice.maintenanceRatePerM2.house).toEqual({ new: 35, aged: 100 });
    expect(slice.ageCapYears).toBe(60);
  });

  it('flows an injected source through validation', async () => {
    const custom: MaintenanceIngestion = {
      maintenanceRatePerM2: {
        apartment: { new: 12, aged: 30 },
        house: { new: 25, aged: 70 },
      },
      ageCapYears: 50,
    };
    const [slice] = await new MaintenanceAdapter(async () => custom).fetch();
    expect(slice).toEqual(custom);
  });

  it('rejects an out-of-bounds rate', async () => {
    const bad = {
      maintenanceRatePerM2: {
        apartment: { new: 12, aged: 9999 },
        house: { new: 25, aged: 70 },
      },
      ageCapYears: 50,
    };
    await expect(
      new MaintenanceAdapter(async () => bad as MaintenanceIngestion).fetch(),
    ).rejects.toThrow();
  });
});
