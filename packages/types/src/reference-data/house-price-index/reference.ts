import { z } from 'zod';

const regionalRate = z.number().min(-50).max(100);

// The HPI slice of the assembled reference-data document.
export const housePriceIndexReferenceSchema = z.object({
  appreciationRateByRegion: z.object({
    ljubljana: regionalRate,
    coast: regionalRate,
    rest: regionalRate,
  }),
});

export type HousePriceIndexReference = z.infer<typeof housePriceIndexReferenceSchema>;

export function parseHousePriceIndexReference(input: unknown): HousePriceIndexReference {
  return housePriceIndexReferenceSchema.parse(input);
}
