import { z } from 'zod';

// Slovenian municipalities (občine) keyed by SI-MID code (zero-padded
// 3-digit string). Sourced from SURS PX-Web — the same code list GURS uses
// for ETN. `slug` is an ASCII-folded kebab-case identifier used everywhere
// in the app outside of upstream-system boundaries.
const municipalityEntrySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
});

export const municipalitiesIngestionSchema = z.object({
  byCode: z.record(z.string().regex(/^\d{3}$/), municipalityEntrySchema),
});

export type MunicipalitiesIngestion = z.infer<typeof municipalitiesIngestionSchema>;

export function parseMunicipalitiesIngestion(input: unknown): MunicipalitiesIngestion {
  return municipalitiesIngestionSchema.parse(input);
}
