import { describe, it, expect, vi } from 'vitest';
import {
  PropertyPricesRentsAdapter,
  accumulateLeases,
  accumulatePurchases,
  finalise,
  normalizeObcinaName,
} from '../../../../apps/functions/src/lib/application/ingestion/property-prices-rents';
import { GursService } from '../../../../apps/functions/src/lib/services/gurs/gurs-service';
import {
  LeaseDealKind,
  LeaseSpaceKind,
  PurchaseDealKind,
  PurchasePropertyKind,
  Trznost,
} from '../../../../apps/functions/src/lib/services/gurs/gurs-codelist';
import type {
  GursLeaseRow,
  GursPurchaseRow,
  GursSifrant,
} from '../../../../apps/functions/src/lib/services/gurs/gurs-csv';

// 2024-12-31 anchors all fixtures' "current" rows inside the trailing 12-month window.
const AS_OF = new Date('2024-12-31T00:00:00Z');
const WINDOW_START_ISO = '2023-12-31';

const NAME_MAP: Record<string, string> = {
  LJUBLJANA: 'ljubljana',
  KOPER: 'koper',
  MARIBOR: 'maribor',
  'NOVA-GORICA': 'nova-gorica',
};

const PASSING_SIFRANT: GursSifrant = {
  'Vrsta dela stavbe': { '1': 'Stanovanjska hiša', '2': 'Stanovanje' },
  'Vrsta oddanih prostorov': {
    '1': 'Stanovanjska hiša',
    '2': 'Stanovanje',
    '16': 'Stanovanjska soba ali sobe',
  },
  'Tržnost posla': {
    '1': 'Tržen posel',
    '2': 'Tržen posel – neustrezni podatki',
    '5': 'V preverjanju',
  },
  'Vrsta kupoprodajnega posla': { '1': 'Prodaja nepremičnin na prostem trgu' },
  'Vrsta najemnega posla': { '1': 'Oddajanje stavb ali njihovih delov na prostem trgu' },
};

function purchase(overrides: Partial<GursPurchaseRow> = {}): GursPurchaseRow {
  return {
    idPosla: 'PA',
    obcinaName: 'LJUBLJANA',
    propertyKindCode: PurchasePropertyKind.Apartment,
    yearBuilt: 1990,
    areaM2: 60,
    contractPriceEur: 180_000,
    contractDate: '2024-06-15',
    trznostCode: Trznost.Market,
    dealKindCode: PurchaseDealKind.OpenMarket,
    ...overrides,
  };
}

function lease(overrides: Partial<GursLeaseRow> = {}): GursLeaseRow {
  return {
    idPosla: 'LA',
    obcinaName: 'KOPER',
    spaceKindCode: LeaseSpaceKind.Apartment,
    areaM2: 50,
    monthlyRentEur: 600,
    contractStartDate: '2024-06-15',
    trznostCode: Trznost.Market,
    dealKindCode: LeaseDealKind.OpenMarket,
    ...overrides,
  };
}

function fakeGurs(purchases: GursPurchaseRow[], leases: GursLeaseRow[]): GursService {
  return {
    fetchPurchases: vi.fn(async () => ({ rows: purchases, sifrant: PASSING_SIFRANT })),
    fetchLeases: vi.fn(async () => ({ rows: leases, sifrant: PASSING_SIFRANT })),
  } as unknown as GursService;
}

function newState() {
  return {
    buckets: {
      salesByMunicipalityAndType: new Map(),
      salesByMunicipalityAndYear: new Map(),
      leasesByMunicipalityAndType: new Map(),
      leasesByMunicipalityAndYear: new Map(),
      nationalApartmentPricesPerM2: [],
      nationalHousePricesPerM2: [],
    },
    unmatchedNames: new Set<string>(),
  };
}

const options = { map: NAME_MAP, asOfIso: '2024-12-31', windowStartIso: WINDOW_START_ISO };

describe('normalizeObcinaName', () => {
  it('uppercases and collapses spaces around hyphens', () => {
    expect(normalizeObcinaName('Nova Gorica')).toBe('NOVA GORICA');
    expect(normalizeObcinaName('Dobrova - Polhov Gradec')).toBe('DOBROVA-POLHOV GRADEC');
    expect(normalizeObcinaName(' KOPER ')).toBe('KOPER');
  });
});

