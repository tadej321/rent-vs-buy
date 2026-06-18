export type PropertyType =
  | 'apartment_resale'
  | 'apartment_new'
  | 'house_resale'
  | 'house_new';

export type MortgageRateType = 'fixed' | 'variable';

export type BuyParameters = {
  // A — Property identity
  purchasePrice: number;
  usableArea: number;
  propertyType: PropertyType;
  municipalityId: string;
  buildingAge: number;

  // B — Financing
  downPaymentPct: number;
  loanTermYears: number;
  mortgageRate: number;
  mortgageRateType: MortgageRateType;
  loanOriginationFeePct: number;
  mortgageInsuranceMonthly: number;
  // When true, the down payment is also financed (rolled into the mortgage
  // principal) — common Slovenian practice where the insurance company lends
  // the down payment. The borrower pays no down-payment cash at closing; the
  // loan principal becomes the full purchase price.
  financeDownPayment: boolean;

  // B.5 — Post-closing initial outflow not covered by the mortgage
  // (typically furnishing the home). Paid in cash at year 0.
  initialFurnishing: number;

  // C — One-time closing costs (hybrid: user-overridable)
  agentCommissionBuyPct: number;
  appraisalFee: number;
  legalFees: number;
  notaryFee: number;
  landRegistryFee: number;

  // D — Recurring costs (hybrid: user-overridable)
  homeInsurancePct: number;
  // Maintenance is an all-in €/m²/year figure that scales with building age:
  // a linear curve from `New` (new building) to `Aged` (at/after AgeCapYears).
  // The engine evaluates the curve at buildingAge + projection year. When the
  // user supplies Override (their current €/m²/yr), the curve is re-levelled to
  // that anchor while keeping its age shape. Endpoints are resolved per
  // dwelling class at the web boundary before reaching the engine.
  maintenanceRatePerM2New: number;
  maintenanceRatePerM2Aged: number;
  maintenanceAgeCapYears: number;
  maintenanceRatePerM2Override?: number;
  monthlyUtilities: number;
  upravnikMonthlyFee: number;
  nuszPointValueEurPerPoint: number;
  nuszPointsPerM2: number;

  // E — Exit / sale assumptions
  agentCommissionSellPct: number;
  earlyRepaymentFeePct: number;
  saleNotaryAndRegistryFee: number;

  // F — Macro & personal assumptions
  appreciationRate: number;
  inflationCpi: number;
  nuszPointValueGrowthRate: number;
  isPrimaryResidence: boolean;

  // G — Buy-side investment leg
  // Expected nominal EUR return on the buy-side equity-index account, pre-tax.
  // Funded each year by max(buy-vs-rent surplus, minimumYearlyInvestment).
  investmentReturnRate: number;
  // Floor on the buy-side equity contribution each year: the buyer invests
  // max(buy-vs-rent surplus, minimumYearlyInvestment). It keeps the buyer
  // investing during the years buying is the more expensive option (when the
  // surplus is zero) instead of pausing entirely. Default 0 reproduces the pure
  // invest-the-differential comparison.
  minimumYearlyInvestment: number;
};
