import { z } from 'zod';

// What an ingestion adapter returns to the orchestrator for mortgage rates.
// Domain: ingestion. Decoupled from the reference-data shape so the adapter
// can evolve (raw period labels, observation timestamps, etc.) without
// touching the Firestore contract.
export const mortgageRatesIngestionSchema = z.object({
  mortgageRateFixed: z.number().nonnegative().max(50),
  mortgageRateVariable: z.number().nonnegative().max(50),
});

export type MortgageRatesIngestion = z.infer<typeof mortgageRatesIngestionSchema>;

export function parseMortgageRatesIngestion(input: unknown): MortgageRatesIngestion {
  return mortgageRatesIngestionSchema.parse(input);
}
