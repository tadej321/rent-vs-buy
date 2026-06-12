'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import type { InputsFormValues } from '../form-shape';
import {
  REGIONS,
  DEFAULT_MUNICIPALITY_SLUG,
  municipalitiesInRegion,
  regionIdForMunicipality,
} from '../../scenario-form/municipalities';

interface MunicipalityFieldProps {
  name: 'buyMunicipalityId' | 'rentMunicipalityId';
  onChange?: (municipalityId: string) => void;
}

export function MunicipalityField({ name, onChange }: MunicipalityFieldProps) {
  const t = useTranslations('compare.inputs.simple');
  const { control } = useFormContext<InputsFormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => {
        const regionId =
          regionIdForMunicipality(field.value) ??
          regionIdForMunicipality(DEFAULT_MUNICIPALITY_SLUG) ??
          REGIONS[0]!.id;
        const options = municipalitiesInRegion(regionId);
        const select = (slug: string) => {
          field.onChange(slug);
          onChange?.(slug);
        };
        return (
          <div className="space-y-2">
            <Label htmlFor={`${name}-region`}>{t('region.label')}</Label>
            <Select
              value={String(regionId)}
              onValueChange={(v) => {
                const nextRegion = Number(v);
                if (nextRegion === regionId) return;
                const first = municipalitiesInRegion(nextRegion)[0];
                if (first) select(first.slug);
              }}
            >
              <SelectTrigger id={`${name}-region`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((r) => (
                  <SelectItem key={r.id} value={String(r.id)}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Label htmlFor={name}>{t('municipality.label')}</Label>
            <Select value={field.value} onValueChange={select}>
              <SelectTrigger id={name}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map((m) => (
                  <SelectItem key={m.slug} value={m.slug}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      }}
    />
  );
}
