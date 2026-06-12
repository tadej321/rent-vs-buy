import {
  parseMunicipalitiesIngestion,
  type MunicipalitiesIngestion,
} from '@rent-vs-buy/types';
import { IngestionAdapter } from './ingestion-adapter';
import { SursService, SURS_TABLES, type SursDimensionMember } from '../../services/surs/surs-service';

// Canonical municipality codelist sourced from SURS PX-Web. SURS publishes
// the OBČINE dimension on many tables; we read it from the population table
// because that table is stable and well-maintained.
//
// SURS returns one extra "0"/"SLOVENIJA" pseudo-member for the national
// aggregate — dropped here, since it is not an občina.

const NATIONAL_AGGREGATE_CODE = '0';

export class MunicipalitiesAdapter extends IngestionAdapter<MunicipalitiesIngestion> {
  override readonly sourceId = 'SURS_PXWEB.OBCINE';
  override readonly description =
    'Slovenian municipality codelist (SI-MID code + name) — SURS PX-Web OBČINE dimension';

  constructor(private readonly surs: SursService = new SursService()) {
    super();
  }

  // Memoised per instance so the orchestrator and PropertyPricesRentsAdapter
  // share one SURS call within a single refresh run.
  private cached: Promise<MunicipalitiesIngestion[]> | undefined;

  async fetch(): Promise<MunicipalitiesIngestion[]> {
    if (!this.cached) {
      this.cached = (async () => {
        const members = await this.surs.fetchDimensionMembers(
          SURS_TABLES.populationByMunicipality,
          'OBČINE',
        );
        return [this.validate(buildMunicipalities(members))];
      })();
    }
    return this.cached;
  }

  validate(raw: unknown): MunicipalitiesIngestion {
    return parseMunicipalitiesIngestion(raw);
  }
}

// Exported for tests.
export function buildMunicipalities(
  members: ReadonlyArray<SursDimensionMember>,
): MunicipalitiesIngestion {
  const byCode: MunicipalitiesIngestion['byCode'] = {};
  for (const m of members) {
    if (m.code === NATIONAL_AGGREGATE_CODE) continue;
    // SURS sometimes returns 1- or 2-digit codes when the source PX file
    // hasn't padded them; normalise to the canonical 3-digit SI-MID form so
    // downstream consumers can match against GURS Posel.SifraObcine.
    const padded = m.code.padStart(3, '0');
    const name = preferredName(m.label);
    byCode[padded] = { name, slug: slugify(name) };
  }
  return { byCode };
}

// SURS labels bilingual municipalities as "Slovenian/Italian" or
// "Slovenian/Hungarian" (e.g. "Koper/Capodistria", "Lendava/Lendva"). The
// calculator uses the Slovenian form as the canonical name.
function preferredName(label: string): string {
  const slash = label.indexOf('/');
  return slash === -1 ? label.trim() : label.slice(0, slash).trim();
}

// ASCII-fold Slovenian-specific characters and kebab-case the result.
// Standalone helper rather than a dependency on a slugify lib — the rules
// are small and deterministic and we want them obvious in source.
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'd')
    .replace(/[–]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/^-+|-+$/g, '');
}
