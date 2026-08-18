'use client';

import { useEffect } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import {
  appreciationRateDefault,
  dwellingClassFor,
  nuszPointValueDefault,
  nuszPointsPerM2Default,
  rentIndexationDefault,
} from '@/features/rent-vs-buy/application/engine-input/defaults';
import type { InputsFormValues } from './form-shape';

// Advanced fields are pre-filled with concrete reference-data defaults rather
// than left null. This keeps the reference-data-derived ones in step with the
// inputs that drive them (municipality, property type, mortgage-rate type) as
// those change — but only for fields the user hasn't edited, so manual
// overrides survive. The resolved values match each field's placeholder source.
type SyncedKey =
  | 'appreciationRate'
  | 'nuszPointValueEurPerPoint'
  | 'nuszPointsPerM2'
  | 'maintenanceRatePerM2New'
  | 'maintenanceRatePerM2Aged'
  | 'maintenanceAgeCapYears'
  | 'rentIndexation'
  | 'inflationCpi'
  | 'mortgageRate'
  | 'buyInvestmentReturnRate'
  | 'rentInvestmentReturnRate';

export function AdvancedDefaultsSync({ referenceData }: { referenceData: ReferenceData }) {
  const { control, setValue } = useFormContext<InputsFormValues>();
  const { dirtyFields } = useFormState({ control });
  const buyMunicipalityId = useWatch({ control, name: 'buyMunicipalityId' });
  const buyPropertyType = useWatch({ control, name: 'buyPropertyType' });
  const mortgageRateType = useWatch({ control, name: 'mortgageRateType' }) ?? 'fixed';

  useEffect(() => {
    const apply = (name: SyncedKey, value: number) => {
      if (!dirtyFields[name]) setValue(name, value, { shouldDirty: false });
    };
    const equityPct = referenceData.equityIndex.equityIndexNominalReturnAnnualPercent * 100;
    const dwellingClass = dwellingClassFor(buyPropertyType);

    apply('appreciationRate', appreciationRateDefault(referenceData, buyMunicipalityId));
    apply('nuszPointValueEurPerPoint', nuszPointValueDefault(referenceData, buyMunicipalityId));
    apply('nuszPointsPerM2', nuszPointsPerM2Default(referenceData, buyMunicipalityId));
    const maintenanceCurve = referenceData.maintenance.maintenanceRatePerM2[dwellingClass];
    apply('maintenanceRatePerM2New', maintenanceCurve.new);
    apply('maintenanceRatePerM2Aged', maintenanceCurve.aged);
    apply('maintenanceAgeCapYears', referenceData.maintenance.ageCapYears);
    apply('rentIndexation', rentIndexationDefault(referenceData));
    apply('inflationCpi', referenceData.cpiInflation.inflationCpi);
    apply(
      'mortgageRate',
      mortgageRateType === 'variable'
        ? referenceData.mortgageRates.mortgageRateVariable
        : referenceData.mortgageRates.mortgageRateFixed,
    );
    apply('buyInvestmentReturnRate', equityPct);
    apply('rentInvestmentReturnRate', equityPct);
  }, [
    referenceData,
    buyMunicipalityId,
    buyPropertyType,
    mortgageRateType,
    dirtyFields,
    setValue,
  ]);

  return null;
}
