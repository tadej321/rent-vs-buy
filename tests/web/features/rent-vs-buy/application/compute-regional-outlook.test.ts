import { describe, it, expect } from 'vitest';
import { computeRegionalOutlook } from '@/features/rent-vs-buy/application/compute-regional-outlook';
import { REFERENCE_DATA_FIXTURE } from '../../../../reference-data-fixture';

// LJ / MB have fixture price+rent data; XX has none (baseline fallback ⇒ greyed).
const municipalities = [
  { slug: 'LJ', regionId: 1 },
  { slug: 'MB', regionId: 1 },
  { slug: 'XX', regionId: 2 },
];
const regions = [
  { id: 1, name: 'R1' },
  { id: 2, name: 'R2' },
];

const run = (horizonYears?: number) =>
  computeRegionalOutlook({ referenceData: REFERENCE_DATA_FIXTURE, municipalities, regions, horizonYears });

describe('computeRegionalOutlook', () => {
  it('produces an entry for every municipality and region', () => {
    const o = run();
    expect(Object.keys(o.municipalities).sort()).toEqual(['LJ', 'MB', 'XX']);
    expect(Object.keys(o.regions).map(Number).sort()).toEqual([1, 2]);
    expect(o.horizonYears).toBe(30);
  });

  it('flags municipalities without local reference data', () => {
    const o = run();
    expect(o.municipalities.LJ!.hasData).toBe(true);
    expect(o.municipalities.MB!.hasData).toBe(true);
    expect(o.municipalities.XX!.hasData).toBe(false);
  });

  it('averages a region over its data-backed municipalities only', () => {
    const o = run();
    const r1 = o.regions[1]!;
    expect(r1.muniCount).toBe(2);
    expect(r1.dataMuniCount).toBe(2);
    expect(r1.hasData).toBe(true);
    expect(r1.buyExp).toBeCloseTo((o.municipalities.LJ!.buyExp + o.municipalities.MB!.buyExp) / 2, 6);
    expect(r1.rentExp).toBeCloseTo((o.municipalities.LJ!.rentExp + o.municipalities.MB!.rentExp) / 2, 6);
    expect(r1.buyWealth).toBeCloseTo((o.municipalities.LJ!.buyWealth + o.municipalities.MB!.buyWealth) / 2, 6);
    expect(r1.rentWealth).toBeCloseTo((o.municipalities.LJ!.rentWealth + o.municipalities.MB!.rentWealth) / 2, 6);
  });

  it('greys a region with no data-backed municipalities', () => {
    const o = run();
    const r2 = o.regions[2]!;
    expect(r2.muniCount).toBe(1);
    expect(r2.dataMuniCount).toBe(0);
    expect(r2.hasData).toBe(false);
  });

  it('derives winners consistently with the terminal metrics', () => {
    const o = run();
    for (const e of Object.values(o.municipalities)) {
      expect(e.expWinner).toBe(e.buyExp <= e.rentExp ? 'buy' : 'rent');
      expect(e.wealthWinner).toBe(e.buyWealth >= e.rentWealth ? 'buy' : 'rent');
    }
  });

  it('is deterministic', () => {
    expect(run()).toEqual(run());
  });

  it('honors a custom horizon', () => {
    expect(run(10).horizonYears).toBe(10);
  });
});
