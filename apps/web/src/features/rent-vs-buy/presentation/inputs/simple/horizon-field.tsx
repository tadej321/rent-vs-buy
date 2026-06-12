'use client';

import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { Input } from '@/shared/ui/input';
import type { InputsFormValues } from '../form-shape';

export function HorizonField() {
  const t = useTranslations('compare.inputs.simple');
  const { register } = useFormContext<InputsFormValues>();
  return (
    <div className="space-y-2">
      <Label htmlFor="holdingPeriodYears">{t('horizon.label')}</Label>
      <div className="relative">
        <Input
          id="holdingPeriodYears"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          className="pr-16 font-mono tabular-nums"
          {...register('holdingPeriodYears', { valueAsNumber: true })}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          {t('horizon.unit')}
        </span>
      </div>
    </div>
  );
}
