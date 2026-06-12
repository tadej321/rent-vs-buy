import type { BuyParameters } from '@rent-vs-buy/types';
import type { BuyTerminalBreakdown } from '@rent-vs-buy/types';
import { CapitalGainsTaxRule } from '../statutory/capital-gains-tax-rule';
import type { AnnuityAmortizationSchedule } from '../shared/amortization';

const cgtRule = new CapitalGainsTaxRule();

export function salePriceAtYear(params: BuyParameters, year: number): number {
  return params.purchasePrice * Math.pow(1 + params.appreciationRate, year);
}

// Home equity if sold at end of `year` — used for the wealth trajectory.
export function hypotheticalHomeEquity(
  params: BuyParameters,
  schedule: AnnuityAmortizationSchedule,
  year: number,
): number {
  const salePrice = salePriceAtYear(params, year);
  const outstandingBalance = schedule.balanceAt(year);
  const cgt = cgtRule.apply({
    purchasePrice: params.purchasePrice,
    salePrice,
    holdingYears: year,
    isPrimaryResidence: params.isPrimaryResidence,
  }).taxAmount;
  const agentCommissionSell = params.agentCommissionSellPct * salePrice;
  const earlyRepayment =
    year < params.loanTermYears ? params.earlyRepaymentFeePct * outstandingBalance : 0;
  return (
    salePrice -
    outstandingBalance -
    cgt -
    agentCommissionSell -
    params.saleNotaryAndRegistryFee -
    earlyRepayment
  );
}

export function terminalBreakdown(
  params: BuyParameters,
  schedule: AnnuityAmortizationSchedule,
  years: number,
): BuyTerminalBreakdown {
  const salePrice = salePriceAtYear(params, years);
  const outstandingBalance = schedule.balanceAt(years);
  const capitalGainsTax = cgtRule.apply({
    purchasePrice: params.purchasePrice,
    salePrice,
    holdingYears: years,
    isPrimaryResidence: params.isPrimaryResidence,
  }).taxAmount;
  const agentCommissionSell = params.agentCommissionSellPct * salePrice;
  const earlyRepayment =
    years < params.loanTermYears ? params.earlyRepaymentFeePct * outstandingBalance : 0;
  const gross =
    outstandingBalance +
    capitalGainsTax +
    agentCommissionSell +
    params.saleNotaryAndRegistryFee +
    earlyRepayment;
  return {
    outstandingBalance,
    capitalGainsTax,
    agentCommissionSell,
    saleNotaryAndRegistry: params.saleNotaryAndRegistryFee,
    earlyRepayment,
    gross,
    salePrice,
    net: gross - salePrice,
  };
}
