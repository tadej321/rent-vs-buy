'use client';

import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import type { ReferenceData } from '@rent-vs-buy/types';
import { Label } from '@/shared/ui/label';
import { Input } from '@/shared/ui/input';
import type { InputsFormValues } from '../form-shape';
import { STATIC_DEFAULTS, medianRentPerM2Default, rentalPropertyTypeFor } from '@/features/rent-vs-buy/application/engine-input/defaults';

interface MonthlyRentFieldProps {
  referenceData: ReferenceData;
}

export function MonthlyRentField({ referenceData }: MonthlyRentFieldProps) {
  const t = useTranslations('compare.inputs.simple');
  const { register, watch } = useFormContext<InputsFormValues>();
  const area = watch('rentUsableArea') || 0;
  const municipalityId = watch('rentMunicipalityId');
  const propertyType = watch('rentPropertyType');
  const rentalType = rentalPropertyTypeFor(propertyType);
  const median = medianRentPerM2Default(referenceData, municipalityId, rentalType);
  // Mirror the engine's fallback (build-rent-parameters): median × area when the
  // reference median is available, otherwise the static default — never empty.
  const hasRefMedian = area > 0 && median > 0;
  const rentFromRef = hasRefMedian ? Math.round(median * area) : STATIC_DEFAULTS.monthlyRentBase;
  const placeholder = String(rentFromRef);

  return (
    <div className="space-y-2">
      <Label htmlFor="monthlyRentBase">{t('monthlyRent.label')}</Label>
      <div className="relative">
        <Input
          id="monthlyRentBase"
          type="number"
          inputMode="numeric"
          min={0}
          step={10}
          placeholder={placeholder}
          className="pr-12 font-mono tabular-nums"
          {...register('monthlyRentBase', {
            setValueAs: (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
          })}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{t('monthlyRent.unit')}</span>
      </div>
      <p className="text-xs text-muted-foreground">{hasRefMedian ? t('monthlyRent.placeholderHint', { eur: placeholder }) : t('monthlyRent.hint')}</p>
    </div>
  );
}
