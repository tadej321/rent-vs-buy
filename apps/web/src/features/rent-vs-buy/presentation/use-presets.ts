'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ComparisonScenario, SavedPreset } from '@rent-vs-buy/types';
import { LocalStoragePresetRepository } from '../infrastructure/local-storage-preset-repository';
import {
  DefaultPresetService,
  type PresetService,
} from '../application/preset-service';

export type UsePresetsResult = {
  presets: SavedPreset[];
  saveAs: (name: string, scenario: ComparisonScenario) => SavedPreset;
  update: (id: string, scenario: ComparisonScenario) => SavedPreset;
  rename: (id: string, name: string) => SavedPreset;
  remove: (id: string) => void;
  load: (id: string) => ComparisonScenario | null;
};

// SSR guard: Next.js renders this page on the server first; localStorage
// doesn't exist there. The service stays null until the client mounts.
function createService(): PresetService | null {
  if (typeof window === 'undefined') return null;
  return new DefaultPresetService(
    new LocalStoragePresetRepository(window.localStorage),
  );
}

export function usePresets(): UsePresetsResult {
  const service = useMemo(createService, []);
  const [presets, setPresets] = useState<SavedPreset[]>([]);

  useEffect(() => {
    if (service !== null) setPresets(service.list());
  }, [service]);

  const refresh = useCallback(() => {
    if (service !== null) setPresets(service.list());
  }, [service]);

  const saveAs = useCallback(
    (name: string, scenario: ComparisonScenario) => {
      if (service === null) throw new Error('Presets unavailable on the server');
      const preset = service.saveAs(name, scenario);
      refresh();
      return preset;
    },
    [service, refresh],
  );

  const update = useCallback(
    (id: string, scenario: ComparisonScenario) => {
      if (service === null) throw new Error('Presets unavailable on the server');
      const preset = service.update(id, scenario);
      refresh();
      return preset;
    },
    [service, refresh],
  );

  const rename = useCallback(
    (id: string, name: string) => {
      if (service === null) throw new Error('Presets unavailable on the server');
      const preset = service.rename(id, name);
      refresh();
      return preset;
    },
    [service, refresh],
  );

  const remove = useCallback(
    (id: string) => {
      if (service === null) throw new Error('Presets unavailable on the server');
      service.delete(id);
      refresh();
    },
    [service, refresh],
  );

  const load = useCallback(
    (id: string) => (service === null ? null : service.load(id)),
    [service],
  );

  return { presets, saveAs, update, rename, remove, load };
}
