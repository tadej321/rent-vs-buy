import { z } from 'zod';

// The CPI-inflation slice of the assembled reference-data document.
export const cpiInflationReferenceSchema = z.object({
  inflationCpi: z.number().min(-50).max(100),
});

export type CpiInflationReference = z.infer<typeof cpiInflationReferenceSchema>;

export function parseCpiInflationReference(input: unknown): CpiInflationReference {
  return cpiInflationReferenceSchema.parse(input);
}
