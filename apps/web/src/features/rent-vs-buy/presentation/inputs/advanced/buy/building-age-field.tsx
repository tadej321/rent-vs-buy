'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { Slider } from '@/shared/ui/slider';
import { STATIC_DEFAULTS, isNewBuildType, resaleVariantOf } from '@/features/rent-vs-buy/application/engine-input/defaults';
import type { InputsFormValues } from '../../form-shape';

const MIN_AGE = 0;
const MAX_AGE = 100;

// Building age as a slider, two-way coupled to the property type: selecting a
// new build zeroes the age (handled in PropertyTypeField), and dragging the age
// above 0 on a new build flips it to the matching resale type.
export function BuildingAgeField() {
  const t = useTranslations('compare.inputs.advanced.maintenance');
  const { control, setValue, getValues } = useFormContext<InputsFormValues>();

  return (
    <Controller
      control={control}
      name="buildingAge"
      render={({ field }) => {
        const value = field.value ?? STATIC_DEFAULTS.buildingAge;
        return (
          <div className="space-y-2 sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="field-buildingAge">{t('buildingAge.label')}</Label>
              <span className="font-mono text-sm tabular-nums text-muted-foreground">
                {value} {t('buildingAge.unit')}
              </span>
            </div>
            <Slider
              id="field-buildingAge"
              min={MIN_AGE}
              max={MAX_AGE}
              step={1}
              value={[value]}
              onValueChange={(vals) => {
                const next = vals[0] ?? MIN_AGE;
                field.onChange(next);
                const propertyType = getValues('buyPropertyType');
                if (next > 0 && isNewBuildType(propertyType)) {
                  setValue('buyPropertyType', resaleVariantOf(propertyType), { shouldDirty: true });
                }
              }}
            />
          </div>
        );
      }}
    />
  );
}
