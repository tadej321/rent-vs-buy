import { describe, it, expect, beforeEach } from 'vitest';
import {
  SAVED_PRESET_SCHEMA_VERSION,
  type ComparisonScenario,
  type SavedPreset,
} from '@rent-vs-buy/types';
import { LocalStoragePresetRepository } from '../../../../../apps/web/src/features/rent-vs-buy/infrastructure/local-storage-preset-repository';
import { PRESETS_STORAGE_KEY } from '../../../../../apps/web/src/features/rent-vs-buy/infrastructure/preset-repository';

class FakeStorage implements Storage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear() {
    this.store.clear();
  }
  getItem(key: string) {
    return this.store.get(key) ?? null;
  }
  key(i: number) {
    return Array.from(this.store.keys())[i] ?? null;
  }
  removeItem(key: string) {
    this.store.delete(key);
  }
  setItem(key: string, value: string) {
    this.store.set(key, value);
  }
}

function makeScenario(over: Partial<ComparisonScenario> = {}): ComparisonScenario {
  return {
    buy: {} as ComparisonScenario['buy'],
    rent: {} as ComparisonScenario['rent'],
    horizon: { years: 25 },
    investmentEnabled: false,
    ...over,
  };
}

function makePreset(over: Partial<SavedPreset> = {}): SavedPreset {
  return {
    id: 'id-1',
    name: 'Test',
    createdAt: '2026-05-14T10:00:00.000Z',
    updatedAt: '2026-05-14T10:00:00.000Z',
    schemaVersion: SAVED_PRESET_SCHEMA_VERSION,
    scenario: makeScenario(),
    ...over,
  };
}

describe('LocalStoragePresetRepository', () => {
  let storage: FakeStorage;
  let repo: LocalStoragePresetRepository;

  beforeEach(() => {
    storage = new FakeStorage();
    repo = new LocalStoragePresetRepository(storage);
  });

  it('returns [] when storage is empty', () => {
    expect(repo.list()).toEqual([]);
  });

  it('round-trips a preset through upsert + list', () => {
    const preset = makePreset();
    repo.upsert(preset);

    expect(repo.list()).toEqual([preset]);
    expect(repo.get('id-1')).toEqual(preset);
  });

  it('overwrites an existing preset on upsert with the same id', () => {
    repo.upsert(makePreset({ name: 'Original' }));
    repo.upsert(makePreset({ name: 'Renamed' }));

    const all = repo.list();
    expect(all).toHaveLength(1);
    expect(all[0]?.name).toBe('Renamed');
  });

  it('appends new presets without disturbing existing ones', () => {
    repo.upsert(makePreset({ id: 'a', name: 'A' }));
    repo.upsert(makePreset({ id: 'b', name: 'B' }));

    const ids = repo.list().map((p) => p.id);
    expect(ids).toEqual(['a', 'b']);
  });

  it('returns null for an unknown id', () => {
    expect(repo.get('missing')).toBeNull();
  });

  it('removes the entry on delete', () => {
    repo.upsert(makePreset({ id: 'keep' }));
    repo.upsert(makePreset({ id: 'drop' }));
    repo.delete('drop');

    expect(repo.list().map((p) => p.id)).toEqual(['keep']);
  });

  it('returns [] when the stored value is not valid JSON', () => {
    storage.setItem(PRESETS_STORAGE_KEY, '{not json');
    expect(repo.list()).toEqual([]);
  });

  it('returns [] when the stored value is not an array', () => {
    storage.setItem(PRESETS_STORAGE_KEY, JSON.stringify({ id: 'x' }));
    expect(repo.list()).toEqual([]);
  });

  it('silently drops entries with an unsupported schemaVersion', () => {
    const valid = makePreset({ id: 'good' });
    const stale = { ...makePreset({ id: 'old' }), schemaVersion: 0 };
    storage.setItem(PRESETS_STORAGE_KEY, JSON.stringify([valid, stale]));

    expect(repo.list().map((p) => p.id)).toEqual(['good']);
  });

  it('silently drops entries missing required fields', () => {
    const valid = makePreset({ id: 'good' });
    const broken = { id: 'broken', name: 'No timestamps' };
    storage.setItem(PRESETS_STORAGE_KEY, JSON.stringify([valid, broken]));

    expect(repo.list().map((p) => p.id)).toEqual(['good']);
  });

  it('migrates a v2 preset to v3: renames the investment field and drops the window', () => {
    const v2 = {
      id: 'v2',
      name: 'Legacy',
      createdAt: '2026-05-14T10:00:00.000Z',
      updatedAt: '2026-05-14T10:00:00.000Z',
      schemaVersion: 2,
      scenario: {
        buy: {
          investmentReturnRate: 0.07,
          additionalYearlyInvestment: 2_000,
          additionalInvestmentStartYear: 1,
          additionalInvestmentEndYear: 30,
        },
        rent: {
          additionalYearlyInvestment: 500,
          additionalInvestmentStartYear: 1,
          additionalInvestmentEndYear: 30,
        },
        horizonYears: 25,
        discountRate: 0.04,
        investmentEnabled: false,
      },
    };
    storage.setItem(PRESETS_STORAGE_KEY, JSON.stringify([v2]));

    const [loaded] = repo.list();
    expect(loaded?.schemaVersion).toBe(SAVED_PRESET_SCHEMA_VERSION);

    const buy = loaded!.scenario.buy as Record<string, unknown>;
    const rent = loaded!.scenario.rent as Record<string, unknown>;
    expect(buy.minimumYearlyInvestment).toBe(2_000);
    expect(rent.minimumYearlyInvestment).toBe(500);
    expect(buy).not.toHaveProperty('additionalYearlyInvestment');
    expect(buy).not.toHaveProperty('additionalInvestmentStartYear');
    expect(buy).not.toHaveProperty('additionalInvestmentEndYear');
    expect(rent).not.toHaveProperty('additionalInvestmentEndYear');
  });
});