describe('accumulatePurchases + finalise', () => {
  it('records per-municipality apartment sale price per m²', () => {
    const state = newState();
    accumulatePurchases(state, [purchase({})], options);
    const out = finalise(state);
    expect(out.medianSalePriceEuroPerSquareMeter.apartment.ljubljana).toBe(3000);
  });

  it('routes house property kind into the house bucket', () => {
    const state = newState();
    accumulatePurchases(
      state,
      [purchase({ propertyKindCode: PurchasePropertyKind.House, areaM2: 100, contractPriceEur: 250_000 })],
      options,
    );
    expect(finalise(state).medianSalePriceEuroPerSquareMeter.house.ljubljana).toBe(2500);
  });

  it('keeps TRZNOST 1, 2, 5 (market + flagged + under-review) and drops 3, 4', () => {
    const state = newState();
    accumulatePurchases(
      state,
      [
        purchase({ idPosla: '1', trznostCode: '1', contractPriceEur: 60_000, areaM2: 60 }),
        purchase({ idPosla: '2', trznostCode: '2', contractPriceEur: 60_000, areaM2: 60 }),
        purchase({ idPosla: '5', trznostCode: '5', contractPriceEur: 60_000, areaM2: 60 }),
      ],
      options,
    );
    expect(finalise(state).medianSalePriceEuroPerSquareMeter.apartment.ljubljana).toBe(1000);
  });

  it('filters out non-market TRZNOST rows (3, 4)', () => {
    const state = newState();
    accumulatePurchases(state, [purchase({ trznostCode: '3' }), purchase({ trznostCode: '4' })], options);
    expect(finalise(state).medianSalePriceEuroPerSquareMeter.apartment).not.toHaveProperty('ljubljana');
  });

  it('filters out non-open-market deal kinds', () => {
    const state = newState();
    accumulatePurchases(state, [purchase({ dealKindCode: '4' })], options); // family transfer
    expect(finalise(state).medianSalePriceEuroPerSquareMeter.apartment).not.toHaveProperty('ljubljana');
  });

  it('excludes rows older than the 12-month window from current medians', () => {
    const state = newState();
    accumulatePurchases(
      state,
      [
        purchase({ contractDate: '2022-01-01', contractPriceEur: 600_000, areaM2: 60 }),
        purchase({ contractDate: '2024-09-15', contractPriceEur: 180_000, areaM2: 60 }),
      ],
      options,
    );
    expect(finalise(state).medianSalePriceEuroPerSquareMeter.apartment.ljubljana).toBe(3000);
  });

  it('still records year-bucketed observations outside the window for CAGR', () => {
    const state = newState();
    accumulatePurchases(
      state,
      [
        purchase({ contractDate: '2020-01-01', year: 2020, contractPriceEur: 100_000, areaM2: 50 }),
        purchase({ contractDate: '2024-06-01', year: 2024, contractPriceEur: 121_550, areaM2: 50 }),
      ],
      options,
    );
    expect(finalise(state).propertyAppreciationAnnualPercent.ljubljana).toBeCloseTo(5, 1);
  });

  it('national medians reflect only the rolling-window subset, not all years', () => {
    const state = newState();
    accumulatePurchases(
      state,
      [
        // Old, would skew downward if counted.
        purchase({ contractDate: '2020-01-01', year: 2020, contractPriceEur: 60_000, areaM2: 60 }),
        // Recent.
        purchase({ contractDate: '2024-09-15', year: 2024, contractPriceEur: 180_000, areaM2: 60 }),
      ],
      options,
    );
    expect(finalise(state).nationalMedianPricePerM2Apartment).toBe(3000);
  });

  it('tracks unmatched OBCINA names and throws when threshold exceeded', () => {
    const state = newState();
    accumulatePurchases(
      state,
      [
        purchase({ obcinaName: 'GHOSTVILLE' }),
        purchase({ obcinaName: 'NIRVANA' }),
        purchase({ obcinaName: 'ATLANTIS' }),
        purchase({ obcinaName: 'AVALON' }),
        purchase({ obcinaName: 'MORDOR' }),
        purchase({ obcinaName: 'HOGWARTS' }),
      ],
      options,
    );
    expect(() => finalise(state)).toThrow(/OBCINA names did not match/);
  });

  it('does not throw when unmatched count is within threshold', () => {
    const state = newState();
    accumulatePurchases(state, [purchase({ obcinaName: 'GHOSTVILLE' })], options);
    expect(() => finalise(state)).not.toThrow();
  });

  it('matches ETN uppercase OBCINA against normalised SURS-derived map keys', () => {
    const state = newState();
    accumulatePurchases(state, [purchase({ obcinaName: 'NOVA GORICA' })], {
      ...options,
      map: { ...NAME_MAP, 'NOVA GORICA': 'nova-gorica' },
    });
    expect(finalise(state).medianSalePriceEuroPerSquareMeter.apartment['nova-gorica']).toBe(3000);
  });
});

