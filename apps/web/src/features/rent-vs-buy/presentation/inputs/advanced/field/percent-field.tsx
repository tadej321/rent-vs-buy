'use client';

import { useFormContext } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { Input } from '@/shared/ui/input';
import type { InputsFormValues } from '../../form-shape';

interface PercentFieldProps {
  name: keyof InputsFormValues;
  label: string;
  hint?: string;
  placeholder?: number;
  step?: number;
}

export function PercentField({ name, label, hint, placeholder, step = 0.1 }: PercentFieldProps) {
  const { register } = useFormContext<InputsFormValues>();
  const id = `field-${name}`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          placeholder={placeholder !== undefined ? formatPercent(placeholder) : undefined}
          className="pr-9 font-mono tabular-nums"
          {...register(name, {
            setValueAs: (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
          })}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function formatPercent(value: number): string {
  return value.toLocaleString('sl-SI', { maximumFractionDigits: 2 });
}
