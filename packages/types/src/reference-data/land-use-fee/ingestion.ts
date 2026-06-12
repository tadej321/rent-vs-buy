import { z } from 'zod';

// What an ingestion adapter returns to the orchestrator for the per-municipality
// land-use fee — annual building-land use charge known in Slovenia as NUSZ
// (Nadomestilo za uporabo stavbnega zemljišča). One record per municipality,
// sourced from the local ordinance published in the Official Gazette of RS.
//
// Annual fee = pointValueEuro × pointsPerSquareMeter × dwellingArea.
export const landUseFeeIngestionRecordSchema = z.object({
  municipalityId: z.string().min(1),
  municipalityName: z.string().min(1),
  pointValueEuro: z.number().positive(),
  pointsPerSquareMeter: z.number().positive(),
  description: z.string().min(1),
  legalSource: z.string().min(1),
});

export type LandUseFeeIngestionRecord = z.infer<typeof landUseFeeIngestionRecordSchema>;

export function parseLandUseFeeIngestionRecord(input: unknown): LandUseFeeIngestionRecord {
  return landUseFeeIngestionRecordSchema.parse(input);
}
