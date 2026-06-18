import { describe, it, expect } from 'vitest';
import {
  joinLeaseRows,
  joinPurchaseRows,
  parseLeaseDelistavb,
  parseLeasePosli,
  parsePurchaseDelistavb,
  parsePurchasePosli,
  parseSifranti,
} from '../../../../apps/functions/src/lib/services/gurs/gurs-csv';
import { validateAgainstSifrant } from '../../../../apps/functions/src/lib/services/gurs/gurs-codelist';

describe('parsePurchasePosli', () => {
  it('parses minimum required columns and converts date to ISO', () => {
    const csv = [
      'ID_POSLA,VRSTA_KUPOPRODAJNEGA_POSLA,DATUM_SKLENITVE_POGODBE,TRZNOST_POSLA,LETO',
      '12345,1,15.06.2024,1,2024',
    ].join('\n');
    const rows = parsePurchasePosli(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      idPosla: '12345',
      contractDate: '2024-06-15',
      trznostCode: '1',
      dealKindCode: '1',
      year: 2024,
    });
  });

  it('leaves contractDate undefined when DATUM_SKLENITVE_POGODBE is empty', () => {
    const csv = [
      'ID_POSLA,VRSTA_KUPOPRODAJNEGA_POSLA,DATUM_SKLENITVE_POGODBE,TRZNOST_POSLA,LETO',
      '99,1,,1,2024',
    ].join('\n');
    expect(parsePurchasePosli(csv)[0].contractDate).toBeUndefined();
  });
});

describe('parsePurchaseDelistavb', () => {
  it('parses building-part rows including uppercase OBCINA', () => {
    const csv = [
      'ID_POSLA,OBCINA,VRSTA_DELA_STAVBE,LETO_IZGRADNJE_DELA_STAVBE,POVRSINA_DELA_STAVBE,POGODBENA_CENA_DELA_STAVBE',
      '12345,LJUBLJANA,2,1985,60,180000',
    ].join('\n');
    const rows = parsePurchaseDelistavb(csv);
    expect(rows[0]).toEqual({
      idPosla: '12345',
      obcinaName: 'LJUBLJANA',
      propertyKindCode: '2',
      yearBuilt: 1985,
      areaM2: 60,
      contractPriceEur: 180000,
    });
  });

  it('leaves optional numerics undefined when empty', () => {
    const csv = [
      'ID_POSLA,OBCINA,VRSTA_DELA_STAVBE,LETO_IZGRADNJE_DELA_STAVBE,POVRSINA_DELA_STAVBE,POGODBENA_CENA_DELA_STAVBE',
      '12345,LJUBLJANA,2,,,',
    ].join('\n');
    const row = parsePurchaseDelistavb(csv)[0];
    expect(row.yearBuilt).toBeUndefined();
    expect(row.areaM2).toBeUndefined();
    expect(row.contractPriceEur).toBeUndefined();
  });

  it('uses usable area (UPORABNA_POVRSINA) over gross building-part area', () => {
    const csv = [
      'ID_POSLA,OBCINA,VRSTA_DELA_STAVBE,POVRSINA_DELA_STAVBE,UPORABNA_POVRSINA,POGODBENA_CENA_DELA_STAVBE',
      '12345,LJUBLJANA,2,61,54,180000',
    ].join('\n');
    expect(parsePurchaseDelistavb(csv)[0].areaM2).toBe(54);
  });

  it('falls back to gross area when usable area is blank or non-positive', () => {
    const csv = [
      'ID_POSLA,OBCINA,VRSTA_DELA_STAVBE,POVRSINA_DELA_STAVBE,UPORABNA_POVRSINA,POGODBENA_CENA_DELA_STAVBE',
      '1,LJUBLJANA,2,61,,180000',
      '2,LJUBLJANA,2,61,0,180000',
    ].join('\n');
    const rows = parsePurchaseDelistavb(csv);
    expect(rows[0].areaM2).toBe(61);
    expect(rows[1].areaM2).toBe(61);
  });
});

describe('parseLeasePosli', () => {
  it('parses rent-deal posli rows', () => {
    const csv = [
      'ID_POSLA,VRSTA_NAJEMNEGA_POSLA,DATUM_ZACETKA_NAJEMA,TRZNOST_POSLA,LETO',
      '777,1,01.04.2024,1,2024',
    ].join('\n');
    expect(parseLeasePosli(csv)[0]).toEqual({
      idPosla: '777',
      contractStartDate: '2024-04-01',
      trznostCode: '1',
      dealKindCode: '1',
      year: 2024,
    });
  });
});

