'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import type { PropertyType } from '@rent-vs-buy/types';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { STATIC_DEFAULTS, isNewBuildType } from '@/features/rent-vs-buy/application/engine-input/defaults';
import type { InputsFormValues } from '../form-shape';

const PROPERTY_TYPES: PropertyType[] = ['apartment_resale', 'apartment_new', 'house_resale', 'house_new'];

interface PropertyTypeFieldProps {
  name: 'buyPropertyType' | 'rentPropertyType';
}

export function PropertyTypeField({ name }: PropertyTypeFieldProps) {
  const t = useTranslations('compare.inputs.simple');
  const tt = useTranslations('compare.propertyTypes');
  const { control, setValue } = useFormContext<InputsFormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="space-y-2">
          <Label htmlFor={name}>{t('propertyType.label')}</Label>
          <Select
            value={field.value}
            onValueChange={(v) => {
              const next = v as PropertyType;
              field.onChange(next);
              // A new build starts at age 0; a resale assumes the default age.
              // Building age only exists on the buy side.
              if (name === 'buyPropertyType') {
                setValue('buildingAge', isNewBuildType(next) ? 0 : STATIC_DEFAULTS.buildingAge, {
                  shouldDirty: true,
                });
              }
            }}
          >
            <SelectTrigger id={name}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROPERTY_TYPES.map((p) => (
                <SelectItem key={p} value={p}>
                  {tt(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    />
  );
}
