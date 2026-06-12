import { z } from 'zod';

// The maintenance slice of the assembled reference-data document — all-in
// annual maintenance €/m²/year curve endpoints (new vs. aged) per dwelling
// class, plus the building age at which the curve tops out. Structurally
// identical to the ingestion shape; the orchestrator translation is a no-op.
const ratePerM2 = z.object({
  new: z.number().min(0).max(200),
  aged: z.number().min(0).max(200),
});

export const maintenanceReferenceSchema = z.object({
  maintenanceRatePerM2: z.object({
    apartment: ratePerM2,
    house: ratePerM2,
  }),
  ageCapYears: z.number().int().min(1).max(150),
});

export type MaintenanceReference = z.infer<typeof maintenanceReferenceSchema>;

export function parseMaintenanceReference(input: unknown): MaintenanceReference {
  return maintenanceReferenceSchema.parse(input);
}
