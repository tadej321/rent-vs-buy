'use client';

import { useTranslations } from 'next-intl';
import { Controller, useFormContext } from 'react-hook-form';
import type { FurnishedStatus } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { CurrencyField } from '../field/currency-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import type { InputsFormValues } from '../../form-shape';

const FURNISHED_OPTIONS: FurnishedStatus[] = ['unfurnished', 'semi_furnished', 'furnished'];

export function RentRecurringSection() {
  const t = useTranslations('compare.inputs.advanced.recurring');
  const tf = useTranslations('compare.furnishedStatus');
  const { control } = useFormContext<InputsFormValues>();

  return (
    <AdvancedSection tone="rent" title={t('title')} subtitle={t('subtitle')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="furnished"
          render={({ field }) => (
            <div className="space-y-1.5">
              <Label htmlFor="furnished">{t('furnished.label')}</Label>
              <Select
                value={field.value ?? 'unfurnished'}
                onValueChange={(v) => field.onChange(v === 'unfurnished' ? null : (v as FurnishedStatus))}
              >
                <SelectTrigger id="furnished">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FURNISHED_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {tf(opt)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        />
        <CurrencyField name="monthlyOperatingCosts" label={t('rentOperating.label')} placeholder={STATIC_DEFAULTS.monthlyOperatingCosts} />
        <CurrencyField name="monthlyIndividualUtilities" label={t('rentUtilities.label')} placeholder={STATIC_DEFAULTS.monthlyIndividualUtilities} />
        <CurrencyField name="annualMinorMaintenance" label={t('minorMaintenance.label')} placeholder={STATIC_DEFAULTS.annualMinorMaintenance} />
      </div>
    </AdvancedSection>
  );
}
