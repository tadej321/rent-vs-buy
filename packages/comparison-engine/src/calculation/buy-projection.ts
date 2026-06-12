import type { BuyParameters, PropertyType } from '@rent-vs-buy/types';
import type { Horizon } from '@rent-vs-buy/types';
import type { AverageAnnualBuyCost } from '@rent-vs-buy/types';
import { CashflowProjection } from './cashflow-projection';
import { AnnuityAmortizationSchedule } from './amortization';
import { effectiveMaintenanceRatePerM2 } from './maintenance';
import { TransferTaxRule } from '../statutory/transfer-tax-rule';
import { VatRule } from '../statutory/vat-rule';
import { NuszRule } from '../statutory/nusz-rule';
import { RezervniSkladRule } from '../statutory/rezervni-sklad-rule';
import { CapitalGainsTaxRule } from '../statutory/capital-gains-tax-rule';

const NUSZ_NEWBUILD_EXEMPTION_YEARS = 5;

export type PurchaseBreakdown = {
  downPayment: number;
  loanOriginationFee: number;
  agentCommissionBuy: number;
  appraisalFee: number;
  legalFees: number;
  notaryFee: number;
  landRegistryFee: number;
  transferTaxOrVat: number;
  taxKind: 'vat' | 'transferTax';
  // True when the tax amount is already inside the purchase price and must
  // NOT be added to the buyer's cash outflow. In Slovenia this is the case
  // for new-build VAT under ZDDV-1: advertised prices are VAT-inclusive.
  // Resale transfer tax stays a separate buyer payment.
  taxEmbeddedInPrice: boolean;
  initialFurnishing: number;
  total: number;
};

export type MortgageBreakdown = {
  principalAndInterest: number;
  insurance: number;
  total: number;
};

export type RecurringBreakdown = {
  homeInsurance: number;
  maintenance: number;
  utilities: number;
  upravnik: number;
  total: number;
};

export type StatutoryBreakdown = {
  nusz: number;
  rezervniSklad: number;
  total: number;
};

export type TerminalBreakdown = {
  outstandingBalance: number;
  capitalGainsTax: number;
  agentCommissionSell: number;
  saleNotaryAndRegistry: number;
  earlyRepayment: number;
  gross: number;
  salePrice: number;
  net: number;
};

export class BuyProjection extends CashflowProjection<BuyParameters> {
  private readonly schedule: AnnuityAmortizationSchedule;
  private readonly loanPrincipal: number;
  private readonly transferTaxRule = new TransferTaxRule();
  private readonly vatRule = new VatRule();
  private readonly nuszRule = new NuszRule();
  private readonly rezervniSkladRule = new RezervniSkladRule();
  private readonly cgtRule = new CapitalGainsTaxRule();

  constructor(params: BuyParameters, horizon: Horizon) {
    super(params, horizon);
    // financeDownPayment rolls the down payment into the mortgage principal —
    // common Slovenian practice when the bank/insurer lends the deposit. The
    // cash down-payment becomes zero and the loan covers the full price.
    this.loanPrincipal = params.financeDownPayment
      ? params.purchasePrice
      : params.purchasePrice * (1 - params.downPaymentPct);
    this.schedule = new AnnuityAmortizationSchedule();
    this.schedule.generate(this.loanPrincipal, params.mortgageRate, params.loanTermYears);
  }

  override projectYear(year: number): number {
    return this.mortgagePayment(year) + this.recurringCosts(year) + this.statutoryCosts(year);
  }

  override terminalCashflow(): number {
    return this.terminalBreakdown().net;
  }

  averageAnnualCost(): AverageAnnualBuyCost {
    const gross = this.totalGrossOutflow();
    const sale = this.salePriceAtN();
    const years = this.horizon.years;
    return {
      averageAnnualGross: gross / years,
      averageAnnualNet: (gross - sale) / years,
    };
  }

  totalGrossOutflow(): number {
    let total = this.purchaseCashflow();
    for (let year = 1; year <= this.horizon.years; year++) {
      total += this.projectYear(year);
    }
    total += this.terminalGrossOutflow();
    return total;
  }

