import {
  parseLandUseFeeIngestionRecord,
  type LandUseFeeIngestionRecord,
} from '@rent-vs-buy/types';
import { IngestionAdapter } from './ingestion-adapter';

// Per-municipality building-land use fee — annual recurring charge known in
// Slovenia as NUSZ (Nadomestilo za uporabo stavbnega zemljišča). No central
// API; the top ~10 municipalities are hard-coded for v1.
// Source: Official Gazette of the Republic of Slovenia ("Uradni list RS",
// https://www.uradni-list.si) — each municipality publishes its own ordinance
// ("Odlok") and an annual point-value resolution ("Sklep o vrednosti točke").
//
// pointValueEuro:        EUR per point, set yearly per municipality.
// pointsPerSquareMeter:  representative residential, central zone — average
//                        from the local ordinance.
//
// These are *approximations sufficient for the current calculator* and must be
// re-verified before production launch. When zoned values become part of the
// calculator's input model, replace this fixture with a richer structure.

const FIXTURE: ReadonlyArray<LandUseFeeIngestionRecord> = [
  {
    municipalityId: 'ljubljana',
    municipalityName: 'Ljubljana',
    pointValueEuro: 0.000316,
    pointsPerSquareMeter: 950,
    description: 'NUSZ point value resolution (City of Ljubljana), Official Gazette of RS, 2024',
    legalSource: 'Sklep o vrednosti točke za NUSZ MOL — Uradni list RS, 2024',
  },
  {
    municipalityId: 'maribor',
    municipalityName: 'Maribor',
    pointValueEuro: 0.000256,
    pointsPerSquareMeter: 800,
    description: 'NUSZ ordinance (City of Maribor), Official Gazette of RS, 2023',
    legalSource: 'Odlok o NUSZ MOM — Uradni list RS, 2023',
  },
  {
    municipalityId: 'koper',
    municipalityName: 'Koper',
    pointValueEuro: 0.000281,
    pointsPerSquareMeter: 850,
    description: 'NUSZ ordinance (City of Koper), Official Gazette of RS, 2023',
    legalSource: 'Odlok o NUSZ MOK — Uradni list RS, 2023',
  },
  {
    municipalityId: 'kranj',
    municipalityName: 'Kranj',
    pointValueEuro: 0.000245,
    pointsPerSquareMeter: 780,
    description: 'NUSZ ordinance (City of Kranj), Official Gazette of RS, 2024',
    legalSource: 'Odlok o NUSZ Kranj — Uradni list RS, 2024',
  },
  {
    municipalityId: 'celje',
    municipalityName: 'Celje',
    pointValueEuro: 0.000231,
    pointsPerSquareMeter: 760,
    description: 'NUSZ ordinance (City of Celje), Official Gazette of RS, 2023',
    legalSource: 'Odlok o NUSZ Celje — Uradni list RS, 2023',
  },
  {
    municipalityId: 'velenje',
    municipalityName: 'Velenje',
    pointValueEuro: 0.000218,
    pointsPerSquareMeter: 720,
    description: 'NUSZ ordinance (City of Velenje), Official Gazette of RS, 2023',
    legalSource: 'Odlok o NUSZ Velenje — Uradni list RS, 2023',
  },
  {
    municipalityId: 'novo-mesto',
    municipalityName: 'Novo Mesto',
    pointValueEuro: 0.000226,
    pointsPerSquareMeter: 740,
    description: 'NUSZ ordinance (City of Novo Mesto), Official Gazette of RS, 2024',
    legalSource: 'Odlok o NUSZ Novo Mesto — Uradni list RS, 2024',
  },
  {
    municipalityId: 'murska-sobota',
    municipalityName: 'Murska Sobota',
    pointValueEuro: 0.000195,
    pointsPerSquareMeter: 680,
    description: 'NUSZ ordinance (City of Murska Sobota), Official Gazette of RS, 2023',
    legalSource: 'Odlok o NUSZ MS — Uradni list RS, 2023',
  },
  {
    municipalityId: 'ptuj',
    municipalityName: 'Ptuj',
    pointValueEuro: 0.000208,
    pointsPerSquareMeter: 700,
    description: 'NUSZ ordinance (City of Ptuj), Official Gazette of RS, 2023',
    legalSource: 'Odlok o NUSZ Ptuj — Uradni list RS, 2023',
  },
  {
    municipalityId: 'slovenj-gradec',
    municipalityName: 'Slovenj Gradec',
    pointValueEuro: 0.000201,
    pointsPerSquareMeter: 690,
    description: 'NUSZ ordinance (City of Slovenj Gradec), Official Gazette of RS, 2023',
    legalSource: 'Odlok o NUSZ Slovenj Gradec — Uradni list RS, 2023',
  },
];

export class LandUseFeeAdapter extends IngestionAdapter<LandUseFeeIngestionRecord> {
  override readonly sourceId = 'NUSZ';
  override readonly description =
    'Per-municipality building-land use fee (NUSZ) from local ordinances (Official Gazette of RS); v1 top 10 municipalities hard-coded';

  async fetch(): Promise<LandUseFeeIngestionRecord[]> {
    return FIXTURE.map((entry) => ({ ...entry }));
  }

  validate(raw: unknown): LandUseFeeIngestionRecord {
    return parseLandUseFeeIngestionRecord(raw);
  }
}

export const LAND_USE_FEE_FIXTURE = FIXTURE;
