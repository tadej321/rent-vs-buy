import type { SavedPreset } from '@rent-vs-buy/types';

export interface PresetRepository {
  list(): SavedPreset[];
  get(id: string): SavedPreset | null;
  upsert(preset: SavedPreset): void;
  delete(id: string): void;
}

export const PRESETS_STORAGE_KEY = 'rent-vs-buy/presets/v1';
