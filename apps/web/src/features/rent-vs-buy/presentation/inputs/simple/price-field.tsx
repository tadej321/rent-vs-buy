'use client';

import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import type { ReferenceData } from '@rent-vs-buy/types';
import { Label } from '@/shared/ui/label';
import { Input } from '@/shared/ui/input';
import type { InputsFormValues } from '../form-shape';
import { STATIC_DEFAULTS, dwellingClassFor, medianSalePricePerM2Default } from '@/features/rent-vs-buy/application/engine-input/defaults';

interface PriceFieldProps {
  referenceData: ReferenceData;
}

export function PriceField({ referenceData }: PriceFieldProps) {
  const t = useTranslations('compare.inputs.simple');
  const { register, watch } = useFormContext<InputsFormValues>();
  const area = watch('buyUsableArea') || 0;
  const municipalityId = watch('buyMunicipalityId');
  const dwellingClass = dwellingClassFor(watch('buyPropertyType'));
  const median = medianSalePricePerM2Default(referenceData, municipalityId, dwellingClass);
  // Mirror build-buy-parameters: median × area when available, else the static
  // default — never empty.
  const priceFromRef = area > 0 && median > 0 ? Math.round(median * area) : STATIC_DEFAULTS.purchasePrice;
  const placeholder = String(priceFromRef);

  return (
    <div className="space-y-2">
      <Label htmlFor="purchasePrice">{t('purchasePrice.label')}</Label>
      <div className="relative">
        <Input
          id="purchasePrice"
          type="number"
          inputMode="numeric"
          min={0}
          step={1000}
          placeholder={placeholder}
          className="pr-10 font-mono tabular-nums"
          {...register('purchasePrice', {
            setValueAs: (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
          })}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">€</span>
      </div>
      <p className="text-xs text-muted-foreground">{t('purchasePrice.hint')}</p>
    </div>
  );
}
