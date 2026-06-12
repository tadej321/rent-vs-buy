import { z } from 'zod';

// Persisted slice of the reference-data document carrying the canonical
// municipality list. Identical in shape to the ingestion side at the
// moment; kept as a separate schema so the persisted contract can evolve
// independently if SURS adds fields we want to ride along.
const municipalityEntrySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
});

export const municipalitiesReferenceSchema = z.object({
  byCode: z.record(z.string().regex(/^\d{3}$/), municipalityEntrySchema),
});

export type MunicipalitiesReference = z.infer<typeof municipalitiesReferenceSchema>;

export function parseMunicipalitiesReference(input: unknown): MunicipalitiesReference {
  return municipalitiesReferenceSchema.parse(input);
}