  mortgagePayment(year: number): number {
    return this.mortgageBreakdown(year).total;
  }

  recurringCosts(year: number): number {
    return this.recurringBreakdown(year).total;
  }

  statutoryCosts(year: number): number {
    return this.statutoryBreakdown(year).total;
  }

  purchaseCashflow(): number {
    return this.purchaseBreakdown().total;
  }

  terminalGrossOutflow(): number {
    return this.terminalBreakdown().gross;
  }

  salePriceAtN(): number {
    return this.salePriceAtYear(this.horizon.years);
  }

  salePriceAtYear(year: number): number {
    return (
      this.params.purchasePrice *
      Math.pow(1 + this.params.appreciationRate, year)
    );
  }

  // Home equity if the property were sold at end of `year`: sale proceeds net
  // of outstanding mortgage, property CGT, selling agent, notary/registry, and
  // early-repayment fees. Used by DefaultComparisonCalculator to build the
  // wealth trajectory across the horizon (not just at N).
  hypotheticalHomeEquityAt(year: number): number {
    const p = this.params;
    const salePrice = this.salePriceAtYear(year);
    const outstandingBalance = this.schedule.balanceAt(year);
    const cgt = this.cgtRule.apply({
      purchasePrice: p.purchasePrice,
      salePrice,
      holdingYears: year,
      isPrimaryResidence: p.isPrimaryResidence,
    }).taxAmount;
    const agentCommissionSell = p.agentCommissionSellPct * salePrice;
    const earlyRepayment =
      year < p.loanTermYears ? p.earlyRepaymentFeePct * outstandingBalance : 0;
    return (
      salePrice -
      outstandingBalance -
      cgt -
      agentCommissionSell -
      p.saleNotaryAndRegistryFee -
      earlyRepayment
    );
  }

  purchaseBreakdown(): PurchaseBreakdown {
    const p = this.params;
    // When the down payment is financed, it's not a cash outflow at closing —
    // it sits inside the mortgage principal and is repaid via amortisation.
    const downPayment = p.financeDownPayment ? 0 : p.downPaymentPct * p.purchasePrice;
    const loanOriginationFee = p.loanOriginationFeePct * this.loanPrincipal;
    const agentCommissionBuy = p.agentCommissionBuyPct * p.purchasePrice;
    const isNew = this.isNewBuild(p.propertyType);
    const transferTaxOrVat = isNew
      ? this.vatRule.apply({ salePrice: p.purchasePrice, usableArea: p.usableArea }).vatAmount
      : this.transferTaxRule.apply({ salePrice: p.purchasePrice, propertyType: p.propertyType }).taxAmount;
    const initialFurnishing = p.initialFurnishing;
    // New-build VAT is already inside purchasePrice (Slovenian convention),
    // so we exclude it from the buyer's cash outflow even though we still
    // report it in the breakdown for transparency.
    const taxAddedToCashflow = isNew ? 0 : transferTaxOrVat;
    const total =
      downPayment +
      loanOriginationFee +
      agentCommissionBuy +
      p.appraisalFee +
      p.legalFees +
      p.notaryFee +
      p.landRegistryFee +
      taxAddedToCashflow +
      initialFurnishing;
    return {
      downPayment,
      loanOriginationFee,
      agentCommissionBuy,
      appraisalFee: p.appraisalFee,
      legalFees: p.legalFees,
      notaryFee: p.notaryFee,
      landRegistryFee: p.landRegistryFee,
      transferTaxOrVat,
      taxKind: isNew ? 'vat' : 'transferTax',
      taxEmbeddedInPrice: isNew,
      initialFurnishing,
      total,
    };
  }

  mortgageBreakdown(year: number): MortgageBreakdown {
    const p = this.params;
    if (year > p.loanTermYears) {
      return { principalAndInterest: 0, insurance: 0, total: 0 };
    }
    const principalAndInterest = this.schedule.annualPaymentAt(year);
    const insurance = p.mortgageInsuranceMonthly * 12;
    return { principalAndInterest, insurance, total: principalAndInterest + insurance };
  }

