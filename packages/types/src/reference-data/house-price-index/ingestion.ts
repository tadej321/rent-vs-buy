import { z } from 'zod';

const regionalRate = z.number().min(-50).max(100);

// What an ingestion adapter returns to the orchestrator for the residential
// house-price index, expressed as a YoY % rate per region.
export const housePriceIndexIngestionSchema = z.object({
  appreciationRateByRegion: z.object({
    ljubljana: regionalRate,
    coast: regionalRate,
    rest: regionalRate,
  }),
});

export type HousePriceIndexIngestion = z.infer<typeof housePriceIndexIngestionSchema>;

export function parseHousePriceIndexIngestion(input: unknown): HousePriceIndexIngestion {
  return housePriceIndexIngestionSchema.parse(input);
}
