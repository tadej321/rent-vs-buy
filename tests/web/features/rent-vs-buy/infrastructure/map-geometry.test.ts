import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MUNICIPALITIES, REGIONS } from '@/features/rent-vs-buy/presentation/scenario-form/municipalities';

interface GeoMuni {
  slug: string;
  regionId: number;
}
interface Geo {
  regions: { id: number }[];
  munis: GeoMuni[];
}

// Committed asset from scripts/generate-map-geometry.mjs — validate it stays in
// sync with the catalog (slug + regionId) so the runtime join can't silently drop shapes.
const geo: Geo = JSON.parse(
  readFileSync(join(process.cwd(), 'apps/web/public/map/slovenia-geometry.json'), 'utf8'),
);

describe('slovenia-geometry.json', () => {
  it('has 12 regions and 212 municipalities', () => {
    expect(geo.regions.length).toBe(12);
    expect(geo.munis.length).toBe(212);
  });

  it('every municipality slug exists in the catalog with the same regionId', () => {
    const bySlug = new Map(MUNICIPALITIES.map((m) => [m.slug, m]));
    for (const m of geo.munis) {
      const cat = bySlug.get(m.slug);
      expect(cat, `slug ${m.slug} missing from catalog`).toBeTruthy();
      expect(m.regionId).toBe(cat!.regionId);
    }
  });

  it('region ids match the catalog', () => {
    const sorted = (xs: number[]) => xs.slice().sort((a, b) => a - b);
    expect(sorted(geo.regions.map((r) => r.id))).toEqual(sorted(REGIONS.map((r) => r.id)));
  });
});