describe('accumulateLeases + finalise', () => {
  it('records per-municipality apartment rent per m²', () => {
    const state = newState();
    accumulateLeases(
      state,
      [
        lease({ monthlyRentEur: 500, areaM2: 50 }),
        lease({ monthlyRentEur: 700, areaM2: 50 }),
      ],
      options,
    );
    expect(finalise(state).medianRentEuroPerSquareMeter.apartment.koper).toBe(12);
  });

  it('routes Room space kind into the room bucket', () => {
    const state = newState();
    accumulateLeases(
      state,
      [lease({ spaceKindCode: LeaseSpaceKind.Room, monthlyRentEur: 260, areaM2: 20 })],
      options,
    );
    expect(finalise(state).medianRentEuroPerSquareMeter.room.koper).toBe(13);
  });

  it('drops rent rows whose space kind is non-residential (garage, commercial, etc.)', () => {
    const state = newState();
    accumulateLeases(state, [lease({ spaceKindCode: '4' /* Garaža */ })], options);
    expect(finalise(state).medianRentEuroPerSquareMeter.apartment).not.toHaveProperty('koper');
  });

  it('drops non-open-market lease deal kinds (related parties, statutory, …)', () => {
    const state = newState();
    accumulateLeases(state, [lease({ dealKindCode: '2' })], options);
    expect(finalise(state).medianRentEuroPerSquareMeter.apartment).not.toHaveProperty('koper');
  });

  it('produces an empty studio bucket (GURS taxonomy has no Studio code)', () => {
    const state = newState();
    accumulateLeases(state, [lease({})], options);
    expect(finalise(state).medianRentEuroPerSquareMeter.studio).toEqual({});
  });
});

describe('PropertyPricesRentsAdapter (end-to-end)', () => {
  it('runs the year loop and aggregates rows the service returns', async () => {
    const gurs = fakeGurs([purchase({})], []);
    const adapter = new PropertyPricesRentsAdapter(gurs, async () => NAME_MAP, () => AS_OF);
    const [slice] = await adapter.fetch();
    expect(slice.nationalMedianPricePerM2Apartment).toBe(3000);
    expect(slice.medianSalePriceEuroPerSquareMeter.apartment.ljubljana).toBe(3000);
  });

  it('memoises fetch so repeated calls hit GURS once per year', async () => {
    const gurs = fakeGurs([purchase({})], []);
    const adapter = new PropertyPricesRentsAdapter(gurs, async () => NAME_MAP, () => AS_OF);
    await adapter.fetch();
    await adapter.fetch();
    // 2 years × 1 endpoint call per year = 2 calls (current + prior).
    expect((gurs.fetchPurchases as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2);
    expect((gurs.fetchLeases as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2);
  });

  it('skips a year that 404s from JGP and continues with the rest', async () => {
    const purchasesFn = vi
      .fn()
      .mockResolvedValueOnce({ rows: [purchase({})], sifrant: PASSING_SIFRANT })
      .mockRejectedValueOnce(
        Object.assign(new Error('404'), {
          name: 'HttpRequestError',
          kind: 'status',
          status: 404,
          url: '',
          method: 'GET',
        }),
      );
    const gurs = {
      fetchPurchases: purchasesFn,
      fetchLeases: vi.fn(async () => ({ rows: [], sifrant: PASSING_SIFRANT })),
    } as unknown as GursService;
    const adapter = new PropertyPricesRentsAdapter(gurs, async () => NAME_MAP, () => AS_OF);
    // We rely on HttpRequestError instanceof check; construct a real one.
    // Re-stub with a real HttpRequestError instance for the second year.
    const { HttpRequestError } = await import('../../../../apps/functions/src/lib/core/http-client');
    purchasesFn
      .mockReset()
      .mockResolvedValueOnce({ rows: [purchase({})], sifrant: PASSING_SIFRANT })
      .mockRejectedValueOnce(
        new HttpRequestError({
          kind: 'status',
          url: 'x',
          method: 'GET',
          status: 404,
          statusText: 'Not Found',
          message: '404',
        }),
      );
    const [slice] = await adapter.fetch();
    expect(slice.medianSalePriceEuroPerSquareMeter.apartment.ljubljana).toBe(3000);
  });
});
