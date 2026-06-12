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
    return parsed.filter(isValidStoredPreset);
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

// Top-level shape check only. We deliberately don't deep-validate the scenario
// (BuyParameters has 30+ fields and that surface changes); schemaVersion is the
// versioning seam — bump it when the scenario shape changes incompatibly and
// older entries will be dropped silently by this guard.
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
