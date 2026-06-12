import { z } from 'zod';
import { mortgageRatesReferenceSchema } from './mortgage-rates/reference';
import { equityIndexReferenceSchema } from './equity-index/reference';
import { landUseFeeReferenceSchema } from './land-use-fee/reference';
import { cpiInflationReferenceSchema } from './cpi-inflation/reference';
import { housePriceIndexReferenceSchema } from './house-price-index/reference';
import { propertyPricesRentsReferenceSchema } from './property-prices-rents/reference';
import { maintenanceReferenceSchema } from './maintenance/reference';

// The assembled reference-data document, composed of per-concept slices.
// Each slice lives in its own subfolder and is nested under its concept
// name here so slices stay self-contained and free of name collisions.
export const referenceDataSchema = z.object({
  mortgageRates: mortgageRatesReferenceSchema,
  equityIndex: equityIndexReferenceSchema,
  landUseFee: landUseFeeReferenceSchema,
  cpiInflation: cpiInflationReferenceSchema,
  housePriceIndex: housePriceIndexReferenceSchema,
  propertyPricesRents: propertyPricesRentsReferenceSchema,
  maintenance: maintenanceReferenceSchema,
});

export type ReferenceData = z.infer<typeof referenceDataSchema>;

export function parseReferenceData(input: unknown): ReferenceData {
  return referenceDataSchema.parse(input);
}
