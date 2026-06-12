// Shared types and string-enums consumed by multiple packages/apps.
// Anything purely behavioural (classes, functions) belongs in the relevant
// logic package, not here.

export type { Horizon } from './horizon';

export type { SIRegion, DwellingClass } from './regions';

export {
  referenceDataSchema,
  parseReferenceData,
} from './reference-data/index';
export type { ReferenceData } from './reference-data/index';

export type {
  BuyParameters,
  PropertyType,
  MortgageRateType,
} from './buy-parameters';

export type {
  RentParameters,
  FurnishedStatus,
  RentalPropertyType,
} from './rent-parameters';

export type {
  ComparisonResult,
  YearlyCashflow,
  YearlyWealth,
  InvestmentSeriesEntry,
  BuyTerminalWealth,
  RentTerminalWealth,
  AverageAnnualBuyCost,
  AverageAnnualRentCost,
} from './comparison-result';

export type { ComparisonScenario, SavedPreset } from './comparison-scenario';
export { SAVED_PRESET_SCHEMA_VERSION } from './comparison-scenario';

export type {
  BuyPurchaseBreakdown,
  BuyMortgageBreakdown,
  BuyRecurringBreakdown,
  BuyStatutoryBreakdown,
  BuyTerminalBreakdown,
  BuyProjectionYear,
  BuyProjectionResult,
} from './projections/buy';

export type {
  RentMoveInBreakdown,
  RentPaymentBreakdown,
  RentRecurringBreakdown,
  RentChurnBreakdown,
  RentTerminalBreakdown,
  RentProjectionYear,
  RentProjectionResult,
} from './projections/rent';

export type { InvestmentTranche, InvestmentTaxBreakdown } from './projections/investment';

export {
  mortgageRatesIngestionSchema,
  parseMortgageRatesIngestion,
} from './reference-data/mortgage-rates/ingestion';
export type { MortgageRatesIngestion } from './reference-data/mortgage-rates/ingestion';

export {
  mortgageRatesReferenceSchema,
  parseMortgageRatesReference,
} from './reference-data/mortgage-rates/reference';
export type { MortgageRatesReference } from './reference-data/mortgage-rates/reference';

export {
  equityIndexIngestionSchema,
  parseEquityIndexIngestion,
} from './reference-data/equity-index/ingestion';
export type { EquityIndexIngestion } from './reference-data/equity-index/ingestion';

export {
  equityIndexReferenceSchema,
  parseEquityIndexReference,
} from './reference-data/equity-index/reference';
export type { EquityIndexReference } from './reference-data/equity-index/reference';

export {
  landUseFeeIngestionRecordSchema,
  parseLandUseFeeIngestionRecord,
} from './reference-data/land-use-fee/ingestion';
export type { LandUseFeeIngestionRecord } from './reference-data/land-use-fee/ingestion';

export {
  landUseFeeReferenceSchema,
  parseLandUseFeeReference,
} from './reference-data/land-use-fee/reference';
export type { LandUseFeeReference } from './reference-data/land-use-fee/reference';

export {
  cpiInflationIngestionSchema,
  parseCpiInflationIngestion,
} from './reference-data/cpi-inflation/ingestion';
export type { CpiInflationIngestion } from './reference-data/cpi-inflation/ingestion';

export {
  cpiInflationReferenceSchema,
  parseCpiInflationReference,
} from './reference-data/cpi-inflation/reference';
export type { CpiInflationReference } from './reference-data/cpi-inflation/reference';

export {
  housePriceIndexIngestionSchema,
  parseHousePriceIndexIngestion,
} from './reference-data/house-price-index/ingestion';
export type { HousePriceIndexIngestion } from './reference-data/house-price-index/ingestion';

export {
  housePriceIndexReferenceSchema,
  parseHousePriceIndexReference,
} from './reference-data/house-price-index/reference';
export type { HousePriceIndexReference } from './reference-data/house-price-index/reference';

export {
  propertyPricesRentsIngestionSchema,
  parsePropertyPricesRentsIngestion,
} from './reference-data/property-prices-rents/ingestion';
export type { PropertyPricesRentsIngestion } from './reference-data/property-prices-rents/ingestion';

export {
  propertyPricesRentsReferenceSchema,
  parsePropertyPricesRentsReference,
} from './reference-data/property-prices-rents/reference';
export type { PropertyPricesRentsReference } from './reference-data/property-prices-rents/reference';

export {
  maintenanceIngestionSchema,
  parseMaintenanceIngestion,
} from './reference-data/maintenance/ingestion';
export type { MaintenanceIngestion } from './reference-data/maintenance/ingestion';

export {
  maintenanceReferenceSchema,
  parseMaintenanceReference,
} from './reference-data/maintenance/reference';
export type { MaintenanceReference } from './reference-data/maintenance/reference';

export {
  municipalitiesIngestionSchema,
  parseMunicipalitiesIngestion,
} from './reference-data/municipalities/ingestion';
export type { MunicipalitiesIngestion } from './reference-data/municipalities/ingestion';

export {
  municipalitiesReferenceSchema,
  parseMunicipalitiesReference,
} from './reference-data/municipalities/reference';
export type { MunicipalitiesReference } from './reference-data/municipalities/reference';
