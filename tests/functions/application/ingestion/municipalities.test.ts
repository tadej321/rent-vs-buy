import { describe, it, expect, vi } from 'vitest';
import {
  MunicipalitiesAdapter,
  buildMunicipalities,
  slugify,
} from '../../../../apps/functions/src/lib/application/ingestion/municipalities';
import {
  buildMunicipalityCodeToSlugMap,
  buildMunicipalityNameToSlugMap,
} from '../../../../apps/functions/src/lib/application/refresh-reference-data';
import {
  SursService,
  type SursDimensionMember,
} from '../../../../apps/functions/src/lib/services/surs/surs-service';

function fakeSurs(members: SursDimensionMember[]): SursService {
  return {
    fetchDimensionMembers: vi.fn(async () => members),
  } as unknown as SursService;
}

describe('slugify', () => {
  it('lowercases and replaces spaces with hyphens', () => {
    expect(slugify('Nova Gorica')).toBe('nova-gorica');
  });

  it('ASCII-folds Slovenian diacritics', () => {
    expect(slugify('Šempeter')).toBe('sempeter');
    expect(slugify('Žužemberk')).toBe('zuzemberk');
    expect(slugify('Črnomelj')).toBe('crnomelj');
  });

  it('collapses surrounding spaces around hyphens', () => {
    expect(slugify('Dobrova - Polhov Gradec')).toBe('dobrova-polhov-gradec');
    expect(slugify('Hoče - Slivnica')).toBe('hoce-slivnica');
  });

  it('normalises en-dashes to hyphens', () => {
    expect(slugify('Dobrova–Polhov Gradec')).toBe('dobrova-polhov-gradec');
  });
});

describe('buildMunicipalities', () => {
  it('drops the "0"/"SLOVENIJA" national-aggregate pseudo-member', () => {
    const result = buildMunicipalities([
      { code: '0', label: 'SLOVENIJA' },
      { code: '061', label: 'Ljubljana' },
    ]);
    expect(Object.keys(result.byCode)).toEqual(['061']);
  });

  it('keeps only the Slovenian half of bilingual labels', () => {
    const result = buildMunicipalities([{ code: '050', label: 'Koper/Capodistria' }]);
    expect(result.byCode['050']).toEqual({ name: 'Koper', slug: 'koper' });
  });

  it('zero-pads sub-3-digit codes to canonical SI-MID form', () => {
    const result = buildMunicipalities([{ code: '1', label: 'Ajdovščina' }]);
    expect(result.byCode['001']).toEqual({ name: 'Ajdovščina', slug: 'ajdovscina' });
  });
});

describe('MunicipalitiesAdapter', () => {
  it('returns a slice with the OBČINE dimension members', async () => {
    const adapter = new MunicipalitiesAdapter(
      fakeSurs([
        { code: '0', label: 'SLOVENIJA' },
        { code: '061', label: 'Ljubljana' },
        { code: '050', label: 'Koper/Capodistria' },
      ]),
    );
    const [slice] = await adapter.fetch();
    expect(slice.byCode['061']).toEqual({ name: 'Ljubljana', slug: 'ljubljana' });
    expect(slice.byCode['050']).toEqual({ name: 'Koper', slug: 'koper' });
    expect(slice.byCode['0']).toBeUndefined();
  });

  it('memoises fetch so repeated calls hit SURS once', async () => {
    const surs = fakeSurs([{ code: '061', label: 'Ljubljana' }]);
    const adapter = new MunicipalitiesAdapter(surs);
    await adapter.fetch();
    await adapter.fetch();
    expect(surs.fetchDimensionMembers).toHaveBeenCalledTimes(1);
  });
});

describe('orchestrator map projections', () => {
  const slice = {
    byCode: {
      '061': { name: 'Ljubljana', slug: 'ljubljana' },
      '050': { name: 'Koper', slug: 'koper' },
      '084': { name: 'Nova Gorica', slug: 'nova-gorica' },
    },
  };

  it('buildMunicipalityCodeToSlugMap projects code → slug', () => {
    expect(buildMunicipalityCodeToSlugMap([slice])).toEqual({
      '061': 'ljubljana',
      '050': 'koper',
      '084': 'nova-gorica',
    });
  });

  it('buildMunicipalityNameToSlugMap normalises names to match ETN OBCINA form', () => {
    const map = buildMunicipalityNameToSlugMap([slice]);
    expect(map.LJUBLJANA).toBe('ljubljana');
    expect(map.KOPER).toBe('koper');
    expect(map['NOVA GORICA']).toBe('nova-gorica');
  });

  it('both helpers throw when no slice is provided', () => {
    expect(() => buildMunicipalityCodeToSlugMap([])).toThrow();
    expect(() => buildMunicipalityNameToSlugMap([])).toThrow();
  });
});
