// Deep-import bridge for test access to package-internal modules.
// Consumer tests may import from here; this file must NEVER be imported in production code.
export { cpiFactor } from '../packages/calculations/src/shared/escalation';
export { maintenanceCurveRatePerM2, effectiveMaintenanceRatePerM2 } from '../packages/calculations/src/shared/maintenance-curve';
export { AnnuityAmortizationSchedule } from '../packages/calculations/src/shared/amortization';
export { purchaseCosts } from '../packages/calculations/src/buy/purchase-costs';
export { mortgageCosts } from '../packages/calculations/src/buy/mortgage-costs';
export { recurringCosts } from '../packages/calculations/src/buy/recurring-costs';
export { statutoryCosts, rezervniSkladAnnual } from '../packages/calculations/src/buy/statutory-costs';
export { salePriceAtYear, hypotheticalHomeEquity, terminalBreakdown as buyTerminalBreakdown } from '../packages/calculations/src/buy/sale';
export { isApartment, isNewBuild } from '../packages/calculations/src/buy/property-type';
export { moveInCosts } from '../packages/calculations/src/rent/move-in-costs';
export { monthlyRentAt, leaseStartYearFor, rentPaymentBreakdown } from '../packages/calculations/src/rent/rent-path';
export { operatingCosts } from '../packages/calculations/src/rent/operating-costs';
export { refundableDepositAt, terminalBreakdown as rentTerminalBreakdown } from '../packages/calculations/src/rent/deposit';
export { computeChurnSetup, churnCosts } from '../packages/calculations/src/rent/churn-costs';
