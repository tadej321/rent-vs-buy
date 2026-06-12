import { z } from 'zod';

// The land-use-fee slice of the assembled reference-data document. Nested
// per-municipality dictionary; description/legalSource are kept on the
// ingestion side only (provenance, not consumed by the calculator).
export const landUseFeeReferenceSchema = z.object({
  byMunicipality: z.record(
    z.string().min(1),
    z.object({
      pointValueEuro: z.number().positive(),
      pointsPerSquareMeter: z.number().positive(),
    }),
  ),
});

export type LandUseFeeReference = z.infer<typeof landUseFeeReferenceSchema>;

export function parseLandUseFeeReference(input: unknown): LandUseFeeReference {
  return landUseFeeReferenceSchema.parse(input);
}
