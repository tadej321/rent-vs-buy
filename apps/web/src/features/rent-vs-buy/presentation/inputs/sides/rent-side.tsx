'use client';

import { Key } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFormContext, useWatch } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AnimatedCollapse } from '@/shared/ui/animated-collapse';
import type { InputsFormValues } from '../form-shape';
import { MunicipalityField } from '../simple/municipality-field';
import { AreaField } from '../simple/area-field';
import { PropertyTypeField } from '../simple/property-type-field';
import { MonthlyRentField } from '../simple/monthly-rent-field';
import { RentClosingSection } from '../advanced/rent/closing-section';
import { RentRecurringSection } from '../advanced/rent/recurring-section';
import { RentExitSection } from '../advanced/rent/exit-section';
import { RentMacroSection } from '../advanced/rent/macro-section';
import { RentInvestmentSection } from '../advanced/rent/investment-section';

interface RentSideProps {
  referenceData: ReferenceData;
  onMunicipalityChange: (municipalityId: string) => void;
}

export function RentSide({ referenceData, onMunicipalityChange }: RentSideProps) {
  const t = useTranslations('form.rent');
  const { control } = useFormContext<InputsFormValues>();
  const advanced = (useWatch({ control, name: 'rentAdvanced' }) as boolean | undefined) ?? false;

  return (
    <section
      aria-label={t('title')}
      className="relative flex flex-col gap-5 rounded-lg border border-rent/30 bg-rent/[0.06] p-5 shadow-card"
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 rounded-l-lg bg-rent" />
      <header className="flex items-center gap-2 text-rent">
        <Key className="size-5" strokeWidth={2.25} aria-hidden />
        <h2 className="text-base font-semibold tracking-tight">{t('title')}</h2>
      </header>

      <div className="space-y-5">
        <MunicipalityField name="rentMunicipalityId" onChange={onMunicipalityChange} />
        <div className="grid grid-cols-2 gap-4">
          <AreaField name="rentUsableArea" />
          <PropertyTypeField name="rentPropertyType" />
        </div>
        <MonthlyRentField referenceData={referenceData} />
      </div>

      <AnimatedCollapse open={advanced}>
        <div className="flex flex-col gap-5">
          <RentClosingSection />
          <RentRecurringSection />
          <RentExitSection />
          <RentMacroSection referenceData={referenceData} />
          <RentInvestmentSection referenceData={referenceData} />
        </div>
      </AnimatedCollapse>
    </section>
  );
}
