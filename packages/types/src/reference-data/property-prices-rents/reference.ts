import { z } from 'zod';

const perMunicipality = z.record(z.string().min(1), z.number().finite());

// The property-prices-rents slice of the assembled reference-data document.
// Drops the national medians from the ingestion shape — those are an APG
// (maintenance) implementation detail and are not consumed downstream.
export const propertyPricesRentsReferenceSchema = z.object({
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
});

export type PropertyPricesRentsReference = z.infer<
  typeof propertyPricesRentsReferenceSchema
>;

export function parsePropertyPricesRentsReference(
  input: unknown,
): PropertyPricesRentsReference {
  return propertyPricesRentsReferenceSchema.parse(input);
}
