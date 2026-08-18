'use client';

import { useTranslations } from 'next-intl';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import type { MortgageRateType, ReferenceData } from '@rent-vs-buy/types';
import { AdvancedSection } from '../advanced-section';
import { IntegerField } from '../field/integer-field';
import { PercentField } from '../field/percent-field';
import { CurrencyField } from '../field/currency-field';
import { BooleanField } from '../field/boolean-field';
import { DownPaymentField } from '../../simple/down-payment-field';
import { STATIC_DEFAULTS } from '@/features/rent-vs-buy/application/engine-input/defaults';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import type { InputsFormValues } from '../../form-shape';

interface BuyFinancingSectionProps {
  referenceData: ReferenceData;
}

export function BuyFinancingSection({ referenceData }: BuyFinancingSectionProps) {
  const t = useTranslations('compare.inputs.advanced.financing');
  const { control } = useFormContext<InputsFormValues>();
  const rateType = useWatch({ control, name: 'mortgageRateType' }) ?? 'fixed';
  const ratePlaceholder =
    rateType === 'variable'
      ? referenceData.mortgageRates.mortgageRateVariable
      : referenceData.mortgageRates.mortgageRateFixed;

  return (
    <AdvancedSection tone="buy" title={t('title')} subtitle={t('subtitle')}>
      <div className="space-y-4">
        <DownPaymentField />
        <div className="grid gap-4 sm:grid-cols-2">
          <IntegerField name="loanTermYears" label={t('loanTerm.label')} placeholder={STATIC_DEFAULTS.loanTermYears} unitSuffix={t('loanTerm.unit')} min={1} max={40} />
          <Controller
            control={control}
            name="mortgageRateType"
            render={({ field }) => (
              <div className="space-y-1.5">
                <Label htmlFor="mortgageRateType">{t('mortgageRateType.label')}</Label>
                <Select
                  value={field.value ?? 'fixed'}
                  onValueChange={(v) => field.onChange(v as MortgageRateType)}
                >
                  <SelectTrigger id="mortgageRateType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">{t('mortgageRateType.fixed')}</SelectItem>
                    <SelectItem value="variable">{t('mortgageRateType.variable')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          />
          <PercentField name="mortgageRate" label={t('mortgageRate.label')} placeholder={ratePlaceholder} hint={t('mortgageRate.hint')} />
          <PercentField name="loanOriginationFeePct" label={t('originationFee.label')} placeholder={STATIC_DEFAULTS.loanOriginationFeePct} />
          <CurrencyField name="mortgageInsuranceMonthly" label={t('mortgageInsurance.label')} placeholder={STATIC_DEFAULTS.mortgageInsuranceMonthly} />
          <div className="sm:col-span-2">
            <BooleanField name="financeDownPayment" label={t('financeDownPayment.label')} hint={t('financeDownPayment.hint')} defaultPlaceholder={false} />
          </div>
        </div>
      </div>
    </AdvancedSection>
  );
}
