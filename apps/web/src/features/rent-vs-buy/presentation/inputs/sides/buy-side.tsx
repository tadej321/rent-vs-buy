'use client';

import { House } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFormContext, useWatch } from 'react-hook-form';
import type { ReferenceData } from '@rent-vs-buy/types';
import { AnimatedCollapse } from '@/shared/ui/animated-collapse';
import type { InputsFormValues } from '../form-shape';
import { MunicipalityField } from '../simple/municipality-field';
import { AreaField } from '../simple/area-field';
import { PropertyTypeField } from '../simple/property-type-field';
import { PriceField } from '../simple/price-field';
import { PrimaryResidenceField } from '../simple/primary-residence-field';
import { BuyFinancingSection } from '../advanced/buy/financing-section';
import { BuyClosingSection } from '../advanced/buy/closing-section';
import { BuyRecurringSection } from '../advanced/buy/recurring-section';
import { BuyMaintenanceSection } from '../advanced/buy/maintenance-section';
import { BuyExitSection } from '../advanced/buy/exit-section';
import { BuyMacroSection } from '../advanced/buy/macro-section';
import { BuyInvestmentSection } from '../advanced/buy/investment-section';

interface BuySideProps {
  referenceData: ReferenceData;
  onMunicipalityChange: (municipalityId: string) => void;
}

export function BuySide({ referenceData, onMunicipalityChange }: BuySideProps) {
  const t = useTranslations('form.buy');
  const { control } = useFormContext<InputsFormValues>();
  const advanced = (useWatch({ control, name: 'buyAdvanced' }) as boolean | undefined) ?? false;

  return (
    <section
      aria-label={t('title')}
      className="relative flex flex-col gap-5 rounded-lg border border-buy/30 bg-buy/[0.06] p-5 shadow-card"
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 rounded-l-lg bg-buy" />
      <header className="flex items-center gap-2 text-buy">
        <House className="size-5" strokeWidth={2.25} aria-hidden />
        <h2 className="text-base font-semibold tracking-tight">{t('title')}</h2>
      </header>

      <div className="space-y-5">
        <MunicipalityField name="buyMunicipalityId" onChange={onMunicipalityChange} />
        <div className="grid grid-cols-2 gap-4">
          <AreaField name="buyUsableArea" />
          <PropertyTypeField name="buyPropertyType" />
        </div>
        <PriceField referenceData={referenceData} />
      </div>

      <AnimatedCollapse open={advanced}>
        <div className="flex flex-col gap-5">
          <PrimaryResidenceField />
          <BuyClosingSection />
          <BuyRecurringSection referenceData={referenceData} />
          <BuyMaintenanceSection referenceData={referenceData} />
          <BuyExitSection />
          <BuyMacroSection referenceData={referenceData} />
          <BuyInvestmentSection referenceData={referenceData} />
          <BuyFinancingSection referenceData={referenceData} />
        </div>
      </AnimatedCollapse>
    </section>
  );
}
