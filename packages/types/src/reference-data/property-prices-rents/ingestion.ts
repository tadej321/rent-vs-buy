import { z } from 'zod';

const perMunicipality = z.record(z.string().min(1), z.number().finite());

// What an ingestion adapter returns to the orchestrator for property prices
// and rents. Per-municipality medians stay nested; national medians ride
// along on the ingestion shape only — they feed the maintenance concept's
// denominator and are not consumed by the calculator downstream.
export const propertyPricesRentsIngestionSchema = z.object({
  medianSalePriceEuroPerSquareMeter: z.object({
    apartment: perMunicipality,
    house: perMunicipality,
  }),
  medianRentEuroPerSquareMeter: z.object({
    apartment: perMunicipality,
    house: perMunicipality,
    studio: perMunicipality,
    room: perMunicipality,
  }),
  rentCompoundAnnualGrowthRate5YearPercent: perMunicipality,
  propertyAppreciationAnnualPercent: perMunicipality,
  nationalMedianPricePerM2Apartment: z.number().finite(),
  nationalMedianPricePerM2House: z.number().finite(),
});

export type PropertyPricesRentsIngestion = z.infer<
  typeof propertyPricesRentsIngestionSchema
>;

export function parsePropertyPricesRentsIngestion(
  input: unknown,
): PropertyPricesRentsIngestion {
  return propertyPricesRentsIngestionSchema.parse(input);
}
