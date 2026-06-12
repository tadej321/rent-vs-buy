// The comparison-engine package exports behaviour — classes, functions, port
// interfaces. Pure data shapes (BuyParameters, ComparisonResult, etc.) live in
// `@rent-vs-buy/types`; consumers import them from there.

// Calculation — classes, interfaces, functions
export { CashflowProjection } from './calculation/cashflow-projection';
export { BuyProjection } from './calculation/buy-projection';
export type {
  PurchaseBreakdown,
  MortgageBreakdown,
  RecurringBreakdown,
  StatutoryBreakdown,
  TerminalBreakdown,
} from './calculation/buy-projection';
export { RentProjection } from './calculation/rent-projection';
export type {
  MoveInBreakdown,
  RentBreakdown,
  RecurringBreakdown as RentRecurringBreakdown,
  ChurnBreakdown,
  TerminalBreakdown as RentTerminalBreakdown,
} from './calculation/rent-projection';
export type { ComparisonCalculator } from './calculation/comparison-calculator';
export { DefaultComparisonCalculator } from './calculation/default-comparison-calculator';
export { InvestmentAccount } from './calculation/investment-account';
export type {
  InvestmentTranche,
  InvestmentTaxBreakdown,
} from './calculation/investment-account';
export type { NpvAggregator } from './calculation/npv';
export type { AmortizationSchedule, AmortizationEntry } from './calculation/amortization';
export { AnnuityAmortizationSchedule } from './calculation/amortization';
export { computeAverageAnnualBuyCost } from './calculation/buy-cost';
export {
  maintenanceCurveRatePerM2,
  effectiveMaintenanceRatePerM2,
} from './calculation/maintenance';
export type { EffectiveMaintenanceRateInput } from './calculation/maintenance';

// Statutory rules — abstract classes + per-rule I/O types
export { StatutoryRule } from './statutory/statutory-rule';
export { TransferTaxRule } from './statutory/transfer-tax-rule';
export type { TransferTaxInput, TransferTaxOutput } from './statutory/transfer-tax-rule';
export { VatRule } from './statutory/vat-rule';
export type { VatInput, VatOutput } from './statutory/vat-rule';
export { CapitalGainsTaxRule } from './statutory/capital-gains-tax-rule';
export type { CapitalGainsTaxInput, CapitalGainsTaxOutput } from './statutory/capital-gains-tax-rule';
export { SecuritiesCapitalGainsTaxRule } from './statutory/securities-capital-gains-tax-rule';
export type {
  SecuritiesCapitalGainsTaxInput,
  SecuritiesCapitalGainsTaxOutput,
} from './statutory/securities-capital-gains-tax-rule';
export { NuszRule } from './statutory/nusz-rule';
export type { NuszInput, NuszOutput } from './statutory/nusz-rule';
export { RezervniSkladRule } from './statutory/rezervni-sklad-rule';
export type { RezervniSkladInput, RezervniSkladOutput, RezervniSkladTier } from './statutory/rezervni-sklad-rule';
export { NotaryFeeRule } from './statutory/notary-fee-rule';
export type { NotaryFeeInput, NotaryFeeOutput } from './statutory/notary-fee-rule';

// Ports
export type { ReferenceDataProvider } from './ports/reference-data-provider';
export type { Clock } from './ports/clock';
