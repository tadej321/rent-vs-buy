import { z } from 'zod';

// The equity-index slice of the assembled reference-data document.
// Domain: persistence. Assembled with sibling slices into the full
// reference-data document elsewhere.
export const equityIndexReferenceSchema = z.object({
  equityIndexNominalReturnAnnualPercent: z.number().min(-1).max(1),
});

export type EquityIndexReference = z.infer<typeof equityIndexReferenceSchema>;

export function parseEquityIndexReference(input: unknown): EquityIndexReference {
  return equityIndexReferenceSchema.parse(input);
}
