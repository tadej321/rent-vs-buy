import type { ReferenceData } from '@rent-vs-buy/types';

// Reference-data fixture that mirrors the pre-Firestore hardcoded defaults.
// Used by the defaults-parity tests to pin `buildBuyParameters` /
// `buildRentParameters` against the pre-refactor calculator behaviour.

const MUNICIPALITIES = ['LJ', 'MB', 'KP', 'KR', 'CE', 'NM', 'MS', 'NG', 'VEL', 'PT'] as const;

const apartmentRentByMunicipality: Record<string, number> = {
  LJ: 13.33,
  MB: 8.5,
  KP: 11.5,
  KR: 10,
  CE: 7.5,
  NM: 7.5,
  MS: 6.5,
  NG: 9,
  VEL: 8,
  PT: 6.5,
};

const apartmentSalePriceByMunicipality: Record<string, number> = {
  LJ: 3800,
  MB: 1900,
  KP: 3400,
  KR: 2500,
  CE: 1700,
  NM: 1700,
  MS: 1500,
  NG: 2300,
  VEL: 2000,
  PT: 1500,
};

const housePriceByMunicipality = Object.fromEntries(
  MUNICIPALITIES.map((m) => [m, Math.round(apartmentSalePriceByMunicipality[m]! * 0.85)]),
);

const houseRentByMunicipality = Object.fromEntries(
  MUNICIPALITIES.map((m) => [m, Math.round(apartmentRentByMunicipality[m]! * 0.9)]),
);

const studioRentByMunicipality = Object.fromEntries(
  MUNICIPALITIES.map((m) => [m, Math.round(apartmentRentByMunicipality[m]! * 1.15)]),
);

const roomRentByMunicipality = Object.fromEntries(
  MUNICIPALITIES.map((m) => [m, Math.round(apartmentRentByMunicipality[m]! * 1.3)]),
);

const appreciationByMunicipality: Record<string, number> = {
  LJ: 3.0,
  MB: 2.5,
  KP: 3.0,
  KR: 2.5,
  CE: 2.0,
  NM: 2.0,
  MS: 1.5,
  NG: 2.5,
  VEL: 2.5,
  PT: 1.5,
};

const rentCagrByMunicipality = Object.fromEntries(
  MUNICIPALITIES.map((m) => [m, 2.5]),
);

const landUseFeeByMunicipality = Object.fromEntries(
  MUNICIPALITIES.map((m) => [
    m,
    {
      pointValueEuro: 0.0008,
      pointsPerSquareMeter: m === 'LJ' ? 100 : 80,
    },
  ]),
);

export const REFERENCE_DATA_FIXTURE: ReferenceData = {
  mortgageRates: {
    mortgageRateFixed: 3.8,
    mortgageRateVariable: 4.2,
  },
  equityIndex: {
    equityIndexNominalReturnAnnualPercent: 7.5,
  },
  landUseFee: { byMunicipality: landUseFeeByMunicipality },
  cpiInflation: { inflationCpi: 2.5 },
  housePriceIndex: {
    appreciationRateByRegion: {
      ljubljana: 3.0,
      coast: 3.0,
      rest: 2.0,
    },
  },
  propertyPricesRents: {
    medianSalePriceEuroPerSquareMeter: {
      apartment: apartmentSalePriceByMunicipality,
      house: housePriceByMunicipality,
    },
    medianRentEuroPerSquareMeter: {
      apartment: apartmentRentByMunicipality,
      house: houseRentByMunicipality,
      studio: studioRentByMunicipality,
      room: roomRentByMunicipality,
    },
    rentCompoundAnnualGrowthRate5YearPercent: rentCagrByMunicipality,
    propertyAppreciationAnnualPercent: appreciationByMunicipality,
  },
  maintenance: {
    maintenanceRatePerM2: {
      apartment: { new: 16, aged: 42 },
      house: { new: 35, aged: 100 },
    },
    ageCapYears: 60,
  },
};
