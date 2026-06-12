export type BuyPurchaseBreakdown = {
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
  // NOT be added to the buyer's cash outflow. New-build VAT under ZDDV-1:
  // advertised prices are VAT-inclusive. Resale transfer tax is a separate buyer payment.
  taxEmbeddedInPrice: boolean;
  initialFurnishing: number;
  total: number;
};

export type BuyMortgageBreakdown = {
  principalAndInterest: number;
  insurance: number;
  total: number;
};

export type BuyRecurringBreakdown = {
  homeInsurance: number;
  maintenance: number;
  utilities: number;
  upravnik: number;
  total: number;
};

export type BuyStatutoryBreakdown = {
  nusz: number;
  rezervniSklad: number;
  total: number;
};

export type BuyTerminalBreakdown = {
  outstandingBalance: number;
  capitalGainsTax: number;
  agentCommissionSell: number;
  saleNotaryAndRegistry: number;
  earlyRepayment: number;
  gross: number;
  salePrice: number;
  net: number;
};

export type BuyProjectionYear = {
  year: number;
  mortgage: BuyMortgageBreakdown;
  recurring: BuyRecurringBreakdown;
  statutory: BuyStatutoryBreakdown;
  total: number;
  cumulativeOutflow: number;
  outstandingLoanBalance: number;
  hypotheticalHomeEquity: number;
};

export type BuyProjectionResult = {
  purchase: BuyPurchaseBreakdown;
  years: BuyProjectionYear[];
  terminal: BuyTerminalBreakdown;
  totalGrossOutflow: number;
  averageAnnualGross: number;
  averageAnnualNet: number;
};
