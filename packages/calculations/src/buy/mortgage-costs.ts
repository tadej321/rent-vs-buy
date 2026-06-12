import type { BuyParameters } from '@rent-vs-buy/types';
import type { BuyMortgageBreakdown } from '@rent-vs-buy/types';
import type { AnnuityAmortizationSchedule } from '../shared/amortization';

export function mortgageCosts(
  params: BuyParameters,
  schedule: AnnuityAmortizationSchedule,
  year: number,
): BuyMortgageBreakdown {
  if (year > params.loanTermYears) {
    return { principalAndInterest: 0, insurance: 0, total: 0 };
  }
  const principalAndInterest = schedule.annualPaymentAt(year);
  const insurance = params.mortgageInsuranceMonthly * 12;
  return { principalAndInterest, insurance, total: principalAndInterest + insurance };
}
