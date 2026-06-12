import { logger } from 'firebase-functions';
import {
  parseCpiInflationReference,
  parseEquityIndexReference,
  parseHousePriceIndexReference,
  parseLandUseFeeReference,
  parseMaintenanceReference,
  parseMortgageRatesReference,
  parseMunicipalitiesReference,
  parsePropertyPricesRentsReference,
  type LandUseFeeIngestionRecord,
  type LandUseFeeReference,
  type MunicipalitiesIngestion,
  type PropertyPricesRentsIngestion,
  type PropertyPricesRentsReference,
  type ReferenceData,
} from '@rent-vs-buy/types';

import { MunicipalitiesService, ReferenceDataService } from '@rent-vs-buy/services';
import { GursService } from '../services/gurs/gurs-service';
import { CpiInflationAdapter } from './ingestion/cpi-inflation';
import { EquityIndexAdapter } from './ingestion/equity-index';
import { HousePriceIndexAdapter } from './ingestion/house-price-index';
import { LandUseFeeAdapter } from './ingestion/land-use-fee';
import { MaintenanceAdapter } from './ingestion/maintenance';
import { MortgageRatesAdapter } from './ingestion/mortgage-rates';
import { MunicipalitiesAdapter } from './ingestion/municipalities';
import {
  PropertyPricesRentsAdapter,
  normalizeObcinaName,
} from './ingestion/property-prices-rents';

// Pure orchestrator. Calls each adapter, parses its output into the reference
// slice, composes the `ReferenceData` document, hands it to the persistence
// service. No precedence logic, no merge ordering, no per-source conditionals.

export type RefreshDeps = {
  referenceDataService: ReferenceDataService;
  municipalitiesService: MunicipalitiesService;
  mortgageRates: MortgageRatesAdapter;
  equityIndex: EquityIndexAdapter;
  landUseFee: LandUseFeeAdapter;
  cpiInflation: CpiInflationAdapter;
  housePriceIndex: HousePriceIndexAdapter;
  municipalities: MunicipalitiesAdapter;
  propertyPricesRents: PropertyPricesRentsAdapter;
  maintenance: MaintenanceAdapter;
};

export async function refreshReferenceData(
  deps: RefreshDeps = defaultDeps(),
): Promise<void> {
  const [
    [mortgageRates],
    [equityIndex],
    landUseFeeRecords,
    [cpiInflation],
    [housePriceIndex],
    [municipalities],
    [propertyPricesRents],
    [maintenance],
  ] = await Promise.all([
    deps.mortgageRates.fetch(),
    deps.equityIndex.fetch(),
    deps.landUseFee.fetch(),
    deps.cpiInflation.fetch(),
    deps.housePriceIndex.fetch(),
    deps.municipalities.fetch(),
    deps.propertyPricesRents.fetch(),
    deps.maintenance.fetch(),
  ]);

  const referenceData: ReferenceData = {
    mortgageRates: parseMortgageRatesReference(mortgageRates),
    equityIndex: parseEquityIndexReference(equityIndex),
    landUseFee: parseLandUseFeeReference(nestLandUseFeeRecords(landUseFeeRecords)),
    cpiInflation: parseCpiInflationReference(cpiInflation),
    housePriceIndex: parseHousePriceIndexReference(housePriceIndex),
    propertyPricesRents: parsePropertyPricesRentsReference(
      stripNationalMedians(propertyPricesRents),
    ),
    maintenance: parseMaintenanceReference(maintenance),
  };

  const [referenceDataId, municipalitiesId] = await Promise.all([
    deps.referenceDataService.create(referenceData),
    deps.municipalitiesService.create(parseMunicipalitiesReference(municipalities)),
  ]);
  logger.info(
    `refreshReferenceData: wrote reference-data ${referenceDataId}, municipalities ${municipalitiesId}`,
  );
}

function stripNationalMedians(
  ingestion: PropertyPricesRentsIngestion,
): PropertyPricesRentsReference {
  const {
    nationalMedianPricePerM2Apartment: _a,
    nationalMedianPricePerM2House: _h,
    ...rest
  } = ingestion;
  void _a;
  void _h;
  return rest;
}

function nestLandUseFeeRecords(
  records: ReadonlyArray<LandUseFeeIngestionRecord>,
): LandUseFeeReference {
  const byMunicipality: LandUseFeeReference['byMunicipality'] = {};
  for (const r of records) {
    byMunicipality[r.municipalityId] = {
      pointValueEuro: r.pointValueEuro,
      pointsPerSquareMeter: r.pointsPerSquareMeter,
    };
  }
  return { byMunicipality };
}

function defaultDeps(): RefreshDeps {
  // Shared instances: the orchestrator calls each adapter's fetch() directly
  // AND PropertyPricesRentsAdapter calls MunicipalitiesAdapter via its map
  // provider. Sharing the instances means the (memoised) SURS and GURS
  // downloads each run once per refresh.
  const municipalities = new MunicipalitiesAdapter();
  const propertyPricesRents = new PropertyPricesRentsAdapter(
    new GursService(),
    async () => buildMunicipalityNameToSlugMap(await municipalities.fetch()),
  );
  return {
    referenceDataService: new ReferenceDataService(),
    municipalitiesService: new MunicipalitiesService(),
    mortgageRates: new MortgageRatesAdapter(),
    equityIndex: new EquityIndexAdapter(),
    landUseFee: new LandUseFeeAdapter(),
    cpiInflation: new CpiInflationAdapter(),
    housePriceIndex: new HousePriceIndexAdapter(),
    municipalities,
    propertyPricesRents,
    maintenance: new MaintenanceAdapter(),
  };
}

export function buildMunicipalityCodeToSlugMap(
  slices: ReadonlyArray<MunicipalitiesIngestion>,
): Record<string, string> {
  const [first] = slices;
  if (!first) throw new Error('refreshReferenceData: MunicipalitiesAdapter returned no slice');
  const map: Record<string, string> = {};
  for (const [code, entry] of Object.entries(first.byCode)) {
    map[code] = entry.slug;
  }
  return map;
}

// Projects MunicipalitiesAdapter output into a name→slug map keyed by the
// normalised (uppercase, NFC, hyphens collapsed) SURS name. The
// PropertyPricesRentsAdapter looks up rows by the same normalised form of
// the ETN OBCINA field.
export function buildMunicipalityNameToSlugMap(
  slices: ReadonlyArray<MunicipalitiesIngestion>,
): Record<string, string> {
  const [first] = slices;
  if (!first) throw new Error('refreshReferenceData: MunicipalitiesAdapter returned no slice');
  const map: Record<string, string> = {};
  for (const entry of Object.values(first.byCode)) {
    map[normalizeObcinaName(entry.name)] = entry.slug;
  }
  return map;
}
