'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { useLocale, useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { Slider } from '@/shared/ui/slider';
import { Input } from '@/shared/ui/input';
import type { InputsFormValues } from '../form-shape';

export function DownPaymentField() {
  const t = useTranslations('compare.inputs.simple');
  const locale = useLocale();
  const { control, watch } = useFormContext<InputsFormValues>();
  const price = watch('purchasePrice') || 0;
  return (
    <Controller
      control={control}
      name="downPaymentPct"
      render={({ field }) => {
        const eurValue = Math.round((price * (field.value || 0)) / 100);
        return (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="downPaymentPct">{t('downPayment.label')}</Label>
              <span className="font-mono text-sm tabular-nums text-muted-foreground">
                {t('downPayment.eurValue', { value: eurValue.toLocaleString(locale) })}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Slider
                id="downPaymentPct"
                min={0}
                max={100}
                step={1}
                value={[field.value]}
                onValueChange={(v) => field.onChange(v[0] ?? 20)}
                className="flex-1"
              />
              <div className="relative w-20">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  step={1}
                  value={field.value}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  className="pr-6 font-mono tabular-nums"
                />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
              </div>
            </div>
          </div>
        );
      }}
    />
  );
}
