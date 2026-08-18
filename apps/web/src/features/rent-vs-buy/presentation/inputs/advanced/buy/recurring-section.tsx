'use client';

import { useTranslations } from 'next-intl';
import { useFormContext } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { PercentField } from '../field/percent-field';
import { CurrencyField } from '../field/currency-field';
import {
  STATIC_DEFAULTS,
  nuszPointValueDefault,
  nuszPointsPerM2Default,
} from '@/features/rent-vs-buy/application/engine-input/defaults';
import type { InputsFormValues } from '../../form-shape';

interface BuyRecurringSectionProps {
  referenceData: ReferenceData;
}

export function BuyRecurringSection({ referenceData }: BuyRecurringSectionProps) {
  const t = useTranslations('compare.inputs.advanced.recurring');
  const { watch } = useFormContext<InputsFormValues>();
  const municipalityId = watch('buyMunicipalityId');

  return (
    <AdvancedSection tone="buy" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <PercentField name="homeInsurancePct" label={t('insurance.label')} placeholder={STATIC_DEFAULTS.homeInsurancePct} />
        <CurrencyField name="monthlyUtilities" label={t('utilities.label')} placeholder={STATIC_DEFAULTS.monthlyUtilities} hint={t('utilities.hint')} />
        <CurrencyField name="upravnikMonthlyFee" label={t('upravnik.label')} placeholder={STATIC_DEFAULTS.upravnikMonthlyFee} />
        <CurrencyField name="nuszPointValueEurPerPoint" label={t('nuszValue.label')} placeholder={nuszPointValueDefault(referenceData, municipalityId)} step={0.0001} />
        <CurrencyField name="nuszPointsPerM2" label={t('nuszPoints.label')} placeholder={nuszPointsPerM2Default(referenceData, municipalityId)} />
      </div>
    </AdvancedSection>
  );
}
