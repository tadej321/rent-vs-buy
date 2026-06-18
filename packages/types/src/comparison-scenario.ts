import type { BuyParameters } from './buy-parameters';
import type { RentParameters } from './rent-parameters';

export type ComparisonScenario = {
  buy: BuyParameters;
  rent: RentParameters;
  horizonYears: number;
  discountRate: number;
  investmentEnabled: boolean;
};

export const SAVED_PRESET_SCHEMA_VERSION = 3 as const;

export type SavedPreset = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  schemaVersion: typeof SAVED_PRESET_SCHEMA_VERSION;
  scenario: ComparisonScenario;
};
