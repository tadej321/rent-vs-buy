'use client';

import { useTranslations } from 'next-intl';
import { useFormContext } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { CurrencyField } from '../field/currency-field';
import { IntegerField } from '../field/integer-field';
import { BuildingAgeField } from './building-age-field';
import { dwellingClassFor } from '@/features/rent-vs-buy/application/engine-input/defaults';
import type { InputsFormValues } from '../../form-shape';

interface BuyMaintenanceSectionProps {
  referenceData: ReferenceData;
}

// All-in annual maintenance is an age-rising €/m²/yr curve (new-build → aged,
// plateauing at the age cap), evaluated at buildingAge + projection year and
// multiplied by usable area. Endpoints + age cap are prefilled from the
// persisted maintenance reference data; the placeholders are dwelling-class
// aware, so they flip when the property type switches apartment↔house.
export function BuyMaintenanceSection({ referenceData }: BuyMaintenanceSectionProps) {
  const t = useTranslations('compare.inputs.advanced.maintenance');
  const { watch } = useFormContext<InputsFormValues>();
  const dwellingClass = dwellingClassFor(watch('buyPropertyType'));
  const curve = referenceData.maintenance.maintenanceRatePerM2[dwellingClass];

  return (
    <AdvancedSection tone="buy" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <CurrencyField name="maintenanceRatePerM2New" label={t('newRate.label')} placeholder={curve.new} hint={t('newRate.hint')} />
        <CurrencyField name="maintenanceRatePerM2Aged" label={t('agedRate.label')} placeholder={curve.aged} hint={t('agedRate.hint')} />
        <IntegerField name="maintenanceAgeCapYears" label={t('ageCap.label')} placeholder={referenceData.maintenance.ageCapYears} unitSuffix={t('ageCap.unit')} min={1} hint={t('ageCap.hint')} />
        <BuildingAgeField />
      </div>
    </AdvancedSection>
  );
}
