'use client';

import { useFormContext } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { Input } from '@/shared/ui/input';
import type { InputsFormValues } from '../../form-shape';

interface IntegerFieldProps {
  name: keyof InputsFormValues;
  label: string;
  hint?: string;
  placeholder?: number;
  unitSuffix?: string;
  min?: number;
  max?: number;
}

export function IntegerField({ name, label, hint, placeholder, unitSuffix, min, max }: IntegerFieldProps) {
  const { register } = useFormContext<InputsFormValues>();
  const id = `field-${name}`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          step={1}
          min={min}
          max={max}
          placeholder={placeholder !== undefined ? String(placeholder) : undefined}
          className={unitSuffix ? 'pr-12 font-mono tabular-nums' : 'font-mono tabular-nums'}
          {...register(name, {
            setValueAs: (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
          })}
        />
        {unitSuffix ? (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            {unitSuffix}
          </span>
        ) : null}
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
