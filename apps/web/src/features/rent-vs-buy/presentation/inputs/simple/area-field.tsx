'use client';

import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { Input } from '@/shared/ui/input';
import type { InputsFormValues } from '../form-shape';

interface AreaFieldProps {
  name: 'buyUsableArea' | 'rentUsableArea';
}

export function AreaField({ name }: AreaFieldProps) {
  const t = useTranslations('compare.inputs.simple');
  const { register } = useFormContext<InputsFormValues>();
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{t('area.label')}</Label>
      <div className="relative">
        <Input
          id={name}
          type="number"
          inputMode="numeric"
          min={10}
          step={1}
          className="pr-10 font-mono tabular-nums"
          {...register(name, { valueAsNumber: true })}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">m²</span>
      </div>
    </div>
  );
}
