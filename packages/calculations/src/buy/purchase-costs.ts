import type { BuyParameters } from '@rent-vs-buy/types';
import type { BuyPurchaseBreakdown } from '@rent-vs-buy/types';
import { TransferTaxRule } from '../statutory/transfer-tax-rule';
import { VatRule } from '../statutory/vat-rule';
import { isNewBuild } from './property-type';

const transferTaxRule = new TransferTaxRule();
const vatRule = new VatRule();

export function purchaseCosts(params: BuyParameters, loanPrincipal: number): BuyPurchaseBreakdown {
  // When the down payment is financed, it's not a cash outflow at closing.
  const downPayment = params.financeDownPayment ? 0 : params.downPaymentPct * params.purchasePrice;
  const loanOriginationFee = params.loanOriginationFeePct * loanPrincipal;
  const agentCommissionBuy = params.agentCommissionBuyPct * params.purchasePrice;
  const isNew = isNewBuild(params.propertyType);
  const transferTaxOrVat = isNew
    ? vatRule.apply({ salePrice: params.purchasePrice, usableArea: params.usableArea }).vatAmount
    : transferTaxRule.apply({ salePrice: params.purchasePrice, propertyType: params.propertyType }).taxAmount;
  const initialFurnishing = params.initialFurnishing;
  // New-build VAT is already inside purchasePrice (Slovenian convention), excluded from cashflow.
  const taxAddedToCashflow = isNew ? 0 : transferTaxOrVat;
  const total =
    downPayment +
    loanOriginationFee +
    agentCommissionBuy +
    params.appraisalFee +
    params.legalFees +
    params.notaryFee +
    params.landRegistryFee +
    taxAddedToCashflow +
    initialFurnishing;
  return {
    downPayment,
    loanOriginationFee,
    agentCommissionBuy,
    appraisalFee: params.appraisalFee,
    legalFees: params.legalFees,
    notaryFee: params.notaryFee,
    landRegistryFee: params.landRegistryFee,
    transferTaxOrVat,
    taxKind: isNew ? 'vat' : 'transferTax',
    taxEmbeddedInPrice: isNew,
    initialFurnishing,
    total,
  };
}