  recurringBreakdown(year: number): RecurringBreakdown {
    const p = this.params;
    // cpiFactor is the single escalation point for recurring costs — swap it
    // for a construction-cost index here if maintenance ever needs its own.
    const cpiFactor = Math.pow(1 + p.inflationCpi, year - 1);
    const homeInsurance = p.homeInsurancePct * p.purchasePrice;
    // All-in €/m²/yr curve (rises with building age), escalated by CPI. The
    // figure nominally includes the reserve fund, so for apartments we net out
    // the rezervni sklad — modelled as its own statutory line — to avoid
    // double-counting. Floored at 0.
    const maintenanceRatePerM2 = effectiveMaintenanceRatePerM2({
      buildingAge: p.buildingAge,
      year,
      newRate: p.maintenanceRatePerM2New,
      agedRate: p.maintenanceRatePerM2Aged,
      ageCapYears: p.maintenanceAgeCapYears,
      override: p.maintenanceRatePerM2Override,
    });
    const grossMaintenance = maintenanceRatePerM2 * p.usableArea * cpiFactor;
    const maintenance = this.isApartment(p.propertyType)
      ? Math.max(grossMaintenance - this.rezervniSkladAnnual(year), 0)
      : grossMaintenance;
    const utilities = p.monthlyUtilities * 12 * cpiFactor;
    const upravnik = this.isApartment(p.propertyType) ? p.upravnikMonthlyFee * 12 * cpiFactor : 0;
    return {
      homeInsurance,
      maintenance,
      utilities,
      upravnik,
      total: homeInsurance + maintenance + utilities + upravnik,
    };
  }

  statutoryBreakdown(year: number): StatutoryBreakdown {
    const p = this.params;
    const nuszExempt = this.isNewBuild(p.propertyType) && year <= NUSZ_NEWBUILD_EXEMPTION_YEARS;
    const nusz = nuszExempt
      ? 0
      : this.nuszRule.apply({
          usableArea: p.usableArea,
          pointValue:
            p.nuszPointValueEurPerPoint * Math.pow(1 + p.nuszPointValueGrowthRate, year - 1),
          pointsPerM2: p.nuszPointsPerM2,
        }).annualAmount;

    const rezervniSklad = this.rezervniSkladAnnual(year);

    return { nusz, rezervniSklad, total: nusz + rezervniSklad };
  }

  // Annual rezervni-sklad contribution for the given projection year.
  // Apartments only; ages with the building so it crosses tiers mid-horizon.
  // Shared by statutoryBreakdown (its own line) and recurringBreakdown (the
  // maintenance deduction) so both stay consistent.
  private rezervniSkladAnnual(year: number): number {
    const p = this.params;
    if (!this.isApartment(p.propertyType)) return 0;
    return (
      this.rezervniSkladRule.apply({
        usableArea: p.usableArea,
        buildingAgeAtYear: p.buildingAge + year,
      }).monthlyContribution * 12
    );
  }

  terminalBreakdown(): TerminalBreakdown {
    const p = this.params;
    const N = this.horizon.years;
    const salePrice = this.salePriceAtN();
    const outstandingBalance = this.schedule.balanceAt(N);
    const capitalGainsTax = this.cgtRule.apply({
      purchasePrice: p.purchasePrice,
      salePrice,
      holdingYears: N,
      isPrimaryResidence: p.isPrimaryResidence,
    }).taxAmount;
    const agentCommissionSell = p.agentCommissionSellPct * salePrice;
    const earlyRepayment =
      N < p.loanTermYears ? p.earlyRepaymentFeePct * outstandingBalance : 0;
    const gross =
      outstandingBalance +
      capitalGainsTax +
      agentCommissionSell +
      p.saleNotaryAndRegistryFee +
      earlyRepayment;
    return {
      outstandingBalance,
      capitalGainsTax,
      agentCommissionSell,
      saleNotaryAndRegistry: p.saleNotaryAndRegistryFee,
      earlyRepayment,
      gross,
      salePrice,
      net: gross - salePrice,
    };
  }

  private isApartment(t: PropertyType): boolean {
    return t === 'apartment_resale' || t === 'apartment_new';
  }

  private isNewBuild(t: PropertyType): boolean {
    return t === 'apartment_new' || t === 'house_new';
  }
}
