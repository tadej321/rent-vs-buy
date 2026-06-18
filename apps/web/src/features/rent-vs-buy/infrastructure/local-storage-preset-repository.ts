import {
  SAVED_PRESET_SCHEMA_VERSION,
  type SavedPreset,
} from '@rent-vs-buy/types';
import {
  PRESETS_STORAGE_KEY,
  type PresetRepository,
} from './preset-repository';

export class LocalStoragePresetRepository implements PresetRepository {
  // The storage handle is injected so tests can pass a stub. Defaulting to
  // window.localStorage means callers in a browser context never have to
  // think about it.
  constructor(private readonly storage: Storage) {}

  list(): SavedPreset[] {
    const raw = this.storage.getItem(PRESETS_STORAGE_KEY);
    if (raw === null) return [];

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }

    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) => {
      const migrated = migrateToCurrentVersion(entry);
      return migrated ? [migrated] : [];
    });
  }

  get(id: string): SavedPreset | null {
    return this.list().find((p) => p.id === id) ?? null;
  }

  upsert(preset: SavedPreset): void {
    const existing = this.list();
    const idx = existing.findIndex((p) => p.id === preset.id);
    if (idx === -1) existing.push(preset);
    else existing[idx] = preset;
    this.storage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(existing));
  }

  delete(id: string): void {
    const remaining = this.list().filter((p) => p.id !== id);
    this.storage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(remaining));
  }
}

function migrateToCurrentVersion(value: unknown): SavedPreset | null {
  if (typeof value !== 'object' || value === null) return null;
  let p = value as Record<string, unknown>;

  // Migrations chain forward one version at a time, so a v1 preset flows
  // v1 → v2 → v3 before the final validity check.
  if (p.schemaVersion === 1) {
    const migrated = migrateV1toV2(p);
    if (!migrated) return null;
    p = migrated;
  }
  if (p.schemaVersion === 2) {
    const migrated = migrateV2toV3(p);
    if (!migrated) return null;
    p = migrated;
  }

  if (p.schemaVersion !== SAVED_PRESET_SCHEMA_VERSION) return null;
  return isValidStoredPreset(p) ? (p as unknown as SavedPreset) : null;
}

// v1 → v2: extract horizonYears and discountRate from nested buy params and
// strip holdingPeriodYears/discountRate/horizon from buy/rent.
function migrateV1toV2(p: Record<string, unknown>): Record<string, unknown> | null {
  const scenario = p.scenario as Record<string, unknown> | undefined;
  if (typeof scenario !== 'object' || scenario === null) return null;

  const buy = scenario.buy as Record<string, unknown> | undefined;
  const horizonObj = scenario.horizon as { years?: number } | undefined;
  const horizonYears =
    typeof horizonObj?.years === 'number'
      ? horizonObj.years
      : typeof buy?.holdingPeriodYears === 'number'
        ? (buy.holdingPeriodYears as number)
        : 30;
  const discountRate =
    typeof buy?.discountRate === 'number' ? (buy.discountRate as number) : 0.04;

  const stripV1Fields = (params: Record<string, unknown>) => {
    const { holdingPeriodYears: _h, discountRate: _d, ...rest } = params;
    return rest;
  };

  const migratedScenario: Record<string, unknown> = {
    ...scenario,
    buy: buy ? stripV1Fields(buy) : buy,
    rent: scenario.rent
      ? stripV1Fields(scenario.rent as Record<string, unknown>)
      : scenario.rent,
    horizonYears,
    discountRate,
  };
  delete migratedScenario.horizon;

  return { ...p, schemaVersion: 2, scenario: migratedScenario };
}

// v2 → v3: replace additionalYearlyInvestment with minimumYearlyInvestment and
// drop the additionalInvestmentStartYear/EndYear window on both buy and rent.
function migrateV2toV3(p: Record<string, unknown>): Record<string, unknown> | null {
  const scenario = p.scenario as Record<string, unknown> | undefined;
  if (typeof scenario !== 'object' || scenario === null) return null;

  const renameInvestmentFields = (params: unknown): unknown => {
    if (typeof params !== 'object' || params === null) return params;
    const {
      additionalYearlyInvestment,
      additionalInvestmentStartYear: _start,
      additionalInvestmentEndYear: _end,
      ...rest
    } = params as Record<string, unknown>;
    return { ...rest, minimumYearlyInvestment: additionalYearlyInvestment ?? 0 };
  };

  return {
    ...p,
    schemaVersion: 3,
    scenario: {
      ...scenario,
      buy: renameInvestmentFields(scenario.buy),
      rent: renameInvestmentFields(scenario.rent),
    },
  };
}

// Top-level shape check only. We deliberately don't deep-validate the scenario
// (BuyParameters has 30+ fields and that surface changes); schemaVersion is the
// versioning seam — bump it when the scenario shape changes incompatibly and
// a migration must be added above.
function isValidStoredPreset(value: unknown): value is SavedPreset {
  if (typeof value !== 'object' || value === null) return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.createdAt === 'string' &&
    typeof p.updatedAt === 'string' &&
    p.schemaVersion === SAVED_PRESET_SCHEMA_VERSION &&
    typeof p.scenario === 'object' &&
    p.scenario !== null
  );
}
