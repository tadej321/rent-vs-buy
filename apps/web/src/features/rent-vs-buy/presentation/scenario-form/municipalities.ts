import {
  MUNICIPALITIES,
  REGIONS,
  type MunicipalityEntry,
  type RegionEntry,
} from './municipality-catalog';

export { MUNICIPALITIES, REGIONS };
export type { MunicipalityEntry, RegionEntry };

// Default selection — Ljubljana. Its slug matches the reference-data key.
export const DEFAULT_MUNICIPALITY_SLUG = 'ljubljana';

const BY_SLUG = new Map(MUNICIPALITIES.map((m) => [m.slug, m]));

export function municipalityName(slug: string): string {
  return BY_SLUG.get(slug)?.name ?? slug;
}

export function regionIdForMunicipality(slug: string): number | undefined {
  return BY_SLUG.get(slug)?.regionId;
}

export function municipalitiesInRegion(regionId: number): MunicipalityEntry[] {
  return MUNICIPALITIES.filter((m) => m.regionId === regionId);
}
