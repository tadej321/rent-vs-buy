import {
  SAVED_PRESET_SCHEMA_VERSION,
  type ComparisonScenario,
  type SavedPreset,
} from '@rent-vs-buy/types';
import type { PresetRepository } from '../infrastructure/preset-repository';

export interface PresetService {
  list(): SavedPreset[];
  saveAs(name: string, scenario: ComparisonScenario): SavedPreset;
  load(id: string): ComparisonScenario | null;
  update(id: string, scenario: ComparisonScenario): SavedPreset;
  rename(id: string, name: string): SavedPreset;
  delete(id: string): void;
}

export class PresetNotFoundError extends Error {
  constructor(id: string) {
    super(`Preset ${id} not found`);
    this.name = 'PresetNotFoundError';
  }
}

type IdFactory = () => string;
type ClockFn = () => Date;

export class DefaultPresetService implements PresetService {
  constructor(
    private readonly repo: PresetRepository,
    private readonly newId: IdFactory = () => crypto.randomUUID(),
    private readonly now: ClockFn = () => new Date(),
  ) {}

  list(): SavedPreset[] {
    return this.repo.list();
  }

  saveAs(name: string, scenario: ComparisonScenario): SavedPreset {
    const trimmed = name.trim();
    if (trimmed === '') throw new Error('Preset name must not be empty');
    const stamp = this.now().toISOString();
    const preset: SavedPreset = {
      id: this.newId(),
      name: trimmed,
      createdAt: stamp,
      updatedAt: stamp,
      schemaVersion: SAVED_PRESET_SCHEMA_VERSION,
      scenario,
    };
    this.repo.upsert(preset);
    return preset;
  }

  load(id: string): ComparisonScenario | null {
    return this.repo.get(id)?.scenario ?? null;
  }

  update(id: string, scenario: ComparisonScenario): SavedPreset {
    const existing = this.repo.get(id);
    if (existing === null) throw new PresetNotFoundError(id);
    const next: SavedPreset = {
      ...existing,
      scenario,
      updatedAt: this.now().toISOString(),
    };
    this.repo.upsert(next);
    return next;
  }

  rename(id: string, name: string): SavedPreset {
    const trimmed = name.trim();
    if (trimmed === '') throw new Error('Preset name must not be empty');
    const existing = this.repo.get(id);
    if (existing === null) throw new PresetNotFoundError(id);
    const next: SavedPreset = {
      ...existing,
      name: trimmed,
      updatedAt: this.now().toISOString(),
    };
    this.repo.upsert(next);
    return next;
  }

  delete(id: string): void {
    this.repo.delete(id);
  }
}
