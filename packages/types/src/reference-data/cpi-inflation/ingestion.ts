import { z } from 'zod';

// What an ingestion adapter returns to the orchestrator for consumer-price
// inflation. The value is the YoY total CPI rate (%, not the index level).
export const cpiInflationIngestionSchema = z.object({
  inflationCpi: z.number().min(-50).max(100),
});

export type CpiInflationIngestion = z.infer<typeof cpiInflationIngestionSchema>;

export function parseCpiInflationIngestion(input: unknown): CpiInflationIngestion {
  return cpiInflationIngestionSchema.parse(input);
}
