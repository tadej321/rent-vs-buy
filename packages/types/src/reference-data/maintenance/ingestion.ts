import { z } from 'zod';

// What an ingestion adapter returns to the orchestrator for property
// maintenance — all-in annual maintenance as €/m²/year, given as the curve
// endpoints (at a new building vs. at/after `ageCapYears`) per dwelling class.
// The engine interpolates linearly between `new` and `aged` by building age.
//
// "All-in" includes routine repairs AND amortised big-ticket replacements
// (roof, heating, façade). For apartments it also nominally includes the
// mandatory reserve fund (rezervni sklad); the buy-side projection deducts the
// reserve-fund line so it is not double-counted.
const ratePerM2 = z.object({
  new: z.number().min(0).max(200),
  aged: z.number().min(0).max(200),
});

export const maintenanceIngestionSchema = z.object({
  maintenanceRatePerM2: z.object({
    apartment: ratePerM2,
    house: ratePerM2,
  }),
  ageCapYears: z.number().int().min(1).max(150),
});

export type MaintenanceIngestion = z.infer<typeof maintenanceIngestionSchema>;

export function parseMaintenanceIngestion(input: unknown): MaintenanceIngestion {
  return maintenanceIngestionSchema.parse(input);
}