describe('parseLeaseDelistavb', () => {
  it('parses rent-deal building-part rows', () => {
    const csv = [
      'ID_POSLA,OBCINA,VRSTA_ODDANIH_PROSTOROV,POVRSINA_ODDANIH_PROSTOROV,POGODBENA_NAJEMNINA_POSAMEZNIH_ODDANIH_PROSTOROV',
      '777,KOPER,2,50,650',
    ].join('\n');
    expect(parseLeaseDelistavb(csv)[0]).toEqual({
      idPosla: '777',
      obcinaName: 'KOPER',
      spaceKindCode: '2',
      areaM2: 50,
      monthlyRentEur: 650,
    });
  });

  it('uses usable rented-premises area over gross rented-premises area', () => {
    const csv = [
      'ID_POSLA,OBCINA,VRSTA_ODDANIH_PROSTOROV,POVRSINA_ODDANIH_PROSTOROV,UPORABNA_POVRSINA_ODDANIH_PROSTOROV,POGODBENA_NAJEMNINA_POSAMEZNIH_ODDANIH_PROSTOROV',
      '777,KOPER,2,55,52,650',
    ].join('\n');
    expect(parseLeaseDelistavb(csv)[0].areaM2).toBe(52);
  });

  it('falls back to gross rented-premises area when usable is blank', () => {
    const csv = [
      'ID_POSLA,OBCINA,VRSTA_ODDANIH_PROSTOROV,POVRSINA_ODDANIH_PROSTOROV,UPORABNA_POVRSINA_ODDANIH_PROSTOROV,POGODBENA_NAJEMNINA_POSAMEZNIH_ODDANIH_PROSTOROV',
      '777,KOPER,2,55,,650',
    ].join('\n');
    expect(parseLeaseDelistavb(csv)[0].areaM2).toBe(55);
  });
});

describe('parseSifranti', () => {
  it('groups codes by sifrant name', () => {
    const csv = [
      'ID,SIFRANT,NUMERICNA_VREDNOST,OPIS',
      '6,Vrsta dela stavbe,1,Stanovanjska hiša',
      '6,Vrsta dela stavbe,2,Stanovanje',
      '88,Tržnost posla,1,Tržen posel',
    ].join('\n');
    const sifrant = parseSifranti(csv);
    expect(sifrant['Vrsta dela stavbe']).toEqual({ '1': 'Stanovanjska hiša', '2': 'Stanovanje' });
    expect(sifrant['Tržnost posla']).toEqual({ '1': 'Tržen posel' });
  });

  it('handles quoted fields containing commas', () => {
    const csv = [
      'ID,SIFRANT,NUMERICNA_VREDNOST,OPIS',
      '10,Test,1,"Multi, comma value"',
    ].join('\n');
    expect(parseSifranti(csv).Test['1']).toBe('Multi, comma value');
  });
});

describe('joinPurchaseRows', () => {
  it('inner-joins delistavb to posli on ID_POSLA', () => {
    const posli = [
      { idPosla: 'A', contractDate: '2024-06-15', trznostCode: '1', dealKindCode: '1', year: 2024 },
      { idPosla: 'B', contractDate: '2024-07-01', trznostCode: '3', dealKindCode: '1', year: 2024 },
    ];
    const delistavb = [
      { idPosla: 'A', obcinaName: 'LJUBLJANA', propertyKindCode: '2', yearBuilt: 1985, areaM2: 60, contractPriceEur: 180000 },
      { idPosla: 'C', obcinaName: 'KRANJ', propertyKindCode: '1', yearBuilt: 2000, areaM2: 120, contractPriceEur: 250000 },
    ];
    const rows = joinPurchaseRows(posli, delistavb);
    expect(rows).toHaveLength(1);
    expect(rows[0].idPosla).toBe('A');
    expect(rows[0].trznostCode).toBe('1');
    expect(rows[0].obcinaName).toBe('LJUBLJANA');
  });
});

describe('joinLeaseRows', () => {
  it('inner-joins delistavb to posli on ID_POSLA', () => {
    const posli = [{ idPosla: 'X', contractStartDate: '2024-04-01', trznostCode: '1', dealKindCode: '1', year: 2024 }];
    const delistavb = [
      { idPosla: 'X', obcinaName: 'KOPER', spaceKindCode: '2', areaM2: 50, monthlyRentEur: 650 },
      { idPosla: 'Y', obcinaName: 'CELJE', spaceKindCode: '2', areaM2: 40, monthlyRentEur: 400 },
    ];
    const rows = joinLeaseRows(posli, delistavb);
    expect(rows).toHaveLength(1);
    expect(rows[0].idPosla).toBe('X');
  });
});

describe('validateAgainstSifrant', () => {
  it('passes when expected labels match', () => {
    const sifrant = {
      'Vrsta dela stavbe': { '1': 'Stanovanjska hiša', '2': 'Stanovanje' },
      'Vrsta oddanih prostorov': {
        '1': 'Stanovanjska hiša',
        '2': 'Stanovanje',
        '16': 'Stanovanjska soba ali sobe',
      },
      'Tržnost posla': {
        '1': 'Tržen posel',
        '2': 'Tržen posel – neustrezni podatki',
        '5': 'V preverjanju',
      },
      'Vrsta kupoprodajnega posla': { '1': 'Prodaja nepremičnin na prostem trgu' },
      'Vrsta najemnega posla': { '1': 'Oddajanje stavb ali njihovih delov na prostem trgu' },
    };
    expect(() => validateAgainstSifrant(sifrant)).not.toThrow();
  });

  it('throws when a code label drifts from expectation', () => {
    const sifrant = {
      'Vrsta dela stavbe': { '1': 'Stanovanjska hiša', '2': 'Nekaj drugega' },
    };
    expect(() => validateAgainstSifrant(sifrant)).toThrow(/šifrant drift/);
  });
});
