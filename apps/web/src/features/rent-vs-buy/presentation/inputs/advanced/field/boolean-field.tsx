'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import type { InputsFormValues } from '../../form-shape';

interface BooleanFieldProps {
  name: keyof InputsFormValues;
  label: string;
  hint?: string;
  defaultPlaceholder: boolean;
}

export function BooleanField({ name, label, hint, defaultPlaceholder }: BooleanFieldProps) {
  const { control } = useFormContext<InputsFormValues>();
  const id = `field-${name}`;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => {
        // Form stores null until the user changes; show the ref-derived default
        // as the visible state while still serialising null to URL (no key).
        const checked = field.value === null || field.value === undefined ? defaultPlaceholder : Boolean(field.value);
        return (
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <Label htmlFor={id} className="cursor-pointer">{label}</Label>
              {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
            </div>
            <Switch id={id} checked={checked} onCheckedChange={(v) => field.onChange(v)} />
          </div>
        );
      }}
    />
  );
}
