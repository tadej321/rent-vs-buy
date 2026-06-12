import { z } from 'zod';

// What an ingestion adapter returns to the orchestrator for the equity-index
// long-run return parameter. Domain: ingestion. Decoupled from the
// reference-data shape so the adapter can evolve without touching the
// persisted contract.
export const equityIndexIngestionSchema = z.object({
  equityIndexNominalReturnAnnualPercent: z.number().min(-1).max(1),
});

export type EquityIndexIngestion = z.infer<typeof equityIndexIngestionSchema>;

export function parseEquityIndexIngestion(input: unknown): EquityIndexIngestion {
  return equityIndexIngestionSchema.parse(input);
}
