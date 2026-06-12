import type { BuyParameters } from './buy-parameters';
import type { RentParameters } from './rent-parameters';
import type { Horizon } from './horizon';

export type ComparisonScenario = {
  buy: BuyParameters;
  rent: RentParameters;
  horizon: Horizon;
  investmentEnabled: boolean;
};

export const SAVED_PRESET_SCHEMA_VERSION = 1 as const;

export type SavedPreset = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  schemaVersion: typeof SAVED_PRESET_SCHEMA_VERSION;
  scenario: ComparisonScenario;
};
