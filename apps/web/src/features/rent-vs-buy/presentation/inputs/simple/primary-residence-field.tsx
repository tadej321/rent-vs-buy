'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import type { InputsFormValues } from '../form-shape';

export function PrimaryResidenceField() {
  const t = useTranslations('compare.inputs.simple');
  const { control } = useFormContext<InputsFormValues>();
  return (
    <Controller
      control={control}
      name="isPrimaryResidence"
      render={({ field }) => (
        <div className="flex items-start justify-between gap-3 rounded-md border border-border bg-secondary/40 p-3">
          <div className="space-y-1">
            <Label htmlFor="isPrimaryResidence" className="cursor-pointer">
              {t('primaryResidence.label')}
            </Label>
            <p className="text-xs text-muted-foreground">{t('primaryResidence.hint')}</p>
          </div>
          <Switch
            id="isPrimaryResidence"
            checked={field.value}
            onCheckedChange={(v) => field.onChange(v)}
          />
        </div>
      )}
    />
  );
}
